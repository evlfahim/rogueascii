# RogueASCII

A zero-dependency terminal roguelike — procedural dungeons, permadeath, and a built-in ASCII map editor — that runs instantly from one Node command.

![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen) ![Dependencies](https://img.shields.io/badge/dependencies-0-blue) ![License](https://img.shields.io/badge/license-MIT-lightgrey)

> No build step, no npm install, no game engine. Clone it and play.

## Why RogueASCII

| Alternative | RogueASCII |
| --- | --- |
| Bloated game engines for tiny games | Pure ESM, zero runtime dependencies, ~15 small modules you can read in one sitting |
| Heavyweight roguelike frameworks | Turn-based rules, seeded mapgen, and a map editor built in — no framework to learn |
| Browser-only roguelikes needing a build step | Runs in any terminal with ANSI support; `node src/cli.js play` is the whole install |

## Features

- Seeded procedural dungeon generation (deterministic runs)
- Turn-based combat with permadeath, run summary, and restart
- Built-in ASCII map editor (paint tiles, validate bounds, save/load)
- Retro ANSI rendering: tiles, colors, HUD, minimap, log
- Difficulty presets (novice / normal / hard / nightmare) with depth and enemy density
- JSON save/load for runs and editor maps, with schema validation
- Zero runtime dependencies, instant play, `node:test` harness

## Install & run

Requires Node.js >= 20. No dependencies to install.

```sh
git clone <this repo> && cd rogueascii
npm start                          # play (random seed)
node src/cli.js play --seed 42     # deterministic run
node src/cli.js seed --seed 42     # print seed/map info
node src/cli.js editor             # open the map editor
node src/cli.js help               # full usage
```

CLI commands: `play` (default; `--seed`, `--difficulty`, `--load`, `--save`), `editor` (`--map`, `--load`, `--out`), `seed` (`--seed`, `--difficulty`, `--out`), `help`. `--version` prints the version.

Editor save behavior: Enter saves to `--out` (or the `--map`/`--load` source file); quitting with unsaved changes auto-saves to `map.txt` in the current directory when no `--out`/`--map`/`--load` was given. Any existing target file is backed up to `<file>.bak` before overwrite. Editor load errors include a hint of the expected format (ASCII rows of `#`/`.`/`S` for `--map`, JSON `editor-map` save for `--load`).

## Controls

- Move: arrows / WASD / HJKL
- Wait: space / `.` / `x`
- Attack: bump into an enemy
- `I` inventory, `E` editor, `R` restart, `Q` quit

## Tests

```sh
npm test
```

Runs the full `node:test` suite (RNG, mapgen, game rules, difficulty, render, input, editor, save, summary, smoke). Tests create temp files only in the OS temp folder and clean up after themselves.

## Becoming a plugin

The engine is deliberately UI-free: everything except `src/loop.js` and `src/cli.js` is pure ESM with no I/O, no globals, and no terminal assumptions. To embed it in another host (desktop app, web shell, plugin system):

1. **Import the engine** — `import { createGame, step, generateMap, renderFrame, ... } from 'rogueascii'` (or from `src/index.js`). Do not import `loop.js`/`cli.js`.
2. **Drive the game loop yourself** — keep your own `game` state, call `step(game, action)` on each input, render with `renderFrame(game, viewportOptions)` (or your own renderer over `game.map`/`game.player`).
3. **Feed input through the pure helpers** — `normalizeKey` + `keyToAction` + `handleKey` turn raw key events into actions; `inventoryLines` renders the inventory panel.
4. **Persist with the save API** — `saveRun`/`loadRun` for runs (RNG state preserved, so a loaded run continues deterministically) and `saveEditorMap`/`loadEditorMap` for editor maps.
5. **Use the editor model directly** — `createEditor`/`paint`/`paintLine`/`moveCursor`/`toASCII`/`fromASCII`/`editorToMap` give you a full map editor without any terminal code.
6. **Wrap with your own adapter** — a terminal adapter is ~50 lines (see `src/loop.js`); a desktop/web adapter renders the ANSI strings or the raw map data into your own UI.

Example (minimal host):

```js
import { createGame, step, renderFrame, handleKey, normalizeKey } from './src/index.js';

let game = createGame('42', { difficulty: 'normal' });
console.log(renderFrame(game));
game = step(game, handleKey(game, normalizeKey('ArrowUp')));
console.log(renderFrame(game));
```

## Layout

- `src/` — engine (UI-free) + terminal adapter
- `test/` — node:test suites

## License

MIT
