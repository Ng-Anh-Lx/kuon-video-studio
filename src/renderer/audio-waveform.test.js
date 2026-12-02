const test = require('node:test');
const assert = require('node:assert/strict');
const waveform = require('./audio-waveform.js');

test('builds channel-combined peak levels over evenly sized bars', () => {
  const peaks = waveform.buildPeaks([
    new Float32Array([0.1, -0.2, 0.3, 0.4]),
    new Float32Array([0.5, 0.1, -0.6, 0.2])
  ], 2);
  assert.equal(peaks[0], 0.5);
  assert.ok(Math.abs(peaks[1] - 0.6) < 1e-6);
});

test('handles empty samples and rejects a missing channel list', () => {
  assert.deepEqual(waveform.buildPeaks([new Float32Array()], 4), []);
  assert.throws(() => waveform.buildPeaks([], 4), /at least one audio channel/);
});
