(function (root, factory) {
  const audioBeats = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = audioBeats;
  } else {
    root.VideoStudioAudioBeats = audioBeats;
  }
}(globalThis, function () {
  function buildOnsetEnvelope(channels, sampleRate, frameSeconds = 0.04) {
    const frameSamples = Math.max(1, Math.round(sampleRate * frameSeconds));
    const frameCount = Math.max(...channels.map((channel) => channel?.length || 0));
    const onset = [];
    let previousEnergy = 0;
    for (let start = 0; start < frameCount; start += frameSamples) {
      let sum = 0;
      let count = 0;
      for (const channel of channels) {
        const end = Math.min(start + frameSamples, channel?.length || 0);
        for (let index = start; index < end; index++) {
          const sample = Number(channel[index]) || 0;
          sum += sample * sample;
          count++;
        }
      }
      const energy = count ? Math.sqrt(sum / count) : 0;
      const positiveFlux = Math.max(0, energy - previousEnergy);
      onset.push(positiveFlux);
      previousEnergy = energy;
    }
    const mean = onset.reduce((sum, value) => sum + value, 0) / Math.max(1, onset.length);
    return { onset, mean, frameSeconds: frameSamples / sampleRate };
  }

  function estimateTempo(onset, frameSeconds) {
    if (onset.length < 8) return { bpm: 0, confidence: 0 };
    const peakIndices = [];
    for (let index = 1; index < onset.length - 1; index++) {
      if (onset[index] > 0 && onset[index] >= onset[index - 1] && onset[index] > onset[index + 1]) {
        peakIndices.push(index);
      }
    }
    const intervalBpms = [];
    for (let left = 0; left < peakIndices.length; left++) {
      for (let right = left + 1; right < peakIndices.length; right++) {
        const seconds = (peakIndices[right] - peakIndices[left]) * frameSeconds;
        if (seconds < 0.25) continue;
        if (seconds > 1.5) break;
        intervalBpms.push(60 / seconds);
      }
    }
    const normalizedIntervals = intervalBpms.map((bpm) => {
      let normalized = bpm;
      while (normalized < 70) normalized *= 2;
      while (normalized > 170) normalized /= 2;
      return Math.round(normalized);
    }).filter((bpm) => bpm >= 70 && bpm <= 170);
    let intervalBpm = 0;
    if (normalizedIntervals.length) {
      const histogram = new Map();
      normalizedIntervals.forEach((bpm) => histogram.set(bpm, (histogram.get(bpm) || 0) + 1));
      intervalBpm = [...histogram.entries()].sort((a, b) => b[1] - a[1])[0][0];
    }
    let best = null;
    for (let bpm = 60; bpm <= 180; bpm++) {
      const lag = Math.round(60 / bpm / frameSeconds);
      if (lag < 1 || lag >= onset.length) continue;
      let score = 0;
      let pairs = 0;
      for (let index = lag; index < onset.length; index++) {
        score += onset[index] * onset[index - lag];
        pairs++;
      }
      if (!pairs) continue;
      const normalized = score / pairs;
      if (!best || normalized > best.score) best = { bpm, score: normalized };
    }
    if (!best) return { bpm: intervalBpm, confidence: intervalBpm ? 0.5 : 0 };
    const peak = Math.max(...onset);
    const mean = onset.reduce((sum, value) => sum + value, 0) / onset.length;
    const confidence = peak <= mean ? 0 : Math.min(1, Math.max(0, (best.score - mean * mean) / (peak * peak)));
    return intervalBpm ? { bpm: intervalBpm, confidence: Math.max(confidence, 0.45) } : { bpm: best.bpm, confidence };
  }

  function findDownbeat(onset, frameSeconds, bpm, duration) {
    if (!bpm || onset.length < 2) return 0;
    const beatSeconds = 60 / bpm;
    const beatFrames = Math.max(1, Math.round(beatSeconds / frameSeconds));
    let bestOffset = 0;
    let bestScore = -Infinity;
    for (let offset = 0; offset < beatFrames; offset++) {
      let score = 0;
      for (let index = offset; index < onset.length; index += beatFrames) {
        const neighborhood = Math.max(1, Math.round(0.08 / frameSeconds));
        let local = 0;
        for (let sample = Math.max(0, index - neighborhood); sample <= Math.min(onset.length - 1, index + neighborhood); sample++) {
          local = Math.max(local, onset[sample]);
        }
        score += local;
      }
      if (score > bestScore) {
        bestScore = score;
        bestOffset = offset;
      }
    }
    let time = bestOffset * frameSeconds;
    if (time > beatSeconds) time %= beatSeconds;
    return Math.min(duration, Number(time.toFixed(3)));
  }

  function analyze(channels, sampleRate, options = {}) {
    if (!Array.isArray(channels) || channels.length === 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
      throw new TypeError('Beat analysis requires audio channels and a valid sample rate.');
    }
    const frameSeconds = options.frameSeconds || 0.04;
    const envelope = buildOnsetEnvelope(channels, sampleRate, frameSeconds);
    const tempo = estimateTempo(envelope.onset, envelope.frameSeconds);
    const duration = Math.max(...channels.map((channel) => channel?.length || 0)) / sampleRate;
    const downbeat = findDownbeat(envelope.onset, envelope.frameSeconds, tempo.bpm, duration);
    const beatSeconds = tempo.bpm > 0 ? 60 / tempo.bpm : 0;
    const beatGrid = [];
    if (beatSeconds > 0) {
      for (let time = downbeat; time <= duration; time += beatSeconds) {
        beatGrid.push(Number(time.toFixed(3)));
      }
    }
    const peaks = detectPeaks(channels, sampleRate, options);
    const markers = beatGrid.length >= 2 ? beatGrid : peaks;
    return {
      bpm: tempo.bpm,
      confidence: tempo.confidence,
      downbeat,
      beatGrid,
      onsetMarkers: peaks,
      markers: markers.slice(0, 1000)
    };
  }

  function detectPeaks(channels, sampleRate, options = {}) {
    if (!Array.isArray(channels) || channels.length === 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
      throw new TypeError('Beat analysis requires audio channels and a valid sample rate.');
    }
    const frameSamples = Math.max(1, Math.round(sampleRate * (options.frameSeconds || 0.04)));
    const frameCount = Math.max(...channels.map((channel) => channel?.length || 0));
    if (!frameCount) return [];
    const energies = [];
    for (let start = 0; start < frameCount; start += frameSamples) {
      let sum = 0;
      let count = 0;
      for (const channel of channels) {
        const end = Math.min(start + frameSamples, channel?.length || 0);
        for (let index = start; index < end; index++) {
          sum += channel[index] * channel[index];
          count++;
        }
      }
      energies.push(count ? Math.sqrt(sum / count) : 0);
    }
    const smoothed = energies.map((energy, index) => {
      const start = Math.max(0, index - 3);
      const window = energies.slice(start, index + 1);
      return energy - window.reduce((sum, value) => sum + value, 0) / window.length;
    });
    const sorted = [...smoothed].sort((a, b) => a - b);
    const threshold = Math.max(0.015, sorted[Math.floor(sorted.length * 0.75)] * 0.75);
    const minSpacing = Math.max(1, Math.round((options.minSpacingSeconds || 0.22) / (frameSamples / sampleRate)));
    const peaks = [];
    for (let index = 1; index < smoothed.length - 1; index++) {
      if (smoothed[index] < threshold || smoothed[index] < smoothed[index - 1] || smoothed[index] <= smoothed[index + 1]) continue;
      const time = index * frameSamples / sampleRate;
      if (peaks.length && time - peaks[peaks.length - 1] < minSpacing * frameSamples / sampleRate) continue;
      peaks.push(Number(time.toFixed(3)));
    }
    return peaks;
  }

  function snapDurationsToBeats(scenes, markers, minimum = 2, maximum = 8) {
    if (!Array.isArray(scenes) || !Array.isArray(markers) || markers.length < 2) return null;
    const sortedMarkers = markers.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    if (sortedMarkers.length < 2) return null;
    let start = 0;
    return scenes.map((scene, index) => {
      if (index === scenes.length - 1) return Number(scene.duration) || 3;
      const current = Math.min(maximum, Math.max(minimum, Number(scene.duration) || 3));
      const target = start + current;
      const candidates = sortedMarkers.filter((marker) => marker >= start + minimum && marker <= start + maximum);
      const end = candidates.reduce((nearest, marker) =>
        Math.abs(marker - target) < Math.abs(nearest - target) ? marker : nearest, candidates[0]);
      const duration = end === undefined ? current : Number((end - start).toFixed(1));
      start += duration;
      return duration;
    });
  }

  return Object.freeze({ detectPeaks, analyze, snapDurationsToBeats });
}));
