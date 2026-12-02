const test = require('node:test');
const assert = require('node:assert/strict');
const mediaLayers = require('./media-layers.js');

test('layer values are clamped to supported ranges', () => {
  assert.deepEqual(
    (({ speed, volume, opacity, scale }) => ({ speed, volume, opacity, scale }))(
      mediaLayers.normalize({ speed: 9, volume: -1, opacity: 3, scale: 0 })
    ),
    { speed: 4, volume: 0, opacity: 1, scale: 0.5 }
  );
});

test('audio fades and volume keyframes survive layer normalization', () => {
  const layer = mediaLayers.normalize({
    type: 'audio', fadeIn: 40, fadeOut: -1,
    volumeKeyframes: [{ time: 4, gain: 3 }, { time: 1, gain: 0.5 }]
  });
  assert.equal(layer.fadeIn, 30);
  assert.equal(layer.fadeOut, 0);
  assert.deepEqual(layer.volumeKeyframes, [{ time: 1, gain: 0.5 }, { time: 4, gain: 2 }]);
});

test('layer automation is relative to its active duration and collapses duplicate points', () => {
  const layer = mediaLayers.normalize({
    type: 'audio', start: 2, end: 5,
    volumeKeyframes: [{ time: 6, gain: 0.2 }, { time: 3, gain: 0.4 }, { time: 6, gain: 0.8 }]
  });
  assert.deepEqual(layer.volumeKeyframes, [{ time: 3, gain: 0.8 }]);
});

test('layer lists are bounded and visual layers honor their active time range', () => {
  assert.equal(mediaLayers.normalizeList(new Array(10).fill({ type: 'video' })).length, mediaLayers.MAX_LAYERS);
  assert.equal(mediaLayers.isVisibleAt({ type: 'image', start: 2, end: 4 }, 1), false);
  assert.equal(mediaLayers.isVisibleAt({ type: 'image', start: 2, end: 4 }, 3), true);
  assert.equal(mediaLayers.isVisibleAt({ type: 'audio' }, 3), false);
});

test('timeline lanes project scene-bound layers onto project time', () => {
  const lanes = mediaLayers.buildTimelineLanes([
    {
      id: 'scene-a', duration: 4, fileName: 'main.mp4', sourceAudioGain: 0.5, mediaLayers: [
        { id: 'image-a', type: 'image', start: 1, end: 3 },
        { id: 'audio-a', type: 'audio', start: 2, end: 3 },
        { id: 'video-a', type: 'video', start: 1, end: 2, volume: 0.5 }
      ]
    },
    {
      id: 'scene-b', duration: 5, mediaLayers: [
        { id: 'image-b', type: 'image', start: 2, end: 0 },
        { id: 'muted-video', type: 'video', start: 1, end: 4, volume: 0 }
      ]
    }
  ]);

  assert.deepEqual(
    lanes.visual.map((row) => row.map(({ layerId, start, end }) => ({ layerId, start, end }))),
    [
      [{ layerId: 'image-a', start: 1, end: 3 }, { layerId: 'image-b', start: 6, end: 9 }],
      [{ layerId: 'video-a', start: 1, end: 2 }, { layerId: 'muted-video', start: 5, end: 8 }]
    ]
  );
  assert.deepEqual(
    lanes.audio.map((row) => row.map(({ layerId, start, end }) => ({ layerId, start, end }))),
    [
      [{ layerId: 'source-audio:scene-a', start: 0, end: 4 }],
      [{ layerId: 'audio-a', start: 2, end: 3 }],
      [{ layerId: 'video-a', start: 1, end: 2 }]
    ]
  );
});

test('timeline playback seeks media only inside its absolute start/end window', () => {
  const video = {
    type: 'video', start: 2, end: 4, trimStart: 5,
    trimEnd: 10, speed: 2, volume: 1
  };
  assert.equal(mediaLayers.timelineStateAt(video, 10, 6, 11.5).active, false);
  assert.deepEqual(
    (({ active, elapsed, contentTime }) => ({ active, elapsed, contentTime }))(
      mediaLayers.timelineStateAt(video, 10, 6, 13, 20)
    ),
    { active: true, elapsed: 1, contentTime: 7 }
  );
  assert.equal(mediaLayers.timelineStateAt(video, 10, 6, 16, 20).active, false);

  const audio = { type: 'audio', start: 1, end: 3, volume: 1 };
  assert.equal(mediaLayers.timelineStateAt(audio, 4, 5, 4, 12).active, false);
  assert.equal(mediaLayers.timelineStateAt(audio, 4, 5, 5.5, 12).active, true);
  assert.equal(mediaLayers.timelineStateAt(audio, 4, 5, 7, 12).active, false);
});
