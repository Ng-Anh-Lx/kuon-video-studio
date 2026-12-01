(function (root, factory) {
  const videoTrim = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = videoTrim;
  } else {
    root.VideoStudioVideoTrim = videoTrim;
  }
}(globalThis, function () {
  function normalize(scene = {}, duration = scene.videoDuration) {
    const total = Number(duration);
    if (!Number.isFinite(total) || total <= 0) return null;
    const epsilon = Math.min(0.1, total);
    const rawStart = Number(scene.trimStart);
    const start = Math.min(total - epsilon, Math.max(0, Number.isFinite(rawStart) ? rawStart : 0));
    const rawEnd = Number(scene.trimEnd);
    const requestedEnd = Number.isFinite(rawEnd) && rawEnd > 0 ? rawEnd : total;
    const end = Math.min(total, Math.max(start + epsilon, requestedEnd));
    return { start, end, duration: total };
  }

  function update(scene, field, value, duration = scene.videoDuration) {
    const trim = normalize(scene, duration);
    if (!trim || (field !== 'trimStart' && field !== 'trimEnd')) return trim;
    const epsilon = Math.min(0.1, trim.duration);
    const requested = Number(value);
    if (!Number.isFinite(requested)) return trim;
    if (field === 'trimStart') {
      trim.start = Math.min(trim.duration - epsilon, Math.max(0, requested));
      trim.end = Math.max(trim.start + epsilon, trim.end);
      trim.end = Math.min(trim.duration, trim.end);
    } else {
      trim.end = Math.min(trim.duration, Math.max(epsilon, requested));
      trim.start = Math.min(trim.start, trim.end - epsilon);
    }
    return trim;
  }

  function shouldLoop(currentTime, trim) {
    return Boolean(trim && Number.isFinite(currentTime) && currentTime >= trim.end);
  }

  return Object.freeze({ normalize, update, shouldLoop });
}));
