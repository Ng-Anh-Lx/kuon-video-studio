(function (root, factory) {
  const audioMixer = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = audioMixer;
  } else {
    root.VideoStudioAudioMixer = audioMixer;
  }
}(globalThis, function () {
  const clamp = (value, minimum, maximum, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  };

  function normalizeVolumeKeyframes(keyframes, duration) {
    if (!Array.isArray(keyframes)) return [];
    const limit = duration > 0 ? duration : 86400;
    const normalized = keyframes.slice(0, 16).map((frame, index) => ({
      time: clamp(frame?.time, 0, limit, index ? 1 : 0),
      gain: clamp(frame?.gain, 0, 2, 1)
    })).sort((a, b) => a.time - b.time);
    return normalized.filter((frame, index) =>
      index === normalized.length - 1 || frame.time !== normalized[index + 1].time);
  }

  function keyframeGainAt(keyframes, time) {
    if (!keyframes.length) return 1;
    if (time <= keyframes[0].time) return keyframes[0].gain;
    for (let index = 1; index < keyframes.length; index++) {
      const current = keyframes[index];
      if (time <= current.time) {
        const previous = keyframes[index - 1];
        const progress = (time - previous.time) / (current.time - previous.time);
        return previous.gain + (current.gain - previous.gain) * progress;
      }
    }
    return keyframes[keyframes.length - 1].gain;
  }

  function normalizeAudioSettings(settings = {}, durationOverride) {
    const suppliedDuration = Number(durationOverride);
    const savedDuration = Number(settings?.musicDuration);
    const duration = Number.isFinite(suppliedDuration) && suppliedDuration > 0
      ? suppliedDuration
      : Number.isFinite(savedDuration) && savedDuration > 0 ? savedDuration : 0;
    const startLimit = duration || 86400;
    let musicStart = clamp(settings?.musicStart, 0, startLimit, 0);
    let musicEnd = duration
      ? clamp(settings?.musicEnd, 0, duration, duration)
      : clamp(settings?.musicEnd, 0, 86400, 0);

    if (duration && duration > 0.1 && musicStart >= duration) musicStart = duration - 0.1;
    if (musicEnd > 0 && musicEnd <= musicStart) {
      musicEnd = duration ? duration : musicStart + 0.1;
    }
    if (duration && musicEnd === 0) musicEnd = duration;

    return {
      musicGain: clamp(settings?.musicGain, 0, 2, 0.7),
      loudnessGain: clamp(settings?.loudnessGain, 0, 16, 1),
      masterGain: clamp(settings?.masterGain, 0, 2, 1),
      fadeIn: clamp(settings?.fadeIn, 0, 10, 0),
      fadeOut: clamp(settings?.fadeOut, 0, 10, 0),
      ducking: clamp(settings?.ducking, 0, 1, 0),
      duckingMode: settings?.duckingMode === 'voice-band' ? 'voice-band' : 'rms',
      musicStart,
      musicEnd,
      musicDuration: duration,
      volumeKeyframes: normalizeVolumeKeyframes(settings?.volumeKeyframes, 0)
    };
  }

  function normalizeSceneGain(value) {
    return clamp(value, 0, 2, 0.8);
  }

  function musicEnvelope(settings, time, totalDuration, duckFactor = 1) {
    const normalized = normalizeAudioSettings(settings);
    const duration = Math.max(0, Number(totalDuration) || 0);
    const elapsed = Math.max(0, Number(time) || 0);
    let envelope = 1;
    const fadeIn = Math.min(normalized.fadeIn, duration);
    const fadeOut = Math.min(normalized.fadeOut, duration);
    if (fadeIn > 0) envelope = Math.min(envelope, elapsed / fadeIn);
    if (fadeOut > 0 && elapsed > duration - fadeOut) {
      envelope = Math.min(envelope, Math.max(0, (duration - elapsed) / fadeOut));
    }
    const duck = clamp(duckFactor, 0, 1, 1);
    return normalized.musicGain * normalized.loudnessGain * normalized.masterGain * envelope * duck *
      keyframeGainAt(normalized.volumeKeyframes, elapsed);
  }

  function peakAndClip(channels) {
    if (!Array.isArray(channels) || !channels.length) {
      return { peak: 0, clipping: false, clippedSamples: 0, totalSamples: 0 };
    }
    let peak = 0;
    let clippedSamples = 0;
    let totalSamples = 0;
    channels.forEach((channel) => {
      if (!channel?.length) return;
      for (let index = 0; index < channel.length; index++) {
        const sample = Number(channel[index]) || 0;
        const magnitude = Math.abs(sample);
        if (magnitude > peak) peak = magnitude;
        if (magnitude >= 0.999) clippedSamples++;
        totalSamples++;
      }
    });
    peak = clamp(peak, 0, 1, 0);
    return {
      peak,
      clipping: clippedSamples > 0,
      clippedSamples,
      totalSamples
    };
  }

  function limiterGain(peak, ceiling = 0.98) {
    const measuredPeak = clamp(peak, 0, 100, 0);
    const safeCeiling = clamp(ceiling, 0.1, 1, 0.98);
    return measuredPeak > safeCeiling ? safeCeiling / measuredPeak : 1;
  }

  return Object.freeze({
    normalizeAudioSettings,
    normalizeSceneGain,
    musicEnvelope,
    keyframeGainAt,
    peakAndClip,
    limiterGain
  });
}));
