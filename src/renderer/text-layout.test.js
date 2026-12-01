const assert = require('node:assert/strict');
const test = require('node:test');
const { layoutSceneText, layoutText } = require('./text-layout.js');

function createMeasureContext() {
  return {
    font: '',
    measureText(text) {
      const fontSize = Number(this.font.match(/\d+(?:\.\d+)?px/)?.[0].replace('px', '')) || 10;
      return { width: Array.from(text).length * fontSize * .5 };
    }
  };
}

test('wraps explicit and measured lines within the same layout width', () => {
  const layout = layoutText(createMeasureContext(), 'red fox\nsun', {
    font: '10px sans-serif',
    fontSize: 10,
    x: 50,
    baselineY: 20,
    maxWidth: 25,
    lineHeight: 12,
    maxLines: 3
  });

  assert.deepEqual(layout.lines.map((line) => line.text), ['red', 'fox', 'sun']);
  assert.deepEqual(layout.lines.map((line) => line.y), [20, 32, 44]);
});

test('creates shared preview/export text metrics and caps line counts', () => {
  const layout = layoutSceneText(createMeasureContext(), {
    kicker: 'A LITTLE CELEBRATION',
    title: 'A very long title that needs to wrap across lines',
    caption: 'A longer caption should wrap to at most two lines.'
  }, 720, 1280);

  assert.ok(layout.title.lines.length <= 3);
  assert.ok(layout.caption.lines.length <= 2);
  assert.equal(layout.kicker.letterSpacing, layout.kicker.fontSize * .19);
  assert.equal(layout.title.lines[0].y, 1280 * .68);
});
