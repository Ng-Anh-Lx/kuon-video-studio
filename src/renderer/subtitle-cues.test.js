const test = require('node:test');
const assert = require('node:assert/strict');
const subtitles = require('./subtitle-cues.js');

test('subtitle cues are bounded, ordered, and discard empty text', () => {
  const cues = subtitles.normalizeList([
    { start: 4, end: 5, text: '  later  ' },
    { start: 2, end: 1, text: 'first' },
    { start: 1, end: 2, text: '  ' }
  ]);
  assert.deepEqual(cues.map(({ start, end, text }) => ({ start, end, text })), [
    { start: 2, end: 2.1, text: 'first' },
    { start: 4, end: 5, text: 'later' }
  ]);
});

test('active cue uses start-inclusive and end-exclusive timing', () => {
  const cues = [{ id: 'one', start: 2, end: 3, text: 'Hello' }];
  assert.equal(subtitles.activeCue(cues, 2).text, 'Hello');
  assert.equal(subtitles.activeCue(cues, 3), null);
});
