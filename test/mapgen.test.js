import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, isFloor, reachableFloorCount, countFloor, TILE } from '../src/mapgen.js';

test('deterministic: same seed gives identical map', () => {
  const a = generateMap('seed-1', { width: 48, height: 32, roomCount: 8 });
  const b = generateMap('seed-1', { width: 48, height: 32, roomCount: 8 });
  assert.deepEqual(a.tiles, b.tiles);
  assert.deepEqual(a.rooms, b.rooms);
});

test('different seeds give different maps', () => {
  const a = generateMap('a', { width: 48, height: 32, roomCount: 8 });
  const b = generateMap('b', { width: 48, height: 32, roomCount: 8 });
  assert.notDeepEqual(a.tiles, b.tiles);
});

test('map has correct dimensions and border walls', () => {
  const m = generateMap(42, { width: 40, height: 30, roomCount: 6 });
  assert.equal(m.tiles.length, 30);
  assert.equal(m.tiles[0].length, 40);
  for (let x = 0; x < 40; x++) {
    assert.equal(m.tiles[0][x], TILE.WALL);
    assert.equal(m.tiles[29][x], TILE.WALL);
  }
  for (let y = 0; y < 30; y++) {
    assert.equal(m.tiles[y][0], TILE.WALL);
    assert.equal(m.tiles[y][39], TILE.WALL);
  }
});

test('all rooms are placed and floor exists', () => {
  const m = generateMap(7, { width: 64, height: 40, roomCount: 10 });
  assert.ok(m.rooms.length >= 2);
  assert.ok(countFloor(m) > 0);
});

test('dungeon is fully connected (single floor region)', () => {
  for (const seed of ['s1', 's2', 's3', 123, 999]) {
    const m = generateMap(seed, { width: 56, height: 36, roomCount: 9 });
    const total = countFloor(m);
    const first = m.rooms[0];
    const reachable = reachableFloorCount(m, first.cx, first.cy);
    assert.equal(reachable, total, `seed ${seed}: not all floor reachable`);
  }
});

test('isFloor bounds-checks', () => {
  const m = generateMap(1, { width: 32, height: 32, roomCount: 4 });
  assert.equal(isFloor(m, -1, 0), false);
  assert.equal(isFloor(m, 0, -1), false);
  assert.equal(isFloor(m, m.width, 0), false);
  assert.equal(isFloor(m, 0, m.height), false);
});

test('rejects invalid options', () => {
  assert.throws(() => generateMap(1, { width: 8 }));
  assert.throws(() => generateMap(1, { roomCount: 1 }));
});
