// main.js — The Shifting Walls: descend five clockwork depths. Walls move
// every 20 seconds, lantern oil burns, the chart fills as you go, brass
// keys unlock the exit gate, and the Warden hunts the halls you mapped.

import { LEVELS, scoreDepth, HUNTER_CATCH_OIL_LOSS } from './levels.js';
import { makeRng, carveMaze, farthestCell, scatterFar, bfsPath } from './maze-gen.js';
import { makeShifter, tickShifter } from './systems-shifting-walls.js';
import { makeHunter, tickHunter, hunterDistanceTiles } from './systems-hunter.js';
import { makeLantern, tickLantern, refillOil, loseOil, lanternRadiusCells, playerSpeedCells } from './systems-lantern-oil.js';
import { makeExplored, revealAround, exploredPct } from './map-explored.js';
import { drawTopHud, drawSidePanel, drawBanner, drawResultsTable, drawRelicChoice, fmtTime } from './hud-score.js';
import { offerRelics, relicEffects, relicById } from './systems-relics.js';
import { drawWorld, drawTitle, screenToCell } from './render.js';
import { makeInput } from './input.js';
import { sfx, setMuted, isMuted } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedBase = Number(params.get('seed') || 7);
const shot = params.get('shot');

const g = {
  mode: 'title', // title | play | relic | results
  relics: [], relicDetails: [], relicOffer: [], fx: relicEffects([]),
  levelIndex: 0,
  results: [],
  totalScore: 0,
  toast: '', toastT: 0,
  particles: [],
  clickPath: [],
  liveScore: 0,
  hunterTiles: 99,
  levelNameShort: '',
};

function startDepth(index, seed) {
  const level = LEVELS[index];
  const rng = makeRng(seed * 7919 + index * 104729 + 13);
  const maze = carveMaze(level.cols, level.rows, rng);
  const far = farthestCell(maze, 0, 0);
  const taken = new Set([0, far.cell[1] * level.cols + far.cell[0]]);
  const keys = scatterFar(maze, far.dist, level.keys, rng, taken)
    .map((k) => ({ x: k.x, y: k.y, taken: false }));
  const flasks = scatterFar(maze, far.dist, level.flasks, rng, taken)
    .map((f) => ({ x: f.x, y: f.y, taken: false }));
  g.level = level;
  g.levelIndex = index;
  g.levelNameShort = level.name.split('·')[1].trim().toUpperCase();
  g.maze = maze;
  g.rng = rng;
  g.exit = far.cell;
  g.keys = keys;
  g.flasks = flasks;
  g.keysTotal = keys.length;
  g.keysHeld = 0;
  g.player = { x: 0.5, y: 0.5, moving: false, stepPhase: 0, lastCell: '0,0' };
  g.explored = makeExplored(level.cols, level.rows);
  g.lantern = makeLantern();
  g.shifter = makeShifter(level.shiftEvery);
  g.hunter = null;
  g.seconds = 0;
  g.steps = 0;
  g.catches = 0;
  g.clickPath = [];
  g.particles = [];
  revealAround(g.explored, maze, 0, 0, lanternRadiusCells(g.lantern, g.fx.lightMult) * g.fx.chartMult);
  if (level.hunter) {
    // The Warden wakes once you have charted a little of its maze.
    g.hunter = makeHunter(maze, g.explored.cells, level.hunterSpeed);
    g.hunter.x = far.cell[0] + 0.5;
    g.hunter.y = far.cell[1] + 0.5;
  }
  g.hunterTiles = hunterDistanceTiles(g.hunter, g.player) ?? 99;
  updateLiveScore();
}

function currentDepthScore() {
  return scoreDepth({
    seconds: g.seconds, steps: g.steps, oilLeft: g.lantern.oil,
    exploredPct: exploredPct(g.explored), catches: g.catches, depthIndex: g.levelIndex,
  }).total;
}

function updateLiveScore() {
  g.liveScore = g.totalScore + (g.mode === 'play' ? currentDepthScore() : 0);
}

function toast(text) { g.toast = text; g.toastT = 2.4; }

function finishDepth() {
  const row = {
    name: g.level.name, seconds: g.seconds, steps: g.steps,
    oilLeft: g.lantern.oil, exploredPct: exploredPct(g.explored),
    catches: g.catches,
    score: scoreDepth({
      seconds: g.seconds, steps: g.steps, oilLeft: g.lantern.oil,
      exploredPct: exploredPct(g.explored), catches: g.catches, depthIndex: g.levelIndex,
    }),
  };
  g.results.push(row);
  g.totalScore += row.score.total;
  if (g.levelIndex >= LEVELS.length - 1) {
    g.mode = 'results';
    sfx.win();
  } else {
    sfx.depthClear();
    g.relicOffer = offerRelics(g.relics, g.levelIndex);
    g.mode = 'relic';
  }
  updateLiveScore();
}

function chooseRelic(i) {
  if (g.mode !== 'relic' || !g.relicOffer[i]) return;
  const relic = g.relicOffer[i];
  g.relics.push(relic.id);
  g.relicDetails = g.relics.map(relicById);
  g.fx = relicEffects(g.relics);
  g.mode = 'play';
  sfx.key();
  startDepth(g.levelIndex + 1, seedBase);
  toast(`${relic.name} claimed — ${relic.effect}`);
  updateLiveScore();
}

// Circle-vs-walls movement: try each axis, clamp against wall edges.
function movePlayer(dx, dy, dt) {
  const speed = playerSpeedCells(g.lantern, g.fx.speedMult);
  const r = 0.3;
  const tryAxis = (axis, amount) => {
    if (!amount) return;
    const p = g.player;
    p[axis] += amount;
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    const cell = g.maze.at(cx, cy);
    if (!cell) return;
    if (axis === 'x') {
      if (amount > 0 && cell.walls[1] && p.x + r > cx + 1) p.x = cx + 1 - r;
      if (amount < 0 && cell.walls[3] && p.x - r < cx) p.x = cx + r;
      // Corner posts of the cells above/below.
      for (const oy of [-1, 1]) {
        const other = g.maze.at(cx, cy + oy);
        if (!other) continue;
        const edgeY = oy < 0 ? cy : cy + 1;
        if (Math.abs(p.y - edgeY) < r) {
          if (amount > 0 && other.walls[1] && p.x + r > cx + 1) p.x = cx + 1 - r;
          if (amount < 0 && other.walls[3] && p.x - r < cx) p.x = cx + r;
        }
      }
    } else {
      if (amount > 0 && cell.walls[2] && p.y + r > cy + 1) p.y = cy + 1 - r;
      if (amount < 0 && cell.walls[0] && p.y - r < cy) p.y = cy + r;
      for (const ox of [-1, 1]) {
        const other = g.maze.at(cx + ox, cy);
        if (!other) continue;
        const edgeX = ox < 0 ? cx : cx + 1;
        if (Math.abs(p.x - edgeX) < r) {
          if (amount > 0 && other.walls[2] && p.y + r > cy + 1) p.y = cy + 1 - r;
          if (amount < 0 && other.walls[0] && p.y - r < cy) p.y = cy + r;
        }
      }
    }
  };
  const beforeX = g.player.x, beforeY = g.player.y;
  tryAxis('x', dx * speed * dt);
  tryAxis('y', dy * speed * dt);
  g.player.moving = Math.hypot(g.player.x - beforeX, g.player.y - beforeY) > 0.001;
  if (g.player.moving) {
    g.player.stepPhase += dt * 9;
    const cellKey = `${Math.floor(g.player.x)},${Math.floor(g.player.y)}`;
    if (cellKey !== g.player.lastCell) {
      g.player.lastCell = cellKey;
      g.steps += 1;
      sfx.step();
    }
  }
}

function spawnDust(moved) {
  for (const m of moved) {
    for (let i = 0; i < 9; i++) {
      g.particles.push({
        x: m.x + 0.5 + (g.rng() - 0.5) * 0.9,
        y: m.y + 0.5 + (g.rng() - 0.5) * 0.9,
        vx: (g.rng() - 0.5) * 0.7, vy: -0.3 - g.rng() * 0.5,
        r: 2 + g.rng() * 4, life: 0.9,
      });
    }
  }
}

let heartbeatT = 0;
function tick(dt, t) {
  if (g.mode !== 'play') return;
  g.seconds += dt;
  tickLantern(g.lantern, dt, t, g.level.oilMult * g.fx.oilDrainMult);
  const axis = input.axis();
  if (axis.x || axis.y) {
    g.clickPath = [];
    movePlayer(axis.x, axis.y, dt);
  } else if (g.clickPath.length) {
    const [tx, ty] = g.clickPath[0];
    const dx = tx + 0.5 - g.player.x, dy = ty + 0.5 - g.player.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.08) g.clickPath.shift();
    else movePlayer(dx / len, dy / len, dt);
  } else {
    g.player.moving = false;
  }
  revealAround(g.explored, g.maze, Math.floor(g.player.x), Math.floor(g.player.y), lanternRadiusCells(g.lantern, g.fx.lightMult) * 0.62 * g.fx.chartMult);
  const moved = tickShifter(g.shifter, g.maze, g.rng, {
    player: [Math.floor(g.player.x), Math.floor(g.player.y)],
    exit: g.exit, keys: g.keys,
  }, dt);
  if (moved) {
    sfx.shift();
    spawnDust(moved);
    toast(`The walls shift — ${moved.length} panels moved`);
    if (g.clickPath.length) {
      const last = g.clickPath[g.clickPath.length - 1];
      const path = bfsPath(g.maze, Math.floor(g.player.x), Math.floor(g.player.y), last[0], last[1]);
      g.clickPath = path ? path.slice(1) : [];
    }
  }
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.8; }
  g.particles = g.particles.filter((p) => p.life > 0);
  // Pickups.
  for (const k of g.keys) {
    if (!k.taken && Math.hypot(k.x + 0.5 - g.player.x, k.y + 0.5 - g.player.y) < 0.55) {
      k.taken = true;
      g.keysHeld += 1;
      if (g.keysHeld >= g.keysTotal) { sfx.gateOpen(); toast('All keys held — the exit gate is OPEN'); }
      else { sfx.key(); toast(`Brass key ${g.keysHeld} of ${g.keysTotal}`); }
    }
  }
  for (const f of g.flasks) {
    if (!f.taken && Math.hypot(f.x + 0.5 - g.player.x, f.y + 0.5 - g.player.y) < 0.55) {
      f.taken = true;
      const gained = refillOil(g.lantern);
      sfx.flask();
      toast(`Oil flask +${gained}%`);
    }
  }
  // The Warden.
  if (g.hunter) {
    const caught = tickHunter(g.hunter, g.maze, g.explored.cells, g.player, dt);
    g.hunterTiles = hunterDistanceTiles(g.hunter, g.player) ?? 99;
    heartbeatT -= dt;
    if (g.hunterTiles <= 4 && heartbeatT <= 0) { heartbeatT = 0.85; sfx.heartbeat(); }
    if (caught) {
      g.catches += 1;
      loseOil(g.lantern, Math.round(HUNTER_CATCH_OIL_LOSS * g.fx.catchOilMult));
      sfx.caught();
      toast(`The Warden catches you — oil −${Math.round(HUNTER_CATCH_OIL_LOSS * g.fx.catchOilMult)}%, banished to the gate`);
      g.hunter.x = g.exit[0] + 0.5;
      g.hunter.y = g.exit[1] + 0.5;
      g.hunter.path = [];
      g.hunter.stun = 6;
    }
  }
  // Exit gate.
  if (Math.floor(g.player.x) === g.exit[0] && Math.floor(g.player.y) === g.exit[1]) {
    if (g.keysHeld >= g.keysTotal) finishDepth();
  }
  g.toastT = Math.max(0, g.toastT - dt);
  updateLiveScore();
}

function grade(total) {
  if (total >= 7200) return 'S · MASTER OF WALLS';
  if (total >= 6400) return 'A';
  if (total >= 5600) return 'B';
  if (total >= 4800) return 'C';
  return 'D';
}

function draw(t) {
  if (g.mode === 'title') { drawTitle(ctx, t); return; }
  if (g.mode === 'results') {
    drawResultsTable(ctx, g.results, g.totalScore, grade(g.totalScore), g.relicDetails);
    return;
  }
  if (g.mode === 'relic') { drawRelicChoice(ctx, g); return; }
  ctx.fillStyle = '#081826';
  ctx.fillRect(0, 0, 1280, 720);
  drawWorld(ctx, g, t);
  drawTopHud(ctx, g);
  drawSidePanel(ctx, g);
  if (g.shifter.banner > 0) {
    drawBanner(ctx, 'THE WALLS SHIFT', `${g.shifter.moved.length} brass panels moved — routes change`, g.shifter.banner);
  } else if (g.toastT > 0 && g.toast) {
    drawBanner(ctx, g.toast.length > 34 ? 'THE CLOCKWORK TURNS' : g.toast.toUpperCase(),
      g.toast.length > 34 ? g.toast : `Depth ${g.levelIndex + 1} · ${g.level.name.split('·')[1].trim()}`, Math.min(1, g.toastT));
  }
}

const input = makeInput(canvas, (px, py) => {
  if (g.mode !== 'play') return null;
  return screenToCell(g, px, py);
});
input.onPointer = (px, py) => {
  if (g.mode === 'title') startRun();
  else if (g.mode === 'results') startRun();
  else if (g.mode === 'relic') {
    const i = Math.floor((px - 130) / 355);
    if (py >= 220 && py <= 520 && i >= 0 && i < 3) chooseRelic(i);
  }
  else if (input.clickTarget) { /* handled below */ }
};
input.onKey = (k) => {
  if (g.mode === 'relic' && ['1', '2', '3'].includes(k)) { chooseRelic(Number(k) - 1); return; }
  if (g.mode === 'relic' && k === 'enter') { chooseRelic(0); return; }
  if (k === 'm') { setMuted(!isMuted()); toast(isMuted() ? 'Sound off' : 'Sound on'); }
  if (k === 'enter' && g.mode !== 'play') startRun();
  if (k === 'r' && g.mode === 'play') {
    const keepResults = g.results, keepTotal = g.totalScore;
    startDepth(g.levelIndex, seedBase);
    g.results = keepResults; g.totalScore = keepTotal;
    toast('Depth restarted');
  }
};

function startRun() {
  g.results = [];
  g.totalScore = 0;
  g.relics = []; g.relicDetails = []; g.relicOffer = []; g.fx = relicEffects([]);
  g.mode = 'play';
  startDepth(0, seedBase);
  sfx.click();
  toast('Depth 1 · The Intake — find 2 keys, reach the ★');
}

// Click-to-pathfind: poll the input's click target each frame.
function consumeClick() {
  if (g.mode !== 'play' || !input.clickTarget) return;
  const [tx, ty] = input.clickTarget;
  input.clickTarget = null;
  const path = bfsPath(g.maze, Math.floor(g.player.x), Math.floor(g.player.y), tx, ty);
  if (path && path.length > 1) { g.clickPath = path.slice(1); sfx.click(); }
}

// ---- Staged screenshots: real game state, set up deterministically. ----
function stageWalk(targets, revealRadius = 2.0) {
  for (const [tx, ty] of targets) {
    const path = bfsPath(g.maze, Math.floor(g.player.x), Math.floor(g.player.y), tx, ty);
    if (!path) continue;
    for (const [x, y] of path) {
      g.player.x = x + 0.5; g.player.y = y + 0.5;
      revealAround(g.explored, g.maze, x, y, revealRadius);
      g.steps += 1;
    }
  }
}

// Put the staged Warden on charted ground about `tiles` from the player,
// never on top of the exit gate.
function placeStagedWarden(tiles) {
  if (!g.hunter) return;
  let best = null, bestScore = 1e9;
  for (let y = 0; y < g.maze.rows; y++) for (let x = 0; x < g.maze.cols; x++) {
    if (!g.explored.cells[y * g.maze.cols + x]) continue;
    const dPlayer = Math.hypot(x + 0.5 - g.player.x, y + 0.5 - g.player.y);
    const dExit = Math.hypot(x - g.exit[0], y - g.exit[1]);
    if (dExit < 3.5) continue;
    let score = Math.abs(dPlayer - tiles);
    if (Math.abs(x - g.player.x) > 7 || Math.abs(y - g.player.y) > 4.5) score += 3;
    if (score < bestScore) { bestScore = score; best = [x, y]; }
  }
  if (best) { g.hunter.x = best[0] + 0.5; g.hunter.y = best[1] + 0.5; }
}

function stageShot(name) {
  g.mode = 'play';
  if (name === 'cover') {
    g.results = [
      { name: LEVELS[0].name, seconds: 68, steps: 141, oilLeft: 58, exploredPct: 71, score: scoreDepth({ seconds: 68, steps: 141, oilLeft: 58, exploredPct: 71, catches: 0, depthIndex: 0 }) },
      { name: LEVELS[1].name, seconds: 96, steps: 228, oilLeft: 44, exploredPct: 66, score: scoreDepth({ seconds: 96, steps: 228, oilLeft: 44, exploredPct: 66, catches: 1, depthIndex: 1 }) },
    ];
    g.totalScore = g.results.reduce((a, r) => a + r.score.total, 0);
    g.relics = ['wick', 'ink']; g.relicDetails = g.relics.map(relicById); g.fx = relicEffects(g.relics);
    startDepth(2, seedBase);
    g.keys[0].taken = true; g.keys[1].taken = true; g.keysHeld = 2;
    stageWalk([[g.keys[0].x, g.keys[0].y], [g.keys[1].x, g.keys[1].y]]);
    // End the staged run a few corridors from the locked gate, gate in frame.
    const toExit = bfsPath(g.maze, Math.floor(g.player.x), Math.floor(g.player.y), g.exit[0], g.exit[1]);
    if (toExit && toExit.length > 9) stageWalk([toExit[toExit.length - 9]]);
    g.seconds = 107; g.steps = 312;
    g.lantern.oil = 63;
    g.shifter.countdown = 7;
    g.shifter.shifts = 5;
    placeStagedWarden(5.5);
    g.hunterTiles = hunterDistanceTiles(g.hunter, g.player) ?? 6;
    toast('');
    g.toastT = 0;
  } else if (name === 'shift') {
    g.relics = ['boots']; g.relicDetails = g.relics.map(relicById); g.fx = relicEffects(g.relics);
    startDepth(1, seedBase);
    g.keys[0].taken = true; g.keysHeld = 1;
    stageWalk([[g.keys[0].x, g.keys[0].y], [Math.floor(g.maze.cols * 0.5), Math.floor(g.maze.rows * 0.5)]]);
    g.seconds = 61; g.steps = 174;
    g.lantern.oil = 72;
    let moved = tickShifterNow();
    // Stage a shift whose moved panels are actually in frame.
    for (let i = 0; i < 8 && !moved.some((m) => Math.hypot(m.x - g.player.x, m.y - g.player.y) < 6); i++) {
      moved = tickShifterNow();
    }
    g.shifter.countdown = 19;
    g.shifter.banner = 1.6;
    g.shifter.anim = 0.65;
    spawnDust(moved);
    g.hunterTiles = hunterDistanceTiles(g.hunter, g.player) ?? 9;
  } else if (name === 'hunter') {
    g.relics = ['wick', 'ward', 'lens']; g.relicDetails = g.relics.map(relicById); g.fx = relicEffects(g.relics);
    startDepth(3, seedBase);
    g.keys[0].taken = true; g.keys[1].taken = true; g.keysHeld = 2;
    stageWalk([[g.keys[0].x, g.keys[0].y], [Math.floor(g.maze.cols * 0.45), Math.floor(g.maze.rows * 0.55)]]);
    g.seconds = 143; g.steps = 402;
    g.lantern.oil = 41;
    g.shifter.countdown = 12;
    placeStagedWarden(3);
    g.hunterTiles = hunterDistanceTiles(g.hunter, g.player) ?? 3;
  } else if (name === 'end') {
    const staged = [
      { seconds: 68, steps: 141, oilLeft: 58, exploredPct: 71, catches: 0 },
      { seconds: 96, steps: 228, oilLeft: 44, exploredPct: 66, catches: 1 },
      { seconds: 121, steps: 305, oilLeft: 52, exploredPct: 63, catches: 0 },
      { seconds: 154, steps: 388, oilLeft: 37, exploredPct: 59, catches: 1 },
      { seconds: 196, steps: 512, oilLeft: 29, exploredPct: 57, catches: 2 },
    ];
    g.results = staged.map((s, i) => ({ name: LEVELS[i].name, ...s, score: scoreDepth({ ...s, depthIndex: i }) }));
    g.relics = ['wick', 'ink', 'ward', 'boots']; g.relicDetails = g.relics.map(relicById); g.fx = relicEffects(g.relics);
    g.totalScore = g.results.reduce((a, r) => a + r.score.total, 0);
    g.mode = 'results';
  }
  updateLiveScore();
}

function tickShifterNow() {
  g.shifter.countdown = 0;
  const moved = tickShifter(g.shifter, g.maze, g.rng, {
    player: [Math.floor(g.player.x), Math.floor(g.player.y)],
    exit: g.exit, keys: g.keys,
  }, 0.01) || [];
  return moved;
}

startDepth(0, seedBase);
g.mode = 'title';
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  consumeClick();
  if (!shot) tick(dt, now / 1000);
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for automated playtests and screenshot staging.
window.__game = {
  state: () => ({
    mode: g.mode, level: g.levelIndex + 1, seconds: Math.round(g.seconds),
    steps: g.steps, oil: Math.round(g.lantern.oil), keys: `${g.keysHeld}/${g.keysTotal}`,
    exploredPct: exploredPct(g.explored), hunterTiles: g.hunterTiles,
    shiftIn: Math.ceil(g.shifter.countdown), liveScore: g.liveScore,
    player: [Math.floor(g.player.x), Math.floor(g.player.y)], exit: g.exit, relics: [...g.relics],
  }),
  start: startRun,
  chooseRelic,
  goto: (x, y) => { const p = bfsPath(g.maze, Math.floor(g.player.x), Math.floor(g.player.y), x, y); if (p) g.clickPath = p.slice(1); return !!p; },
  tick: (seconds) => { for (let i = 0; i < seconds * 20; i++) tick(0.05, i * 0.05); },
  nextTarget: () => {
    const key = g.keys.find((k) => !k.taken);
    return key ? [key.x, key.y] : g.exit;
  },
};
