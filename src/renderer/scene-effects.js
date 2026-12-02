(function (root, factory) {
  const sceneEffects = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = sceneEffects;
  } else {
    root.VideoStudioSceneEffects = sceneEffects;
  }
}(globalThis, function () {
  const IMAGE_MOTIONS = Object.freeze(['none', 'pan-left', 'pan-right', 'pan-up', 'pan-down', 'zoom-in', 'zoom-out']);
  const BEAT_MOTION_EFFECTS = Object.freeze(['none', 'camera-shake', 'zoom-impact', 'flash']);
  const COLOR_FILTERS = Object.freeze(['none', 'warm', 'cool', 'monochrome', 'sepia', 'vivid']);

  function bounded(value, minimum, maximum, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  }

  function normalizeKeyframes(keyframes = {}) {
    const normalizeFrame = (frame = {}) => ({
      zoom: bounded(frame.zoom, 1, 3, 1),
      x: bounded(frame.x, -50, 50, 0),
      y: bounded(frame.y, -50, 50, 0),
      opacity: bounded(frame.opacity, 0, 1, 1)
    });
    return {
      start: normalizeFrame(keyframes?.start),
      end: normalizeFrame(keyframes?.end)
    };
  }

  function progress(elapsed, duration) {
    if (!Number.isFinite(duration) || duration <= 0) return 1;
    return Math.max(0, Math.min(1, (Number(elapsed) || 0) / duration));
  }

  function interpolateKeyframes(keyframes, elapsed, duration) {
    const frames = normalizeKeyframes(keyframes);
    const amount = progress(elapsed, duration);
    return Object.fromEntries(Object.keys(frames.start).map((property) => [
      property,
      frames.start[property] + (frames.end[property] - frames.start[property]) * amount
    ]));
  }

  function normalizeImageMotion(value) {
    return IMAGE_MOTIONS.includes(value) ? value : 'none';
  }

  function normalizeBeatMotionEffect(value) {
    return BEAT_MOTION_EFFECTS.includes(value) ? value : 'none';
  }

  function beatMotionEffectAt(value, elapsed, markers, sceneStart, sceneDuration) {
    const type = normalizeBeatMotionEffect(value);
    const neutral = { x: 0, y: 0, scale: 1, flash: 0 };
    const currentTime = Number(sceneStart) + Number(elapsed);
    const start = Number(sceneStart);
    const duration = Number(sceneDuration);
    if (type === 'none' || !Array.isArray(markers) || !Number.isFinite(currentTime) ||
      !Number.isFinite(start) || !Number.isFinite(duration) || elapsed < 0 || elapsed > duration) {
      return neutral;
    }

    let latestBeat = -Infinity;
    for (const marker of markers) {
      const time = Number(marker);
      if (Number.isFinite(time) && time >= start && time <= start + duration &&
        time <= currentTime && time > latestBeat) {
        latestBeat = time;
      }
    }
    if (!Number.isFinite(latestBeat)) return neutral;

    const age = currentTime - latestBeat;
    if (type === 'flash') {
      return { ...neutral, flash: Math.max(0, 1 - age / 0.14) * 0.55 };
    }
    const envelope = Math.pow(Math.max(0, 1 - age / 0.28), 2);
    if (type === 'camera-shake') {
      return {
        ...neutral,
        x: Math.sin(age * Math.PI * 48) * 0.012 * envelope,
        y: Math.cos(age * Math.PI * 38) * 0.008 * envelope
      };
    }
    return { ...neutral, scale: 1 + 0.14 * envelope };
  }

  function imageMotionAt(value, elapsed, duration) {
    const motion = normalizeImageMotion(value);
    const rawProgress = progress(elapsed, duration);
    const amount = rawProgress * rawProgress * (3 - 2 * rawProgress);
    const state = { x: 0, y: 0, zoom: 1 };
    if (motion === 'pan-left') state.x = amount * 40;
    else if (motion === 'pan-right') state.x = -amount * 40;
    else if (motion === 'pan-up') state.y = amount * 40;
    else if (motion === 'pan-down') state.y = -amount * 40;
    else if (motion === 'zoom-in') state.zoom = 1 + amount * 0.25;
    else if (motion === 'zoom-out') state.zoom = 1.25 - amount * 0.25;
    return state;
  }

  function mediaTransform(scene, elapsed, duration, isImage) {
    const keyframe = interpolateKeyframes(scene?.keyframes, elapsed, duration);
    const motion = isImage ? imageMotionAt(scene?.imageMotion, elapsed, duration) : { x: 0, y: 0, zoom: 1 };
    return {
      x: bounded(bounded(scene?.mediaPositionX, 0, 100, 50) + keyframe.x + motion.x, 0, 100, 50),
      y: bounded(bounded(scene?.mediaPositionY, 0, 100, 50) + keyframe.y + motion.y, 0, 100, 50),
      scale: bounded(bounded(scene?.mediaScale, 1, 3, 1) * keyframe.zoom * motion.zoom, 1, 3, 1),
      opacity: keyframe.opacity
    };
  }

  function maximumMediaScale(scene, isImage) {
    const frames = normalizeKeyframes(scene?.keyframes);
    const keyframeZoom = Math.max(frames.start.zoom, frames.end.zoom);
    const imageMotion = isImage ? normalizeImageMotion(scene?.imageMotion) : 'none';
    const motionZoom = imageMotion === 'zoom-in' || imageMotion === 'zoom-out' ? 1.25 : 1;
    const beatZoom = normalizeBeatMotionEffect(scene?.motionEffect) === 'zoom-impact' ? 1.14 : 1;
    return bounded(bounded(scene?.mediaScale, 1, 3, 1) * keyframeZoom * motionZoom * beatZoom, 1, 3, 1);
  }

  function normalizeColorFilter(value) {
    return COLOR_FILTERS.includes(value) ? value : 'none';
  }

  function canvasFilter(value, brightness = 1) {
    const safeBrightness = bounded(brightness, 0.5, 1.5, 1);
    const presets = {
      none: '',
      warm: 'sepia(0.2) saturate(1.12)',
      cool: 'hue-rotate(12deg) saturate(1.08)',
      monochrome: 'grayscale(1)',
      sepia: 'sepia(1)',
      vivid: 'saturate(1.3) contrast(1.08)'
    };
    const preset = presets[normalizeColorFilter(value)];
    return `brightness(${safeBrightness})${preset ? ` ${preset}` : ''}`;
  }

  return Object.freeze({
    IMAGE_MOTIONS,
    BEAT_MOTION_EFFECTS,
    COLOR_FILTERS,
    normalizeKeyframes,
    interpolateKeyframes,
    normalizeImageMotion,
    normalizeBeatMotionEffect,
    beatMotionEffectAt,
    imageMotionAt,
    mediaTransform,
    maximumMediaScale,
    normalizeColorFilter,
    canvasFilter
  });
}));
