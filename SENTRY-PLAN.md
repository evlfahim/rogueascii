# RogueASCII

> A zero-dependency terminal roguelike where procedural dungeons, permadeath, and a built-in map editor run instantly from one Node command.

Task: RogueASCII: Terminal-based roguelike with procedural generation, permadeath, and a built-in map editor, designed for retro aesthetics and instant playability without dependencies, offering a lightweight alternative to bloated game engines. #desktop #game _(idea from Jarvis)_

## Why it is better than what exists
- bloated game engines for tiny games
- heavyweight roguelike frameworks
- browser-only roguelikes that need a build step

## Features
- seeded procedural dungeon generation
- turn-based combat and permadeath
- built-in ASCII map editor with save/load
- retro ANSI rendering with HUD and minimap
- deterministic runs and difficulty presets
- zero runtime dependencies and instant play

## Stack
Plain Node.js ESM, zero runtime dependencies, ANSI terminal UI, node:test

## Becoming a plugin
Keep engine/ pure and UI-free (RNG, map gen, rules, editor model); expose createGame/generateMap/step/editMap as an ESM API, then wrap with a terminal adapter or future desktop/plugin host.

## Steps
- [x] 1. Scaffold package.json, src/, test/, and run node --test to confirm the harness
- [x] 2. Implement seeded RNG and unit tests (node --test test/rng.test.js)
- [x] 3. Implement procedural dungeon generator with deterministic seeds and tests
- [x] 4. Implement player, enemies, items, and turn-based rules with tests
- [x] 5. Add permadeath flow: death screen, run summary, restart command
- [x] 6. Add ANSI retro renderer: tiles, colors, HUD, minimap
- [x] 7. Add input loop and keybindings for move, wait, attack, inventory, editor
- [x] 8. Add built-in map editor: load/save ASCII maps, paint tiles, validate bounds
- [x] 9. Add JSON save/load for runs and editor maps with schema validation
- [x] 10. Add balance pass and difficulty presets (seed, depth, enemy density)
- [x] 11. Add CLI commands: play, editor, seed, help; verify with node src/cli.js --help
- [x] 12. Write README with how to run it and how to turn it into a plugin
- [x] 13. Make editor --out actually control the save target and stop auto-writing map.txt in cwd when --out is given
- [x] 14. Confirm or back up before overwriting an existing --map/--load file, and document the default map.txt behavior
- [ ] 15. Catch JSON parse/load failures in play --load and editor --load and print friendly schema-validation messages
- [ ] 16. Add a short expected-format hint to editor load errors and cover the new save/error paths with tests
