// File-safety helpers: back up an existing file before overwriting it.
import fs from 'node:fs';

// If `file` exists, copy it to `file + '.bak'` and return the backup path.
// Returns null when there is nothing to back up.
export function backupIfExists(file) {
  if (!file) return null;
  if (!fs.existsSync(file)) return null;
  const backup = file + '.bak';
  fs.copyFileSync(file, backup);
  return backup;
}

// Write `content` to `file`, backing up any existing file first.
// Returns { file, backup } where backup is the .bak path or null.
export function writeWithBackup(file, content) {
  const backup = backupIfExists(file);
  fs.writeFileSync(file, content);
  return { file, backup };
}
