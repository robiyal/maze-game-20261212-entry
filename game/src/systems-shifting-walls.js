// systems-shifting-walls.js — every 20 seconds the clockwork turns: a few
// brass panels slide shut and a few slide open. A shift is only allowed
// when the exit and every unclaimed key stay reachable, so the maze can
// betray your route but can never seal you in.

import { bfsDistances, DIRS } from './maze-gen.js';
import { SHIFT_EVERY_SEC } from './levels.js';

export function makeShifter(everySec = SHIFT_EVERY_SEC) {
  return { countdown: everySec, every: everySec, shifts: 0, anim: 0, moved: [], banner: 0 };
}

function setWall(maze, x, y, side, closed) {
  const [dx, dy] = DIRS[side];
  const other = (side + 2) % 4;
  maze.at(x, y).walls[side] = closed;
  const n = maze.at(x + dx, y + dy);
  if (n) n.walls[other] = closed;
}

// Try to move `count` panels. `guard` = {player, exit, keys:[{x,y,taken}]}.
export function shiftWalls(maze, rng, guard, count = 4) {
  const moved = [];
  let guardTries = 0;
  while (moved.length < count && guardTries++ < 80) {
    const x = Math.floor(rng() * maze.cols);
    const y = Math.floor(rng() * maze.rows);
    const side = Math.floor(rng() * 4);
    const [dx, dy] = DIRS[side];
    const nx = x + dx, ny = y + dy;
    if (!maze.at(nx, ny)) continue;
    // Never move a panel touching the player, the exit, or a key cell.
    const touches = (cx, cy) => (cx === x && cy === y) || (cx === nx && cy === ny);
    if (touches(guard.player[0], guard.player[1])) continue;
    if (touches(guard.exit[0], guard.exit[1])) continue;
    if (guard.keys.some((k) => !k.taken && touches(k.x, k.y))) continue;
    const wasClosed = maze.at(x, y).walls[side];
    setWall(maze, x, y, side, !wasClosed);
    // Proof: exit and every remaining key must still be reachable.
    const dist = bfsDistances(maze, guard.player[0], guard.player[1]);
    const ok = dist[guard.exit[1] * maze.cols + guard.exit[0]] >= 0 &&
      guard.keys.every((k) => k.taken || dist[k.y * maze.cols + k.x] >= 0);
    if (!ok) { setWall(maze, x, y, side, wasClosed); continue; }
    moved.push({ x, y, side, opened: wasClosed });
  }
  return moved;
}

// Advance the shift clock; returns the moved panels on the tick it fires.
export function tickShifter(shifter, maze, rng, guard, dt) {
  shifter.countdown -= dt;
  shifter.anim = Math.max(0, shifter.anim - dt);
  shifter.banner = Math.max(0, shifter.banner - dt);
  if (shifter.countdown > 0) return null;
  shifter.countdown += shifter.every;
  shifter.shifts += 1;
  shifter.anim = 0.7;
  shifter.banner = 1.6;
  shifter.moved = shiftWalls(maze, rng, guard, 3 + Math.floor(rng() * 3));
  return shifter.moved;
}
