const assert = require('node:assert/strict');
const test = require('node:test');
const { coverCrop, normalizeCropSettings } = require('./media-crop.js');

test('normalizes missing and out-of-range crop values', () => {
  assert.deepEqual(normalizeCropSettings({}), { x: 50, y: 50, scale: 1 });
  assert.deepEqual(normalizeCropSettings({ mediaPositionX: null, mediaPositionY: '', mediaScale: null }), {
    x: 50, y: 50, scale: 1
  });
  assert.deepEqual(normalizeCropSettings({ mediaPositionX: -10, mediaPositionY: 120, mediaScale: 4 }), {
    x: 0, y: 100, scale: 3
  });
});

test('covers the frame and uses the selected focal point and zoom consistently', () => {
  assert.deepEqual(coverCrop(400, 200, 200, 200, { mediaPositionX: 50, mediaPositionY: 50, mediaScale: 1 }), {
    x: 100, y: 0, width: 200, height: 200
  });
  assert.deepEqual(coverCrop(400, 200, 200, 200, { mediaPositionX: 75, mediaPositionY: 50, mediaScale: 2 }), {
    x: 225, y: 50, width: 100, height: 100
  });
  assert.equal(coverCrop(0, 200, 200, 200, {}), null);
});
