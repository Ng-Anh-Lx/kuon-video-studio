const test = require('node:test');
const assert = require('node:assert/strict');
const audioTrack = require('./audio-track.js');

test('track gain combines fades with sorted volume keyframes', () => {
  const track = {
    volume: 0.8,
    fadeIn: 2,
    fadeOut: 2,
    volumeKeyframes: [{ time: 10, gain: 0.5 }, { time: 0, gain: 1 }]
  };
  assert.equal(audioTrack.gainAt(track, 0, 10), 0);
  assert.ok(Math.abs(audioTrack.gainAt(track, 1, 10) - 0.38) < 1e-10);
  assert.ok(Math.abs(audioTrack.gainAt(track, 5, 10) - 0.6) < 1e-10);
  assert.ok(Math.abs(audioTrack.gainAt(track, 9, 10) - 0.22) < 1e-10);
  assert.equal(audioTrack.gainAt(track, 10, 10), 0);
});

test('track automation clamps duration, volume and keyframe count', () => {
  const normalized = audioTrack.normalizeTrack({
    fadeIn: 40,
    fadeOut: -1,
    volumeKeyframes: Array.from({ length: 20 }, (_, time) => ({ time, gain: 5 }))
  }, 8);
  assert.equal(normalized.fadeIn, 8);
  assert.equal(normalized.fadeOut, 0);
  assert.equal(normalized.volumeKeyframes.length, 9);
  assert.equal(normalized.volumeKeyframes[0].gain, 2);
  assert.equal(normalized.volumeKeyframes.at(-1).time, 8);
});

test('RMS ducking scales smoothly and ignores silence', () => {
  assert.equal(audioTrack.rmsDuckFactor(0, 0.7), 1);
  assert.ok(Math.abs(audioTrack.rmsDuckFactor(0.12, 0.7) - 0.3) < 1e-10);
  assert.ok(Math.abs(audioTrack.rmsDuckFactor(0.2, 0.7) - 0.3) < 1e-10);
});

test('speech-band ducking ignores bass and frequencies above the configured band', () => {
  const bins = new Float32Array(512).fill(-Infinity);
  bins[2] = -1;
  bins[20] = -20;
  bins[100] = -1;
  assert.ok(Math.abs(audioTrack.spectralBandRms(bins, 48_000, 1024, 250, 4000) - 0.1) < 1e-8);
  assert.equal(audioTrack.spectralBandRms(bins, 48_000, 1024, 5000, 4000), 0);
});

test('EBU R128 analysis returns silence safely and caps normalization at true peak', () => {
  const silence = audioTrack.measureEbuR128([new Float32Array(24_000)], 48_000);
  assert.equal(silence.integratedLufs, null);
  const measurement = { integratedLufs: -30, truePeakDbtp: -3 };
  const gain = audioTrack.normalizationGain(measurement, -23, -1);
  assert.ok(Math.abs(gain - Math.pow(10, 2 / 20)) < 1e-8);
  const limitedGain = audioTrack.normalizationGain({ integratedLufs: -30, truePeakDbtp: -0.5 });
  assert.ok(Math.abs(limitedGain - Math.pow(10, -0.5 / 20)) < 1e-8);
});

test('EBU R128 measurement reports integrated loudness for non-silent audio', () => {
  const sampleRate = 48_000;
  const samples = Float32Array.from({ length: sampleRate }, (_, index) =>
    0.2 * Math.sin(2 * Math.PI * 440 * index / sampleRate));
  const measurement = audioTrack.measureEbuR128([samples, samples], sampleRate);
  assert.ok(Number.isFinite(measurement.integratedLufs));
  assert.ok(measurement.integratedLufs < 0);
  assert.ok(measurement.truePeakDbtp < 0);
  assert.ok(measurement.blockCount > 0);
});
