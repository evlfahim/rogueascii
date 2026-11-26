import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/game.js';
import { renderFrame, renderHud, renderMap, renderMinimap, renderLog, viewport, color, COLORS } from '../src/render.js';

test('color wraps text with codes', () => {
  const s = color('hi', COLORS.fg.red);
  assert.ok(s.includes('hi'));
  assert.ok(s.includes(COLORS.reset));
});

test('viewport centers on player and clamps to map', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  const vp = viewport(g, 20, 10);
  assert.ok(vp.lines.length > 0);
  assert.ok(vp.vx >= 0 && vp.vy >= 0);
  assert.ok(vp.vx + vp.width <= g.map.width);
});

test('renderMap produces lines with player glyph', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  const s = renderMap(g, 30, 12);
  assert.ok(s.includes('@'));
});

test('renderHud shows hp, level, gold', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  const s = renderHud(g);
  assert.ok(s.includes('HP'));
  assert.ok(s.includes('Lv1'));
  assert.ok(s.includes('GOLD'));
});

test('renderMinimap renders a grid containing player', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  const s = renderMinimap(g, 30, 12);
  assert.ok(s.includes('@'));
});

test('renderLog returns last lines', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  step(g, { type: 'wait' });
  const s = renderLog(g, 3);
  assert.ok(typeof s === 'string');
});

test('renderFrame combines sections', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  const s = renderFrame(g, { width: 30, height: 12 });
  assert.ok(s.includes('ROGUEASCII'));
  assert.ok(s.includes('@'));
});

test('renderer is deterministic for same game state', () => {
  const g = createGame('render-test', { enemyCount: 3, itemCount: 2 });
  step(g, { type: 'wait' });
  assert.equal(renderFrame(g, { width: 30, height: 12 }), renderFrame(g, { width: 30, height: 12 }));
});
