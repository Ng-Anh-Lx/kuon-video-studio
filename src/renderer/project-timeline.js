(function (root, factory) {
  const projectTimeline = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = projectTimeline;
  } else {
    root.VideoStudioProjectTimeline = projectTimeline;
  }
}(globalThis, function () {
  const MAX_CLIPS = 64;
  const MAX_TRACKS = 16;
  const MEDIA_TYPES = Object.freeze(['image', 'video', 'audio']);
  const DEFAULT_TRACKS = Object.freeze([
    Object.freeze({ id: 'visual-1', name: 'Video 1', kind: 'visual' }),
    Object.freeze({ id: 'audio-1', name: 'Âm thanh 1', kind: 'audio' })
  ]);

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
      trackId: String(clip.trackId || (type === 'audio' ? 'audio-1' : 'visual-1')),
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

  function normalizeTracks(tracks) {
    const source = Array.isArray(tracks) ? tracks : [];
    const seen = new Set();
    const normalized = source.slice(0, MAX_TRACKS).map((rawTrack, index) => {
      const track = rawTrack && typeof rawTrack === 'object' ? rawTrack : {};
      const kind = track.kind === 'audio' ? 'audio' : 'visual';
      let id = String(track.id || '').trim().slice(0, 80);
      if (!id || seen.has(id)) id = `${kind}-${index + 1}`;
      while (seen.has(id)) id = `${kind}-${index + 1}-${seen.size}`;
      seen.add(id);
      return {
        id,
        name: String(track.name || `${kind === 'audio' ? 'Âm thanh' : 'Video'} ${index + 1}`)
          .trim().slice(0, 60) || `Track ${index + 1}`,
        kind,
        locked: Boolean(track.locked),
        hidden: kind === 'visual' && Boolean(track.hidden),
        muted: Boolean(track.muted),
        solo: Boolean(track.solo)
      };
    });
    for (const defaultTrack of DEFAULT_TRACKS) {
      if (!normalized.some((track) => track.kind === defaultTrack.kind)) {
        if (normalized.length >= MAX_TRACKS) {
          const otherKind = defaultTrack.kind === 'audio' ? 'visual' : 'audio';
          const removableIndex = normalized.findLastIndex((track) =>
            track.kind === otherKind &&
            normalized.filter((candidate) => candidate.kind === otherKind).length > 1
          );
          normalized.splice(removableIndex >= 0 ? removableIndex : normalized.length - 1, 1);
        }
        normalized.push({ ...defaultTrack, locked: false, hidden: false, muted: false, solo: false });
      }
    }
    return normalized.length ? normalized : DEFAULT_TRACKS.map((track) => ({
      ...track, locked: false, hidden: false, muted: false, solo: false
    }));
  }

  function normalizeList(clips, projectDuration = Infinity, tracks = DEFAULT_TRACKS) {
    if (!Array.isArray(clips)) return [];
    const normalizedTracks = normalizeTracks(tracks);
    return clips.slice(0, MAX_CLIPS)
      .map((clip) => normalizeClip(clip, projectDuration))
      .map((clip) => {
        const kind = clip.type === 'audio' ? 'audio' : 'visual';
        const track = normalizedTracks.find((candidate) =>
          candidate.id === clip.trackId && candidate.kind === kind
        ) || normalizedTracks.find((candidate) => candidate.kind === kind);
        return { ...clip, trackId: track?.id || (kind === 'audio' ? 'audio-1' : 'visual-1') };
      })
      .filter((clip) => clip.end > clip.start);
  }

  function buildTimelineLanes(clips, projectDuration = Infinity, tracks = DEFAULT_TRACKS) {
    const normalizedTracks = normalizeTracks(tracks);
    const normalized = normalizeList(clips, projectDuration, normalizedTracks);
    const rowsFor = (track, mediaTypes, name = track.name) => ({
      trackId: track.id,
      name,
      hidden: track.hidden,
      muted: track.muted,
      locked: track.locked,
      solo: track.solo,
      clips: normalized.filter((clip) => clip.trackId === track.id && mediaTypes.includes(clip.type))
    });
    return {
      visual: normalizedTracks.filter((track) => track.kind === 'visual')
        .map((track) => rowsFor(track, ['image', 'video'])),
      audio: normalizedTracks.filter((track) => track.kind === 'audio')
        .map((track) => rowsFor(track, ['audio']))
        .concat(normalizedTracks.filter((track) => track.kind === 'visual' &&
          normalized.some((clip) => clip.trackId === track.id && clip.type === 'video'))
          .map((track) => rowsFor(track, ['video'], `${track.name} · tiếng video`)))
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

  function hasSoloAudio(clips, projectDuration = Infinity, tracks = DEFAULT_TRACKS) {
    const normalizedTracks = normalizeTracks(tracks);
    const normalizedClips = normalizeList(clips, projectDuration, normalizedTracks);
    return normalizedClips.some((clip) =>
      ['audio', 'video'].includes(clip.type) &&
      (clip.solo || normalizedTracks.some((track) => track.id === clip.trackId && track.solo))
    );
  }

  function isAudioAudible(clip, soloMode = false, tracks = DEFAULT_TRACKS) {
    const item = normalizeClip(clip);
    const track = Array.isArray(tracks)
      ? tracks.find((candidate) => candidate?.id === item.trackId)
      : null;
    return (item.type === 'audio' || item.type === 'video') &&
      item.volume > 0 && !item.muted && !Boolean(track?.muted) &&
      (!soloMode || item.solo || Boolean(track?.solo));
  }

  function isClipVisible(clip, tracks = DEFAULT_TRACKS) {
    const item = normalizeClip(clip);
    const track = Array.isArray(tracks)
      ? tracks.find((candidate) => candidate?.id === item.trackId)
      : null;
    return item.type !== 'audio' && !item.hidden && !Boolean(track?.hidden);
  }

  function requiresAudioOutput(clips, projectDuration = Infinity, tracks = DEFAULT_TRACKS) {
    const normalized = normalizeList(clips, projectDuration, tracks);
    const soloMode = hasSoloAudio(normalized, projectDuration, tracks);
    return normalized.some((clip) =>
      isAudioAudible(clip, soloMode, tracks) && !clip.mediaMissing && clip.end > clip.start
    );
  }

  return Object.freeze({
    MAX_CLIPS,
    MAX_TRACKS,
    MEDIA_TYPES,
    normalizeClip,
    normalizeTracks,
    normalizeList,
    buildTimelineLanes,
    isActiveAt,
    sourceTimeAt,
    hasSoloAudio,
    isAudioAudible,
    isClipVisible,
    requiresAudioOutput
  });
}));
