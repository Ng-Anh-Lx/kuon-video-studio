(function (root, factory) {
  const projectTimeline = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = projectTimeline;
  } else {
    root.VideoStudioProjectTimeline = projectTimeline;
  }
}(globalThis, function () {
  const MAX_CLIPS = 12;
  const MEDIA_TYPES = Object.freeze(['image', 'video', 'audio']);

  function finite(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function normalizeClip(clip = {}, projectDuration = Infinity) {
    const type = MEDIA_TYPES.includes(clip.type) ? clip.type : 'video';
    const durationLimit = Number.isFinite(projectDuration) ? Math.max(0, projectDuration) : Infinity;
    const start = Math.min(durationLimit, Math.max(0, finite(clip.start, 0)));
    const sourceDuration = Math.max(0, finite(clip.videoDuration, 0));
    const fallbackEnd = start + (sourceDuration || durationLimit);
    const rawEnd = finite(clip.end, fallbackEnd);
    const end = Math.min(durationLimit, Math.max(start, rawEnd));
    const keyframes = Array.isArray(clip.volumeKeyframes)
      ? clip.volumeKeyframes.slice(0, 16).map((frame) => ({
        time: Math.min(Math.max(0, end - start), Math.max(0, finite(frame?.time, 0))),
        gain: Math.min(2, Math.max(0, finite(frame?.gain, 1)))
      })).sort((a, b) => a.time - b.time)
      : [];
    const volumeKeyframes = keyframes.filter((frame, index) =>
      index === keyframes.length - 1 || frame.time !== keyframes[index + 1].time);
    return {
      id: String(clip.id || ''),
      type,
      fileName: String(clip.fileName || '').slice(0, 180),
      mediaPath: String(clip.mediaPath || ''),
      mediaSizeBytes: Math.max(0, finite(clip.mediaSizeBytes, 0)),
      videoDuration: sourceDuration,
      start,
      end,
      trimStart: Math.max(0, finite(clip.trimStart, 0)),
      trimEnd: Math.max(0, finite(clip.trimEnd, sourceDuration)),
      speed: Math.min(4, Math.max(0.25, finite(clip.speed, 1))),
      volume: Math.min(2, Math.max(0, finite(clip.volume, 1))),
      fadeIn: Math.min(30, Math.max(0, end - start), Math.max(0, finite(clip.fadeIn, 0))),
      fadeOut: Math.min(30, Math.max(0, end - start), Math.max(0, finite(clip.fadeOut, 0))),
      volumeKeyframes,
      opacity: Math.min(1, Math.max(0, finite(clip.opacity, 0.5))),
      positionX: Math.min(100, Math.max(0, finite(clip.positionX, 50))),
      positionY: Math.min(100, Math.max(0, finite(clip.positionY, 50))),
      scale: Math.min(3, Math.max(0.5, finite(clip.scale, 1))),
      locked: Boolean(clip.locked),
      hidden: type !== 'audio' && Boolean(clip.hidden),
      muted: type !== 'image' && Boolean(clip.muted),
      solo: type !== 'image' && Boolean(clip.solo),
      localMediaSaved: Boolean(clip.localMediaSaved),
      localMediaKey: String(clip.localMediaKey || ''),
      mediaMissing: Boolean(clip.mediaMissing)
    };
  }

  function normalizeList(clips, projectDuration = Infinity) {
    if (!Array.isArray(clips)) return [];
    return clips.slice(0, MAX_CLIPS)
      .map((clip) => normalizeClip(clip, projectDuration))
      .filter((clip) => clip.end > clip.start);
  }

  function buildTimelineLanes(clips, projectDuration = Infinity) {
    const normalized = normalizeList(clips, projectDuration);
    return {
      visual: normalized.filter((clip) => clip.type !== 'audio').map((clip) => [clip]),
      audio: normalized.filter((clip) => clip.type === 'audio' || clip.type === 'video').map((clip) => [clip])
    };
  }

  function isActiveAt(clip, projectTime) {
    const item = normalizeClip(clip);
    return projectTime >= item.start && projectTime < item.end;
  }

  function sourceTimeAt(clip, projectTime) {
    const item = normalizeClip(clip);
    const sourceEnd = item.trimEnd || item.videoDuration;
    if (sourceEnd <= item.trimStart) return item.trimStart;
    const sourceDuration = sourceEnd - item.trimStart;
    const offset = Math.max(0, projectTime - item.start) * item.speed;
    return item.trimStart + (offset % sourceDuration);
  }

  function hasSoloAudio(clips, projectDuration = Infinity) {
    return normalizeList(clips, projectDuration).some((clip) => clip.solo);
  }

  function isAudioAudible(clip, soloMode = false) {
    const item = normalizeClip(clip);
    return (item.type === 'audio' || item.type === 'video') &&
      item.volume > 0 && !item.muted && (!soloMode || item.solo);
  }

  function requiresAudioOutput(clips, projectDuration = Infinity) {
    const normalized = normalizeList(clips, projectDuration);
    const soloMode = normalized.some((clip) => clip.solo);
    return normalized.some((clip) =>
      isAudioAudible(clip, soloMode) && !clip.mediaMissing && clip.end > clip.start
    );
  }

  return Object.freeze({
    MAX_CLIPS,
    MEDIA_TYPES,
    normalizeClip,
    normalizeList,
    buildTimelineLanes,
    isActiveAt,
    sourceTimeAt,
    hasSoloAudio,
    isAudioAudible,
    requiresAudioOutput
  });
}));
