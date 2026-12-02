(function (root, factory) {
  const subtitleCues = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = subtitleCues;
  } else {
    root.VideoStudioSubtitleCues = subtitleCues;
  }
}(globalThis, function () {
  const MAX_CUES = 500;

  function normalizeCue(cue = {}) {
    const start = Math.max(0, Number.isFinite(Number(cue.start)) ? Number(cue.start) : 0);
    const end = Math.max(start + 0.1, Number.isFinite(Number(cue.end)) ? Number(cue.end) : start + 2);
    return {
      id: String(cue.id || ''),
      start: Math.min(24 * 60 * 60, start),
      end: Math.min(24 * 60 * 60, end),
      text: String(cue.text || '').trim().slice(0, 240)
    };
  }

  function normalizeList(cues) {
    if (!Array.isArray(cues)) return [];
    return cues.slice(0, MAX_CUES).map(normalizeCue)
      .filter((cue) => cue.end > cue.start && cue.text)
      .sort((left, right) => left.start - right.start);
  }

  function activeCue(cues, time) {
    const now = Number(time);
    if (!Number.isFinite(now)) return null;
    return normalizeList(cues).find((cue) => now >= cue.start && now < cue.end) || null;
  }

  return Object.freeze({ MAX_CUES, normalizeCue, normalizeList, activeCue });
}));
