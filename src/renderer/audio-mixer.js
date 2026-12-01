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
      masterGain: clamp(settings?.masterGain, 0, 2, 1),
      fadeIn: clamp(settings?.fadeIn, 0, 10, 0),
      fadeOut: clamp(settings?.fadeOut, 0, 10, 0),
      ducking: clamp(settings?.ducking, 0, 1, 0),
      musicStart,
      musicEnd,
      musicDuration: duration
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
    return normalized.musicGain * normalized.masterGain * envelope * duck;
  }

  return Object.freeze({ normalizeAudioSettings, normalizeSceneGain, musicEnvelope });
}));
