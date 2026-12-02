(function (root, factory) {
  const mediaLayers = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = mediaLayers;
  } else {
    root.VideoStudioMediaLayers = mediaLayers;
  }
}(globalThis, function () {
  const MAX_LAYERS = 6;

  function normalize(layer = {}) {
    const type = ['image', 'video', 'audio'].includes(layer.type) ? layer.type : 'video';
    const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
    return {
      id: String(layer.id || ''),
      type,
      fileName: String(layer.fileName || '').slice(0, 180),
      mediaPath: String(layer.mediaPath || ''),
      mediaSizeBytes: Math.max(0, finite(layer.mediaSizeBytes, 0)),
      videoDuration: Math.max(0, finite(layer.videoDuration, 0)),
      start: Math.max(0, finite(layer.start, 0)),
      end: Math.max(0, finite(layer.end, 0)),
      trimStart: Math.max(0, finite(layer.trimStart, 0)),
      trimEnd: Math.max(0, finite(layer.trimEnd, 0)),
      speed: Math.min(4, Math.max(0.25, finite(layer.speed, 1))),
      volume: Math.min(2, Math.max(0, finite(layer.volume, 1))),
      opacity: Math.min(1, Math.max(0, finite(layer.opacity, 0.5))),
      positionX: Math.min(100, Math.max(0, finite(layer.positionX, 50))),
      positionY: Math.min(100, Math.max(0, finite(layer.positionY, 50))),
      scale: Math.min(3, Math.max(0.5, finite(layer.scale, 1))),
      localMediaSaved: Boolean(layer.localMediaSaved),
      localMediaKey: String(layer.localMediaKey || '')
    };
  }

  function normalizeList(layers) {
    if (!Array.isArray(layers)) return [];
    return layers.slice(0, MAX_LAYERS).map(normalize);
  }

  function isVisibleAt(layer, elapsed) {
    const item = normalize(layer);
    return item.type !== 'audio' && elapsed >= item.start && (!item.end || elapsed < item.end);
  }

  return Object.freeze({ MAX_LAYERS, normalize, normalizeList, isVisibleAt });
}));
