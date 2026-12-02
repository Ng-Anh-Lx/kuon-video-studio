const test = require('node:test');
const assert = require('node:assert/strict');
const scheduler = require('./timeline-scheduler.js');

test('timeline scheduler computes absolute scene windows and scene lookup', () => {
  const scenes = [
    { id: 'a', duration: 3 },
    { id: 'b', duration: 4 },
    { id: 'c', duration: 2 }
  ];
  assert.equal(scheduler.totalDuration(scenes), 9);
  assert.equal(scheduler.sceneStart(scenes, 'b'), 3);
  assert.deepEqual(
    (({ index, start, localTime }) => ({ index, start, localTime }))(
      scheduler.sceneAt(scenes, 5)
    ),
    { index: 1, start: 3, localTime: 2 }
  );
  assert.equal(scheduler.sceneAt(scenes, 20).index, 2);
});

test('timeline scheduler maps layer start/end to absolute project time', () => {
  const scene = { duration: 5 };
  assert.deepEqual(
    scheduler.absoluteLayerWindow(scene, 10, { start: 1.5, end: 3 }),
    { start: 11.5, end: 13 }
  );
  assert.deepEqual(
    scheduler.absoluteLayerWindow(scene, 10, { start: 2, end: 0 }),
    { start: 12, end: 15 }
  );
});

test('timeline scheduler keeps scene source video on trim/speed timeline', () => {
  const scene = { trimStart: 2, trimEnd: 10, playbackSpeed: 2 };
  assert.equal(scheduler.sceneSourceTimeAt(scene, 0, 12), 2);
  assert.equal(scheduler.sceneSourceTimeAt(scene, 1.5, 12), 5);
  assert.equal(scheduler.sceneSourceTimeAt(scene, 5, 12), 4);
});

test('timeline clock derives elapsed time from one monotonic origin', () => {
  assert.equal(scheduler.elapsedAt(1000, 1750, 4), 4.75);
  assert.equal(scheduler.elapsedAt(1000, 500, 4), 4);
  assert.ok(Math.abs(scheduler.clockDriftMilliseconds(2, 2.035) - 35) < 1e-9);
});

test('frame deadline advances and counts missed timeline slots', () => {
  assert.deepEqual(
    scheduler.advanceFrameDeadline(1000, 1190, 100),
    { deadline: 1200, missed: 1 }
  );
  assert.equal(scheduler.scheduledFrameTime(1000, 2500, 3), 1.5);
  assert.equal(scheduler.scheduledFrameTime(1000, 5000, 3), 3);
});
