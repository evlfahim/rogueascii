// Input loop and keybindings. Pure logic: maps key presses to game actions.
// Terminal adapter lives in loop.js; this module is UI-free and testable.
import { step } from './game.js';
import { restart } from './summary.js';

export const KEY_BINDINGS = {
  arrowup:    { type: 'move', dx: 0, dy: -1 },
  w:          { type: 'move', dx: 0, dy: -1 },
  k:          { type: 'move', dx: 0, dy: -1 },
  arrowdown:  { type: 'move', dx: 0, dy: 1 },
  s:          { type: 'move', dx: 0, dy: 1 },
  j:          { type: 'move', dx: 0, dy: 1 },
  arrowleft:  { type: 'move', dx: -1, dy: 0 },
  a:          { type: 'move', dx: -1, dy: 0 },
  h:          { type: 'move', dx: -1, dy: 0 },
  arrowright: { type: 'move', dx: 1, dy: 0 },
  d:          { type: 'move', dx: 1, dy: 0 },
  l:          { type: 'move', dx: 1, dy: 0 },
  ' ':        { type: 'wait' },
  '.':        { type: 'wait' },
  x:          { type: 'wait' },
};

export function normalizeKey(key) {
  if (!key) return '';
  let k = String(key).toLowerCase();
  // Strip ANSI escape sequences (e.g. arrow keys: \x1b[A)
  k = k.replace(/\x1b\[([0-9;]*)([a-zA-Z])/g, (_, code, ch) => {
    const c = ch.toUpperCase();
    if (c === 'A') return 'arrowup';
    if (c === 'B') return 'arrowdown';
    if (c === 'C') return 'arrowright';
    if (c === 'D') return 'arrowleft';
    return ch;
  });
  k = k.replace(/\x1b/g, '');
  if (k === ' ') return ' ';
  return k.trim();
}

export function keyToAction(key) {
  const k = normalizeKey(key);
  return KEY_BINDINGS[k] || null;
}

export function inventoryLines(game) {
  const p = game.player;
  const lines = [
    'INVENTORY',
    `  Level ${p.level}  XP ${p.xp}  Gold ${p.gold}`,
    `  HP ${p.hp}/${p.maxHp}  ATK ${p.attack}  DEF ${p.defense}`,
  ];
  if (p.inventory.length === 0) {
    lines.push('  (empty)');
  } else {
    for (const item of p.inventory) lines.push(`  - ${item}`);
  }
  lines.push('Press I to close.');
  return lines;
}

// Handle a single key press. Mutates/returns game state; returns a result object.
// ui: { view: 'game' | 'inventory' } — caller owns and persists it.
export function handleKey(game, key, ui = { view: 'game' }) {
  const k = normalizeKey(key);
  const result = { game, quit: false, view: ui.view, message: null, editor: false };

  if (k === 'q') {
    result.quit = true;
    return result;
  }

  // Game over: only restart/quit
  if (game.over) {
    if (k === 'r') {
      result.game = restart(game);
      result.view = 'game';
      result.message = 'New run started.';
    }
    return result;
  }

  // Inventory view toggle
  if (ui.view === 'inventory') {
    if (k === 'i' || k === 'escape') {
      result.view = 'game';
    }
    return result;
  }

  if (k === 'i') {
    result.view = 'inventory';
    return result;
  }
  if (k === 'e') {
    result.editor = true;
    return result;
  }
  if (k === 'q') {
    result.quit = true;
    return result;
  }
  if (k === 'r') {
    result.game = restart(game);
    result.message = 'New run started.';
    return result;
  }

  const action = keyToAction(k);
  if (action) {
    step(game, action);
    result.game = game;
    return result;
  }

  result.message = `Unknown key: ${k || '(none)'}`;
  return result;
}
