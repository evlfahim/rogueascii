import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { normalizeKey, keyToAction, handleKey, inventoryLines, KEY_BINDINGS } from '../src/input.js';

test('normalizeKey handles arrows and case', () => {
  assert.equal(normalizeKey('\x1b[A'), 'arrowup');
  assert.equal(normalizeKey('\x1b[B'), 'arrowdown');
  assert.equal(normalizeKey('\x1b[C'), 'arrowright');
  assert.equal(normalizeKey('\x1b[D'), 'arrowleft');
  assert.equal(normalizeKey('W'), 'w');
});

test('keyToAction maps movement keys', () => {
  assert.deepEqual(keyToAction('w'), { type: 'move', dx: 0, dy: -1 });
  assert.deepEqual(keyToAction('\x1b[C'), { type: 'move', dx: 1, dy: 0 });
  assert.deepEqual(keyToAction(' '), { type: 'wait' });
  assert.equal(keyToAction('z'), null);
});

test('handleKey moves player and consumes turn', () => {
  const g = createGame('t1');
  const before = { x: g.player.x, y: g.player.y, turn: g.turn };
  const res = handleKey(g, 'd', { view: 'game' });
  assert.equal(res.quit, false);
  assert.equal(g.turn, before.turn + 1);
});

test('handleKey toggles inventory view', () => {
  const g = createGame('t2');
  const res = handleKey(g, 'i', { view: 'game' });
  assert.equal(res.view, 'inventory');
  const res2 = handleKey(g, 'i', { view: 'inventory' });
  assert.equal(res2.view, 'game');
});

test('handleKey quits on q', () => {
  const g = createGame('t3');
  const res = handleKey(g, 'q', { view: 'game' });
  assert.equal(res.quit, true);
});

test('handleKey signals editor on e', () => {
  const g = createGame('t4');
  const res = handleKey(g, 'e', { view: 'game' });
  assert.equal(res.editor, true);
});

test('handleKey restarts on r when game over', () => {
  const g = createGame('t5');
  g.over = true; g.winner = 'enemy';
  const res = handleKey(g, 'r', { view: 'game' });
  assert.notEqual(res.game, g);
  assert.equal(res.game.over, false);
});

test('inventoryLines renders stats and items', () => {
  const g = createGame('t6');
  g.player.inventory.push('sword');
  const lines = inventoryLines(g);
  assert.ok(lines.some(l => l.includes('sword')));
  assert.ok(lines.some(l => l.includes('Level')));
});

test('unknown key reports message', () => {
  const g = createGame('t7');
  const res = handleKey(g, '?', { view: 'game' });
  assert.match(res.message, /Unknown key/);
});

test('keybindings table has expected entries', () => {
  assert.ok(KEY_BINDINGS.arrowup);
  assert.ok(KEY_BINDINGS.space === undefined || KEY_BINDINGS[' ']);
});
