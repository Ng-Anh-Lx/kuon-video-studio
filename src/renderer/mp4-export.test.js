const test = require('node:test');
const assert = require('node:assert/strict');
const mp4Export = require('./mp4-export.js');

test('MP4 quality mode uses configurable CRF, preset, FPS, AAC, yuv420p and fast-start', () => {
  const args = mp4Export.transcodeArguments('input.webm', 'output.mp4', {
    mode: 'quality', crf: 19, preset: 'medium', fps: 60
  });
  assert.ok(args.includes('libx264'));
  assert.ok(args.includes('aac'));
  assert.ok(args.includes('yuv420p'));
  assert.deepEqual(args.slice(args.indexOf('-vf'), args.indexOf('-vf') + 2), [
    '-vf', 'scale=iw:ih:in_range=auto:out_range=tv,format=yuv420p'
  ]);
  assert.deepEqual(args.slice(args.indexOf('-color_range'), args.indexOf('-color_range') + 2), [
    '-color_range', 'tv'
  ]);
  assert.ok(args.includes('+faststart'));
  assert.ok(args.includes('19'));
  assert.ok(args.includes('medium'));
  assert.ok(args.includes('60'));
  assert.ok(args.includes('-crf'));
  assert.ok(!args.includes('-b:v'));
  assert.equal(args.at(-1), 'output.mp4');
});

test('MP4 conversion accepts explicit input and output filenames', () => {
  assert.deepEqual(
    mp4Export.transcodeArguments('draft.webm', 'final.mp4').slice(0, 3),
    ['-i', 'draft.webm', '-map']
  );
  assert.equal(mp4Export.transcodeArguments('draft.webm', 'final.mp4').at(-1), 'final.mp4');
});

test('MP4 bitrate mode passes target rate control settings without CRF', () => {
  const vbr = mp4Export.transcodeArguments('input.webm', 'output.mp4', {
    mode: 'bitrate', rateControl: 'vbr', bitrate: 8_000_000
  });

  test('MP4 transcode requires an audio stream only when export has audio', () => {
    const optionalAudio = mp4Export.transcodeArguments('input.webm', 'output.mp4', { requireAudio: false });
    assert.deepEqual(optionalAudio.slice(optionalAudio.indexOf('-map'), optionalAudio.indexOf('-map') + 4), [
      '-map', '0:v:0', '-map', '0:a?'
    ]);
    const requiredAudio = mp4Export.transcodeArguments('input.webm', 'output.mp4', { requireAudio: true });
    assert.deepEqual(requiredAudio.slice(requiredAudio.indexOf('-map'), requiredAudio.indexOf('-map') + 4), [
      '-map', '0:v:0', '-map', '0:a:0'
    ]);
  });
  assert.deepEqual(vbr.slice(vbr.indexOf('-b:v'), vbr.indexOf('-c:a')), [
    '-b:v', '8000000', '-maxrate', '12000000', '-bufsize', '16000000'
  ]);
  assert.ok(!vbr.includes('-crf'));

  const cbr = mp4Export.transcodeArguments('input.webm', 'output.mp4', {
    mode: 'bitrate', rateControl: 'cbr', bitrate: 5_000_000
  });
  assert.deepEqual(cbr.slice(cbr.indexOf('-b:v'), cbr.indexOf('-c:a')), [
    '-b:v', '5000000',
    '-minrate', '5000000',
    '-maxrate', '5000000',
    '-bufsize', '5000000',
    '-x264-params', 'nal-hrd=cbr:force-cfr=1'
  ]);
});

test('rejects invalid MP4 settings instead of silently substituting encoder values', () => {
  assert.throws(() => mp4Export.transcodeArguments('input.webm', 'output.mp4', { crf: 40 }), /CRF/);
  assert.throws(() => mp4Export.transcodeArguments('input.webm', 'output.mp4', { preset: 'unknown' }), /Preset/);
  assert.throws(() => mp4Export.transcodeArguments('input.webm', 'output.mp4', { fps: 0 }), /FPS/);
});

test('MP4 metadata requires AAC and valid audio duration when audio is requested', () => {
  const data = new Uint8Array([
    0, 0, 0, 8, 102, 116, 121, 112,
    0, 0, 0, 8, 109, 111, 111, 118,
    0, 0, 0, 8, 109, 100, 97, 116
  ]);
  const withAudio = mp4Export.parseMp4Metadata([
    'Duration: 00:00:03.00',
    'Stream #0:0: Video: h264 (avc1), yuv420p(tv), 1280x720, 30 fps',
    'Stream #0:1: Audio: aac (LC), 48000 Hz, stereo, fltp, 192 kb/s'
  ], data);
  assert.deepEqual(
    mp4Export.validateMp4Metadata(withAudio, {
      width: 1280, height: 720, fps: 30,
      requireAudio: true, expectedDuration: 3
    }),
    withAudio
  );
  assert.throws(() => mp4Export.validateMp4Metadata({
    ...withAudio,
    audioCodec: null
  }, { requireAudio: true, expectedDuration: 3 }), /không chứa luồng AAC/);

  assert.throws(() => mp4Export.validateMp4Metadata({
    ...withAudio,
    audioDuration: 5
  }, { requireAudio: true, expectedDuration: 3 }), /leachs|lệch/i);

  const synchronized = mp4Export.parseMp4Metadata([
    'Duration: 00:00:05.00',
    'Stream #0:0: Video: h264 (avc1), yuv420p(tv), 1280x720, 30 fps, 0.000000 start, 5.000000 duration',
    'Stream #0:1: Audio: aac (LC), 48000 Hz, stereo, fltp, 192 kb/s, 0.021333 start, 4.980000 duration'
  ], data);
  assert.equal(synchronized.videoStartTime, 0);
  assert.equal(synchronized.audioStartTime, 0.021333);
  assert.equal(
    mp4Export.validateMp4Metadata(synchronized, {
      width: 1280, height: 720, fps: 30,
      requireAudio: true, expectedDuration: 5
    }),
    synchronized
  );
  assert.throws(() => mp4Export.validateMp4Metadata({
    ...synchronized,
    audioStartTime: 1
  }, { requireAudio: true, expectedDuration: 5 }), /start time/);
});

test('MP4 metadata probe checks codec, pixel format, dimensions, frame rate and fast-start atom order', () => {
  const data = new Uint8Array([
    0, 0, 0, 8, 102, 116, 121, 112,
    0, 0, 0, 8, 109, 111, 111, 118,
    0, 0, 0, 8, 109, 100, 97, 116
  ]);
  const metadata = mp4Export.parseMp4Metadata([
    'Duration: 00:00:03.00, start: 0.000000, bitrate: 800 kb/s',
    'Stream #0:0: Video: h264 (avc1), yuv420p(tv), 1280x720, 800 kb/s, 30 fps'
  ], data);
  assert.deepEqual(
    mp4Export.validateMp4Metadata(metadata, { width: 1280, height: 720, fps: 30 }),
    {
      videoCodec: 'h264',
      audioCodec: null,
      sampleRate: null,
      channels: null,
      audioDuration: 3,
      videoStartTime: null,
      videoDuration: null,
      audioStartTime: null,
      audioStreamDuration: null,
      pixelFormat: 'yuv420p',
      width: 1280,
      height: 720,
      fps: 30,
      duration: 3,
      videoBitrate: 800_000,
      fastStart: true
    }
  );
  assert.throws(
    () => mp4Export.validateMp4Metadata({ ...metadata, pixelFormat: 'yuv422p' }),
    /pixel format yuv422p thay vì yuv420p/
  );
  assert.throws(() => mp4Export.validateMp4Metadata(metadata, { fps: 60 }), /FPS MP4 thực tế/);
  assert.equal(mp4Export.hasFastStart(new Uint8Array([
    0, 0, 0, 8, 102, 116, 121, 112,
    0, 0, 0, 8, 109, 100, 97, 116,
    0, 0, 0, 8, 109, 111, 111, 118
  ])), false);
});

test('MP4 full-stream integrity uses a null output probe and rejects decode corruption', () => {
  assert.deepEqual(
    mp4Export.integrityArguments('final.mp4').slice(0, 7),
    ['-v', 'error', '-i', 'final.mp4', '-map', '0:v:0', '-map']
  );
  assert.equal(mp4Export.validateIntegrityExit(0, []), true);
  assert.throws(
    () => mp4Export.validateIntegrityExit(0, ['corrupt decoded frame']),
    /bị lỗi|hỏng/
  );
  assert.throws(
    () => mp4Export.validateIntegrityExit(69, []),
    /thất bại trong kiểm tra toàn luồng/
  );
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
