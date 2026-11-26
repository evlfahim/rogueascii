import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_PRESETS, DIFFICULTY_NAMES, getPreset, applyDifficulty, scaleEnemySpec } from '../src/difficulty.js';
import { createGame, step } from '../src/game.js';

test('presets exist with expected fields', () => {
  for (const name of DIFFICULTY_NAMES) {
    const p = DIFFICULTY_PRESETS[name];
    assert.ok(p.depth >= 1);
    assert.ok(p.enemyDensity > 0);
    assert.ok(p.enemyCount > 0);
    assert.ok(p.enemyScale > 0);
  }
  assert.deepEqual(DIFFICULTY_NAMES, ['novice', 'normal', 'hard', 'nightmare']);
});

test('getPreset rejects unknown names', () => {
  assert.throws(() => getPreset('impossible'), /unknown difficulty/);
});

test('applyDifficulty merges overrides', () => {
  const d = applyDifficulty({ difficulty: 'hard', depth: 4 });
  assert.equal(d.difficulty, 'hard');
  assert.equal(d.depth, 4);
  assert.ok(d.enemyCount > DIFFICULTY_PRESETS.hard.enemyCount);
});

test('scaleEnemySpec scales hp/attack/xp with floors', () => {
  const spec = { hp: 4, attack: 2, defense: 0, xp: 5 };
  const s = scaleEnemySpec(spec, 1.5);
  assert.equal(s.hp, 6);
  assert.equal(s.attack, 3);
  assert.equal(s.xp, 8);
  const tiny = scaleEnemySpec(spec, 0.1);
  assert.ok(tiny.hp >= 1 && tiny.attack >= 1 && tiny.xp >= 1);
});

test('createGame applies difficulty preset', () => {
  const g = createGame(42, { difficulty: 'nightmare' });
  assert.equal(g.difficulty, 'nightmare');
  assert.equal(g.depth, 3);
  assert.equal(g.enemies.length, DIFFICULTY_PRESETS.nightmare.enemyCount);
  const novice = createGame(42, { difficulty: 'novice' });
  assert.ok(novice.enemies.length < g.enemies.length);
});

test('difficulty scales enemy stats', () => {
  const g = createGame(7, { difficulty: 'hard' });
  const normal = createGame(7, { difficulty: 'normal' });
  const avg = arr => arr.reduce((a, e) => a + e.maxHp, 0) / arr.length;
  assert.ok(avg(g.enemies) > avg(normal.enemies));
});

test('game is deterministic per seed and difficulty', () => {
  const a = createGame(99, { difficulty: 'hard' });
  const b = createGame(99, { difficulty: 'hard' });
  assert.deepEqual(a.enemies.map(e => [e.kind, e.x, e.y]), b.enemies.map(e => [e.kind, e.x, e.y]));
});
