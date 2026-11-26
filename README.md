# RogueASCII
Zero-dependency terminal roguelike: procedural dungeons, permadeath, built-in map editor.

## Run
- `npm test` — run the test harness
- `npm start` / `node src/cli.js play` — launch a run
- `node src/cli.js seed --seed 42` — print seed/map info
- `node src/cli.js editor --map mymap.txt` — open the built-in map editor
- `node src/cli.js help` — full usage

CLI commands: `play` (default; `--seed`, `--difficulty`, `--load`, `--save`), `editor` (`--map`, `--load`), `seed` (`--seed`, `--difficulty`, `--out`), `help`. `--version` prints the version.

## Renderer
`src/render.js` produces ANSI strings (no I/O): `renderFrame` (HUD + viewport + minimap + log), `renderMap`, `renderHud`, `renderMinimap`, `renderLog`, `viewport`, `color`, `COLORS`. Pure and deterministic — safe to use from any host.

## Layout
- `src/` — engine (UI-free) + terminal adapter
- `test/` — node:test suites

## Input loop
`src/input.js` (pure, UI-free): `KEY_BINDINGS`, `normalizeKey` (handles ANSI arrow escapes), `keyToAction`, `handleKey` (move/wait/attack, inventory toggle, editor signal, restart, quit), `inventoryLines`.
`src/editor.js` (pure, UI-free): `createEditor`, `validateMap`, `paint`, `paintLine` (Bresenham), `moveCursor`, `setTool`, `setStart`, `findStart`, `toASCII`/`fromASCII` (load/save), `editorToMap` (strips start marker for game use), `EDITOR_TILES`, `EDITOR_LIMITS`.
`src/save.js` (pure, UI-free): `saveRun`/`loadRun`/`validateRun` (run JSON with schema validation, RNG state preserved for deterministic continuation), `saveEditorMap`/`loadEditorMap`/`validateEditorMap`.
`src/loop.js` (terminal adapter): `runLoop(game, { out, input })` — raw-mode keypress loop, redraws each frame, resolves with `{ game, quit }` or `{ game, editor: true }`.

Keybindings: arrows/WASD/HJKL move, space/./x wait, I inventory, E editor, R restart, Q quit.

## Difficulty presets
`createGame(seed, { difficulty: 'novice'|'normal'|'hard'|'nightmare', depth, enemyDensity, enemyCount, itemCount, enemyScale, mapOptions })` — presets scale enemy count/HP/attack/XP and map size. `applyDifficulty` merges overrides; `scaleEnemySpec` scales enemy specs. Difficulty and depth are persisted in save files.
