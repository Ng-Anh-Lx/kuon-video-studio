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
    const start = Math.max(0, finite(layer.start, 0));
    const end = Math.max(0, finite(layer.end, 0));
    const keyframeLimit = end > start ? end - start : 86400;
    const keyframes = Array.isArray(layer.volumeKeyframes)
      ? layer.volumeKeyframes.slice(0, 16).map((frame) => ({
        time: Math.min(keyframeLimit, Math.max(0, finite(frame?.time, 0))),
        gain: Math.min(2, Math.max(0, finite(frame?.gain, 1)))
      })).sort((a, b) => a.time - b.time)
      : [];
    const volumeKeyframes = keyframes.filter((frame, index) =>
      index === keyframes.length - 1 || frame.time !== keyframes[index + 1].time);
    return {
      id: String(layer.id || ''),
      type,
      fileName: String(layer.fileName || '').slice(0, 180),
      mediaPath: String(layer.mediaPath || ''),
      mediaSizeBytes: Math.max(0, finite(layer.mediaSizeBytes, 0)),
      videoDuration: Math.max(0, finite(layer.videoDuration, 0)),
      start,
      end,
      trimStart: Math.max(0, finite(layer.trimStart, 0)),
      trimEnd: Math.max(0, finite(layer.trimEnd, 0)),
      speed: Math.min(4, Math.max(0.25, finite(layer.speed, 1))),
      volume: Math.min(2, Math.max(0, finite(layer.volume, 1))),
      fadeIn: Math.min(30, keyframeLimit, Math.max(0, finite(layer.fadeIn, 0))),
      fadeOut: Math.min(30, keyframeLimit, Math.max(0, finite(layer.fadeOut, 0))),
      volumeKeyframes,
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
        const localStart = Math.min(duration, layer.start);
        const localEnd = layer.end > 0 ? Math.min(duration, layer.end) : duration;
        if (layer.type !== 'audio') {
          const row = visualRow++;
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
            start: sceneStart + localStart,
            end: sceneStart + localEnd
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

  function timelineStateAt(layer, sceneStart, sceneDuration, elapsedAbsolute, mediaDuration = 0) {
    const item = normalize(layer);
    const duration = Math.max(0, Number(sceneDuration) || 0);
    const absolute = Math.max(0, Number(elapsedAbsolute) || 0);
    const localStart = Math.min(duration, item.start);
    const localEnd = item.end > 0 ? Math.min(duration, item.end) : duration;
    const layerStart = Math.max(0, Number(sceneStart) || 0) + localStart;
    const layerEnd = Math.max(layerStart, Math.max(0, Number(sceneStart) || 0) + localEnd);
    const active = absolute >= layerStart && absolute < layerEnd;
    if (!active) return { active: false, elapsed: 0, contentTime: 0, layerStart, layerEnd };

    const elapsedInLayer = Math.max(0, absolute - layerStart);
    const trimStart = Math.max(0, item.trimStart);
    const trimEnd = item.trimEnd > trimStart ? item.trimEnd : mediaDuration;
    const availableDuration = Math.max(0, trimEnd - trimStart);
    let contentTime = trimStart + elapsedInLayer * item.speed;
    if (availableDuration > 0) contentTime = trimStart + ((contentTime - trimStart) % availableDuration);
    if (availableDuration <= 0) contentTime = trimStart;

    return { active: true, elapsed: elapsedInLayer, contentTime, layerStart, layerEnd };
  }

  return Object.freeze({
    MAX_LAYERS,
    normalize,
    normalizeList,
    buildTimelineLanes,
    isVisibleAt,
    timelineStateAt
  });
}));
