(function (root, factory) {
  const exportQuality = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exportQuality;
  } else {
    root.VideoStudioExportQuality = exportQuality;
  }
}(globalThis, function () {
  function coverScale(sourceWidth, sourceHeight, outputWidth, outputHeight, mediaScale = 1) {
    if (![sourceWidth, sourceHeight, outputWidth, outputHeight].every((value) => Number.isFinite(value) && value > 0)) {
      return Infinity;
    }
    const zoom = Number.isFinite(mediaScale) ? Math.min(3, Math.max(1, mediaScale)) : 1;
    return Math.max(outputWidth / sourceWidth, outputHeight / sourceHeight) * zoom;
  }

  function findLowResolutionScenes(scenes, outputWidth, outputHeight) {
    if (!Array.isArray(scenes)) return [];
    return scenes.reduce((lowResolution, scene, index) => {
      const width = Number(scene.mediaWidth);
      const height = Number(scene.mediaHeight);
      const zoom = Number(scene.mediaScale);
      if (!scene.fileName || scene.mediaMissing || !Number.isFinite(width) || !Number.isFinite(height) ||
        width <= 0 || height <= 0 || coverScale(width, height, outputWidth, outputHeight, zoom) <= 1.01) {
        return lowResolution;
      }
      lowResolution.push({ scene, index, width, height });
      return lowResolution;
    }, []);
  }

  function estimateRenderFps(frameIntervals, elapsedMilliseconds) {
    if (!Number.isFinite(frameIntervals) || frameIntervals <= 0 ||
      !Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds <= 0) return 0;
    return frameIntervals * 1000 / elapsedMilliseconds;
  }

  function isBelowTargetFps(measuredFps, targetFps) {
    return Number.isFinite(measuredFps) && Number.isFinite(targetFps) &&
      measuredFps < targetFps * 0.8;
  }

  return Object.freeze({ coverScale, findLowResolutionScenes, estimateRenderFps, isBelowTargetFps });
}));
