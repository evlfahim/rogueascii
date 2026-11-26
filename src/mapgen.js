// Procedural dungeon generation. UI-free, deterministic per seed.
import { createRng } from './rng.js';

export const TILE = { WALL: '#', FLOOR: '.' };

export function generateMap(seed = 0, options = {}) {
  const width = options.width ?? 64;
  const height = options.height ?? 40;
  const roomCount = options.roomCount ?? 10;
  const minRoom = options.minRoom ?? 4;
  const maxRoom = options.maxRoom ?? 10;
  const maxAttempts = options.maxAttempts ?? 200;
  if (!Number.isInteger(width) || width < 16 || width > 200) throw new Error('width must be an integer 16..200');
  if (!Number.isInteger(height) || height < 16 || height > 200) throw new Error('height must be an integer 16..200');
  if (!Number.isInteger(roomCount) || roomCount < 2 || roomCount > 60) throw new Error('roomCount must be an integer 2..60');

  const rng = createRng(seed);
  const tiles = Array.from({ length: height }, () => Array(width).fill(TILE.WALL));
  const rooms = [];

  let attempts = 0;
  while (rooms.length < roomCount && attempts < maxAttempts) {
    attempts++;
    const w = rng.int(minRoom, maxRoom);
    const h = rng.int(minRoom, maxRoom);
    const x = rng.int(1, width - w - 2);
    const y = rng.int(1, height - h - 2);
    const overlaps = rooms.some(r =>
      x - 1 < r.x + r.w && x + w + 1 > r.x && y - 1 < r.y + r.h && y + h + 1 > r.y
    );
    if (overlaps) continue;
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) tiles[yy][xx] = TILE.FLOOR;
    rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }
  if (rooms.length < 2) throw new Error('failed to place enough rooms');

  // Connect rooms sequentially with L-shaped corridors (plus a few extra loops).
  const centers = rooms.map(r => ({ x: r.cx, y: r.cy }));
  const corridors = [];
  for (let i = 1; i < rooms.length; i++) corridors.push([centers[i - 1], centers[i]]);
  // extra loop corridors for a more organic dungeon
  const extra = Math.floor(rooms.length / 3);
  for (let i = 0; i < extra; i++) {
    const a = rng.int(0, rooms.length - 1);
    const b = rng.int(0, rooms.length - 1);
    if (a !== b) corridors.push([centers[a], centers[b]]);
  }
  for (const [a, b] of corridors) {
    let { x, y } = a;
    const horizontalFirst = rng.chance(0.5);
    const carveH = () => { while (x !== b.x) { tiles[y][x] = TILE.FLOOR; x += Math.sign(b.x - x); } };
    const carveV = () => { while (y !== b.y) { tiles[y][x] = TILE.FLOOR; y += Math.sign(b.y - y); } };
    if (horizontalFirst) { carveH(); carveV(); } else { carveV(); carveH(); }
    tiles[b.y][b.x] = TILE.FLOOR;
  }

  return { width, height, tiles, rooms, seed: String(seed), roomCount: rooms.length };
}

export function isFloor(map, x, y) {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  return map.tiles[y][x] === TILE.FLOOR;
}

// Flood fill from (x,y); returns number of reachable floor tiles.
export function reachableFloorCount(map, x, y) {
  if (!isFloor(map, x, y)) return 0;
  const seen = new Set([`${x},${y}`]);
  const stack = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      const key = `${nx},${ny}`;
      if (seen.has(key) || !isFloor(map, nx, ny)) continue;
      seen.add(key);
      stack.push([nx, ny]);
    }
  }
  return seen.size;
}

export function countFloor(map) {
  let n = 0;
  for (const row of map.tiles) for (const t of row) if (t === TILE.FLOOR) n++;
  return n;
}
