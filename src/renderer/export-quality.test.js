const assert = require('node:assert/strict');
const test = require('node:test');
const { coverScale, estimateRenderFps, findLowResolutionScenes, isBelowTargetFps } = require('./export-quality.js');

test('detects sources that need upscaling after cover-cropping to the output ratio', () => {
  const scenes = [
    { title: 'Low portrait', fileName: 'low.png', mediaWidth: 720, mediaHeight: 1280 },
    { title: 'High landscape', fileName: 'high.png', mediaWidth: 3840, mediaHeight: 2160 },
    { title: 'Zoomed source', fileName: 'zoom.png', mediaWidth: 1080, mediaHeight: 1920, mediaScale: 1.5 },
    { title: 'Missing source', fileName: 'missing.png', mediaMissing: true, mediaWidth: 10, mediaHeight: 10 },
    { title: 'Unknown size', fileName: 'unknown.png' }
  ];

  const lowResolution = findLowResolutionScenes(scenes, 1080, 1920);

  assert.equal(lowResolution.length, 2);
  assert.equal(lowResolution[0].scene.title, 'Low portrait');
  assert.equal(lowResolution[1].scene.title, 'Zoomed source');
  assert.equal(coverScale(720, 1280, 1080, 1920), 1.5);
  assert.equal(coverScale(3840, 2160, 1080, 1920), 8 / 9);
});

test('estimates rendered frame rate and detects a sustained shortfall', () => {
  assert.equal(estimateRenderFps(59, 1000), 59);
  assert.equal(estimateRenderFps(0, 1000), 0);
  assert.equal(isBelowTargetFps(47, 60), true);
  assert.equal(isBelowTargetFps(48, 60), false);
});
