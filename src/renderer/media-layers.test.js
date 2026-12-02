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

test('layer lists are bounded and visual layers honor their active time range', () => {
  assert.equal(mediaLayers.normalizeList(new Array(10).fill({ type: 'video' })).length, mediaLayers.MAX_LAYERS);
  assert.equal(mediaLayers.isVisibleAt({ type: 'image', start: 2, end: 4 }, 1), false);
  assert.equal(mediaLayers.isVisibleAt({ type: 'image', start: 2, end: 4 }, 3), true);
  assert.equal(mediaLayers.isVisibleAt({ type: 'audio' }, 3), false);
});
