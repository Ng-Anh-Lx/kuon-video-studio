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

test('keyframes interpolate through sorted intermediate points and migrate legacy endpoints', () => {
  const frames = effects.normalizeKeyframes({
    points: [
      { id: 'end', position: 1, zoom: 1, x: 20, y: 0, opacity: 1 },
      { id: 'middle', position: 0.5, zoom: 2, x: 0, y: 10, opacity: 0.5 },
      { id: 'start', position: 0, zoom: 1, x: -20, y: 0, opacity: 1 }
    ]
  });
  assert.equal(frames.tracks.zoom.length, 3);
  assert.deepEqual(effects.interpolateKeyframes(frames, 1.5, 4), {
    zoom: 1.75, x: -5, y: 7.5, opacity: 0.625
  });
  assert.deepEqual(effects.normalizeKeyframes({
    start: { zoom: 1.2 }, end: { zoom: 2 }
  }).tracks.zoom.map((frame) => [frame.position, frame.value]), [[0, 1.2], [1, 2]]);
  const partialFrames = {
    points: [
      { id: 'early', position: 0.25, zoom: 1 },
      { id: 'late', position: 0.75, zoom: 2 }
    ]
  };
  assert.equal(effects.interpolateKeyframes(partialFrames, 0, 4).zoom, 1);
  assert.equal(effects.interpolateKeyframes(partialFrames, 4, 4).zoom, 2);
});

test('keyframe property tracks can use independent point positions and values', () => {
  const keyframes = effects.normalizeKeyframes({
    tracks: {
      zoom: [
        { id: 'zoom-start', position: 0, value: 1 },
        { id: 'zoom-mid', position: 0.5, value: 2 },
        { id: 'zoom-end', position: 1, value: 1 }
      ],
      opacity: [
        { id: 'opacity-start', position: 0, value: 1 },
        { id: 'opacity-end', position: 1, value: 0 }
      ]
    }
  });
  assert.deepEqual(effects.interpolateKeyframes(keyframes, 1, 4), {
    zoom: 1.5, x: 0, y: 0, opacity: 0.75
  });
  assert.deepEqual(keyframes.tracks.zoom.map((frame) => frame.position), [0, 0.5, 1]);
  assert.deepEqual(keyframes.tracks.opacity.map((frame) => frame.position), [0, 1]);
});

test('keyframe normalization enforces a safe limit per property', () => {
  const points = Array.from({ length: 80 }, (_, index) => ({
    id: `frame-${index}`,
    position: index / 79,
    value: 1 + index / 79
  }));
  const tracks = effects.normalizeKeyframes({ tracks: { zoom: points } }).tracks;
  assert.equal(tracks.zoom.length, effects.MAX_KEYFRAMES_PER_PROPERTY);
  assert.equal(tracks.opacity.length, 2);
});

test('image motion presets ease to their endpoint and leave video media unchanged', () => {
  assert.deepEqual(effects.imageMotionAt('pan-left', 0, 4), { x: 0, y: 0, zoom: 1 });
  assert.deepEqual(effects.imageMotionAt('pan-left', 4, 4), { x: 40, y: 0, zoom: 1 });
  assert.equal(effects.mediaTransform({
    mediaPositionX: 50, mediaPositionY: 50, mediaScale: 1, imageMotion: 'zoom-in'
  }, 4, 4, false).scale, 1);
});

test('beat motion effects trigger from markers inside the current scene and decay', () => {
  const markers = [2, 2.5, 3];
  assert.deepEqual(effects.beatMotionEffectAt('camera-shake', 0.5, markers, 2, 2), {
    x: 0, y: 0.008, scale: 1, flash: 0
  });
  assert.ok(Math.abs(effects.beatMotionEffectAt('zoom-impact', 0.5, markers, 2, 2).scale - 1.14) < 1e-12);
  assert.equal(effects.beatMotionEffectAt('flash', 0.5, markers, 2, 2).flash, 0.55);
  assert.deepEqual(effects.beatMotionEffectAt('zoom-impact', 0.8, markers, 2, 2), {
    x: 0, y: 0, scale: 1, flash: 0
  });
  assert.deepEqual(effects.beatMotionEffectAt('flash', 0.65, markers, 2, 2), {
    x: 0, y: 0, scale: 1, flash: 0
  });
});

test('beat motion effects ignore markers outside the scene and normalize unknown effects', () => {
  assert.deepEqual(effects.beatMotionEffectAt('camera-shake', 0.2, [0.5, 5], 1, 2), {
    x: 0, y: 0, scale: 1, flash: 0
  });

  assert.equal(effects.normalizeBeatMotionEffect('unknown'), 'none');
  assert.deepEqual(effects.beatMotionEffectAt('unknown', 0.5, [1.5], 1, 2), {
    x: 0, y: 0, scale: 1, flash: 0
  });
});

test('impact-frame and motion-blur effects add short beat-synchronized intensity', () => {
  const impact = effects.beatMotionEffectAt('impact-frame', 0.02, [1], 1, 2);
  assert.ok(impact.scale > 1);
  assert.ok(impact.flash > 0);
  const blur = effects.beatMotionEffectAt('motion-blur', 0.02, [1], 1, 2);
  assert.ok(blur.blur > 0);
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
    keyframes: { points: [
      { id: 'start', position: 0, zoom: 1 },
      { id: 'middle', position: 0.5, zoom: 2.5 },
      { id: 'end', position: 1, zoom: 1 }
    ] },
    imageMotion: 'zoom-in'
  }, false), 2.5);
  assert.equal(effects.maximumMediaScale({
    mediaScale: 1,
    motionEffect: 'zoom-impact'
  }, false), 1.14);
});

test('filter configuration is whitelisted and bounds brightness', () => {
  assert.equal(effects.canvasFilter('monochrome', 1.2), 'brightness(1.2) grayscale(1)');
  assert.equal(effects.canvasFilter('unexpected', 9), 'brightness(1.5)');
  assert.deepEqual(effects.normalizeColorGrade({
    temperature: 100, tint: -100, exposure: 20, contrast: 200
  }), {
    temperature: 50, tint: -50, exposure: 50, contrast: 150,
    highlights: 100, shadows: 100
  });
  assert.match(effects.canvasFilter('none', 1, { exposure: 120 }), /contrast\(1\)/);
});
