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

  function findActiveRange(onset) {
    let peak = 0;
    for (const value of onset) peak = Math.max(peak, Number(value) || 0);
    if (peak <= 0) return { first: 0, last: -1 };
    const threshold = peak * 0.03;
    let first = onset.findIndex((value) => value >= threshold);
    let last = onset.length - 1;
    while (last >= 0 && onset[last] < threshold) last--;
    if (first < 0 || last < first) return { first: 0, last: -1 };
    return { first, last };
  }

  function scoreTempoPeriod(onset, frameSeconds, bpm) {
    if (!bpm || onset.length < 2) return 0;
    const lag = Math.max(1, Math.round(60 / bpm / frameSeconds));
    if (lag >= onset.length) return 0;
    let product = 0;
    let leftEnergy = 0;
    let rightEnergy = 0;
    for (let index = lag; index < onset.length; index++) {
      const left = onset[index];
      const right = onset[index - lag];
      product += left * right;
      leftEnergy += left * left;
      rightEnergy += right * right;
    }
    return leftEnergy && rightEnergy ? product / Math.sqrt(leftEnergy * rightEnergy) : 0;
  }

  function estimateTempo(onset, frameSeconds) {
    if (onset.length < 8) return { bpm: 0, confidence: 0, alternatives: [] };
    const activeRange = findActiveRange(onset);
    if (activeRange.last - activeRange.first < 7) return { bpm: 0, confidence: 0, alternatives: [] };
    const activeOnset = onset.slice(activeRange.first, activeRange.last + 1);
    const peakIndices = [];
    for (let index = 1; index < activeOnset.length - 1; index++) {
      if (activeOnset[index] > 0 &&
        activeOnset[index] >= activeOnset[index - 1] &&
        activeOnset[index] > activeOnset[index + 1]) {
        peakIndices.push(index);
      }
    }
    const intervals = [];
    for (let index = 1; index < peakIndices.length; index++) {
      const seconds = (peakIndices[index] - peakIndices[index - 1]) * frameSeconds;
      if (seconds < 0.25 || seconds > 1.5) continue;
      intervals.push(seconds);
    }
    const sortedIntervals = [...intervals].sort((a, b) => a - b);
    const medianInterval = sortedIntervals.length
      ? sortedIntervals[Math.floor(sortedIntervals.length / 2)]
      : 0;
    const coreIntervals = intervals.filter((seconds) =>
      Math.abs(seconds - medianInterval) <= Math.max(frameSeconds * 1.5, medianInterval * 0.2));
    const averageInterval = coreIntervals.length
      ? coreIntervals.reduce((sum, seconds) => sum + seconds, 0) / coreIntervals.length
      : 0;
    let intervalBpm = averageInterval ? 60 / averageInterval : 0;
    while (intervalBpm > 200) intervalBpm /= 2;
    while (intervalBpm > 0 && intervalBpm < 45) intervalBpm *= 2;
    intervalBpm = intervalBpm ? Math.round(intervalBpm) : 0;
    if (!intervalBpm) {
      let best = { bpm: 0, score: 0 };
      for (let bpm = 45; bpm <= 200; bpm++) {
        const score = scoreTempoPeriod(activeOnset, frameSeconds, bpm);
        if (score > best.score) best = { bpm, score };
      }
      intervalBpm = best.bpm;
    }
    if (!intervalBpm) return { bpm: 0, confidence: 0, alternatives: [] };
    const confidence = intervals.length
      ? coreIntervals.length / intervals.length
      : scoreTempoPeriod(activeOnset, frameSeconds, intervalBpm);
    const alternatives = [intervalBpm / 2, intervalBpm * 2]
      .filter((candidate) => candidate >= 45 && candidate <= 200)
      .map((candidate) => Math.round(candidate));
    return { bpm: intervalBpm, confidence, alternatives };
  }

  function estimateTempoAcrossWindows(onset, frameSeconds) {
    const activeRange = findActiveRange(onset);
    const activeLength = activeRange.last - activeRange.first + 1;
    if (activeLength < 8) {
      return { bpm: 0, confidence: 0, downbeat: 0, stable: false, range: [], alternatives: [] };
    }
    const windowFrames = Math.max(8, Math.round(8 / frameSeconds));
    const hopFrames = Math.max(1, Math.round(4 / frameSeconds));
    const windows = [];
    if (activeLength <= windowFrames) {
      windows.push({ start: activeRange.first, end: activeRange.last + 1 });
    } else {
      for (let start = activeRange.first; start + 4 / frameSeconds <= activeRange.last + 1; start += hopFrames) {
        windows.push({ start, end: Math.min(activeRange.last + 1, start + windowFrames) });
      }
      const lastStart = Math.max(activeRange.first, activeRange.last + 1 - windowFrames);
      if (windows.length && lastStart > windows[windows.length - 1].start) {
        windows.push({ start: lastStart, end: activeRange.last + 1 });
      }
    }
    const minimumWindowFrames = Math.min(Math.round(4 / frameSeconds), activeLength);
    const estimates = windows
      .filter((window) => window.end - window.start >= minimumWindowFrames)
      .map((window) => ({
        ...window,
        ...estimateTempo(onset.slice(window.start, window.end), frameSeconds)
      }))
      .filter((window) => window.bpm > 0);
    if (!estimates.length) {
      return { bpm: 0, confidence: 0, downbeat: 0, stable: false, range: [], alternatives: [] };
    }
    const tempos = estimates.map((window) => window.bpm).sort((a, b) => a - b);
    const low = tempos[0];
    const high = tempos[tempos.length - 1];
    const median = tempos[Math.floor(tempos.length / 2)];
    const stable = high - low <= Math.max(5, median * 0.07);
    const bpm = stable ? median : 0;
    const confidence = estimates.reduce((sum, item) => sum + item.confidence, 0) / estimates.length;
    const alternatives = [...new Set(estimates.flatMap((item) => item.alternatives))];
    return {
      bpm,
      confidence: stable ? confidence : Math.min(0.3, confidence),
      downbeat: activeRange.first * frameSeconds,
      stable,
      range: low === high ? [] : [low, high],
      alternatives
    };
  }

  function findDownbeat(onset, frameSeconds, bpm, duration, activeStart = 0) {
    if (!bpm || onset.length < 2) return 0;
    const beatSeconds = 60 / bpm;
    const beatFrames = Math.max(1, beatSeconds / frameSeconds);
    const activeStartFrame = Math.max(0, Math.floor(activeStart / frameSeconds));
    let bestOffset = 0;
    let bestScore = -Infinity;
    const phaseSteps = Math.max(1, Math.ceil(beatFrames * 4));
    for (let step = 0; step < phaseSteps; step++) {
      const offset = step * beatFrames / phaseSteps;
      let score = 0;
      let firstIndex = offset;
      if (firstIndex < activeStartFrame) {
        firstIndex += Math.ceil((activeStartFrame - firstIndex) / beatFrames) * beatFrames;
      }
      for (let position = firstIndex; position < onset.length; position += beatFrames) {
        const index = Math.round(position);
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
    while (time < activeStart) time += beatSeconds;
    return Math.min(duration, Number(time.toFixed(3)));
  }

  function analyze(channels, sampleRate, options = {}) {
    if (!Array.isArray(channels) || channels.length === 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
      throw new TypeError('Beat analysis requires audio channels and a valid sample rate.');
    }
    const frameSeconds = options.frameSeconds || 0.04;
    const envelope = buildOnsetEnvelope(channels, sampleRate, frameSeconds);
    const tempo = estimateTempoAcrossWindows(envelope.onset, envelope.frameSeconds);
    const duration = Math.max(...channels.map((channel) => channel?.length || 0)) / sampleRate;
    const activeRange = findActiveRange(envelope.onset);
    const activeStart = activeRange.first * envelope.frameSeconds;
    const downbeat = findDownbeat(envelope.onset, envelope.frameSeconds, tempo.bpm, duration, activeStart);
    const beatSeconds = tempo.bpm > 0 ? 60 / tempo.bpm : 0;
    const beatGrid = [];
    if (beatSeconds > 0 && tempo.stable) {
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
      tempoStable: tempo.stable,
      tempoRange: tempo.range,
      tempoAlternatives: tempo.alternatives,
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
