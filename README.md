# RogueASCII
Zero-dependency terminal roguelike: procedural dungeons, permadeath, built-in map editor.

## Run
- `npm test` — run the test harness
- `npm start` / `node src/cli.js` — launch (CLI lands in step 11)

## Renderer
`src/render.js` produces ANSI strings (no I/O): `renderFrame` (HUD + viewport + minimap + log), `renderMap`, `renderHud`, `renderMinimap`, `renderLog`, `viewport`, `color`, `COLORS`. Pure and deterministic — safe to use from any host.

## Layout
- `src/` — engine (UI-free) + terminal adapter
- `test/` — node:test suites

## Input loop
`src/input.js` (pure, UI-free): `KEY_BINDINGS`, `normalizeKey` (handles ANSI arrow escapes), `keyToAction`, `handleKey` (move/wait/attack, inventory toggle, editor signal, restart, quit), `inventoryLines`.
`src/loop.js` (terminal adapter): `runLoop(game, { out, input })` — raw-mode keypress loop, redraws each frame, resolves with `{ game, quit }` or `{ game, editor: true }`.

Keybindings: arrows/WASD/HJKL move, space/./x wait, I inventory, E editor, R restart, Q quit.
