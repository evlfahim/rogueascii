# RogueASCII

Zero-dependency terminal roguelike: procedural dungeons, permadeath, built-in map editor.
Plain Node.js ESM (>= 20), no runtime dependencies, ANSI terminal UI, `node:test` harness.

## Run

- `npm test` — run the test harness
- `npm start` / `node src/cli.js play` — launch a run
- `node src/cli.js seed --seed 42` — print seed/map info
- `node src/cli.js editor --map mymap.txt` — open the built-in map editor
- `node src/cli.js editor --out newmap.txt` — open a blank editor; Enter/quit saves to `newmap.txt` (never auto-writes `map.txt` when `--out` is given)
- `node src/cli.js editor` — open a blank editor; on quit with unsaved changes it auto-writes `map.txt` in the current directory (overwriting it after backing up to `map.txt.bak`)
- `node src/cli.js help` — full usage

Editor load errors include a hint of the expected format (ASCII rows of `#`/`.`/`S` for `--map`, JSON `editor-map` save for `--load`).
Editor save behavior: Enter saves to `--out` (or the `--map`/`--load` source file); quitting with unsaved changes auto-saves to `map.txt` in cwd when no `--out`/`--map`/`--load` was given. Any existing target file is backed up to `<file>.bak` before overwrite.

CLI commands: `play` (default; `--seed`, `--difficulty`, `--load`, `--save`), `editor` (`--map`, `--load`, `--out`), `seed` (`--seed`, `--difficulty`, `--out`), `help`. `--version` prints the version.

## Controls

- Move: arrows / WASD / HJKL
- Wait: space / `.` / `x`
- Attack: bump into an enemy (or `.`/`x` wait)
- `I` inventory, `E` editor, `R` restart, `Q` quit

## Engine API (UI-free)

Everything in `src/` except `loop.js` and `cli.js` is pure and host-agnostic:

- `createRng(seed)`, `hashSeed(seed)` — deterministic seeded RNG
- `generateMap(seed, options)`, `isFloor`, `reachableFloorCount`, `countFloor`, `TILE` — procedural dungeon generation
- `createGame(seed, options)`, `step(game, action)`, `ENEMY_KINDS`, `ITEM_KINDS` — game state and turn-based rules
- `DIFFICULTY_PRESETS`, `DIFFICULTY_NAMES`, `getPreset`, `applyDifficulty`, `scaleEnemySpec` — difficulty presets (novice/normal/hard/nightmare)
- `runSummary`, `deathScreen`, `victoryScreen`, `restart` — permadeath flow
- `KEY_BINDINGS`, `normalizeKey`, `keyToAction`, `handleKey`, `inventoryLines` — input logic
- `renderFrame`, `renderMap`, `renderHud`, `renderMinimap`, `renderLog`, `viewport`, `color`, `COLORS` — ANSI rendering (pure strings)
- `createEditor`, `validateMap`, `paint`, `paintLine`, `moveCursor`, `setTool`, `setStart`, `findStart`, `toASCII`/`fromASCII`, `editorToMap`, `EDITOR_TILES`, `EDITOR_LIMITS` — map editor model
- `saveRun`/`loadRun`/`validateRun`, `saveEditorMap`/`loadEditorMap`/`validateEditorMap`, `SAVE_VERSION` — JSON save/load with schema validation

## Renderer

`src/render.js` produces ANSI strings (no I/O): `renderFrame` (HUD + viewport + minimap + log), `renderMap`, `renderHud`, `renderMinimap`, `renderLog`, `viewport`, `color`, `COLORS`. Pure and deterministic — safe to use from any host.

## Input loop

`src/input.js` (pure, UI-free): `KEY_BINDINGS`, `normalizeKey` (handles ANSI arrow escapes), `keyToAction`, `handleKey` (move/wait/attack, inventory toggle, editor signal, restart, quit), `inventoryLines`.
`src/loop.js` (terminal adapter): `runLoop(game, { out, input })` — raw-mode keypress loop, redraws each frame, resolves with `{ game, quit }` or `{ game, editor: true }`.

## Difficulty presets

`createGame(seed, { difficulty: 'novice'|'normal'|'hard'|'nightmare', depth, enemyDensity, enemyCount, itemCount, enemyScale, mapOptions })` — presets scale enemy count/HP/attack/XP and map size. `applyDifficulty` merges overrides; `scaleEnemySpec` scales enemy specs. Difficulty and depth are persisted in save files.

## Editor

`src/editor.js` — pure ASCII map editor model: `createEditor` (validates + deep-copies), `validateMap` (dims 8..200, row width, tile whitelist `#`/`.`/`S`), `paint` (floor/wall, refuses out-of-bounds and walling over start marker), `paintLine` (Bresenham), `moveCursor` (clamped), `setTool`, `setStart`/`findStart`, `toASCII`/`fromASCII` (load/save with ragged-row and tile validation), `editorToMap` (strips start marker for game use).

## Save/load

`src/save.js` — JSON save/load with schema validation for runs (`saveRun`/`loadRun`/`validateRun` — preserves RNG state for deterministic continuation, caps log tail) and editor maps (`saveEditorMap`/`loadEditorMap`/`validateEditorMap`).

## Layout

- `src/` — engine (UI-free) + terminal adapter
- `test/` — node:test suites

## Turning RogueASCII into a plugin

The engine is deliberately UI-free: everything except `src/loop.js` and `src/cli.js` is pure ESM with no I/O, no globals, and no terminal assumptions. To embed it in another host (desktop app, web shell, plugin system):

1. **Import the engine** — `import { createGame, step, generateMap, renderFrame, ... } from 'rogueascii'` (or from `src/index.js`). Do not import `loop.js`/`cli.js`.
2. **Drive the game loop yourself** — keep your own state (`game`), call `step(game, action)` on each input, and render with `renderFrame(game, viewportOptions)` (or your own renderer over `game.map`/`game.player`).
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

## Testing

`npm test` runs the full `node:test` suite (RNG, mapgen, game rules, difficulty, render, input, editor, save, summary, smoke). Tests create temp files only in the OS temp folder and clean up after themselves.
