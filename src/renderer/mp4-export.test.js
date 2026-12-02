const test = require('node:test');
const assert = require('node:assert/strict');
const mp4Export = require('./mp4-export.js');

test('MP4 conversion explicitly selects H.264 and AAC with mobile-compatible pixel format', () => {
  const args = mp4Export.transcodeArguments();
  assert.ok(args.includes('libx264'));
  assert.ok(args.includes('aac'));
  assert.ok(args.includes('yuv420p'));
  assert.ok(args.includes('+faststart'));
  assert.equal(args.at(-1), 'output.mp4');
});

test('MP4 conversion accepts explicit input and output filenames', () => {
  assert.deepEqual(
    mp4Export.transcodeArguments('draft.webm', 'final.mp4').slice(0, 3),
    ['-i', 'draft.webm', '-map']
  );
  assert.equal(mp4Export.transcodeArguments('draft.webm', 'final.mp4').at(-1), 'final.mp4');
});

test('FFmpeg worker module imports resolve to absolute CDN URLs from a blob worker', () => {
  const worker = [
    'import { FFMessageType } from "./const.js";',
    'import("./core.js");'
  ].join('\n');

  assert.equal(
    mp4Export.rewriteWorkerModuleImports(worker),
    [
      'import { FFMessageType } from "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/const.js";',
      'import("https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/core.js");'
    ].join('\n')
  );
  assert.throws(() => mp4Export.rewriteWorkerModuleImports('self.onmessage = () => {};'), /worker FFmpeg/);
});
