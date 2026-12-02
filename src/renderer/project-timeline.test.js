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

test('keeps global visual and audio clips on separate lanes across scene boundaries', () => {
  const lanes = timeline.buildTimelineLanes([
    { id: 'image', type: 'image', start: 2, end: 6 },
    { id: 'video', type: 'video', start: 4, end: 9 },
    { id: 'audio', type: 'audio', start: 5, end: 12 }
  ], 10);
  assert.deepEqual(lanes.visual.map(([clip]) => [clip.id, clip.start, clip.end]), [
    ['image', 2, 6], ['video', 4, 9]
  ]);
  assert.deepEqual(lanes.audio.map(([clip]) => [clip.id, clip.start, clip.end]), [
    ['video', 4, 9], ['audio', 5, 10]
  ]);
});

test('caps the number of clips and computes active source playback time', () => {
  assert.equal(timeline.normalizeList(new Array(20).fill({ type: 'image', start: 0, end: 1 })).length, timeline.MAX_CLIPS);
  const clip = { type: 'video', start: 3, end: 7, videoDuration: 10, trimStart: 2, trimEnd: 6, speed: 2 };
  assert.equal(timeline.isActiveAt(clip, 3), true);
  assert.equal(timeline.isActiveAt(clip, 7), false);
  assert.equal(timeline.sourceTimeAt(clip, 4), 4);
  assert.equal(timeline.sourceTimeAt(clip, 6), 4);
});

test('project timeline requires AAC only for active audible tracks', () => {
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
});
