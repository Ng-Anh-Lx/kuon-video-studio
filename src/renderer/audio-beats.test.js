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

test('silent audio returns a stable empty analysis result', () => {
  const analysis = audioBeats.analyze([new Float32Array(4000)], 1000);
  assert.equal(analysis.bpm, 0);
  assert.equal(analysis.tempoStable, false);
  assert.deepEqual(analysis.tempoAlternatives, []);
  assert.deepEqual(analysis.markers, []);
});

test('scene durations snap to nearby markers while respecting the editable range', () => {
  const durations = audioBeats.snapDurationsToBeats(
    [{ duration: 3 }, { duration: 3 }, { duration: 3 }],
    [0, 2.8, 5.9, 8.7]
  );
  assert.deepEqual(durations, [2.8, 3.1, 3]);
});

test('beat analysis estimates tempo, downbeat and a beat grid', () => {
  const sampleRate = 1000;
  const channel = new Float32Array(5000);
  for (let beat = 0; beat < 5; beat++) {
    const start = (250 + beat * 500);
    for (let index = start; index < start + 20; index++) channel[index] = 0.8;
  }
  const analysis = audioBeats.analyze([channel], sampleRate);
  assert.ok(analysis.bpm >= 118 && analysis.bpm <= 122);
  assert.ok(analysis.beatGrid.length >= 8);
  assert.ok(analysis.confidence > 0);
  assert.ok(analysis.downbeat >= 0);
});

test('beat grid begins at the active music after a long quiet intro', () => {
  const sampleRate = 1000;
  const channel = new Float32Array(30 * sampleRate);
  for (let time = 20; time < 30; time += 0.5) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 20; index++) channel[index] = 0.8;
  }
  const analysis = audioBeats.analyze([channel], sampleRate);
  assert.equal(analysis.tempoStable, true);
  assert.ok(analysis.bpm >= 118 && analysis.bpm <= 122);
  assert.ok(analysis.downbeat >= 19.9 && analysis.downbeat <= 20.1);
  assert.ok(analysis.beatGrid[0] >= 19.9 && analysis.beatGrid[0] <= 20.1);
});

test('tempo changes use onset markers instead of a misleading uniform beat grid', () => {
  const sampleRate = 1000;
  const channel = new Float32Array(20 * sampleRate);
  for (let time = 0; time < 10; time += 0.5) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 20; index++) channel[index] = 0.8;
  }
  for (let time = 10; time < 20; time += 0.6) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 20; index++) channel[index] = 0.8;
  }
  const analysis = audioBeats.analyze([channel], sampleRate);
  assert.equal(analysis.tempoStable, false);
  assert.deepEqual(analysis.tempoRange, [100, 120]);
  assert.deepEqual(analysis.beatGrid, []);
  assert.deepEqual(analysis.markers, analysis.onsetMarkers);
});

test('tempo analysis surfaces octave-related alternatives for regular and sparse pulses', () => {
  const sampleRate = 1000;
  const channel = new Float32Array(12 * sampleRate);
  for (let time = 0; time < 12; time += 0.5) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 20; index++) channel[index] = 0.8;
  }
  const analysis = audioBeats.analyze([channel], sampleRate);
  assert.equal(analysis.bpm, 120);
  assert.ok(analysis.tempoAlternatives.includes(60));

  const sparseHalfTimeChannel = new Float32Array(12 * sampleRate);
  for (let time = 0; time < 12; time += 1) {
    const start = Math.round(time * sampleRate);
    for (let index = start; index < start + 20; index++) sparseHalfTimeChannel[index] = 0.8;
  }
  const sparseAnalysis = audioBeats.analyze([sparseHalfTimeChannel], sampleRate);
  assert.equal(sparseAnalysis.bpm, 60);
  assert.ok(sparseAnalysis.tempoAlternatives.includes(120));
});
