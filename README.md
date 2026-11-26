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
