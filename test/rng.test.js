import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashSeed } from '../src/rng.js';

test('same seed produces identical sequence', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('different seeds produce different sequences', () => {
  const a = createRng(1), b = createRng(2);
  const seqA = Array.from({length: 10}, () => a.next());
  const seqB = Array.from({length: 10}, () => b.next());
  assert.notDeepEqual(seqA, seqB);
});

test('string seeds are deterministic', () => {
  const a = createRng('dungeon-1'), b = createRng('dungeon-1');
  assert.equal(a.next(), b.next());
  assert.notEqual(hashSeed('dungeon-1'), hashSeed('dungeon-2'));
});

test('next() stays in [0,1)', () => {
  const r = createRng(7);
  for (let i = 0; i < 1000; i++) {
    const v = r.next();
    assert.ok(v >= 0 && v < 1);
  }
});

test('int() is inclusive and bounded', () => {
  const r = createRng(99);
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const v = r.int(1, 6);
    assert.ok(Number.isInteger(v) && v >= 1 && v <= 6);
    seen.add(v);
  }
  assert.equal(seen.size, 6);
});

test('range() respects bounds', () => {
  const r = createRng(5);
  for (let i = 0; i < 200; i++) {
    const v = r.range(2, 5);
    assert.ok(v >= 2 && v < 5);
  }
});

test('pick() returns elements from array', () => {
  const r = createRng(3);
  const arr = ['a','b','c'];
  for (let i = 0; i < 50; i++) assert.ok(arr.includes(r.pick(arr)));
  assert.throws(() => r.pick([]));
});

test('chance() respects probability', () => {
  const r = createRng(11);
  let hits = 0;
  for (let i = 0; i < 1000; i++) if (r.chance(0.5)) hits++;
  assert.ok(hits > 400 && hits < 600);
});

test('shuffle() is a permutation and deterministic', () => {
  const r1 = createRng(8), r2 = createRng(8);
  const arr = [1,2,3,4,5,6,7,8];
  const s1 = r1.shuffle(arr), s2 = r2.shuffle(arr);
  assert.deepEqual(s1, s2);
  assert.deepEqual([...s1].sort((a,b)=>a-b), arr);
  assert.deepEqual(arr, [1,2,3,4,5,6,7,8]); // input untouched
});

test('state can be saved and restored', () => {
  const r = createRng(123);
  r.next(); r.next();
  const s = r.getState();
  const v1 = r.next();
  r.setState(s);
  assert.equal(r.next(), v1);
});
