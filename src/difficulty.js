// Difficulty presets: seed, depth, enemy density. UI-free, deterministic.

export const DIFFICULTY_PRESETS = {
  novice:    { name: 'novice',    depth: 1, enemyDensity: 0.6, enemyCount: 6,  itemCount: 6, enemyScale: 0.8,  mapOptions: { roomCount: 8 } },
  normal:    { name: 'normal',    depth: 1, enemyDensity: 1.0, enemyCount: 8,  itemCount: 5, enemyScale: 1.0,  mapOptions: { roomCount: 10 } },
  hard:      { name: 'hard',      depth: 2, enemyDensity: 1.5, enemyCount: 12, itemCount: 5, enemyScale: 1.25, mapOptions: { roomCount: 12 } },
  nightmare: { name: 'nightmare', depth: 3, enemyDensity: 2.0, enemyCount: 16, itemCount: 4, enemyScale: 1.5,  mapOptions: { roomCount: 14 } },
};

export const DIFFICULTY_NAMES = Object.keys(DIFFICULTY_PRESETS);

export function getPreset(name = 'normal') {
  const preset = DIFFICULTY_PRESETS[name];
  if (!preset) throw new Error(`unknown difficulty: ${name} (expected one of ${DIFFICULTY_NAMES.join(', ')})`);
  return { ...preset, mapOptions: { ...preset.mapOptions } };
}

// Merge a preset with explicit overrides. Explicit options win.
export function applyDifficulty(options = {}) {
  const preset = getPreset(options.difficulty || 'normal');
  const merged = {
    difficulty: preset.name,
    depth: options.depth ?? preset.depth,
    enemyDensity: options.enemyDensity ?? preset.enemyDensity,
    enemyCount: options.enemyCount ?? Math.round(preset.enemyCount * (options.enemyDensity ?? preset.enemyDensity) / preset.enemyDensity),
    itemCount: options.itemCount ?? preset.itemCount,
    enemyScale: options.enemyScale ?? preset.enemyScale,
    mapOptions: { ...preset.mapOptions, ...(options.mapOptions || {}) },
  };
  // depth adds extra enemies beyond the preset base
  if (options.depth !== undefined && options.depth !== preset.depth) {
    merged.enemyCount = Math.round(merged.enemyCount * (1 + 0.25 * (options.depth - preset.depth)));
  }
  return merged;
}

// Scale an enemy spec by a difficulty multiplier (min 1 hp/attack).
export function scaleEnemySpec(spec, scale = 1) {
  return {
    ...spec,
    hp: Math.max(1, Math.round(spec.hp * scale)),
    attack: Math.max(1, Math.round(spec.attack * scale)),
    xp: Math.max(1, Math.round(spec.xp * scale)),
  };
}
