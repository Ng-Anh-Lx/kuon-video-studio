const test = require('node:test');
const assert = require('node:assert/strict');
const audioMixer = require('./audio-mixer.js');

test('audio settings clamp gains and keep a valid trim range', () => {
  assert.deepEqual(audioMixer.normalizeAudioSettings({
    musicGain: 4, masterGain: -1, musicStart: 8, musicEnd: 2, musicDuration: 10
  }), {
    musicGain: 2, loudnessGain: 1, masterGain: 0, fadeIn: 0, fadeOut: 0, ducking: 0,
    duckingMode: 'rms',
    musicStart: 8, musicEnd: 10, musicDuration: 10, volumeKeyframes: []
  });
});

test('audio settings preserve only supported ducking modes', () => {
  assert.equal(audioMixer.normalizeAudioSettings({ duckingMode: 'voice-band' }).duckingMode, 'voice-band');
  assert.equal(audioMixer.normalizeAudioSettings({ duckingMode: 'invalid' }).duckingMode, 'rms');
});

test('music envelope applies fades and optional ducking', () => {
  const settings = { musicGain: 0.8, masterGain: 1, fadeIn: 2, fadeOut: 2 };
  assert.equal(audioMixer.musicEnvelope(settings, 0, 10), 0);
  assert.equal(audioMixer.musicEnvelope(settings, 1, 10), 0.4);
  assert.equal(audioMixer.musicEnvelope(settings, 5, 10), 0.8);
  assert.equal(audioMixer.musicEnvelope(settings, 9, 10, 0.5), 0.2);
  assert.equal(audioMixer.musicEnvelope(settings, 10, 10), 0);
});

test('normalized music gain is included in the playback envelope', () => {
  const settings = { musicGain: 0.8, loudnessGain: 0.5, masterGain: 1 };
  assert.equal(audioMixer.musicEnvelope(settings, 5, 10), 0.4);
});

test('music automation is normalized and interpolated across project time', () => {
  const settings = {
    musicGain: 1,
    volumeKeyframes: [{ time: 8, gain: 0.2 }, { time: 2, gain: 1 }]
  };
  assert.equal(audioMixer.musicEnvelope(settings, 2, 10), 1);
  assert.equal(audioMixer.musicEnvelope(settings, 5, 10), 0.6);
  assert.ok(Math.abs(audioMixer.musicEnvelope(settings, 8, 10) - 0.2) < 1e-10);
});

test('scene audio gain preserves the existing default and accepts mute', () => {
  assert.equal(audioMixer.normalizeSceneGain(undefined), 0.8);
  assert.equal(audioMixer.normalizeSceneGain(0), 0);
  assert.equal(audioMixer.normalizeSceneGain(3), 2);
});

test('peak and limiter helpers detect clipping and reduce gain without increasing output', () => {
  const result = audioMixer.peakAndClip([
    new Float32Array([0.25, -0.5, 1, -1]),
    new Float32Array([0.125, 0.75])
  ]);
  assert.equal(result.peak, 1);
  assert.equal(result.clipping, true);
  assert.equal(result.clippedSamples, 2);
  assert.equal(audioMixer.limiterGain(1.2, 0.98), 0.8166666666666667);
  assert.equal(audioMixer.limiterGain(2, 0.98), 0.49);
});
