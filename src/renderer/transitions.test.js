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

test('cross-dissolve draws the outgoing frame beneath the incoming frame opacity', () => {
  const outgoing = {};
  const incoming = {};
  const draws = [];
  const context = {
    globalAlpha: 1,
    save() {
      this.savedAlpha = this.globalAlpha;
    },
    restore() {
      this.globalAlpha = this.savedAlpha;
    },
    clearRect() {},
    fillRect() {},
    drawImage(image) {
      draws.push({ image, alpha: this.globalAlpha });
    }
  };

  transitions.drawCrossDissolve(context, outgoing, incoming, 100, 100, 0.25);

  assert.deepEqual(draws, [
    { image: outgoing, alpha: 1 },
    { image: incoming, alpha: 0.25 }
  ]);
  assert.equal(context.globalAlpha, 1);
});

test('cross-dissolve intensity adjusts blend pacing without changing its endpoints', () => {
  const config = { type: 'cross-dissolve', duration: 0.5, easing: 'linear', intensity: 0.5 };
  assert.equal(transitions.evaluateTransition(config, 0, 3).alpha, 0);
  assert.ok(Math.abs(transitions.evaluateTransition(config, 0.25, 3).alpha - Math.pow(0.5, 1.5)) < 1e-9);
  assert.equal(transitions.evaluateTransition(config, 0.5, 3).alpha, 1);
  assert.equal(transitions.evaluateTransition(config, 2.8, 3).alpha, 1);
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

test('settings are bounded and invalid direction is normalized', () => {
  assert.deepEqual(transitions.normalizeTransition({
    type: 'slide', duration: 20, direction: 'in', easing: 'invalid', intensity: 3
  }), {
    type: 'slide', duration: 1.5, direction: 'left', easing: 'ease-in-out', intensity: 1
  });
});

test('legacy transition types normalize to configurable settings', () => {
  assert.equal(transitions.normalizeTransition('slide').type, 'slide');
  assert.equal(transitions.normalizeTransition('slide').duration, 0.5);
  assert.equal(transitions.normalizeTransition('cut').type, 'cut');
  assert.equal(transitions.evaluateTransition('cross-dissolve', 0, 3).alpha, 0);
  assert.equal(transitions.normalizeTransition('unknown').type, 'fade');
});

test('legacy transition opacity preserves non-fade transitions', () => {
  assert.equal(transitions.sceneOpacity(0.5, 3, 'slide', false, 'fade'), 1);
  assert.ok(Math.abs(transitions.sceneOpacity(2.9, 3, 'fade', false, 'cut') - 0.285714285714286) < 1e-12);
});
