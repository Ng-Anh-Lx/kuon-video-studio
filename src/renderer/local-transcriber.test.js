const test = require('node:test');
const assert = require('node:assert/strict');
const transcriber = require('./local-transcriber.js');

test('audio is downmixed and resampled to mono 16 kHz', () => {
  const left = Float32Array.from([1, 0, -1, 0]);
  const right = Float32Array.from([0, 1, 0, -1]);
  const result = transcriber.toMono16k([left, right], 8000);
  assert.equal(result.length, 8);
  assert.ok(Math.abs(result[0] - 0.5) < 0.001);
  assert.ok(Math.abs(result[4] + 0.5) < 0.001);
});

test('transcription timestamps are normalized and empty text is discarded', () => {
  assert.deepEqual(
    transcriber.normalizeSegments({
      chunks: [
        { timestamp: [1, 2], text: ' Hello ' },
        { timestamp: [3, 5], text: '' },
        { timestamp: [4, null], text: 'world' }
      ]
    }, 6),
    [
      { start: 1, end: 2, text: 'Hello' },
      { start: 4, end: 6, text: 'world' }
    ]
  );
});
