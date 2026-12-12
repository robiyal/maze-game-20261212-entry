// maze-gen.js — seeded maze carving (recursive backtracker + loop punches),
// breadth-first distances, and the connectivity proof the shifting walls
// must pass before any panel is allowed to move.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// A cell: walls as [north, east, south, west] booleans.
export function carveMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) cells.push({ x, y, walls: [true, true, true, true], seen: false });
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  stack[0].seen = true;
  const dirs = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => { const n = at(cur.x + dx, cur.y + dy); return n && !n.seen; });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy, side, other] = options[Math.floor(rng() * options.length)];
    const next = at(cur.x + dx, cur.y + dy);
    cur.walls[side] = false;
    next.walls[other] = false;
    next.seen = true;
    stack.push(next);
  }
  // Punch loops so a shifted wall can close a route without sealing the maze.
  const loops = Math.floor(cols * rows / 14);
  for (let i = 0; i < loops; i++) {
    const c = cells[Math.floor(rng() * cells.length)];
    const side = Math.floor(rng() * 4);
    const [dx, dy, , other] = dirs[side];
    const n = at(c.x + dx, c.y + dy);
    if (n && c.walls[side]) { c.walls[side] = false; n.walls[other] = false; }
  }
  return { cols, rows, cells, at };
}

export const DIRS = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];

// BFS distances over open passages; -1 where unreachable.
export function bfsDistances(maze, sx, sy, passable = () => true) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [[sx, sy]];
  dist[sy * maze.cols + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const cell = maze.at(x, y);
    for (const [dx, dy, side] of DIRS) {
      if (cell.walls[side]) continue;
      const nx = x + dx, ny = y + dy;
      if (!maze.at(nx, ny) || dist[ny * maze.cols + nx] >= 0 || !passable(nx, ny)) continue;
      dist[ny * maze.cols + nx] = dist[y * maze.cols + x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// Shortest open route from (sx,sy) to (tx,ty) as a list of cells, or null.
export function bfsPath(maze, sx, sy, tx, ty, passable = () => true) {
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [[sx, sy]];
  prev[sy * maze.cols + sx] = -1;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === tx && y === ty) break;
    const cell = maze.at(x, y);
    for (const [dx, dy, side] of DIRS) {
      if (cell.walls[side]) continue;
      const nx = x + dx, ny = y + dy;
      if (!maze.at(nx, ny) || prev[ny * maze.cols + nx] !== -2 || !passable(nx, ny)) continue;
      prev[ny * maze.cols + nx] = y * maze.cols + x;
      queue.push([nx, ny]);
    }
  }
  if (prev[ty * maze.cols + tx] === -2) return null;
  const path = [];
  let cur = ty * maze.cols + tx;
  while (cur !== -1) { path.push([cur % maze.cols, Math.floor(cur / maze.cols)]); cur = prev[cur]; }
  return path.reverse();
}

// The farthest reachable cell from a start: where the exit gate belongs.
export function farthestCell(maze, sx, sy) {
  const dist = bfsDistances(maze, sx, sy);
  let best = [sx, sy], bestD = -1;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const d = dist[y * maze.cols + x];
    if (d > bestD) { bestD = d; best = [x, y]; }
  }
  return { cell: best, distance: bestD, dist };
}

// Scatter pickups on far, spread-out cells (keys must be worth the detour).
export function scatterFar(maze, dist, count, rng, taken) {
  const pool = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const d = dist[y * maze.cols + x];
    if (d > 6 && !taken.has(y * maze.cols + x)) pool.push({ x, y, d });
  }
  pool.sort((a, b) => b.d - a.d);
  const picks = [];
  const band = pool.slice(0, Math.max(count * 8, 16));
  while (picks.length < count && band.length) {
    const i = Math.floor(rng() * band.length);
    const pick = band.splice(i, 1)[0];
    if (picks.some((p) => Math.abs(p.x - pick.x) + Math.abs(p.y - pick.y) < 5)) continue;
    picks.push(pick);
    taken.add(pick.y * maze.cols + pick.x);
  }
  // Relax the spread rather than ever ship fewer pickups than promised.
  for (const pick of pool) {
    if (picks.length >= count) break;
    if (taken.has(pick.y * maze.cols + pick.x)) continue;
    picks.push(pick);
    taken.add(pick.y * maze.cols + pick.x);
  }
  return picks;
}
