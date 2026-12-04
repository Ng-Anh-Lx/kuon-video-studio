(function (root, factory) {
  const exportQuality = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exportQuality;
  } else {
    root.VideoStudioExportQuality = exportQuality;
  }
}(globalThis, function () {
  function preparedImageDimensions(sourceWidth, sourceHeight, outputWidth, outputHeight, deviceMemoryGiB) {
    if (![sourceWidth, sourceHeight, outputWidth, outputHeight].every((value) =>
      Number.isFinite(value) && value > 0)) {
      return { width: 0, height: 0 };
    }
    const memory = Number(deviceMemoryGiB);
    const memoryEdgeLimit = Number.isFinite(memory) && memory > 4 ? 1920 : 1280;
    const targetEdge = Math.min(memoryEdgeLimit, Math.max(outputWidth, outputHeight));
    const scale = Math.min(1, targetEdge / Math.max(sourceWidth, sourceHeight));
    return {
      width: Math.max(1, Math.round(sourceWidth * scale)),
      height: Math.max(1, Math.round(sourceHeight * scale))
    };
  }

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

  function estimateOutputBytes(videoBitrate, durationSeconds) {
    if (!Number.isFinite(videoBitrate) || videoBitrate <= 0 ||
      !Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
    return Math.ceil(videoBitrate * durationSeconds / 8);
  }

  function estimateAverageBitrate(fileBytes, durationSeconds) {
    if (!Number.isFinite(fileBytes) || fileBytes <= 0 ||
      !Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
    return fileBytes * 8 / durationSeconds;
  }

  function isHighExportLoad(width, height, fps, bitrate) {
    if (![width, height, fps, bitrate].every((value) => Number.isFinite(value) && value > 0)) return false;
    const pixelsPerSecond = width * height * fps;
    return pixelsPerSecond >= 100_000_000 ||
      (bitrate >= 12_000_000 && (fps >= 60 || pixelsPerSecond >= 60_000_000));
  }

  function shouldWarnAboutOutputMemory(estimatedBytes) {
    return Number.isFinite(estimatedBytes) && estimatedBytes >= 128 * 1024 * 1024;
  }

  function safeIntermediateLimitMiB(deviceMemoryGiB) {
    const memory = Number(deviceMemoryGiB);
    if (Number.isFinite(memory) && memory > 0) {
      if (memory <= 2) return 128;
      if (memory <= 4) return 200;
      if (memory <= 8) return 300;
      return 400;
    }
    return 256;
  }

  function wouldExceedByteLimit(currentBytes, additionalBytes, limitBytes) {
    if (![currentBytes, additionalBytes, limitBytes].every(Number.isSafeInteger) ||
      currentBytes < 0 || additionalBytes < 0 || limitBytes <= 0) {
      throw new RangeError('Byte counts must be non-negative safe integers and the limit must be positive.');
    }
    return currentBytes > limitBytes - additionalBytes;
  }

  function findUnavailableMediaScenes(scenes, availableSceneIds) {
    if (!Array.isArray(scenes)) return [];
    const availableIds = availableSceneIds instanceof Set ? availableSceneIds : new Set();
    return scenes.reduce((unavailable, scene, index) => {
      if (scene.fileName && (scene.mediaMissing || !availableIds.has(scene.id))) {
        unavailable.push({ scene, index });
      }
      return unavailable;
    }, []);
  }

  return Object.freeze({
    coverScale,
    preparedImageDimensions,
    findLowResolutionScenes,
    estimateRenderFps,
    isBelowTargetFps,
    estimateOutputBytes,
    estimateAverageBitrate,
    isHighExportLoad,
    shouldWarnAboutOutputMemory,
    safeIntermediateLimitMiB,
    wouldExceedByteLimit,
    findUnavailableMediaScenes
  });
}));
