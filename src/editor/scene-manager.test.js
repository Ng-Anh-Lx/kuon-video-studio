const assert = require('node:assert/strict');
const test = require('node:test');
const { clone, moveBy, reorder } = require('./scene-manager.js');

const scenes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test('reorders scenes before a target or to the end without mutating input', () => {
  const before = reorder(scenes, 'c', 'a');
  const toEnd = reorder(scenes, 'a', null);

  assert.deepEqual(before.map((scene) => scene.id), ['c', 'a', 'b']);
  assert.deepEqual(toEnd.map((scene) => scene.id), ['b', 'c', 'a']);
  assert.deepEqual(scenes.map((scene) => scene.id), ['a', 'b', 'c']);
});

test('returns null for invalid and no-op reorder requests', () => {
  assert.equal(reorder(scenes, 'missing', 'a'), null);
  assert.equal(reorder(scenes, 'a', 'missing'), null);
  assert.equal(reorder(scenes, 'a', 'b'), null);
  assert.equal(reorder(scenes, 'c', null), null);
});

test('moves a scene one position and rejects boundary moves', () => {
  assert.deepEqual(moveBy(scenes, 'b', -1).map((scene) => scene.id), ['b', 'a', 'c']);
  assert.deepEqual(moveBy(scenes, 'b', 1).map((scene) => scene.id), ['a', 'c', 'b']);
  assert.equal(moveBy(scenes, 'a', -1), null);
  assert.equal(moveBy(scenes, 'c', 1), null);
});

test('clones scene data with a new identity and fresh local-media state', () => {
  const source = { id: 'a', title: 'Scene', localMediaSaved: true, localMediaKey: 'blob-key', mediaPath: 'cloud/path' };
  const duplicate = clone(source, 'copy');

  assert.deepEqual(duplicate, { ...source, id: 'copy', localMediaSaved: false, localMediaKey: '' });
  assert.notEqual(duplicate, source);
  assert.equal(clone(source, ''), null);
});

test('clones transition settings independently', () => {
  const source = { id: 'a', transition: { type: 'zoom', duration: 0.5 } };
  const duplicate = clone(source, 'copy');

  assert.deepEqual(duplicate.transition, source.transition);
  assert.notEqual(duplicate.transition, source.transition);
  duplicate.transition.duration = 0.8;
  assert.equal(source.transition.duration, 0.5);
});
