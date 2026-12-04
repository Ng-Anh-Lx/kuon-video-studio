(function (root, factory) {
  const sceneEffects = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = sceneEffects;
  } else {
    root.VideoStudioSceneEffects = sceneEffects;
  }
}(globalThis, function () {
  const IMAGE_MOTIONS = Object.freeze(['none', 'pan-left', 'pan-right', 'pan-up', 'pan-down', 'zoom-in', 'zoom-out']);
  const BEAT_MOTION_EFFECTS = Object.freeze(['none', 'camera-shake', 'zoom-impact', 'flash', 'impact-frame', 'motion-blur']);
  const COLOR_FILTERS = Object.freeze(['none', 'warm', 'cool', 'monochrome', 'sepia', 'vivid']);
  const KEYFRAME_PROPERTIES = Object.freeze(['zoom', 'x', 'y', 'opacity']);
  const MAX_KEYFRAMES_PER_PROPERTY = 64;
  const KEYFRAME_DEFAULTS = Object.freeze({ zoom: 1, x: 0, y: 0, opacity: 1 });

  function bounded(value, minimum, maximum, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  }

  function normalizeKeyframes(keyframes = {}) {
    const legacyPoints = Array.isArray(keyframes?.points)
      ? keyframes.points
      : [
          { id: 'keyframe-start', position: 0, ...keyframes?.start },
          { id: 'keyframe-end', position: 1, ...keyframes?.end }
        ];
    const bounds = {
      zoom: [1, 3],
      x: [-50, 50],
      y: [-50, 50],
      opacity: [0, 1]
    };
    const tracks = {};
    for (const property of KEYFRAME_PROPERTIES) {
      const source = Array.isArray(keyframes?.tracks?.[property])
        ? keyframes.tracks[property]
        : legacyPoints.map((frame) => ({
            id: frame?.id,
            position: frame?.position,
            value: frame?.[property]
          }));
      const [minimum, maximum] = bounds[property];
      const points = source.slice(0, MAX_KEYFRAMES_PER_PROPERTY)
        .map((frame, index) => ({
          id: typeof frame?.id === 'string' && frame.id ? frame.id : `${property}-${index}`,
          position: bounded(frame?.position, 0, 1, index === 0 ? 0 : 1),
          value: bounded(frame?.value, minimum, maximum, KEYFRAME_DEFAULTS[property])
        }))
        .sort((a, b) => a.position - b.position);
      const uniquePoints = [];
      const ids = new Set();
      for (const point of points) {
        if (uniquePoints.length && point.position - uniquePoints[uniquePoints.length - 1].position < 0.001) {
          ids.delete(uniquePoints.pop().id);
        }
        const baseId = point.id;
        let suffix = 1;
        while (ids.has(point.id)) point.id = `${baseId}-${suffix++}`;
        ids.add(point.id);
        uniquePoints.push(point);
      }
      if (!uniquePoints.length) {
        uniquePoints.push(
          { id: `${property}-start`, position: 0, value: KEYFRAME_DEFAULTS[property] },
          { id: `${property}-end`, position: 1, value: KEYFRAME_DEFAULTS[property] }
        );
      } else if (uniquePoints.length === 1) {
        const position = uniquePoints[0].position === 1 ? 0 : 1;
        uniquePoints.push({ ...uniquePoints[0], id: `${uniquePoints[0].id}-end`, position });
        uniquePoints.sort((a, b) => a.position - b.position);
      }
      tracks[property] = uniquePoints;
    }
    return { tracks };
  }

  function progress(elapsed, duration) {
    if (!Number.isFinite(duration) || duration <= 0) return 1;
    return Math.max(0, Math.min(1, (Number(elapsed) || 0) / duration));
  }

  function interpolateKeyframes(keyframes, elapsed, duration) {
    const amount = progress(elapsed, duration);
    const tracks = normalizeKeyframes(keyframes).tracks;
    return Object.fromEntries(KEYFRAME_PROPERTIES.map((property) => {
      const frames = tracks[property];
      const rightIndex = frames.findIndex((frame) => frame.position >= amount);
      if (rightIndex < 0) return [property, frames[frames.length - 1].value];
      if (rightIndex <= 0) return [property, frames[0].value];
      const left = frames[rightIndex - 1];
      const right = frames[rightIndex];
      const segmentProgress = (amount - left.position) / (right.position - left.position);
      return [property, left.value + (right.value - left.value) * segmentProgress];
    }));
  }

  function normalizeImageMotion(value) {
    return IMAGE_MOTIONS.includes(value) ? value : 'none';
  }

  function normalizeBeatMotionEffect(value) {
    return BEAT_MOTION_EFFECTS.includes(value) ? value : 'none';
  }

  function normalizeColorGrade(value = {}) {
    return {
      temperature: bounded(value.temperature, -50, 50, 0),
      tint: bounded(value.tint, -50, 50, 0),
      exposure: bounded(value.exposure, 50, 150, 100),
      contrast: bounded(value.contrast, 50, 150, 100),
      highlights: bounded(value.highlights, 50, 150, 100),
      shadows: bounded(value.shadows, 50, 150, 100)
    };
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
    const envelope = Math.pow(Math.max(0, 1 - age / 0.28), 2);
    if (type === 'flash') {
      return { ...neutral, flash: Math.max(0, 1 - age / 0.14) * 0.55 };
    }
    if (type === 'impact-frame') {
      return {
        ...neutral,
        x: Math.sin(age * Math.PI * 52) * 0.018 * envelope,
        y: Math.cos(age * Math.PI * 44) * 0.012 * envelope,
        scale: 1 + 0.17 * envelope,
        flash: Math.max(0, 1 - age / 0.09) * 0.7
      };
    }
    if (type === 'motion-blur') {
      return {
        ...neutral,
        x: Math.sin(age * Math.PI * 28) * 0.008 * envelope,
        scale: 1 + 0.08 * envelope,
        blur: 18 * envelope
      };
    }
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
    const frames = normalizeKeyframes(scene?.keyframes).tracks.zoom;
    const keyframeZoom = Math.max(...frames.map((frame) => frame.value));
    const imageMotion = isImage ? normalizeImageMotion(scene?.imageMotion) : 'none';
    const motionZoom = imageMotion === 'zoom-in' || imageMotion === 'zoom-out' ? 1.25 : 1;
    const beatEffect = normalizeBeatMotionEffect(scene?.motionEffect);
    const beatZoom = beatEffect === 'zoom-impact' ? 1.14 : beatEffect === 'impact-frame' ? 1.17 : 1;
    return bounded(bounded(scene?.mediaScale, 1, 3, 1) * keyframeZoom * motionZoom * beatZoom, 1, 3, 1);
  }

  function normalizeColorFilter(value) {
    return COLOR_FILTERS.includes(value) ? value : 'none';
  }

  function canvasFilter(value, brightness = 1, grade = {}) {
    const safeBrightness = bounded(brightness, 0.5, 1.5, 1);
    const colorGrade = normalizeColorGrade(grade);
    const temperature = colorGrade.temperature / 50;
    const tint = colorGrade.tint / 50;
    const exposure = Math.pow(colorGrade.exposure / 100, 1.2);
    const contrast = colorGrade.contrast / 100;
    const highlights = colorGrade.highlights / 100;
    const shadows = colorGrade.shadows / 100;
    const advancedIsNeutral = colorGrade.temperature === 0 && colorGrade.tint === 0 &&
      colorGrade.exposure === 100 && colorGrade.contrast === 100 &&
      colorGrade.highlights === 100 && colorGrade.shadows === 100;
    const presets = {
      none: '',
      warm: 'sepia(0.2) saturate(1.12)',
      cool: 'hue-rotate(12deg) saturate(1.08)',
      monochrome: 'grayscale(1)',
      sepia: 'sepia(1)',
      vivid: 'saturate(1.3) contrast(1.08)'
    };
    const preset = presets[normalizeColorFilter(value)];
    if (advancedIsNeutral) return `brightness(${safeBrightness})${preset ? ` ${preset}` : ''}`;
    const warm = temperature > 0 ? `sepia(${Math.abs(temperature) * 0.18})` : '';
    const cool = temperature < 0 ? `hue-rotate(${Math.abs(temperature) * 18}deg) saturate(1.05)` : '';
    const tintFilter = tint !== 0
      ? `hue-rotate(${tint * 5}deg)`
      : '';
    const advanced = `brightness(${safeBrightness * exposure * shadows * 0.35 + safeBrightness * highlights * 0.65}) contrast(${contrast})`;
    return `${advanced}${preset ? ` ${preset}` : ''}${warm ? ` ${warm}` : ''}${cool ? ` ${cool}` : ''}${tintFilter ? ` ${tintFilter}` : ''}`;
  }

  return Object.freeze({
    IMAGE_MOTIONS,
    BEAT_MOTION_EFFECTS,
    COLOR_FILTERS,
    KEYFRAME_PROPERTIES,
    MAX_KEYFRAMES_PER_PROPERTY,
    normalizeKeyframes,
    interpolateKeyframes,
    normalizeImageMotion,
    normalizeBeatMotionEffect,
    beatMotionEffectAt,
    imageMotionAt,
    mediaTransform,
    maximumMediaScale,
    normalizeColorFilter,
    normalizeColorGrade,
    canvasFilter
  });
}));
