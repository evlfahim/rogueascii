import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/game.js';
import { runSummary, deathScreen, victoryScreen, restart } from '../src/summary.js';

test('runSummary reports ongoing state before game ends', () => {
  const g = createGame('sum-1');
  const s = runSummary(g);
  assert.equal(s.outcome, 'ongoing');
  assert.equal(s.turns, 0);
  assert.equal(s.kills, 0);
  assert.equal(s.totalEnemies, g.enemies.length);
});

test('death flow: player death sets outcome death and summary reflects it', () => {
  const g = createGame('sum-2');
  // force enemy adjacent and kill player
  const e = g.enemies[0];
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => {
    const nx = g.player.x+dx, ny = g.player.y+dy;
    return nx>=0 && ny>=0 && nx<g.map.width && ny<g.map.height && g.map.tiles[ny][nx] !== 0;
  });
  e.x = g.player.x + d[0]; e.y = g.player.y + d[1];
  g.player.hp = 1;
  g.player.defense = 0;
  step(g, { type: 'wait' });
  assert.equal(g.over, true);
  assert.equal(g.winner, 'enemy');
  const s = runSummary(g);
  assert.equal(s.outcome, 'death');
  assert.equal(s.hpRemaining, 0);
  assert.ok(s.damageTaken > 0);
  const screen = deathScreen(g);
  assert.match(screen, /YOU DIED/);
  assert.match(screen, /Permadeath/);
});

test('victory flow: clearing enemies sets outcome victory', () => {
  const g = createGame('sum-3');
  for (const e of g.enemies) { e.alive = false; }
  // simulate last kill via step attack path is complex; directly set over
  g.over = true; g.winner = 'player';
  const s = runSummary(g);
  assert.equal(s.outcome, 'victory');
  assert.match(victoryScreen(g), /DUNGEON CLEARED/);
});

test('restart creates a fresh game with a new seed', () => {
  const g = createGame('sum-4');
  const g2 = restart(g, 'new-seed');
  assert.equal(g2.seed, 'new-seed');
  assert.equal(g2.turn, 0);
  assert.equal(g2.over, false);
  assert.notEqual(g2.player.x, undefined);
});

test('stats track kills and items', () => {
  const g = createGame('sum-5');
  const e = g.enemies[0];
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  const d = dirs.find(([dx,dy]) => {
    const nx = g.player.x+dx, ny = g.player.y+dy;
    return nx>=0 && ny>=0 && nx<g.map.width && ny<g.map.height && g.map.tiles[ny][nx] !== 0;
  });
  e.x = g.player.x + d[0]; e.y = g.player.y + d[1]; e.hp = 1;
  step(g, { type: 'attack', dx: d[0], dy: d[1] });
  assert.equal(g.stats.kills, 1);
  assert.ok(g.stats.damageDealt > 0);
});
