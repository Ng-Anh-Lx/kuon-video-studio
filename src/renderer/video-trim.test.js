const test = require('node:test');
const assert = require('node:assert/strict');
const videoTrim = require('./video-trim.js');

test('legacy scenes default to the full source video', () => {
  assert.deepEqual(videoTrim.normalize({}, 12), { start: 0, end: 12, duration: 12 });
});

test('trim updates keep a playable range inside the source duration', () => {
  const start = videoTrim.update({ trimStart: 1, trimEnd: 4 }, 'trimStart', 5, 8);
  assert.deepEqual(start, { start: 5, end: 5.1, duration: 8 });

  const end = videoTrim.update({ trimStart: 2, trimEnd: 4 }, 'trimEnd', 1, 8);
  assert.deepEqual(end, { start: 0.9, end: 1, duration: 8 });
});

test('trimmed playback loops at the selected out point', () => {
  const trim = videoTrim.normalize({ trimStart: 2, trimEnd: 4 }, 8);
  assert.equal(videoTrim.shouldLoop(3.99, trim), false);
  assert.equal(videoTrim.shouldLoop(4, trim), true);
});
