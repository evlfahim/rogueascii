// JSON save/load for runs and editor maps, with schema validation. UI-free.
import { createRng } from './rng.js';
import { createEditor, validateMap, EDITOR_TILES } from './editor.js';

export const SAVE_VERSION = 1;

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isInt(v) { return Number.isInteger(v); }
function isStr(v) { return typeof v === 'string'; }

// ---------- run schema ----------

export function validateRun(data) {
  const errors = [];
  if (!isObj(data)) return { ok: false, errors: ['run must be an object'] };
  if (data.type !== 'run') errors.push("type must be 'run'");
  if (!isInt(data.version)) errors.push('version must be an integer');
  if (!isStr(data.seed) && typeof data.seed !== 'number') errors.push('seed must be a string or number');
  if (!isInt(data.turn) || data.turn < 0) errors.push('turn must be a non-negative integer');
  if (data.over !== undefined && typeof data.over !== 'boolean') errors.push('over must be a boolean');
  if (data.winner !== null && data.winner !== 'player' && data.winner !== 'enemy') errors.push("winner must be null, 'player' or 'enemy'");

  if (!isObj(data.map)) {
    errors.push('map must be an object');
  } else {
    const mv = validateMap({ width: data.map.width, height: data.map.height, tiles: data.map.tiles });
    // map tiles use mapgen TILE chars ('#','.'); editor validation accepts 'S' too, fine.
    if (!mv.ok) errors.push(...mv.errors.map(e => `map: ${e}`));
  }

  if (!isObj(data.player)) {
    errors.push('player must be an object');
  } else {
    const p = data.player;
    if (!isInt(p.x) || !isInt(p.y)) errors.push('player.x/y must be integers');
    if (!isInt(p.hp) || p.hp < 0) errors.push('player.hp must be a non-negative integer');
    if (!isInt(p.maxHp) || p.maxHp < 1) errors.push('player.maxHp must be a positive integer');
    if (!isInt(p.attack) || p.attack < 0) errors.push('player.attack must be a non-negative integer');
    if (!isInt(p.defense) || p.defense < 0) errors.push('player.defense must be a non-negative integer');
    if (!isInt(p.xp) || p.xp < 0) errors.push('player.xp must be a non-negative integer');
    if (!isInt(p.level) || p.level < 1) errors.push('player.level must be a positive integer');
    if (!isInt(p.gold) || p.gold < 0) errors.push('player.gold must be a non-negative integer');
    if (!Array.isArray(p.inventory) || !p.inventory.every(isStr)) errors.push('player.inventory must be an array of strings');
    if (typeof p.alive !== 'boolean') errors.push('player.alive must be a boolean');
  }

  if (!Array.isArray(data.enemies)) {
    errors.push('enemies must be an array');
  } else {
    data.enemies.forEach((e, i) => {
      if (!isObj(e)) { errors.push(`enemies[${i}] must be an object`); return; }
      if (!isStr(e.kind)) errors.push(`enemies[${i}].kind must be a string`);
      if (!isInt(e.x) || !isInt(e.y)) errors.push(`enemies[${i}].x/y must be integers`);
      if (!isInt(e.hp)) errors.push(`enemies[${i}].hp must be an integer`);
      if (!isInt(e.maxHp) || e.maxHp < 1) errors.push(`enemies[${i}].maxHp must be a positive integer`);
      if (typeof e.alive !== 'boolean') errors.push(`enemies[${i}].alive must be a boolean`);
    });
  }

  if (!Array.isArray(data.items)) {
    errors.push('items must be an array');
  } else {
    data.items.forEach((it, i) => {
      if (!isObj(it)) { errors.push(`items[${i}] must be an object`); return; }
      if (!isStr(it.kind)) errors.push(`items[${i}].kind must be a string`);
      if (!isInt(it.x) || !isInt(it.y)) errors.push(`items[${i}].x/y must be integers`);
      if (typeof it.taken !== 'boolean') errors.push(`items[${i}].taken must be a boolean`);
    });
  }

  if (data.stats !== undefined) {
    if (!isObj(data.stats)) errors.push('stats must be an object');
    else {
      for (const k of ['kills', 'itemsCollected', 'damageDealt', 'damageTaken']) {
        if (data.stats[k] !== undefined && !isInt(data.stats[k])) errors.push(`stats.${k} must be an integer`);
      }
    }
  }

  if (data.log !== undefined && !Array.isArray(data.log)) errors.push('log must be an array');
  if (data.rngState !== undefined && !isInt(data.rngState)) errors.push('rngState must be an integer');

  return { ok: errors.length === 0, errors };
}

export function saveRun(game) {
  const data = {
    type: 'run',
    version: SAVE_VERSION,
    seed: String(game.seed),
    turn: game.turn,
    over: game.over,
    winner: game.winner,
    options: game.options ?? {},
    difficulty: game.difficulty ?? game.options?.difficulty ?? 'normal',
    depth: game.depth ?? game.options?.depth ?? 1,
    map: { width: game.map.width, height: game.map.height, tiles: game.map.tiles.map(r => r.slice()) },
    player: { ...game.player, inventory: [...game.player.inventory] },
    enemies: game.enemies.map(e => ({ ...e })),
    items: game.items.map(i => ({ ...i })),
    stats: { ...(game.stats ?? {}) },
    log: game.log ? game.log.slice(-50) : [],
    rngState: game.rng && typeof game.rng.getState === 'function' ? game.rng.getState() : undefined,
  };
  return JSON.stringify(data, null, 2);
}

export function loadRun(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const v = validateRun(data);
  if (!v.ok) throw new Error('invalid run save: ' + v.errors.join('; '));
  const rng = createRng(data.seed);
  if (data.rngState !== undefined) rng.setState(data.rngState);
  return {
    seed: String(data.seed),
    options: data.options ?? {},
    difficulty: data.difficulty ?? data.options?.difficulty ?? 'normal',
    depth: data.depth ?? data.options?.depth ?? 1,
    map: { width: data.map.width, height: data.map.height, tiles: data.map.tiles.map(r => r.slice()) },
    rng,
    player: { ...data.player, inventory: [...data.player.inventory] },
    enemies: data.enemies.map(e => ({ ...e })),
    items: data.items.map(i => ({ ...i })),
    turn: data.turn,
    over: data.over ?? false,
    winner: data.winner ?? null,
    stats: { kills: 0, itemsCollected: 0, damageDealt: 0, damageTaken: 0, ...(data.stats ?? {}) },
    log: Array.isArray(data.log) ? [...data.log] : [],
  };
}

// ---------- editor map schema ----------

export function validateEditorMap(data) {
  const errors = [];
  if (!isObj(data)) return { ok: false, errors: ['editor map must be an object'] };
  if (data.type !== 'editor-map') errors.push("type must be 'editor-map'");
  if (!isInt(data.version)) errors.push('version must be an integer');
  if (!isObj(data.map)) {
    errors.push('map must be an object');
  } else {
    const mv = validateMap(data.map);
    if (!mv.ok) errors.push(...mv.errors);
  }
  return { ok: errors.length === 0, errors };
}

export function saveEditorMap(editor) {
  const data = {
    type: 'editor-map',
    version: SAVE_VERSION,
    map: { width: editor.width, height: editor.height, tiles: editor.tiles.map(r => r.slice()) },
  };
  return JSON.stringify(data, null, 2);
}

export function loadEditorMap(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const v = validateEditorMap(data);
  if (!v.ok) throw new Error('invalid editor map save: ' + v.errors.join('; '));
  return createEditor({ width: data.map.width, height: data.map.height, tiles: data.map.tiles });
}
