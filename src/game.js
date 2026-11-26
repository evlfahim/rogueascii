// Turn-based game rules: player, enemies, items. UI-free, deterministic per seed.
import { createRng } from './rng.js';
import { generateMap, isFloor } from './mapgen.js';
import { applyDifficulty, scaleEnemySpec } from './difficulty.js';

const ENEMY_KINDS = {
  rat:    { glyph: 'r', hp: 4,  attack: 2, defense: 0, xp: 5,  aggro: 8 },
  goblin: { glyph: 'g', hp: 7,  attack: 3, defense: 1, xp: 10, aggro: 10 },
  orc:    { glyph: 'o', hp: 12, attack: 5, defense: 2, xp: 20, aggro: 9 },
  wraith: { glyph: 'w', hp: 9,  attack: 6, defense: 1, xp: 25, aggro: 14 },
};

const ITEM_KINDS = {
  potion: { glyph: '!', name: 'potion', heal: 6 },
  sword:  { glyph: '/', name: 'sword',  attack: 2 },
  gold:   { glyph: '$', name: 'gold',   gold: 10 },
};

function floorTiles(map) {
  const out = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++)
      if (isFloor(map, x, y)) out.push({ x, y });
  return out;
}

export function createGame(seed = 0, options = {}) {
  const diff = applyDifficulty(options);
  const map = options.map || generateMap(seed, diff.mapOptions);
  const rng = createRng(`${seed}:game`);
  const tiles = floorTiles(map);
  const occupied = new Set();
  const pickTile = () => {
    for (let tries = 0; tries < 500; tries++) {
      const t = tiles[rng.int(0, tiles.length - 1)];
      const key = `${t.x},${t.y}`;
      if (!occupied.has(key)) { occupied.add(key); return t; }
    }
    throw new Error('not enough floor tiles');
  };

  const start = pickTile();
  const player = {
    x: start.x, y: start.y,
    hp: 20, maxHp: 20,
    attack: 4, defense: 1,
    xp: 0, level: 1, gold: 0,
    inventory: [],
    alive: true,
  };

  const enemyCount = diff.enemyCount;
  const kinds = Object.keys(ENEMY_KINDS);
  const enemies = [];
  for (let i = 0; i < enemyCount; i++) {
    const t = pickTile();
    const kind = kinds[rng.int(0, kinds.length - 1)];
    const spec = scaleEnemySpec(ENEMY_KINDS[kind], diff.enemyScale);
    enemies.push({
      id: i + 1, kind, x: t.x, y: t.y,
      hp: spec.hp, maxHp: spec.hp,
      attack: spec.attack, defense: spec.defense,
      xp: spec.xp, aggro: spec.aggro,
      alive: true,
    });
  }

  const itemCount = diff.itemCount;
  const itemKinds = Object.keys(ITEM_KINDS);
  const items = [];
  for (let i = 0; i < itemCount; i++) {
    const t = pickTile();
    const kind = itemKinds[rng.int(0, itemKinds.length - 1)];
    items.push({ id: i + 1, kind, x: t.x, y: t.y, taken: false });
  }

  return {
    seed: String(seed),
    options,
    difficulty: diff.difficulty,
    depth: diff.depth,
    map, rng, player, enemies, items,
    turn: 0,
    over: false,
    winner: null, // 'player' | 'enemy'
    stats: { kills: 0, itemsCollected: 0, damageDealt: 0, damageTaken: 0 },
    log: [],
  };
}

function enemyAt(game, x, y) {
  return game.enemies.find(e => e.alive && e.x === x && e.y === y) || null;
}
function itemAt(game, x, y) {
  return game.items.find(i => !i.taken && i.x === x && i.y === y) || null;
}
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

function damage(rng, atk, def) {
  const variance = rng.int(-1, 1);
  return Math.max(1, atk - def + variance);
}

function grantXp(game, amount) {
  const p = game.player;
  p.xp += amount;
  while (p.xp >= p.level * 20) {
    p.xp -= p.level * 20;
    p.level++;
    p.maxHp += 4;
    p.hp = Math.min(p.maxHp, p.hp + 6);
    p.attack += 1;
    game.log.push(`Level up! Now level ${p.level}.`);
  }
}

function pickupItem(game, item) {
  item.taken = true;
  game.stats.itemsCollected++;
  const spec = ITEM_KINDS[item.kind];
  if (item.kind === 'potion') {
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + spec.heal);
    game.log.push(`Picked up potion (+${spec.heal} HP).`);
  } else if (item.kind === 'sword') {
    game.player.attack += spec.attack;
    game.player.inventory.push('sword');
    game.log.push(`Picked up sword (+${spec.attack} attack).`);
  } else if (item.kind === 'gold') {
    game.player.gold += spec.gold;
    game.log.push(`Picked up ${spec.gold} gold.`);
  }
}

function enemyAct(game, enemy) {
  const p = game.player;
  const d = dist(enemy, p);
  if (d <= 1) {
    // attack player
    const dmg = damage(game.rng, enemy.attack, p.defense);
    p.hp -= dmg;
    game.stats.damageTaken += dmg;
    game.log.push(`${enemy.kind} hits you for ${dmg}.`);
    if (p.hp <= 0) {
      p.hp = 0; p.alive = false; game.over = true; game.winner = 'enemy';
      game.log.push('You died. Permadeath.');
    }
    return;
  }
  if (d <= enemy.aggro) {
    // step toward player (greedy, avoid walls/enemies)
    const dx = Math.sign(p.x - enemy.x), dy = Math.sign(p.y - enemy.y);
    const candidates = [];
    if (dx !== 0) candidates.push([enemy.x + dx, enemy.y]);
    if (dy !== 0) candidates.push([enemy.x, enemy.y + dy]);
    if (dx !== 0 && dy !== 0) candidates.push([enemy.x + dx, enemy.y + dy]);
    for (const [nx, ny] of candidates) {
      if (!isFloor(game.map, nx, ny)) continue;
      if (nx === p.x && ny === p.y) continue; // handled by attack branch
      if (enemyAt(game, nx, ny)) continue;
      enemy.x = nx; enemy.y = ny;
      return;
    }
  } else if (game.rng.chance(0.3)) {
    // wander
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const [dx, dy] = dirs[game.rng.int(0, 3)];
    const nx = enemy.x + dx, ny = enemy.y + dy;
    if (isFloor(game.map, nx, ny) && !enemyAt(game, nx, ny) && !(nx === p.x && ny === p.y)) {
      enemy.x = nx; enemy.y = ny;
    }
  }
}

export function step(game, action) {
  if (game.over) return game;
  const p = game.player;
  const kind = action && action.type;

  if (kind === 'wait') {
    // no player move
  } else if (kind === 'move' || kind === 'attack') {
    const dx = action.dx ?? 0, dy = action.dy ?? 0;
    const nx = p.x + dx, ny = p.y + dy;
    const target = enemyAt(game, nx, ny);
    if (target) {
      // attack
      const dmg = damage(game.rng, p.attack, target.defense);
      target.hp -= dmg;
      game.log.push(`You hit ${target.kind} for ${dmg}.`);
      game.stats.damageDealt += dmg;
      if (target.hp <= 0) {
        target.alive = false;
        game.stats.kills++;
        game.log.push(`${target.kind} dies. +${target.xp} XP.`);
        grantXp(game, target.xp);
        if (game.enemies.every(e => !e.alive)) {
          game.over = true; game.winner = 'player';
          game.log.push('Dungeon cleared!');
        }
      }
    } else if (isFloor(game.map, nx, ny)) {
      p.x = nx; p.y = ny;
      const item = itemAt(game, nx, ny);
      if (item) pickupItem(game, item);
    } else {
      // bump into wall: no-op but still consumes a turn
      game.log.push('Blocked.');
    }
  } else {
    throw new Error(`unknown action type: ${kind}`);
  }

  game.turn++;

  if (!game.over) {
    for (const enemy of game.enemies) {
      if (!enemy.alive || game.over) continue;
      enemyAct(game, enemy);
    }
  }
  if (game.log.length > 200) game.log.splice(0, game.log.length - 200);
  return game;
}

export { ENEMY_KINDS, ITEM_KINDS, enemyAt, itemAt, dist };
