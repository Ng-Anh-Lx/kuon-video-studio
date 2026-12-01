const test = require('node:test');
const assert = require('node:assert/strict');
const transitions = require('./transitions.js');

test('fade transitions use the selected easing at both scene edges', () => {
  const config = { type: 'fade', duration: 0.4, easing: 'linear' };
  assert.equal(transitions.evaluateTransition(config, 0, 3).alpha, 0);
  assert.ok(Math.abs(transitions.evaluateTransition(config, 0.2, 3).alpha - 0.5) < 1e-9);
  assert.ok(Math.abs(transitions.evaluateTransition(config, 2.8, 3).alpha - 0.5) < 1e-9);
  assert.equal(transitions.evaluateTransition(config, 3, 3).alpha, 0);
});

test('zoom, slide, blur and whip settle to a neutral frame between edges', () => {
  for (const type of ['zoom', 'slide', 'blur', 'whip']) {
    const state = transitions.evaluateTransition({ type, duration: 0.3 }, 1.5, 3, 720, 1280);
    assert.equal(state.scale, 1, `${type} scale`);
    assert.ok(Math.abs(state.translateX) < 1e-9, `${type} horizontal offset`);
    assert.ok(Math.abs(state.translateY) < 1e-9, `${type} vertical offset`);
    assert.equal(state.blur, 0, `${type} blur`);
  }
});

test('zoom reaches neutral scale at the end of its intro and begins its outro at neutral', () => {
  const config = { type: 'zoom', duration: 0.4, easing: 'linear', direction: 'in' };
  assert.ok(transitions.evaluateTransition(config, 0, 3).scale > 1);
  assert.equal(transitions.evaluateTransition(config, 0.4, 3).scale, 1);
  assert.equal(transitions.evaluateTransition(config, 2.6, 3).scale, 1);
  assert.ok(transitions.evaluateTransition(config, 3, 3).scale > 1);
});

test('glitch adds a brief horizontal displacement only at scene edges', () => {
  const config = { type: 'glitch', duration: 0.4, easing: 'linear', intensity: 1 };
  const edge = transitions.evaluateTransition(config, 0.1, 3, 720, 1280);
  const middle = transitions.evaluateTransition(config, 1.5, 3, 720, 1280);
  assert.notEqual(edge.translateX, 0);
  assert.equal(middle.translateX, 0);
});

test('transition settings are bounded and invalid direction is normalized', () => {
  assert.deepEqual(transitions.normalizeTransition({
    type: 'slide', duration: 20, direction: 'in', easing: 'invalid', intensity: 3
  }), {
    type: 'slide', duration: 1.5, direction: 'left', easing: 'ease-in-out', intensity: 1
  });
});
