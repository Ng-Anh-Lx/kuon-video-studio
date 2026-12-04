const assert = require('node:assert/strict');
const test = require('node:test');
const {
  coverScale, preparedImageDimensions, estimateRenderFps, findLowResolutionScenes, isBelowTargetFps,
  estimateOutputBytes, estimateAverageBitrate, isHighExportLoad,
  shouldWarnAboutOutputMemory, safeIntermediateLimitMiB, wouldExceedByteLimit,
  findUnavailableMediaScenes
} = require('./export-quality.js');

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

test('prepares images to output size with a lower edge cap on low-memory devices', () => {
  assert.deepEqual(preparedImageDimensions(4000, 2000, 1920, 1080, 4), { width: 1280, height: 640 });
  assert.deepEqual(preparedImageDimensions(4000, 2000, 1920, 1080, 8), { width: 1920, height: 960 });
  assert.deepEqual(preparedImageDimensions(800, 600, 1920, 1080, 16), { width: 800, height: 600 });
});

test('estimates rendered frame rate and detects a sustained shortfall', () => {
  assert.equal(estimateRenderFps(59, 1000), 59);
  assert.equal(estimateRenderFps(0, 1000), 0);
  assert.equal(isBelowTargetFps(47, 60), true);
  assert.equal(isBelowTargetFps(48, 60), false);
});

test('estimates output size and average bitrate without accepting invalid inputs', () => {
  assert.equal(estimateOutputBytes(12_000_000, 96), 144_000_000);
  assert.equal(estimateOutputBytes(0, 96), 0);
  assert.equal(estimateAverageBitrate(144_000_000, 96), 12_000_000);
  assert.equal(estimateAverageBitrate(144_000_000, 0), 0);
});

test('warns for demanding configurations and large in-memory exports', () => {
  assert.equal(isHighExportLoad(1080, 1920, 60, 12_000_000), true);
  assert.equal(isHighExportLoad(1280, 720, 30, 5_000_000), false);
  assert.equal(shouldWarnAboutOutputMemory(144_000_000), true);
  assert.equal(shouldWarnAboutOutputMemory(50_000_000), false);
});

test('sets WebM intermediate limits from available device memory', () => {
  assert.equal(safeIntermediateLimitMiB(1), 128);
  assert.equal(safeIntermediateLimitMiB(4), 200);
  assert.equal(safeIntermediateLimitMiB(8), 300);
  assert.equal(safeIntermediateLimitMiB(16), 400);
  assert.equal(safeIntermediateLimitMiB(0), 256);
});

test('rejects a recording chunk that would exceed the in-memory byte limit', () => {
  assert.equal(wouldExceedByteLimit(90, 10, 100), false);
  assert.equal(wouldExceedByteLimit(90, 11, 100), true);
  assert.throws(() => wouldExceedByteLimit(0, 1, 0), RangeError);
});

test('finds selected media that is missing or unavailable before export', () => {
  const scenes = [
    { id: 'ready', fileName: 'ready.png' },
    { id: 'missing', fileName: 'missing.mp4', mediaMissing: true },
    { id: 'unloaded', fileName: 'unloaded.png' },
    { id: 'empty', fileName: '' }
  ];

  const unavailable = findUnavailableMediaScenes(scenes, new Set(['ready', 'missing']));

  assert.deepEqual(unavailable.map(({ index }) => index), [1, 2]);
});
