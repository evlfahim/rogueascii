import test from 'node:test';
import assert from 'node:assert/strict';
import { createEditor, validateMap, paint, paintLine, moveCursor, setTool, setStart, findStart, toASCII, fromASCII, editorToMap, EDITOR_TILES } from '../src/editor.js';

const sample = [
  '########',
  '#......#',
  '#..S...#',
  '#......#',
  '#......#',
  '#......#',
  '#......#',
  '########',
].join('\n') + '\n';

test('fromASCII parses and validates', () => {
  const m = fromASCII(sample);
  assert.equal(m.width, 8);
  assert.equal(m.height, 8);
  assert.equal(m.tiles[2][3], 'S');
});

test('fromASCII rejects ragged rows', () => {
  assert.throws(() => fromASCII('##\n#\n'), /width/);
});

test('validateMap catches bad tiles and bad dims', () => {
  assert.equal(validateMap({ width: 2, height: 2, tiles: [['#','.'],['.','?']] }).ok, false);
  assert.equal(validateMap({ width: 2, height: 2, tiles: [['#','.']] }).ok, false);
});

test('createEditor rejects invalid maps', () => {
  assert.throws(() => createEditor('#\n'), /invalid/);
});

test('paint changes tiles and marks dirty', () => {
  const e = createEditor(sample);
  const r = paint(e, 1, 1, 'wall');
  assert.equal(r.ok, true);
  assert.equal(e.tiles[1][1], '#');
  assert.equal(e.dirty, true);
});

test('paint refuses out-of-bounds and start marker', () => {
  const e = createEditor(sample);
  assert.equal(paint(e, -1, 0).ok, false);
  assert.equal(paint(e, 3, 2, 'wall').ok, false); // start marker
});

test('paintLine paints a Bresenham path', () => {
  const e = createEditor('########\n#......#\n#......#\n#......#\n#......#\n#......#\n#......#\n########\n');
  paintLine(e, 1, 1, 6, 1, 'wall');
  assert.equal(e.tiles[1][3], '#');
});

test('moveCursor clamps to bounds', () => {
  const e = createEditor(sample);
  moveCursor(e, -10, 0);
  assert.equal(e.cursor.x, 0);
  moveCursor(e, 0, 99);
  assert.equal(e.cursor.y, e.height - 1);
});

test('setTool validates', () => {
  const e = createEditor(sample);
  assert.throws(() => setTool(e, 'erase'));
  assert.equal(setTool(e, 'wall'), 'wall');
});

test('setStart moves start marker', () => {
  const e = createEditor(sample);
  setStart(e, 1, 1);
  assert.deepEqual(findStart(e), { x: 1, y: 1 });
  assert.equal(e.tiles[2][3], '.');
});

test('toASCII round-trips', () => {
  const e = createEditor(sample);
  const text = toASCII(e);
  const m = fromASCII(text);
  assert.deepEqual(m.tiles, e.tiles);
});

test('editorToMap strips start marker', () => {
  const e = createEditor(sample);
  const m = editorToMap(e);
  assert.equal(m.tiles[2][3], '.');
});
