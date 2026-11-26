import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, ENEMY_KINDS, ITEM_KINDS } from '../src/game.js';
import { isFloor } from '../src/mapgen.js';

test('createGame is deterministic for same seed', () => {
  const a = createGame('seed-1');
  const b = createGame('seed-1');
  assert.equal(a.player.x, b.player.x);
  assert.equal(a.player.y, b.player.y);
  assert.deepEqual(a.enemies.map(e => [e.kind, e.x, e.y]), b.enemies.map(e => [e.kind, e.x, e.y]));
  assert.deepEqual(a.items.map(i => [i.kind, i.x, i.y]), b.items.map(i => [i.kind, i.x, i.y]));
});

test('player starts on floor, enemies/items on floor and distinct', () => {
  const g = createGame('seed-2');
  assert.ok(isFloor(g.map, g.player.x, g.player.y));
  const spots = new Set([`${g.player.x},${g.player.y}`]);
  for (const e of g.enemies) {
    assert.ok(isFloor(g.map, e.x, e.y));
    assert.ok(!spots.has(`${e.x},${e.y}`));
    spots.add(`${e.x},${e.y}`);
  }
  for (const i of g.items) {
    assert.ok(isFloor(g.map, i.x, i.y));
    assert.ok(!spots.has(`${i.x},${i.y}`));
    spots.add(`${i.x},${i.y}`);
  }
});

test('move consumes turn and changes position', () => {
  const g = createGame('seed-3');
  const { x, y } = g.player;
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => isFloor(g.map, x+dx, y+dy) && !g.enemies.some(e=>e.alive&&e.x===x+dx&&e.y===y+dy));
  assert.ok(d, 'expected a floor neighbor');
  const t0 = g.turn;
  step(g, { type: 'move', dx: d[0], dy: d[1] });
  assert.equal(g.turn, t0 + 1);
  assert.equal(g.player.x, x + d[0]);
  assert.equal(g.player.y, y + d[1]);
});

test('attacking an adjacent enemy damages it and can kill', () => {
  const g = createGame('seed-4');
  const e = g.enemies[0];
  // place enemy adjacent to player
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => isFloor(g.map, g.player.x+dx, g.player.y+dy));
  e.x = g.player.x + d[0]; e.y = g.player.y + d[1];
  e.hp = 1;
  const xp0 = g.player.xp;
  step(g, { type: 'attack', dx: d[0], dy: d[1] });
  assert.equal(e.alive, false);
  assert.ok(g.player.xp > xp0 || g.player.level > 1);
});

test('picking up gold increases gold', () => {
  const g = createGame('seed-5');
  const gold = g.items.find(i => i.kind === 'gold');
  if (!gold) { g.items.push({ id: 999, kind: 'gold', x: g.player.x + 1, y: g.player.y, taken: false }); }
  const item = g.items.find(i => i.kind === 'gold' && !i.taken);
  // ensure item is on a floor tile adjacent to player
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => isFloor(g.map, g.player.x+dx, g.player.y+dy));
  item.x = g.player.x + d[0]; item.y = g.player.y + d[1];
  const gold0 = g.player.gold;
  step(g, { type: 'move', dx: d[0], dy: d[1] });
  assert.ok(g.player.gold > gold0);
});

test('player death triggers permadeath', () => {
  const g = createGame('seed-6');
  g.player.hp = 1;
  g.player.defense = 0;
  const e = g.enemies[0];
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => isFloor(g.map, g.player.x+dx, g.player.y+dy));
  e.x = g.player.x + d[0]; e.y = g.player.y + d[1];
  e.attack = 50;
  // step: player waits, enemy attacks
  step(g, { type: 'wait' });
  assert.equal(g.over, true);
  assert.equal(g.winner, 'enemy');
  assert.equal(g.player.alive, false);
});

test('clearing all enemies wins', () => {
  const g = createGame('seed-7');
  for (const e of g.enemies) { e.hp = 1; }
  // teleport all enemies adjacent-ish; simpler: kill via direct damage then step
  for (const e of g.enemies) { e.alive = false; }
  // simulate final kill via step: place one enemy adjacent
  const e = g.enemies[0];
  e.alive = true; e.hp = 1;
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => isFloor(g.map, g.player.x+dx, g.player.y+dy));
  e.x = g.player.x + d[0]; e.y = g.player.y + d[1];
  // other enemies already dead; this kill should win
  step(g, { type: 'attack', dx: d[0], dy: d[1] });
  assert.equal(g.over, true);
  assert.equal(g.winner, 'player');
});

test('unknown action throws', () => {
  const g = createGame('seed-8');
  assert.throws(() => step(g, { type: 'fly' }));
});

test('wait consumes a turn without moving', () => {
  const g = createGame('seed-9');
  const { x, y } = g.player;
  const t0 = g.turn;
  step(g, { type: 'wait' });
  assert.equal(g.turn, t0 + 1);
  assert.equal(g.player.x, x);
  assert.equal(g.player.y, y);
});
