// systems-hunter.js — the Warden hunts only through corridors you have
// already mapped: every cell you explore is a road it may use, so mapping
// the maze arms your pursuer. Unexplored dark is the only safe country.

import { bfsPath } from './maze-gen.js';

export function makeHunter(maze, explored, speed) {
  // Spawn on the explored cell farthest from the start, or the far corner.
  let sx = maze.cols - 1, sy = maze.rows - 1, best = -1;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if (!explored[y * maze.cols + x]) continue;
    const d = x + y;
    if (d > best) { best = d; sx = x; sy = y; }
  }
  return { x: sx + 0.5, y: sy + 0.5, speed, path: [], repath: 0, catches: 0, active: true, stepPhase: 0, stun: 5 };
}

// Where the Warden wants to go: your cell if it is mapped, else the mapped
// cell nearest to you — it waits at the edge of your knowledge.
function huntTarget(maze, explored, px, py) {
  if (explored[py * maze.cols + px]) return [px, py];
  let best = null, bestD = 1e9;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if (!explored[y * maze.cols + x]) continue;
    const d = Math.abs(x - px) + Math.abs(y - py);
    if (d < bestD) { bestD = d; best = [x, y]; }
  }
  return best;
}

export function tickHunter(hunter, maze, explored, player, dt) {
  if (!hunter || !hunter.active) return false;
  if (hunter.stun > 0) { hunter.stun -= dt; return false; }
  hunter.repath -= dt;
  const hx = Math.floor(hunter.x), hy = Math.floor(hunter.y);
  const px = Math.floor(player.x), py = Math.floor(player.y);
  if (hunter.repath <= 0) {
    hunter.repath = 0.45;
    const target = huntTarget(maze, explored, px, py);
    if (target) {
      const path = bfsPath(maze, hx, hy, target[0], target[1],
        (x, y) => explored[y * maze.cols + x] || (x === hx && y === hy));
      if (path) hunter.path = path.slice(1);
    }
  }
  const next = hunter.path[0];
  if (next) {
    const tx = next[0] + 0.5, ty = next[1] + 0.5;
    const dx = tx - hunter.x, dy = ty - hunter.y;
    const len = Math.hypot(dx, dy);
    const step = hunter.speed * dt;
    hunter.stepPhase += dt * 7;
    if (len <= step) { hunter.x = tx; hunter.y = ty; hunter.path.shift(); }
    else { hunter.x += (dx / len) * step; hunter.y += (dy / len) * step; }
  }
  const caught = Math.hypot(hunter.x - player.x, hunter.y - player.y) < 0.45;
  if (caught) hunter.catches += 1;
  return caught;
}

export function hunterDistanceTiles(hunter, player) {
  if (!hunter) return null;
  return Math.round(Math.hypot(hunter.x - player.x, hunter.y - player.y));
}
