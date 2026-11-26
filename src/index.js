// RogueASCII engine entry point. UI-free: RNG, map gen, rules, editor model.
export const VERSION = '0.1.0';
export { createRng, hashSeed } from './rng.js';
export { generateMap, isFloor, reachableFloorCount, countFloor, TILE } from './mapgen.js';
