import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/game.js';
import { createEditor, paint } from '../src/editor.js';
import { saveRun, loadRun, validateRun, saveEditorMap, loadEditorMap, validateEditorMap } from '../src/save.js';

test('run save/load round-trip preserves state', () => {
  const g = createGame(42, { enemyCount: 5, itemCount: 4 });
  for (let i = 0; i < 10; i++) step(g, { type: 'wait' });
  const json = saveRun(g);
  const g2 = loadRun(json);
  assert.equal(g2.seed, g.seed);
  assert.equal(g2.turn, g.turn);
  assert.equal(g2.player.hp, g.player.hp);
  assert.equal(g2.player.level, g.player.level);
  assert.equal(g2.player.x, g.player.x);
  assert.equal(g2.enemies.length, g.enemies.length);
  assert.equal(g2.items.length, g.items.length);
  assert.deepEqual(g2.map.tiles, g.map.tiles);
});

test('run save/load round-trip preserves rng state (deterministic continuation)', () => {
  const g = createGame(7, { enemyCount: 4, itemCount: 3 });
  step(g, { type: 'wait' });
  const g2 = loadRun(saveRun(g));
  step(g, { type: 'wait' });
  step(g2, { type: 'wait' });
  assert.equal(g2.turn, g.turn);
  assert.deepEqual(g2.log, g.log);
});

test('validateRun rejects malformed data', () => {
  assert.equal(validateRun(null).ok, false);
  assert.equal(validateRun({}).ok, false);
  assert.equal(validateRun({ type: 'run', version: 1 }).ok, false);
  const g = createGame(1, { enemyCount: 2, itemCount: 2 });
  const bad = JSON.parse(saveRun(g));
  bad.player.hp = 'lots';
  assert.equal(validateRun(bad).ok, false);
  const bad2 = JSON.parse(saveRun(g));
  bad2.enemies[0].alive = 'yes';
  assert.equal(validateRun(bad2).ok, false);
});

test('loadRun throws on invalid save', () => {
  assert.throws(() => loadRun('{"type":"run"}'));
});

test('editor map save/load round-trip', () => {
  const ed = createEditor({ width: 16, height: 16, tiles: Array.from({length:16},()=>Array(16).fill('#')) });
  paint(ed, 5, 5, 'floor');
  const json = saveEditorMap(ed);
  const ed2 = loadEditorMap(json);
  assert.equal(ed2.width, 16);
  assert.equal(ed2.tiles[5][5], '.');
});

test('validateEditorMap rejects bad maps', () => {
  assert.equal(validateEditorMap(null).ok, false);
  assert.equal(validateEditorMap({ type: 'editor-map', version: 1, map: { width: 4, height: 4, tiles: [] } }).ok, false);
});

test('loadEditorMap throws on invalid save', () => {
  assert.throws(() => loadEditorMap('{"type":"editor-map","version":1,"map":{"width":4,"height":4,"tiles":[]}}'));
});
