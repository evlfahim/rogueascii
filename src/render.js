// ANSI retro renderer. Pure string-producing: no I/O, no process.stdout.
import { isFloor, TILE } from './mapgen.js';
import { ENEMY_KINDS, ITEM_KINDS } from './game.js';

export const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  fg: {
    black: '\x1b[30m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
    blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', white: '\x1b[37m',
    gray: '\x1b[90m', brightRed: '\x1b[91m', brightGreen: '\x1b[92m',
    brightYellow: '\x1b[93m', brightBlue: '\x1b[94m', brightMagenta: '\x1b[95m',
    brightCyan: '\x1b[96m', brightWhite: '\x1b[97m',
  },
  bg: {
    black: '\x1b[40m', red: '\x1b[41m', green: '\x1b[42m', yellow: '\x1b[43m',
    blue: '\x1b[44m', magenta: '\x1b[45m', cyan: '\x1b[46m', white: '\x1b[47m',
  },
};

export function color(text, ...codes) {
  return codes.join('') + text + COLORS.reset;
}

// Visible viewport centered on player.
export function viewport(game, width = 60, height = 24) {
  const p = game.player;
  const map = game.map;
  const vx = Math.max(0, Math.min(map.width - width, p.x - Math.floor(width / 2)));
  const vy = Math.max(0, Math.min(map.height - height, p.y - Math.floor(height / 2)));
  const lines = [];
  for (let y = vy; y < vy + height && y < map.height; y++) {
    let line = '';
    for (let x = vx; x < vx + width && x < map.width; x++) {
      line += renderTile(game, x, y);
    }
    lines.push(line);
  }
  return { vx, vy, width: Math.min(width, map.width - vx), height: lines.length, lines };
}

function renderTile(game, x, y) {
  const map = game.map;
  const p = game.player;
  if (p.x === x && p.y === y) return color('@', COLORS.bold, COLORS.fg.brightYellow);
  const enemy = game.enemies.find(e => e.alive && e.x === x && e.y === y);
  if (enemy) {
    const glyph = ENEMY_KINDS[enemy.kind]?.glyph ?? '?';
    const col = enemy.kind === 'wraith' ? COLORS.fg.brightMagenta
      : enemy.kind === 'orc' ? COLORS.fg.brightGreen
      : enemy.kind === 'goblin' ? COLORS.fg.green
      : COLORS.fg.red;
    return color(glyph, col);
  }
  const item = game.items.find(i => !i.taken && i.x === x && i.y === y);
  if (item) {
    const glyph = ITEM_KINDS[item.kind]?.glyph ?? '?';
    const col = item.kind === 'potion' ? COLORS.fg.brightRed
      : item.kind === 'sword' ? COLORS.fg.brightCyan
      : COLORS.fg.yellow;
    return color(glyph, col);
  }
  if (isFloor(map, x, y)) return color('·', COLORS.dim, COLORS.fg.gray);
  return color('#', COLORS.fg.blue);
}

export function renderMap(game, width = 60, height = 24) {
  return viewport(game, width, height).lines.join('\n');
}

export function renderHud(game) {
  const p = game.player;
  const hpPct = p.maxHp > 0 ? p.hp / p.maxHp : 0;
  const barLen = 20;
  const filled = Math.round(hpPct * barLen);
  const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
  const hpColor = hpPct > 0.5 ? COLORS.fg.brightGreen : hpPct > 0.25 ? COLORS.fg.yellow : COLORS.fg.brightRed;
  const xpPct = Math.min(1, p.xp / (p.level * 20));
  const xpBar = '█'.repeat(Math.round(xpPct * 10)) + '░'.repeat(10 - Math.round(xpPct * 10));
  const enemiesLeft = game.enemies.filter(e => e.alive).length;
  const lines = [
    color('ROGUEASCII', COLORS.bold, COLORS.fg.brightCyan) + color(`  seed:${game.seed}`, COLORS.dim),
    `${color('HP', COLORS.fg.red)} ${color(bar, hpColor)} ${p.hp}/${p.maxHp}`,
    `${color('XP', COLORS.fg.blue)} ${color(xpBar, COLORS.fg.brightBlue)} Lv${p.level}  ${color('ATK', COLORS.fg.yellow)} ${p.attack}  ${color('DEF', COLORS.fg.gray)} ${p.defense}`,
    `${color('GOLD', COLORS.fg.yellow)} ${p.gold}  ${color('KILLS', COLORS.fg.magenta)} ${game.stats?.kills ?? 0}  ${color('FOES', COLORS.fg.red)} ${enemiesLeft}  ${color('TURN', COLORS.fg.gray)} ${game.turn}`,
  ];
  return lines.join('\n');
}

export function renderMinimap(game, maxW = 40, maxH = 16) {
  const map = game.map;
  const p = game.player;
  const scale = Math.max(map.width / maxW, map.height / maxH, 1);
  const w = Math.ceil(map.width / scale);
  const h = Math.ceil(map.height / scale);
  const lines = [];
  for (let my = 0; my < h; my++) {
    let line = '';
    for (let mx = 0; mx < w; mx++) {
      const x = Math.floor(mx * scale), y = Math.floor(my * scale);
      if (p.x >= x && p.x < x + scale && p.y >= y && p.y < y + scale) {
        line += color('@', COLORS.bold, COLORS.fg.brightYellow);
        continue;
      }
      if (isFloor(map, x, y)) line += color('·', COLORS.dim, COLORS.fg.gray);
      else line += color(' ', COLORS.dim);
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export function renderLog(game, maxLines = 5) {
  const lines = (game.log || []).slice(-maxLines);
  return lines.map(l => color(l, COLORS.dim)).join('\n');
}

export function renderFrame(game, opts = {}) {
  const width = opts.width ?? 60;
  const height = opts.height ?? 24;
  const parts = [renderHud(game), '', renderMap(game, width, height), '', renderMinimap(game, opts.minimapWidth ?? 40, opts.minimapHeight ?? 16), '', renderLog(game, opts.logLines ?? 5)];
  return parts.join('\n');
}
