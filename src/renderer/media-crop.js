(function (root, factory) {
  const mediaCrop = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = mediaCrop;
  } else {
    root.VideoStudioMediaCrop = mediaCrop;
  }
}(globalThis, function () {
  function boundedNumber(value, minimum, maximum, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  }

  function normalizeCropSettings(scene = {}) {
    if (!scene || typeof scene !== 'object') scene = {};
    return {
      x: boundedNumber(scene.mediaPositionX, 0, 100, 50),
      y: boundedNumber(scene.mediaPositionY, 0, 100, 50),
      scale: boundedNumber(scene.mediaScale, 1, 3, 1)
    };
  }

  function coverCrop(sourceWidth, sourceHeight, frameWidth, frameHeight, settings) {
    if (![sourceWidth, sourceHeight, frameWidth, frameHeight].every((value) =>
      Number.isFinite(value) && value > 0)) return null;

    const crop = normalizeCropSettings(settings);
    const coverScale = Math.max(frameWidth / sourceWidth, frameHeight / sourceHeight) * crop.scale;
    const width = frameWidth / coverScale;
    const height = frameHeight / coverScale;
    return {
      x: (sourceWidth - width) * crop.x / 100,
      y: (sourceHeight - height) * crop.y / 100,
      width,
      height
    };
  }

  return Object.freeze({ normalizeCropSettings, coverCrop });
}));
