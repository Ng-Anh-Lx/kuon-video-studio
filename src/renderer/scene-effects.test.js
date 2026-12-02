const test = require('node:test');
const assert = require('node:assert/strict');
const effects = require('./scene-effects.js');

test('keyframes interpolate zoom, position offsets, and opacity across a scene', () => {
  const frames = {
    start: { zoom: 1, x: -20, y: 10, opacity: 0 },
    end: { zoom: 2, x: 20, y: -10, opacity: 1 }
  };
  assert.deepEqual(effects.interpolateKeyframes(frames, 2, 4), {
    zoom: 1.5, x: 0, y: 0, opacity: 0.5
  });
  assert.equal(effects.interpolateKeyframes(frames, 4, 4).zoom, 2);
});

test('image motion presets ease to their endpoint and leave video media unchanged', () => {
  assert.deepEqual(effects.imageMotionAt('pan-left', 0, 4), { x: 0, y: 0, zoom: 1 });
  assert.deepEqual(effects.imageMotionAt('pan-left', 4, 4), { x: 40, y: 0, zoom: 1 });
  assert.equal(effects.mediaTransform({
    mediaPositionX: 50, mediaPositionY: 50, mediaScale: 1, imageMotion: 'zoom-in'
  }, 4, 4, false).scale, 1);
});

test('media transforms combine keyframes and motion while bounding opacity', () => {
  const result = effects.mediaTransform({
    mediaPositionX: 80, mediaPositionY: 50, mediaScale: 2,
    keyframes: { start: { x: 10, zoom: 2, opacity: 0.5 }, end: { x: 10, zoom: 2, opacity: 0.5 } },
    imageMotion: 'pan-left'
  }, 4, 4, true);
  assert.deepEqual(result, { x: 100, y: 50, scale: 3, opacity: 0.5 });
});

test('maximum media scale accounts for image motion and keyframes', () => {
  assert.equal(effects.maximumMediaScale({
    mediaScale: 1,
    keyframes: { start: { zoom: 1 }, end: { zoom: 1 } },
    imageMotion: 'zoom-in'
  }, true), 1.25);
  assert.equal(effects.maximumMediaScale({
    mediaScale: 1,
    keyframes: { start: { zoom: 2 }, end: { zoom: 1 } },
    imageMotion: 'zoom-in'
  }, false), 2);
});

test('filter configuration is whitelisted and bounds brightness', () => {
  assert.equal(effects.canvasFilter('monochrome', 1.2), 'brightness(1.2) grayscale(1)');
  assert.equal(effects.canvasFilter('unexpected', 9), 'brightness(1.5)');
});
