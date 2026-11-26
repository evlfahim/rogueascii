// Built-in ASCII map editor model. UI-free and deterministic.
// Supports load/save of ASCII maps, tile painting, and bounds validation.

export const EDITOR_TILES = { WALL: '#', FLOOR: '.', START: 'S' };
export const EDITOR_LIMITS = { minWidth: 8, maxWidth: 200, minHeight: 8, maxHeight: 200 };

export function createEditor(map) {
  const parsed = typeof map === 'string' ? fromASCII(map) : map;
  if (!parsed || !Array.isArray(parsed.tiles)) throw new Error('invalid map');
  const validation = validateMap(parsed);
  if (!validation.ok) throw new Error('invalid map: ' + validation.errors.join('; '));
  return {
    width: parsed.width,
    height: parsed.height,
    tiles: parsed.tiles.map(row => row.slice()),
    cursor: { x: 0, y: 0 },
    tool: 'floor',
    dirty: false,
  };
}

export function validateMap(map) {
  const errors = [];
  if (!map || typeof map !== 'object') return { ok: false, errors: ['map must be an object'] };
  const { width, height, tiles } = map;
  if (!Number.isInteger(width) || !Number.isInteger(height)) errors.push('width/height must be integers');
  if (!Array.isArray(tiles)) { errors.push('tiles must be an array'); return { ok: false, errors }; }
  if (tiles.length !== height) errors.push(`expected ${height} rows, got ${tiles.length}`);
  if (width < EDITOR_LIMITS.minWidth || width > EDITOR_LIMITS.maxWidth) errors.push(`width ${width} out of range ${EDITOR_LIMITS.minWidth}..${EDITOR_LIMITS.maxWidth}`);
  if (height < EDITOR_LIMITS.minHeight || height > EDITOR_LIMITS.maxHeight) errors.push(`height ${height} out of range ${EDITOR_LIMITS.minHeight}..${EDITOR_LIMITS.maxHeight}`);
  for (let y = 0; y < tiles.length; y++) {
    if (!Array.isArray(tiles[y])) { errors.push(`row ${y} is not an array`); continue; }
    if (tiles[y].length !== width) errors.push(`row ${y} has width ${tiles[y].length}, expected ${width}`);
    for (let x = 0; x < tiles[y].length; x++) {
      const t = tiles[y][x];
      if (t !== EDITOR_TILES.WALL && t !== EDITOR_TILES.FLOOR && t !== EDITOR_TILES.START) {
        errors.push(`invalid tile '${t}' at ${x},${y}`);
        break;
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export function inBounds(editor, x, y) {
  return x >= 0 && y >= 0 && x < editor.width && y < editor.height;
}

export function paint(editor, x, y, tool = editor.tool) {
  if (!inBounds(editor, x, y)) return { ok: false, error: 'out of bounds' };
  if (tool !== 'floor' && tool !== 'wall') return { ok: false, error: 'unknown tool' };
  const tile = tool === 'wall' ? EDITOR_TILES.WALL : EDITOR_TILES.FLOOR;
  if (editor.tiles[y][x] === EDITOR_TILES.START && tool === 'wall') {
    // don't erase the start marker by accident
    return { ok: false, error: 'cannot paint wall over start marker' };
  }
  if (editor.tiles[y][x] !== tile) {
    editor.tiles[y][x] = tile;
    editor.dirty = true;
  }
  return { ok: true };
}

export function paintLine(editor, x0, y0, x1, y1, tool = editor.tool) {
  // Bresenham line, paints each cell
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  const results = [];
  for (;;) {
    results.push(paint(editor, x, y, tool));
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return results;
}

export function moveCursor(editor, dx, dy) {
  editor.cursor.x = Math.max(0, Math.min(editor.width - 1, editor.cursor.x + dx));
  editor.cursor.y = Math.max(0, Math.min(editor.height - 1, editor.cursor.y + dy));
  return editor.cursor;
}

export function setTool(editor, tool) {
  if (tool !== 'floor' && tool !== 'wall') throw new Error('tool must be floor or wall');
  editor.tool = tool;
  return editor.tool;
}

export function setStart(editor, x, y) {
  if (!inBounds(editor, x, y)) return { ok: false, error: 'out of bounds' };
  for (let yy = 0; yy < editor.height; yy++)
    for (let xx = 0; xx < editor.width; xx++)
      if (editor.tiles[yy][xx] === EDITOR_TILES.START) editor.tiles[yy][xx] = EDITOR_TILES.FLOOR;
  editor.tiles[y][x] = EDITOR_TILES.START;
  editor.dirty = true;
  return { ok: true };
}

export function findStart(editor) {
  for (let y = 0; y < editor.height; y++)
    for (let x = 0; x < editor.width; x++)
      if (editor.tiles[y][x] === EDITOR_TILES.START) return { x, y };
  return null;
}

export function toASCII(editor) {
  return editor.tiles.map(row => row.join('')).join('\n') + '\n';
}

export function fromASCII(text) {
  if (typeof text !== 'string') throw new Error('map text must be a string');
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (lines.length === 0) throw new Error('empty map');
  const height = lines.length;
  const width = lines[0].length;
  if (width === 0) throw new Error('empty map');
  const tiles = lines.map((line, i) => {
    if (line.length !== width) throw new Error(`row ${i} has width ${line.length}, expected ${width}`);
    return line.split('');
  });
  const map = { width, height, tiles };
  const validation = validateMap(map);
  if (!validation.ok) throw new Error('invalid map: ' + validation.errors.join('; '));
  return map;
}

export function editorToMap(editor) {
  // Strip the start marker into a plain map (start kept as floor) for game use
  const tiles = editor.tiles.map(row => row.map(t => (t === EDITOR_TILES.START ? EDITOR_TILES.FLOOR : t)));
  return { width: editor.width, height: editor.height, tiles };
}
