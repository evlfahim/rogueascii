// Permadeath flow: run summary, death screen, restart helper. UI-free.
import { createGame } from './game.js';

export function runSummary(game) {
  const p = game.player;
  const kills = game.stats?.kills ?? game.enemies.filter(e => !e.alive).length;
  const totalEnemies = game.enemies.length;
  return {
    seed: game.seed,
    turns: game.turn,
    outcome: game.winner === 'player' ? 'victory' : game.winner === 'enemy' ? 'death' : 'ongoing',
    level: p.level,
    xp: p.xp,
    gold: p.gold,
    kills,
    totalEnemies,
    itemsCollected: game.stats?.itemsCollected ?? game.items.filter(i => i.taken).length,
    damageDealt: game.stats?.damageDealt ?? 0,
    damageTaken: game.stats?.damageTaken ?? 0,
    hpRemaining: p.hp,
    maxHp: p.maxHp,
    inventory: [...p.inventory],
  };
}

export function deathScreen(game) {
  const s = runSummary(game);
  const lines = [
    '================================',
    '        YOU DIED',
    '================================',
    `Seed: ${s.seed}   Turns: ${s.turns}`,
    `Level ${s.level}  |  ${s.kills}/${s.totalEnemies} kills  |  ${s.gold} gold`,
    `Damage dealt: ${s.damageDealt}  |  Damage taken: ${s.damageTaken}`,
    `Items collected: ${s.itemsCollected}`,
    'Permadeath — the run is over.',
    'Press R to restart with a new seed.',
  ];
  return lines.join('\n');
}

export function victoryScreen(game) {
  const s = runSummary(game);
  const lines = [
    '================================',
    '        DUNGEON CLEARED',
    '================================',
    `Seed: ${s.seed}   Turns: ${s.turns}`,
    `Level ${s.level}  |  ${s.kills}/${s.totalEnemies} kills  |  ${s.gold} gold`,
    `Damage dealt: ${s.damageDealt}  |  Damage taken: ${s.damageTaken}`,
    'Press R to play again.',
  ];
  return lines.join('\n');
}

export function restart(game, newSeed) {
  const seed = newSeed ?? `${game.seed}-${game.turn}-${Date.now()}`;
  return createGame(seed, game.options || {});
}
