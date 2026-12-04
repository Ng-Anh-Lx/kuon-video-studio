(function (root, factory) {
  const audioTrack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = audioTrack;
  } else {
    root.VideoStudioAudioTrack = audioTrack;
  }
}(globalThis, function () {
  const clamp = (value, minimum, maximum, fallback = minimum) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  };
  const MAX_KEYFRAMES = 16;

  function normalizeTrack(track = {}, duration = 0) {
    const limit = Math.max(0, Number(duration) || 0);
    const volumeKeyframes = Array.isArray(track.volumeKeyframes)
      ? track.volumeKeyframes.slice(0, MAX_KEYFRAMES).map((frame, index) => ({
        time: clamp(frame?.time, 0, limit || 86400, index ? 1 : 0),
        gain: clamp(frame?.gain, 0, 2, 1)
      })).sort((a, b) => a.time - b.time)
      : [];
    const uniqueKeyframes = [];
    volumeKeyframes.forEach((frame) => {
      if (uniqueKeyframes.length && uniqueKeyframes[uniqueKeyframes.length - 1].time === frame.time) {
        uniqueKeyframes[uniqueKeyframes.length - 1] = frame;
      } else {
        uniqueKeyframes.push(frame);
      }
    });
    return {
      fadeIn: clamp(track.fadeIn, 0, Math.min(30, limit || 30), 0),
      fadeOut: clamp(track.fadeOut, 0, Math.min(30, limit || 30), 0),
      volumeKeyframes: uniqueKeyframes
    };
  }

  function keyframeGainAt(keyframes, time) {
    if (!keyframes.length) return 1;
    if (time <= keyframes[0].time) return keyframes[0].gain;
    for (let index = 1; index < keyframes.length; index++) {
      const current = keyframes[index];
      if (time <= current.time) {
        const previous = keyframes[index - 1];
        const span = current.time - previous.time;
        const progress = span > 0 ? (time - previous.time) / span : 1;
        return previous.gain + (current.gain - previous.gain) * progress;
      }
    }
    return keyframes[keyframes.length - 1].gain;
  }

  function gainAt(track, time, duration) {
    const total = Math.max(0, Number(duration) || 0);
    const elapsed = clamp(time, 0, total, 0);
    const settings = normalizeTrack(track, total);
    let envelope = 1;
    if (settings.fadeIn > 0) envelope = Math.min(envelope, elapsed / settings.fadeIn);
    if (settings.fadeOut > 0 && elapsed > total - settings.fadeOut) {
      envelope = Math.min(envelope, Math.max(0, (total - elapsed) / settings.fadeOut));
    }
    return clamp(track.volume, 0, 2, 1) * envelope * keyframeGainAt(settings.volumeKeyframes, elapsed);
  }

  function biquadCoefficients(type, sampleRate) {
    const frequency = type === 'shelf' ? 1681.974450955533 : 38.13547087602444;
    const q = type === 'shelf' ? 0.7071752369554196 : 0.5003270373238773;
    const omega = 2 * Math.PI * frequency / sampleRate;
    const cosine = Math.cos(omega);
    const sine = Math.sin(omega);
    const alpha = sine / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'shelf') {
      const amplitude = Math.pow(10, 3.999843853973347 / 40);
      const rootAmplitude = Math.sqrt(amplitude);
      b0 = amplitude * ((amplitude + 1) + (amplitude - 1) * cosine + 2 * rootAmplitude * alpha);
      b1 = -2 * amplitude * ((amplitude - 1) + (amplitude + 1) * cosine);
      b2 = amplitude * ((amplitude + 1) + (amplitude - 1) * cosine - 2 * rootAmplitude * alpha);
      a0 = (amplitude + 1) - (amplitude - 1) * cosine + 2 * rootAmplitude * alpha;
      a1 = 2 * ((amplitude - 1) - (amplitude + 1) * cosine);
      a2 = (amplitude + 1) - (amplitude - 1) * cosine - 2 * rootAmplitude * alpha;
    } else {
      b0 = (1 + cosine) / 2;
      b1 = -(1 + cosine);
      b2 = (1 + cosine) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cosine;
      a2 = 1 - alpha;
    }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }

  function filterSamples(samples, coefficients, blockSize, segmentEnergies) {
    const [b0, b1, b2, a1, a2] = coefficients;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let index = 0; index < samples.length; index++) {
      const x0 = Number(samples[index]) || 0;
      const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      segmentEnergies[Math.floor(index / blockSize)] += y0 * y0;
      x2 = x1; x1 = x0; y2 = y1; y1 = y0;
    }
  }

  function filterBuffer(samples, coefficients) {
    const [b0, b1, b2, a1, a2] = coefficients;
    const output = new Float32Array(samples.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let index = 0; index < samples.length; index++) {
      const x0 = Number(samples[index]) || 0;
      const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      output[index] = y0;
      x2 = x1; x1 = x0; y2 = y1; y1 = y0;
    }
    return output;
  }

  function estimateTruePeak(channels) {
    let peak = 0;
    channels.forEach((channel) => {
      for (let index = 0; index < channel.length; index++) {
        const current = Math.abs(channel[index]);
        peak = Math.max(peak, current);
        if (index + 1 < channel.length) {
          const next = channel[index + 1];
          for (let step = 1; step < 4; step++) {
            const interpolated = channel[index] + (next - channel[index]) * (step / 4);
            peak = Math.max(peak, Math.abs(interpolated));
          }
        }
      }
    });
    return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  }

  function measureEbuR128(channels, sampleRate) {
    if (!Array.isArray(channels) || !channels.length || !Number.isFinite(sampleRate) || sampleRate < 8000) {
      throw new TypeError('EBU R128 analysis requires audio channels and a valid sample rate.');
    }
    const frameCount = Math.max(...channels.map((channel) => channel?.length || 0));
    if (!frameCount) return { integratedLufs: null, truePeakDbtp: -Infinity, blockCount: 0 };
    const segmentSize = Math.max(1, Math.round(sampleRate / 10));
    const segmentCount = Math.ceil(frameCount / segmentSize);
    const channelEnergies = channels.map(() => new Float64Array(segmentCount));
    const shelf = biquadCoefficients('shelf', sampleRate);
    const highPass = biquadCoefficients('highpass', sampleRate);
    channels.forEach((channel, index) => {
      const shelfOutput = filterBuffer(channel, shelf);
      filterSamples(shelfOutput, highPass, segmentSize, channelEnergies[index]);
      const channelWeight = index === 3 && channels.length > 3 ? 0 : index >= 4 ? 1.41 : 1;
      for (let segment = 0; segment < segmentCount; segment++) {
        const sampleStart = segment * segmentSize;
        const sampleCount = Math.min(segmentSize, channel.length - sampleStart);
        if (sampleCount > 0 && channelWeight > 0) {
          channelEnergies[index][segment] = channelEnergies[index][segment] / sampleCount * channelWeight;
        }
      }
    });
    const blockSize = Math.max(1, Math.round(sampleRate * 0.4 / segmentSize));
    const blocks = [];
    for (let start = 0; start + blockSize <= segmentCount; start++) {
      let energy = 0;
      channelEnergies.forEach((segments) => {
        for (let index = start; index < start + blockSize; index++) energy += segments[index] / blockSize;
      });
      if (energy > 0) blocks.push({ energy, lufs: -0.691 + 10 * Math.log10(energy) });
    }
    const absolute = blocks.filter((block) => block.lufs >= -70);
    if (!absolute.length) {
      return { integratedLufs: null, truePeakDbtp: estimateTruePeak(channels), blockCount: 0 };
    }
    const meanEnergy = (selected) => selected.reduce((sum, block) => sum + block.energy, 0) / selected.length;
    const preliminary = -0.691 + 10 * Math.log10(meanEnergy(absolute));
    const relativeGate = preliminary - 10;
    const gated = absolute.filter((block) => block.lufs >= relativeGate);
    const integratedLufs = gated.length ? -0.691 + 10 * Math.log10(meanEnergy(gated)) : null;
    return {
      integratedLufs,
      truePeakDbtp: estimateTruePeak(channels),
      blockCount: gated.length
    };
  }

  function normalizationGain(measurement, targetLufs = -23, maxTruePeakDbtp = -1) {
    const integratedLufs = Number(measurement?.integratedLufs);
    if (!Number.isFinite(integratedLufs)) return 1;
    const requestedDb = clamp(targetLufs, -36, -10, -23) - integratedLufs;
    const peak = Number(measurement.truePeakDbtp);
    const peakLimitedDb = Number.isFinite(peak)
      ? clamp(maxTruePeakDbtp, -9, 0, -1) - peak
      : requestedDb;
    return Math.pow(10, Math.min(requestedDb, peakLimitedDb) / 20);
  }

  function rmsDuckFactor(rms, amount, threshold = 0.025, fullDuckAt = 0.12) {
    const level = Math.max(0, Number(rms) || 0);
    const strength = clamp(amount, 0, 1, 0);
    const activity = clamp((level - threshold) / Math.max(0.001, fullDuckAt - threshold), 0, 1, 0);
    return 1 - strength * activity;
  }

  function spectralBandRms(decibelBins, sampleRate, fftSize, minimumHz, maximumHz) {
    const rate = Number(sampleRate);
    const size = Number(fftSize);
    const minimum = Number(minimumHz);
    const maximum = Number(maximumHz);
    if (!decibelBins?.length || !Number.isFinite(rate) || rate <= 0 ||
      !Number.isFinite(size) || size <= 0 || !Number.isFinite(minimum) ||
      !Number.isFinite(maximum) || maximum <= minimum) return 0;
    const firstBin = Math.max(0, Math.ceil(minimum * size / rate));
    const lastBin = Math.min(decibelBins.length - 1, Math.floor(maximum * size / rate));
    let energy = 0;
    for (let index = firstBin; index <= lastBin; index++) {
      const decibels = Number(decibelBins[index]);
      if (!Number.isFinite(decibels)) continue;
      const magnitude = Math.pow(10, decibels / 20);
      energy += magnitude * magnitude;
    }
    return Math.sqrt(energy);
  }

  return Object.freeze({
    MAX_KEYFRAMES,
    normalizeTrack,
    keyframeGainAt,
    gainAt,
    measureEbuR128,
    normalizationGain,
    rmsDuckFactor,
    spectralBandRms
  });
}));
