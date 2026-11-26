import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CLI = path.resolve('src/cli.js');

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'rogueascii-cli-'));
}

function run(args, opts = {}) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', ...opts });
}

test('editor --map with missing file prints hint and exits 1', () => {
  const dir = tmpdir();
  const r = run(['editor', '--map', path.join(dir, 'nope.txt')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /could not read ASCII map file/);
  assert.match(r.stderr, /Hint: expected an ASCII map/);
});

test('editor --map with invalid content prints hint and exits 1', () => {
  const dir = tmpdir();
  const f = path.join(dir, 'bad.txt');
  fs.writeFileSync(f, '##\n#\n');
  const r = run(['editor', '--map', f]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /invalid ASCII map/);
  assert.match(r.stderr, /Hint: expected an ASCII map/);
});

test('editor --load with malformed JSON prints hint and exits 1', () => {
  const dir = tmpdir();
  const f = path.join(dir, 'bad.json');
  fs.writeFileSync(f, '{not json');
  const r = run(['editor', '--load', f]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not valid JSON/);
  assert.match(r.stderr, /Hint: expected a JSON editor-map save/);
});

test('editor --load with schema-invalid JSON prints hint and exits 1', () => {
  const dir = tmpdir();
  const f = path.join(dir, 'bad.json');
  fs.writeFileSync(f, JSON.stringify({ type: 'editor-map', version: 1, map: { width: 2, height: 2, tiles: [] } }));
  const r = run(['editor', '--load', f]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /invalid editor map save/);
  assert.match(r.stderr, /Hint: expected a JSON editor-map save/);
});

test('editor --load with missing file prints hint and exits 1', () => {
  const dir = tmpdir();
  const r = run(['editor', '--load', path.join(dir, 'missing.json')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /could not read editor map file/);
  assert.match(r.stderr, /Hint: expected a JSON editor-map save/);
});

test('play --load with malformed JSON prints friendly message', () => {
  const dir = tmpdir();
  const f = path.join(dir, 'bad.json');
  fs.writeFileSync(f, '{oops');
  const r = run(['play', '--load', f]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not valid JSON/);
});

test('editor Enter saves to --out and backs up existing file', () => {
  const dir = tmpdir();
  const out = path.join(dir, 'out.txt');
  fs.writeFileSync(out, '########\n#......#\n#......#\n#......#\n#......#\n#......#\n#......#\n########\n');
  const r = spawnSync(process.execPath, [CLI, 'editor', '--out', out], {
    input: '\r', encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  });
  assert.equal(r.status, 0);
  assert.ok(fs.existsSync(out + '.bak'));
  assert.ok(fs.existsSync(out));
});
