const test = require('node:test');
const assert = require('node:assert/strict');
const timeline = require('./project-timeline.js');

test('normalizes independent clips to project time and supported media settings', () => {
  const clip = timeline.normalizeClip({
    id: 'overlay', type: 'video', start: -2, end: 15, videoDuration: 8,
    trimStart: 1, trimEnd: 7, speed: 9, volume: -1, opacity: 4, scale: 0
  }, 10);
  assert.equal(clip.start, 0);
  assert.equal(clip.end, 10);
  assert.equal(clip.speed, 4);
  assert.equal(clip.volume, 0);
  assert.equal(clip.opacity, 1);
  assert.equal(clip.scale, 0.5);
  assert.equal(clip.hidden, false);
  assert.equal(clip.locked, false);
});

test('preserves audio fade and bounded relative volume keyframes', () => {
  const clip = timeline.normalizeClip({
    type: 'audio', start: 5, end: 8, fadeIn: 1.5, fadeOut: 1,
    volumeKeyframes: [
      { time: 7, gain: 0.4 },
      { time: 1, gain: 0.8 },
      { time: 2, gain: 0.6 },
      { time: 2, gain: 0.9 }
    ]
  }, 20);
  assert.equal(clip.fadeIn, 1.5);
  assert.equal(clip.fadeOut, 1);
  assert.deepEqual(clip.volumeKeyframes, [
    { time: 1, gain: 0.8 }, { time: 2, gain: 0.9 }, { time: 3, gain: 0.4 }
  ]);
});

test('places project clips on named visual and audio tracks across scene boundaries', () => {
  const tracks = [
    { id: 'visual-main', name: 'Overlay', kind: 'visual' },
    { id: 'audio-main', name: 'Music', kind: 'audio' }
  ];
  const lanes = timeline.buildTimelineLanes([
    { id: 'image', type: 'image', trackId: 'visual-main', start: 2, end: 6 },
    { id: 'video', type: 'video', trackId: 'visual-main', start: 4, end: 9 },
    { id: 'audio', type: 'audio', trackId: 'audio-main', start: 5, end: 12 }
  ], 10, tracks);
  assert.deepEqual(lanes.visual.map((row) => [row.name, row.clips.map((clip) =>
    [clip.id, clip.start, clip.end])]), [
    ['Overlay', [['image', 2, 6], ['video', 4, 9]]]
  ]);
  assert.deepEqual(lanes.audio.map((row) => [row.name, row.clips.map((clip) =>
    [clip.id, clip.start, clip.end])]), [
    ['Music', [['audio', 5, 10]]],
    ['Overlay · tiếng video', [['video', 4, 9]]]
  ]);
});

test('caps clips and tracks and computes active source playback time', () => {
  assert.equal(timeline.normalizeList(new Array(80).fill({ type: 'image', start: 0, end: 1 })).length, timeline.MAX_CLIPS);
  assert.equal(timeline.normalizeTracks(new Array(20).fill({ kind: 'visual' })).length, timeline.MAX_TRACKS);
  const clip = { type: 'video', start: 3, end: 7, videoDuration: 10, trimStart: 2, trimEnd: 6, speed: 2 };
  assert.equal(timeline.isActiveAt(clip, 3), true);
  assert.equal(timeline.isActiveAt(clip, 7), false);
  assert.equal(timeline.sourceTimeAt(clip, 4), 4);
  assert.equal(timeline.sourceTimeAt(clip, 6), 4);
});

test('project timeline respects assigned track visibility, mute, solo, and audio output', () => {
  const tracks = [
    { id: 'visual-main', kind: 'visual', hidden: true },
    { id: 'audio-main', kind: 'audio', muted: true },
    { id: 'audio-solo', kind: 'audio', solo: true }
  ];
  assert.equal(timeline.isClipVisible({
    type: 'video', trackId: 'visual-main'
  }, tracks), false);
  assert.equal(timeline.isAudioAudible({
    type: 'audio', trackId: 'audio-main', volume: 1
  }, false, tracks), false);
  assert.equal(timeline.isAudioAudible({
    type: 'audio', trackId: 'audio-solo', volume: 1
  }, true, tracks), true);
  assert.equal(timeline.isAudioAudible({
    type: 'audio', trackId: 'audio-main', volume: 1
  }, true, tracks), false);

  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 1 }
  ], 10), true);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 0 }
  ], 10), false);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'video', start: 1, end: 4, volume: 0.5 }
  ], 10), true);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'image', start: 1, end: 4, volume: 1 }
  ], 10), false);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 1, mediaMissing: true }
  ], 10), false);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 1, muted: true }
  ], 10), false);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 1 },
    { type: 'audio', start: 5, end: 8, volume: 1, solo: true }
  ], 10), true);
  assert.equal(timeline.requiresAudioOutput([
    { type: 'audio', start: 1, end: 4, volume: 1 },
    { type: 'audio', start: 5, end: 8, volume: 1, solo: true, muted: true }
  ], 10), false);
});

test('track states normalize by media type and solo gates non-solo audio', () => {
  const image = timeline.normalizeClip({ type: 'image', hidden: true, muted: true, solo: true });
  assert.equal(image.hidden, true);
  assert.equal(image.muted, false);
  assert.equal(image.solo, false);
  assert.equal(image.locked, false);

  const clips = [
    { type: 'video', start: 0, end: 3, volume: 1 },
    { type: 'audio', start: 0, end: 3, volume: 1, solo: true }
  ];
  assert.equal(timeline.hasSoloAudio(clips, 3), true);
  assert.equal(timeline.isAudioAudible(clips[0], true), false);
  assert.equal(timeline.isAudioAudible(clips[1], true), true);
});
