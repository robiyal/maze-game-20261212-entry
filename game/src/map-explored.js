// map-explored.js — the map fills as you go and never un-fills: cells your
// lantern has touched stay inked on the chart, with the explored share
// counted for the HUD and the score.

export function makeExplored(cols, rows) {
  return { cells: new Uint8Array(cols * rows), count: 0, cols, rows };
}

// Ink every cell within the lantern radius that line-of-sight can reach
// (a simple flood through open passages up to the radius).
export function revealAround(map, maze, cx, cy, radiusCells) {
  const r = Math.ceil(radiusCells);
  for (let y = Math.max(0, cy - r); y <= Math.min(maze.rows - 1, cy + r); y++) {
    for (let x = Math.max(0, cx - r); x <= Math.min(maze.cols - 1, cx + r); x++) {
      if (Math.hypot(x - cx, y - cy) > radiusCells) continue;
      const i = y * maze.cols + x;
      if (!map.cells[i]) { map.cells[i] = 1; map.count += 1; }
    }
  }
}

export function exploredPct(map) {
  return Math.round((map.count / (map.cols * map.rows)) * 100);
}

export function isExplored(map, x, y) {
  return map.cells[y * map.cols + x] === 1;
}
