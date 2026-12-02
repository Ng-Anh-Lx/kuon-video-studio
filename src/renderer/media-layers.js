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

  function buildTimelineLanes(scenes) {
    const lanes = { visual: [], audio: [] };
    let sceneStart = 0;
    (Array.isArray(scenes) ? scenes : []).forEach((scene, sceneIndex) => {
      const duration = Math.max(0, Number(scene.duration) || 0);
      let visualRow = 0;
      let audioRow = 1;
      const sourceGain = Number(scene.sourceAudioGain);
      if (/\.(mp4|webm|mov)$/i.test(String(scene.fileName || '')) &&
        (Number.isFinite(sourceGain) ? sourceGain : 0.8) > 0) {
        lanes.audio[0] ||= [];
        lanes.audio[0].push({
          sceneId: String(scene.id || ''),
          sceneIndex,
          layerId: `source-audio:${scene.id || sceneIndex}`,
          type: 'source-video',
          fileName: scene.fileName,
          start: sceneStart,
          end: sceneStart + duration
        });
      }
      normalizeList(scene.mediaLayers).forEach((layer) => {
        if (layer.type !== 'audio') {
          const row = visualRow++;
          const localStart = Math.min(duration, layer.start);
          const localEnd = Math.min(duration, layer.end || duration);
          lanes.visual[row] ||= [];
          if (localEnd > localStart) {
            lanes.visual[row].push({
              sceneId: String(scene.id || ''),
              sceneIndex,
              layerId: layer.id,
              type: layer.type,
              fileName: layer.fileName,
              start: sceneStart + localStart,
              end: sceneStart + localEnd
            });
          }
        }
        if ((layer.type === 'audio' || layer.type === 'video') && layer.volume > 0) {
          lanes.audio[audioRow] ||= [];
          lanes.audio[audioRow].push({
            sceneId: String(scene.id || ''),
            sceneIndex,
            layerId: layer.id,
            type: layer.type,
            fileName: layer.fileName,
            start: sceneStart,
            end: sceneStart + duration
          });
          audioRow++;
        }
      });
      sceneStart += duration;
    });
    lanes.visual = lanes.visual.filter((row) => row?.length);
    lanes.audio = lanes.audio.filter((row) => row?.length);
    return lanes;
  }

  function isVisibleAt(layer, elapsed) {
    const item = normalize(layer);
    return item.type !== 'audio' && elapsed >= item.start && (!item.end || elapsed < item.end);
  }

  return Object.freeze({ MAX_LAYERS, normalize, normalizeList, buildTimelineLanes, isVisibleAt });
}));
