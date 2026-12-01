const test = require('node:test');
const assert = require('node:assert/strict');
const transitions = require('./transitions.js');

test('normalizes unknown transitions to the compatibility default', () => {
  assert.equal(transitions.normalizeTransition('slide'), 'slide');
  assert.equal(transitions.normalizeTransition('unknown'), 'fade');
});

test('transition states reach their intended final frame', () => {
  assert.deepEqual(transitions.frameState('cross-dissolve', 0.5, 800), {
    type: 'cross-dissolve', progress: 1, opacity: 1, scale: 1, translateX: 0, glitchIntensity: 0
  });
  assert.equal(transitions.frameState('zoom', 0, 800).scale, 1.15);
  assert.equal(transitions.frameState('slide', 0, 800).translateX, 800);
  assert.equal(transitions.frameState('glitch', 0.5, 800).glitchIntensity, 0);
});

test('scene fades respect the next scene transition', () => {
  assert.equal(transitions.sceneOpacity(0.5, 3, 'slide', false, 'fade'), 1);
  assert.ok(Math.abs(transitions.sceneOpacity(2.9, 3, 'fade', false, 'cut') - 0.285714285714286) < 1e-12);
});
