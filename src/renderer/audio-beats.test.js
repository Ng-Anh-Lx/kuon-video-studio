const test = require('node:test');
const assert = require('node:assert/strict');
const audioBeats = require('./audio-beats.js');

test('beat analysis marks isolated transient peaks in local audio samples', () => {
  const sampleRate = 1000;
  const channel = new Float32Array(4000);
  for (const time of [0.8, 2.0, 3.2]) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 25; index++) channel[index] = 0.9;
  }
  const peaks = audioBeats.detectPeaks([channel], sampleRate);
  assert.ok(peaks.some((time) => Math.abs(time - 0.8) < 0.08));
  assert.ok(peaks.some((time) => Math.abs(time - 2.0) < 0.08));
  assert.ok(peaks.some((time) => Math.abs(time - 3.2) < 0.08));
});

test('scene durations snap to nearby markers while respecting the editable range', () => {
  const durations = audioBeats.snapDurationsToBeats(
    [{ duration: 3 }, { duration: 3 }, { duration: 3 }],
    [0, 2.8, 5.9, 8.7]
  );
  assert.deepEqual(durations, [2.8, 3.1, 3]);
});
