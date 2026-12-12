// render.js — brass panels and teal stone under a shrinking lantern: the
// maze reads instantly, explored halls stay dimly charted, unexplored
// dark stays dark, and the exit gate glows green through it all.

import { VIEW, CELL } from './hud-score.js';
import { lanternRadiusCells } from './systems-lantern-oil.js';

function camera(g) {
  const mazeW = g.maze.cols * CELL, mazeH = g.maze.rows * CELL;
  let cx = g.player.x * CELL - VIEW.w / 2;
  let cy = g.player.y * CELL - VIEW.h / 2;
  cx = mazeW <= VIEW.w ? (mazeW - VIEW.w) / 2 : Math.max(0, Math.min(mazeW - VIEW.w, cx));
  cy = mazeH <= VIEW.h ? (mazeH - VIEW.h) / 2 : Math.max(0, Math.min(mazeH - VIEW.h, cy));
  return { cx, cy };
}

export function screenToCell(g, px, py) {
  const { cx, cy } = camera(g);
  const x = Math.floor((px - VIEW.x + cx) / CELL);
  const y = Math.floor((py - VIEW.y + cy) / CELL);
  if (x < 0 || y < 0 || x >= g.maze.cols || y >= g.maze.rows) return null;
  return [x, y];
}

function drawFloor(ctx, g, cam) {
  const radius = lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1);
  const x0 = Math.max(0, Math.floor(cam.cx / CELL) - 1);
  const y0 = Math.max(0, Math.floor(cam.cy / CELL) - 1);
  const x1 = Math.min(g.maze.cols - 1, x0 + Math.ceil(VIEW.w / CELL) + 2);
  const y1 = Math.min(g.maze.rows - 1, y0 + Math.ceil(VIEW.h / CELL) + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = VIEW.x + x * CELL - cam.cx;
    const py = VIEW.y + y * CELL - cam.cy;
    const dist = Math.hypot(x + 0.5 - g.player.x, y + 0.5 - g.player.y);
    const lit = Math.max(0, 1 - dist / (radius + 0.6));
    const seen = g.explored.cells[y * g.maze.cols + x];
    if (!seen && lit <= 0.02) {
      ctx.fillStyle = '#050d14';
      ctx.fillRect(px, py, CELL, CELL);
      continue;
    }
    const base = (x + y) % 2 === 0 ? g.level.floor : g.level.floorAlt;
    const bright = seen ? Math.max(0.58, 0.45 + lit * 0.9) : 0.15 + lit * 1.05;
    ctx.fillStyle = `rgb(${Math.min(255, base[0] * bright + lit * 60)},${Math.min(255, base[1] * bright + lit * 38)},${Math.min(255, base[2] * bright)})`;
    ctx.fillRect(px, py, CELL, CELL);
    ctx.strokeStyle = 'rgba(6,20,24,0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
    if (seen && lit > 0.25) {
      ctx.fillStyle = 'rgba(255,217,122,0.16)';
      ctx.beginPath();
      ctx.arc(px + CELL / 2, py + CELL / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function wallSegment(ctx, x1, y1, x2, y2, bright, hot, wall = [224, 170, 78]) {
  ctx.strokeStyle = hot ? '#7df3ff' : `rgb(${Math.round(wall[0] * 0.55 * bright + 30)},${Math.round(wall[1] * 0.55 * bright + 20)},${Math.round(wall[2] * 0.55 * bright + 10)})`;
  ctx.lineWidth = hot ? 13 : 11;
  ctx.lineCap = 'square';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = hot ? '#e8fdff' : `rgb(${Math.min(255, Math.round(wall[0] * bright + 25))},${Math.min(255, Math.round(wall[1] * bright + 20))},${Math.min(255, Math.round(wall[2] * bright + 12))})`;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x1, y1 - 2); ctx.lineTo(x2, y2 - 2); ctx.stroke();
}

function drawWalls(ctx, g, cam) {
  const radius = lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1);
  const hot = new Set();
  if (g.shifter.anim > 0) for (const m of g.shifter.moved) hot.add(`${m.x},${m.y},${m.side}`);
  const x0 = Math.max(0, Math.floor(cam.cx / CELL) - 1);
  const y0 = Math.max(0, Math.floor(cam.cy / CELL) - 1);
  const x1 = Math.min(g.maze.cols - 1, x0 + Math.ceil(VIEW.w / CELL) + 2);
  const y1 = Math.min(g.maze.rows - 1, y0 + Math.ceil(VIEW.h / CELL) + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const cell = g.maze.at(x, y);
    const px = VIEW.x + x * CELL - cam.cx;
    const py = VIEW.y + y * CELL - cam.cy;
    const dist = Math.hypot(x + 0.5 - g.player.x, y + 0.5 - g.player.y);
    const lit = Math.max(0, 1 - dist / (radius + 0.6));
    const seen = g.explored.cells[y * g.maze.cols + x];
    if (!seen && lit <= 0.02) continue;
    const bright = seen ? Math.max(0.62, 0.45 + lit * 0.9) : 0.2 + lit;
    if (cell.walls[0]) wallSegment(ctx, px, py, px + CELL, py, bright, hot.has(`${x},${y},0`), g.level.wall);
    if (cell.walls[3]) wallSegment(ctx, px, py, px, py + CELL, bright, hot.has(`${x},${y},3`), g.level.wall);
    if (y === g.maze.rows - 1 && cell.walls[2]) wallSegment(ctx, px, py + CELL, px + CELL, py + CELL, bright, false, g.level.wall);
    if (x === g.maze.cols - 1 && cell.walls[1]) wallSegment(ctx, px + CELL, py, px + CELL, py + CELL, bright, false, g.level.wall);
  }
}

function drawKey(ctx, px, py, t) {
  const bob = Math.sin(t * 3 + px) * 3;
  const glow = ctx.createRadialGradient(px, py + bob, 2, px, py + bob, 34);
  glow.addColorStop(0, 'rgba(255,210,62,0.55)');
  glow.addColorStop(1, 'rgba(255,210,62,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - 34, py + bob - 34, 68, 68);
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-8, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(12, 8); ctx.moveTo(18, 0); ctx.lineTo(18, 9); ctx.stroke();
  ctx.restore();
}

function drawFlask(ctx, px, py, t) {
  const bob = Math.sin(t * 2.4 + py) * 2.5;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-6, -14); ctx.lineTo(6, -14); ctx.lineTo(6, -6);
  ctx.quadraticCurveTo(14, 2, 12, 12);
  ctx.quadraticCurveTo(10, 18, 0, 18);
  ctx.quadraticCurveTo(-10, 18, -12, 12);
  ctx.quadraticCurveTo(-14, 2, -6, -6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe1b0';
  ctx.fillRect(-4, 2, 8, 10);
  ctx.restore();
}

function drawExit(ctx, g, cam, t) {
  const px = VIEW.x + (g.exit[0] + 0.5) * CELL - cam.cx;
  const py = VIEW.y + (g.exit[1] + 0.5) * CELL - cam.cy;
  const open = g.keysHeld >= g.keysTotal;
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  const glow = ctx.createRadialGradient(px, py, 4, px, py, 58);
  glow.addColorStop(0, open ? `rgba(125,255,154,${0.55 * pulse})` : `rgba(255,93,71,${0.4 * pulse})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - 58, py - 58, 116, 116);
  ctx.fillStyle = open ? '#1d7a44' : '#7a2d1d';
  ctx.fillRect(px - 19, py - 24, 38, 48);
  ctx.strokeStyle = open ? '#7dff9a' : '#ff8a5c';
  ctx.lineWidth = 4;
  ctx.strokeRect(px - 19, py - 24, 38, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★', px, py + 4);
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = open ? '#7dff9a' : '#ffb59a';
  ctx.fillText(open ? 'EXIT OPEN' : `LOCKED ${g.keysHeld}/${g.keysTotal}`, px, py + 42);
  ctx.textAlign = 'left';
}

function drawPlayer(ctx, g, cam, t) {
  const px = VIEW.x + g.player.x * CELL - cam.cx;
  const py = VIEW.y + g.player.y * CELL - cam.cy;
  ctx.save(); ctx.translate(px, py); ctx.scale(1.3, 1.3); ctx.translate(-px, -py);
  const bob = g.player.moving ? Math.abs(Math.sin(g.player.stepPhase)) * 4 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 20, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#d95436';
  ctx.beginPath();
  ctx.moveTo(px, py - 22 - bob);
  ctx.quadraticCurveTo(px + 17, py - 6 - bob, px + 14, py + 20);
  ctx.lineTo(px - 14, py + 20);
  ctx.quadraticCurveTo(px - 17, py - 6 - bob, px, py - 22 - bob);
  ctx.fill();
  ctx.fillStyle = '#f2c894';
  ctx.beginPath(); ctx.arc(px, py - 13 - bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8c2f1c';
  ctx.beginPath(); ctx.arc(px, py - 16 - bob, 10, Math.PI, Math.PI * 2); ctx.fill();
  // Lantern in hand, swinging.
  const sway = Math.sin(t * 5) * (g.player.moving ? 5 : 2);
  const lx = px + 20 + sway, ly = py + 6 - bob;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 46, ly - 46, 92, 92);
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(lx - 7, ly - 10, 14, 20);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(lx - 4, ly - 6, 8, 12);
  ctx.restore();
}

function drawHunter(ctx, g, cam, t) {
  if (!g.hunter) return;
  const hx = Math.floor(g.hunter.x), hy = Math.floor(g.hunter.y);
  const dist = Math.hypot(g.hunter.x - g.player.x, g.hunter.y - g.player.y);
  if (!g.explored.cells[hy * g.maze.cols + hx] && dist > lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1)) return;
  const px = VIEW.x + g.hunter.x * CELL - cam.cx;
  const py = VIEW.y + g.hunter.y * CELL - cam.cy;
  ctx.save(); ctx.translate(px, py); ctx.scale(1.3, 1.3); ctx.translate(-px, -py);
  const hover = Math.sin(t * 3.2) * 4;
  const glow = ctx.createRadialGradient(px, py, 4, px, py, 54);
  glow.addColorStop(0, 'rgba(255,60,60,0.4)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - 54, py - 54, 108, 108);
  ctx.fillStyle = '#14101f';
  ctx.beginPath();
  ctx.moveTo(px, py - 30 + hover);
  ctx.quadraticCurveTo(px + 22, py - 12 + hover, px + 17, py + 24 + hover);
  ctx.lineTo(px + 8, py + 15 + hover);
  ctx.lineTo(px, py + 26 + hover);
  ctx.lineTo(px - 8, py + 15 + hover);
  ctx.lineTo(px - 17, py + 24 + hover);
  ctx.quadraticCurveTo(px - 22, py - 12 + hover, px, py - 30 + hover);
  ctx.fill();
  ctx.strokeStyle = '#5a3d99';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Burning eyes track the player.
  const ang = Math.atan2(g.player.y - g.hunter.y, g.player.x - g.hunter.x);
  const ex = Math.cos(ang) * 3, ey = Math.sin(ang) * 2;
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(px - 7 + ex, py - 14 + hover + ey, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 7 + ex, py - 14 + hover + ey, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARDEN', px, py - 40 + hover);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawWorld(ctx, g, t) {
  ctx.fillStyle = '#050d14';
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  const cam = camera(g);
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  if (g.shifter.anim > 0.45) {
    const shake = (g.shifter.anim - 0.45) * 14;
    ctx.translate(Math.sin(t * 90) * shake, Math.cos(t * 77) * shake);
  }
  drawFloor(ctx, g, cam);
  // Click-path breadcrumbs.
  if (g.clickPath && g.clickPath.length) {
    ctx.fillStyle = 'rgba(159,232,255,0.75)';
    for (const [x, y] of g.clickPath) {
      ctx.beginPath();
      ctx.arc(VIEW.x + (x + 0.5) * CELL - cam.cx, VIEW.y + (y + 0.5) * CELL - cam.cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const k of g.keys) {
    if (k.taken) continue;
    const seen = g.explored.cells[k.y * g.maze.cols + k.x];
    const dist = Math.hypot(k.x + 0.5 - g.player.x, k.y + 0.5 - g.player.y);
    if (!seen && dist > lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1)) continue;
    drawKey(ctx, VIEW.x + (k.x + 0.5) * CELL - cam.cx, VIEW.y + (k.y + 0.5) * CELL - cam.cy, t);
  }
  for (const f of g.flasks) {
    if (f.taken) continue;
    const seen = g.explored.cells[f.y * g.maze.cols + f.x];
    const dist = Math.hypot(f.x + 0.5 - g.player.x, f.y + 0.5 - g.player.y);
    if (!seen && dist > lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1)) continue;
    drawFlask(ctx, VIEW.x + (f.x + 0.5) * CELL - cam.cx, VIEW.y + (f.y + 0.5) * CELL - cam.cy, t);
  }
  drawExit(ctx, g, cam, t);
  drawWalls(ctx, g, cam);
  // Dust from moved panels.
  for (const p of g.particles) {
    ctx.fillStyle = `rgba(255,224,160,${Math.max(0, p.life)})`;
    ctx.beginPath();
    ctx.arc(VIEW.x + p.x * CELL - cam.cx, VIEW.y + p.y * CELL - cam.cy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHunter(ctx, g, cam, t);
  drawPlayer(ctx, g, cam, t);
  // Lantern darkness falloff over everything.
  const px = VIEW.x + g.player.x * CELL - cam.cx;
  const py = VIEW.y + g.player.y * CELL - cam.cy;
  const radiusPx = lanternRadiusCells(g.lantern, g.fx ? g.fx.lightMult : 1) * CELL;
  const dark = ctx.createRadialGradient(px, py, radiusPx * 0.45, px, py, radiusPx * 1.25);
  dark.addColorStop(0, 'rgba(3,8,14,0)');
  dark.addColorStop(1, 'rgba(3,8,14,0.42)');
  ctx.fillStyle = dark;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  // Warden proximity vignette.
  if (g.hunter && g.hunterTiles <= 4) {
    const pulse = 0.16 + Math.sin(t * 6) * 0.08;
    const red = ctx.createRadialGradient(640, 400, 320, 640, 400, 760);
    red.addColorStop(0, 'rgba(255,40,40,0)');
    red.addColorStop(1, `rgba(255,40,40,${pulse})`);
    ctx.fillStyle = red;
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }
  ctx.restore();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = '#0a1a29';
  ctx.fillRect(0, 0, 1280, 720);
  // Decorative brass gears.
  for (const [gx, gy, gr, dir] of [[92, 104, 62, 1], [1196, 96, 54, -1], [1206, 632, 66, 1], [76, 640, 46, -1]]) {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(t * 0.25 * dir);
    ctx.fillStyle = 'rgba(201,151,63,0.5)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -gr, 18, 26);
    }
    ctx.beginPath(); ctx.arc(0, 0, gr - 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a1a29';
    ctx.beginPath(); ctx.arc(0, 0, gr * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('THE SHIFTING WALLS', 640, 168);
  ctx.fillStyle = '#9fe8ff';
  ctx.font = '700 31px system-ui, sans-serif';
  ctx.fillText('A clockwork maze that moves every 20 seconds', 640, 218);
  const rows = [
    ['WALLS SHIFT', 'Panels slide shut and open — routes betray you', '#9fe8ff'],
    ['LANTERN OIL', 'Light burns down; flasks refill +30%', '#ffb84d'],
    ['CHART FILLS', 'Map inks as you go; Warden hunts mapped halls', '#2ee6a8'],
    ['KEYS & GATE', '2–4 brass keys unlock the ★ exit gate', '#ffd23e'],
    ['DEPTH RULES + RELICS', 'Walls quicken, oil floods · choose 1 of 3 relics per depth', '#ffe9b0'],
    ['TIMED & COUNTED', '5 depths · time, steps, oil, chart, catches all score', '#7dff9a'],
  ];
  rows.forEach(([head, body, color], i) => {
    const y = 276 + i * 56;
    ctx.fillStyle = 'rgba(13,32,51,0.92)';
    ctx.fillRect(190, y - 40, 900, 52);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(190, y - 40, 900, 52);
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillText(head, 218, y - 6);
    ctx.fillStyle = '#e8f2ec';
    ctx.font = '600 23px system-ui, sans-serif';
    ctx.fillText(body, 492, y - 6);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px system-ui, sans-serif';
  ctx.globalAlpha = 0.72 + Math.sin(t * 3.4) * 0.28;
  ctx.fillText('Press ENTER or click to descend', 640, 652);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · click a corridor to pathfind · M mute', 640, 690);
  ctx.textAlign = 'left';
}
