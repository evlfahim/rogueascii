#!/usr/bin/env node
// RogueASCII CLI: play, editor, seed, help.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { VERSION } from './index.js';
import { createGame } from './game.js';
import { generateMap, countFloor } from './mapgen.js';
import { DIFFICULTY_NAMES, getPreset } from './difficulty.js';
import { runLoop } from './loop.js';
import { createEditor, moveCursor, setTool, paint, setStart, findStart, toASCII, fromASCII, editorToMap, EDITOR_TILES } from './editor.js';
import { saveRun, loadRun, saveEditorMap, loadEditorMap } from './save.js';
import { normalizeKey } from './input.js';
import { writeWithBackup } from './backup.js';

const USAGE = `RogueASCII v${VERSION} — terminal roguelike

Usage: node src/cli.js <command> [options]

Commands:
  play     Start a new run (default command)
  editor   Open the built-in ASCII map editor
  seed     Print seed/map info for a run
  help     Show this help

Options:
  --seed <value>         Seed for the run (default: random)
  --difficulty <name>    novice | normal | hard | nightmare (default: normal)
  --load <file>          Load a saved run (play) or editor map (editor)
  --save <file>          Save the run on exit (play)
  --map <file>           ASCII map file to open in the editor
  --out <file>           Output file for seed/editor (optional; editor saves here instead of map.txt)
                         (existing target files are backed up to <file>.bak before overwrite)
  --help, -h             Show help
  --version, -v          Show version

Examples:
  node src/cli.js play --seed 42 --difficulty hard
  node src/cli.js seed --seed 42
  node src/cli.js editor --map mymap.txt
`;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) { args[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { args[a.slice(2)] = next; i++; }
      else args[a.slice(2)] = true;
    } else if (a === '-h') args.help = true;
    else if (a === '-v') args.version = true;
    else args._.push(a);
  }
  return args;
}

function randomSeed() {
  return Math.floor(Math.random() * 1e9).toString();
}

function cmdHelp() {
  process.stdout.write(USAGE);
}

function cmdSeed(args) {
  const seed = args.seed !== undefined ? String(args.seed) : randomSeed();
  const difficulty = args.difficulty || 'normal';
  const preset = getPreset(difficulty);
  const map = generateMap(seed, preset.mapOptions);
  const floors = countFloor(map);
  const lines = [
    `Seed:      ${seed}`,
    `Difficulty: ${preset.name} (depth ${preset.depth}, enemy density ${preset.enemyDensity})`,
    `Map:       ${map.width}x${map.height}, ${floors} floor tiles`,
    `Enemies:   ${preset.enemyCount} (scaled x${preset.enemyScale})`,
    `Items:     ${preset.itemCount}`,
    `Play:      node src/cli.js play --seed ${seed} --difficulty ${preset.name}`,
  ];
  const text = lines.join('\n') + '\n';
  if (args.out) { fs.writeFileSync(args.out, text); process.stdout.write(`Wrote ${args.out}\n`); }
  else process.stdout.write(text);
}


function loadFileOrExit(file, what) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    throw new Error(`could not read ${what} file '${file}': ${err.message}`);
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`invalid ${what} file '${file}': not valid JSON (${err.message})`);
  }
}

async function cmdPlay(args) {
  let game;
  if (args.load) {
    const data = loadFileOrExit(args.load, 'run save');
    try {
      game = loadRun(data);
    } catch (err) {
      throw new Error(`invalid run save '${args.load}': ${err.message}`);
    }
    process.stdout.write(`Loaded run from ${args.load} (seed ${game.seed}, turn ${game.turn})\n`);
  } else {
    const seed = args.seed !== undefined ? String(args.seed) : randomSeed();
    const difficulty = args.difficulty || 'normal';
    game = createGame(seed, { difficulty });
    process.stdout.write(`Seed: ${seed}  Difficulty: ${difficulty}\n`);
  }
  const result = await runLoop(game);
  if (args.save) {
    fs.writeFileSync(args.save, saveRun(result.game));
    process.stdout.write(`Run saved to ${args.save}\n`);
  }
  if (result.editor) {
    process.stdout.write('Opening editor...\n');
    await runEditor({ map: editorMapFromGame(result.game), out: process.stdout });
  }
}

function editorMapFromGame(game) {
  // Convert a game map into an editor map with a start marker at the player.
  const tiles = game.map.tiles.map(row => row.slice());
  tiles[game.player.y][game.player.x] = EDITOR_TILES.START;
  return { width: game.map.width, height: game.map.height, tiles };
}

function blankMap(width = 40, height = 20) {
  const tiles = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      row.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? EDITOR_TILES.WALL : EDITOR_TILES.FLOOR);
    }
    tiles.push(row);
  }
  tiles[Math.floor(height / 2)][Math.floor(width / 2)] = EDITOR_TILES.START;
  return { width, height, tiles };
}

function renderEditor(editor, message = '') {
  const lines = [];
  lines.push(`Editor: ${editor.width}x${editor.height}  tool=${editor.tool}  cursor=${editor.cursor.x},${editor.cursor.y}${editor.dirty ? ' (modified)' : ''}`);
  lines.push('─'.repeat(Math.min(editor.width + 2, 100)));
  for (let y = 0; y < editor.height; y++) {
    let line = '';
    for (let x = 0; x < editor.width; x++) {
      const ch = editor.tiles[y][x];
      if (x === editor.cursor.x && y === editor.cursor.y) line += '@';
      else if (ch === EDITOR_TILES.WALL) line += '#';
      else if (ch === EDITOR_TILES.START) line += 'S';
      else line += '.';
    }
    lines.push(line);
  }
  lines.push('─'.repeat(Math.min(editor.width + 2, 100)));
  lines.push('[arrows/WASD move] [F floor] [B wall] [T start] [Space paint] [Enter save] [Q quit]');
  if (message) lines.push(message);
  return lines.join('\n');
}

async function runEditor({ map, out = process.stdout, input = process.stdin, file = null, saveTarget = null } = {}) {
  const editor = createEditor(map);
  const draw = (msg = '') => {
    out.write('\x1b[2J\x1b[H' + renderEditor(editor, msg) + '\n');
  };
  return new Promise((resolve) => {
    const wasRaw = input.isRaw;
    if (input.setRawMode) input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');
    const cleanup = () => {
      input.removeListener('data', onData);
      if (input.setRawMode) input.setRawMode(wasRaw ?? false);
      input.pause();
    };
    const onData = (chunk) => {
      const raw = chunk.toString();
      const k = (raw === '\r' || raw === '\n') ? 'enter' : normalizeKey(raw);
      if (k === 'q') { cleanup(); resolve({ editor, quit: true }); return; }
      if (k === 'arrowup' || k === 'w' || k === 'k') moveCursor(editor, 0, -1);
      else if (k === 'arrowdown' || k === 's' || k === 'j') moveCursor(editor, 0, 1);
      else if (k === 'arrowleft' || k === 'a' || k === 'h') moveCursor(editor, -1, 0);
      else if (k === 'arrowright' || k === 'd' || k === 'l') moveCursor(editor, 1, 0);
      else if (k === 'f') setTool(editor, 'floor');
      else if (k === 'b') setTool(editor, 'wall');
      else if (k === 'enter' || k === 'return') {
        const target = saveTarget || file || 'map.txt';
        const { backup } = writeWithBackup(target, toASCII(editor));
        draw(`Saved to ${target}${backup ? ` (backup: ${backup})` : ''}`);
        return;
      } else if (k === ' ' || k === 'x') {
        paint(editor, editor.cursor.x, editor.cursor.y);
      } else if (k === 't') {
        setStart(editor, editor.cursor.x, editor.cursor.y);
      }
      draw();
    };
    input.on('data', onData);
    draw();
  });
}

const EDITOR_ASCII_HINT = 'expected an ASCII map: rows of # (wall), . (floor), S (start), 8-200 tiles wide/high';
const EDITOR_JSON_HINT = 'expected a JSON editor-map save ({"type":"editor-map","version":1,"map":{"width":W,"height":H,"tiles":[[...]]}})';

async function cmdEditor(args) {
  let map;
  let file = args.map || null;
  if (file) {
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch (err) {
      throw new Error(`could not read ASCII map file '${file}': ${err.message}\nHint: ${EDITOR_ASCII_HINT}`);
    }
    try {
      map = fromASCII(text);
    } catch (err) {
      throw new Error(`invalid ASCII map '${file}': ${err.message}\nHint: ${EDITOR_ASCII_HINT}`);
    }
  } else if (args.load) {
    let data;
    try {
      data = loadFileOrExit(args.load, 'editor map');
    } catch (err) {
      throw new Error(`${err.message}\nHint: ${EDITOR_JSON_HINT}`);
    }
    let loaded;
    try {
      loaded = loadEditorMap(data);
    } catch (err) {
      throw new Error(`invalid editor map save '${args.load}': ${err.message}\nHint: ${EDITOR_JSON_HINT}`);
    }
    map = { width: loaded.width, height: loaded.height, tiles: loaded.tiles };
    file = args.load;
  } else {
    map = blankMap();
  }
  const result = await runEditor({ map, file, saveTarget: args.out || file });
  if (result.editor && result.editor.dirty && !file && !args.out) {
    // default save path when none was given
    const { backup } = writeWithBackup('map.txt', toASCII(result.editor));
    process.stdout.write(`Saved map.txt${backup ? ` (backup: ${backup})` : ''}\n`);
  } else if (result.editor && result.editor.dirty && args.out) {
    const { backup } = writeWithBackup(args.out, toASCII(result.editor));
    process.stdout.write(`Saved ${args.out}${backup ? ` (backup: ${backup})` : ''}\n`);
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const args = parseArgs(argv);
  const command = args._[0] || 'play';
  if (args.help || args.version || command === 'help') {
    if (args.version) { process.stdout.write(VERSION + '\n'); return; }
    cmdHelp();
    return;
  }
  if (command === 'play') return cmdPlay(args);
  if (command === 'editor') return cmdEditor(args);
  if (command === 'seed') return cmdSeed(args);
  if (command === 'help') return cmdHelp();
  process.stderr.write(`Unknown command: ${command}\n\n`);
  cmdHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  process.stderr.write(`Error: ${err.message}\n`);
  process.exitCode = 1;
});
