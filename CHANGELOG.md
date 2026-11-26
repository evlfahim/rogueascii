# Changelog

## 0.1.0

Initial release.

- Seeded procedural dungeon generation (deterministic runs)
- Turn-based combat with permadeath, run summary, and restart
- Built-in ASCII map editor (paint tiles, validate bounds, save/load)
- Retro ANSI rendering: tiles, colors, HUD, minimap, log
- Difficulty presets (novice / normal / hard / nightmare) with depth and enemy density
- JSON save/load for runs and editor maps with schema validation
- CLI commands: `play`, `editor`, `seed`, `help`
- Zero runtime dependencies; Node.js >= 20; `node:test` harness
