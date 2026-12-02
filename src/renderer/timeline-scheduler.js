(function (root, factory) {
  const scheduler = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = scheduler;
  } else {
    root.VideoStudioTimelineScheduler = scheduler;
  }
}(globalThis, function () {
  function normalizeScenes(scenes) {
    return (Array.isArray(scenes) ? scenes : []).map((scene) => ({
      ...scene,
      duration: Math.max(0, Number(scene?.duration) || 0)
    }));
  }

  function totalDuration(scenes) {
    return normalizeScenes(scenes).reduce((total, scene) => total + scene.duration, 0);
  }

  function sceneStart(scenes, sceneId) {
    let start = 0;
    for (const scene of normalizeScenes(scenes)) {
      if (scene.id === sceneId) return start;
      start += scene.duration;
    }
    return 0;
  }

  function sceneAt(scenes, absoluteTime) {
    const absolute = Math.max(0, Number(absoluteTime) || 0);
    const normalizedScenes = normalizeScenes(scenes);
    let start = 0;
    for (let index = 0; index < normalizedScenes.length; index++) {
      const scene = normalizedScenes[index];
      const end = start + scene.duration;
      if (absolute < end || index === normalizedScenes.length - 1) {
        return { scene, index, start, end, localTime: Math.max(0, absolute - start) };
      }
      start = end;
    }
    return { scene: null, index: -1, start: 0, end: 0, localTime: 0 };
  }

  function absoluteLayerWindow(scene, sceneStartTime, layer) {
    const duration = Math.max(0, Number(scene?.duration) || 0);
    const normalizedStart = Math.max(0, Math.min(duration, Number(layer?.start) || 0));
    const normalizedEnd = Number(layer?.end) > 0
      ? Math.max(normalizedStart, Math.min(duration, Number(layer.end)))
      : duration;
    return {
      start: Math.max(0, Number(sceneStartTime) || 0) + normalizedStart,
      end: Math.max(0, Number(sceneStartTime) || 0) + normalizedEnd
    };
  }

  return Object.freeze({
    normalizeScenes,
    totalDuration,
    sceneStart,
    sceneAt,
    absoluteLayerWindow
  });
}));
