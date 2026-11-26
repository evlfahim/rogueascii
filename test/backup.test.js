import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { backupIfExists, writeWithBackup } from '../src/backup.js';

test('backupIfExists returns null when file does not exist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-bak-'));
  try {
    assert.equal(backupIfExists(path.join(dir, 'nope.txt')), null);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('writeWithBackup backs up an existing file before overwriting', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-bak-'));
  try {
    const file = path.join(dir, 'map.txt');
    fs.writeFileSync(file, 'original\n');
    const { backup } = writeWithBackup(file, 'new\n');
    assert.equal(fs.readFileSync(file, 'utf8'), 'new\n');
    assert.equal(backup, file + '.bak');
    assert.equal(fs.readFileSync(backup, 'utf8'), 'original\n');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('writeWithBackup returns null backup for a fresh file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-bak-'));
  try {
    const file = path.join(dir, 'fresh.txt');
    const { backup } = writeWithBackup(file, 'data\n');
    assert.equal(backup, null);
    assert.equal(fs.readFileSync(file, 'utf8'), 'data\n');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
