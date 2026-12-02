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

  function sceneSourceTimeAt(scene, elapsed, mediaDuration = 0) {
    const duration = Math.max(0, Number(mediaDuration) || 0);
    const trimStart = Math.max(0, Number(scene?.trimStart) || 0);
    const trimEnd = Number(scene?.trimEnd) > trimStart
      ? Number(scene.trimEnd)
      : duration;
    const available = Math.max(0, trimEnd - trimStart);
    const speed = Math.min(4, Math.max(0.25, Number(scene?.playbackSpeed) || 1));
    const offset = Math.max(0, Number(elapsed) || 0) * speed;
    if (available <= 0) return trimStart;
    return trimStart + (offset % available);
  }

  function elapsedAt(startMilliseconds, nowMilliseconds, baseElapsed = 0) {
    const start = Number(startMilliseconds);
    const now = Number(nowMilliseconds);
    if (!Number.isFinite(start) || !Number.isFinite(now)) return Math.max(0, Number(baseElapsed) || 0);
    return Math.max(0, Number(baseElapsed) || 0) + Math.max(0, now - start) / 1000;
  }

  function clockDriftMilliseconds(expectedSeconds, actualSeconds) {
    const expected = Math.max(0, Number(expectedSeconds) || 0);
    const actual = Math.max(0, Number(actualSeconds) || 0);
    return (actual - expected) * 1000;
  }

  function advanceFrameDeadline(deadline, completedMilliseconds, intervalMilliseconds) {
    const interval = Math.max(1, Number(intervalMilliseconds) || 1);
    let nextDeadline = Math.max(0, Number(deadline) || 0) + interval;
    let missed = 0;
    const completed = Number(completedMilliseconds);
    if (Number.isFinite(completed) && completed > nextDeadline) {
      missed = Math.max(0, Math.ceil((completed - nextDeadline) / interval));
      nextDeadline += missed * interval;
    }
    return { deadline: nextDeadline, missed };
  }

  function scheduledFrameTime(sceneStartMilliseconds, frameDeadlineMilliseconds, sceneDurationSeconds) {
    const elapsed = elapsedAt(sceneStartMilliseconds, frameDeadlineMilliseconds);
    return Math.min(Math.max(0, elapsed), Math.max(0, Number(sceneDurationSeconds) || 0));
  }

  return Object.freeze({
    normalizeScenes,
    totalDuration,
    sceneStart,
    sceneAt,
    absoluteLayerWindow,
    sceneSourceTimeAt,
    elapsedAt,
    clockDriftMilliseconds,
    advanceFrameDeadline,
    scheduledFrameTime
  });
}));
