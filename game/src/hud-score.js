// hud-score.js — the counted run, always on screen: time, steps, oil, keys,
// the shift countdown, the chart that fills as you go, and the results
// table that closes the game. Big type: every number reads at a glance.

import { exploredPct } from './map-explored.js';

export const VIEW = { x: 16, y: 84, w: 848, h: 620 };
export const PANEL = { x: 880, y: 84, w: 384, h: 620 };
export const CELL = 52;

export function fmtTime(sec) {
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function stat(ctx, x, label, value, color = '#f5e9c8') {
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(label, x, 30);
  ctx.fillStyle = color;
  ctx.font = '800 32px system-ui, sans-serif';
  ctx.fillText(value, x, 64);
  return ctx.measureText(value).width;
}

export function drawTopHud(ctx, g) {
  ctx.fillStyle = '#0d2033';
  ctx.fillRect(0, 0, 1280, 76);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 76, 1280, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`THE SHIFTING WALLS · DEPTH ${g.levelIndex + 1} / 5`, 20, 30);
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(g.levelNameShort, 20, 64);
  stat(ctx, 318, 'TIME', fmtTime(g.seconds));
  stat(ctx, 442, 'STEPS', String(g.steps));
  // Oil bar with percent.
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LANTERN OIL', 570, 30);
  ctx.fillStyle = '#12303e';
  ctx.fillRect(570, 40, 150, 22);
  const oil = Math.round(g.lantern.oil);
  ctx.fillStyle = oil > 35 ? '#ffb84d' : '#ff5d47';
  ctx.fillRect(570, 40, 150 * (oil / 100), 22);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.strokeRect(570, 40, 150, 22);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`${oil}%`, 728, 62);
  stat(ctx, 810, 'KEYS', `${g.keysHeld} / ${g.keysTotal}`, g.keysHeld >= g.keysTotal ? '#7dff9a' : '#ffd97a');
  const shiftIn = Math.max(0, Math.ceil(g.shifter.countdown));
  stat(ctx, 930, 'WALLS SHIFT IN', `${shiftIn}s`, shiftIn <= 5 ? '#ff7a5c' : '#9fe8ff');
  stat(ctx, 1120, 'SCORE', g.liveScore.toLocaleString('en-US'), '#7dff9a');
}

function drawMinimap(ctx, g) {
  const { maze, explored } = g;
  const mx = PANEL.x + 18, my = PANEL.y + 58;
  const mw = PANEL.w - 36, mh = 196;
  const cw = mw / maze.cols, ch = mh / maze.rows;
  const s = Math.min(cw, ch);
  const ox = mx + (mw - s * maze.cols) / 2, oy = my + (mh - s * maze.rows) / 2;
  ctx.fillStyle = '#081826';
  ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx - 6, my - 6, mw + 12, mh + 12);
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const seen = explored.cells[y * maze.cols + x];
    const mf = g.level.floor; ctx.fillStyle = seen ? `rgb(${mf[0]+30},${mf[1]+30},${mf[2]+30})` : '#0d1c28';
    ctx.fillRect(ox + x * s, oy + y * s, s, s);
    if (!seen) continue;
    const cell = maze.at(x, y);
    ctx.strokeStyle = '#e8b45a';
    ctx.lineWidth = Math.max(1.4, s * 0.16);
    ctx.beginPath();
    if (cell.walls[0]) { ctx.moveTo(ox + x * s, oy + y * s); ctx.lineTo(ox + (x + 1) * s, oy + y * s); }
    if (cell.walls[3]) { ctx.moveTo(ox + x * s, oy + y * s); ctx.lineTo(ox + x * s, oy + (y + 1) * s); }
    if (y === maze.rows - 1 && cell.walls[2]) { ctx.moveTo(ox + x * s, oy + (y + 1) * s); ctx.lineTo(ox + (x + 1) * s, oy + (y + 1) * s); }
    if (x === maze.cols - 1 && cell.walls[1]) { ctx.moveTo(ox + (x + 1) * s, oy + y * s); ctx.lineTo(ox + (x + 1) * s, oy + (y + 1) * s); }
    ctx.stroke();
  }
  // Exit star is always charted: the way out is marked, the route is not.
  ctx.fillStyle = '#7dff9a';
  ctx.font = `800 ${Math.max(16, s * 1.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★', ox + (g.exit[0] + 0.5) * s, oy + (g.exit[1] + 0.5) * s + s * 0.55);
  for (const k of g.keys) {
    if (k.taken || !explored.cells[k.y * maze.cols + k.x]) continue;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(ox + (k.x + 0.5) * s, oy + (k.y + 0.5) * s, Math.max(3.5, s * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  if (g.hunter && explored.cells[Math.floor(g.hunter.y) * maze.cols + Math.floor(g.hunter.x)]) {
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(ox + g.hunter.x * s, oy + g.hunter.y * s, Math.max(4, s * 0.38), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ox + g.player.x * s, oy + g.player.y * s, Math.max(4.5, s * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
}

export function drawSidePanel(ctx, g) {
  ctx.fillStyle = '#0d2033';
  ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.strokeRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText('CHART · FILLS AS YOU GO', PANEL.x + 18, PANEL.y + 38);
  drawMinimap(ctx, g);
  const pct = exploredPct(g.explored);
  let y = PANEL.y + 300;
  ctx.fillStyle = '#f5e9c8';
  ctx.font = '800 27px system-ui, sans-serif';
  const exploredLabel = `EXPLORED ${pct}%`;
  ctx.fillText(exploredLabel, PANEL.x + 18, y);
  const barX = PANEL.x + 30 + ctx.measureText(exploredLabel).width;
  ctx.fillStyle = '#12303e';
  ctx.fillRect(barX, y - 22, PANEL.x + PANEL.w - 18 - barX, 20);
  ctx.fillStyle = '#2ee6a8';
  ctx.fillRect(barX, y - 22, (PANEL.x + PANEL.w - 18 - barX) * (pct / 100), 20);
  y += 40;
  const shiftIn = Math.max(0, Math.ceil(g.shifter.countdown));
  // Depth rule first: what this depth does differently, in numbers.
  ctx.fillStyle = 'rgba(159,232,255,0.12)';
  ctx.fillRect(PANEL.x + 12, y - 26, PANEL.w - 24, 38);
  ctx.fillStyle = '#9fe8ff';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`◆ ${g.level.rule}`, PANEL.x + 18, y);
  y += 42;
  const lines = [
    ['●', `Walls shift ${g.level.shiftEvery}s · next ${shiftIn}s`, '#9fe8ff'],
    ['●', g.keysHeld >= g.keysTotal ? 'Gate OPEN — reach the ★' : `Keys ${g.keysHeld}/${g.keysTotal} · gate locked`, '#ffd23e'],
    ['●', g.hunter ? `Warden ${g.hunterTiles} tiles · hunts chart` : 'No Warden on this depth', '#ff8a7a'],
  ];
  ctx.font = '600 22px system-ui, sans-serif';
  for (const [icon, text, color] of lines) {
    ctx.fillStyle = color;
    ctx.fillText(`${icon} ${text}`, PANEL.x + 18, y);
    y += 34;
  }
  // Relics owned: the build so far, effects printed.
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`RELICS ${g.relics.length}/4 · 1 of 3 per depth`, PANEL.x + 18, y + 4);
  y += 32;
  ctx.font = '600 20px system-ui, sans-serif';
  if (!g.relics.length) {
    ctx.fillStyle = '#8fb8b2';
    ctx.fillText('Escape this depth to claim a relic', PANEL.x + 18, y);
    y += 30;
  }
  for (const r of g.relicDetails) {
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`✦ ${r.name} — ${r.effect}`, PANEL.x + 18, y);
    y += 27;
  }
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('WASD / click pathfind · M mute · R restart', PANEL.x + 18, PANEL.y + PANEL.h - 12);
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = 'rgba(6,16,26,0.78)';
  ctx.fillRect(VIEW.x + 90, 300, VIEW.w - 180, 118);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.strokeRect(VIEW.x + 90, 300, VIEW.w - 180, 118);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(text, VIEW.x + VIEW.w / 2, 362);
  ctx.fillStyle = '#cfe8e2';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(sub, VIEW.x + VIEW.w / 2, 398);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawRelicChoice(ctx, g) {
  ctx.fillStyle = '#0a1a29';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('CHOOSE A RELIC', 640, 110);
  ctx.fillStyle = '#cfe8e2';
  ctx.font = '600 27px system-ui, sans-serif';
  ctx.fillText(`${g.results[g.results.length - 1].name} escaped · relics stack for the depths below`, 640, 156);
  g.relicOffer.forEach((r, i) => {
    const x = 130 + i * 355;
    ctx.fillStyle = 'rgba(13,32,51,0.95)';
    ctx.fillRect(x, 220, 320, 300);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 220, 320, 300);
    ctx.fillStyle = '#ffd97a';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('✦', x + 160, 310);
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(r.name, x + 160, 380);
    ctx.fillStyle = '#7dff9a';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(r.effect, x + 160, 430);
    ctx.fillStyle = '#8fb8b2';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(`press ${i + 1} or click`, x + 160, 492);
  });
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '600 23px system-ui, sans-serif';
  ctx.fillText(`Relics carried: ${g.relics.length} / 4 · next depth waits below`, 640, 600);
  ctx.textAlign = 'left';
}

export function drawResultsTable(ctx, rows, total, grade, relicDetails = []) {
  ctx.fillStyle = '#0a1a29';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText('THE HEART ENGINE STOPS', 640, 84);
  ctx.fillStyle = '#cfe8e2';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Five depths escaped. The walls rest — for now.', 640, 124);
  const cols = [70, 480, 590, 710, 830, 950, 1080];
  const heads = ['DEPTH', 'TIME', 'STEPS', 'OIL LEFT', 'CHART', 'CAUGHT', 'SCORE'];
  ctx.font = '800 22px system-ui, sans-serif';
  heads.forEach((h, i) => {
    ctx.fillStyle = '#8fb8b2';
    ctx.textAlign = i === 0 ? 'left' : 'center';
    ctx.fillText(h, cols[i], 186);
  });
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 202); ctx.lineTo(1220, 202); ctx.stroke();
  ctx.font = '600 26px system-ui, sans-serif';
  rows.forEach((r, i) => {
    const y = 248 + i * 56;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(46,230,168,0.07)'; ctx.fillRect(60, y - 36, 1160, 50); }
    ctx.fillStyle = '#f5e9c8';
    ctx.textAlign = 'left';
    ctx.fillText(r.name, cols[0], y);
    ctx.textAlign = 'center';
    ctx.fillText(fmtTime(r.seconds), cols[1], y);
    ctx.fillText(String(r.steps), cols[2], y);
    ctx.fillText(`${Math.round(r.oilLeft)}%`, cols[3], y);
    ctx.fillText(`${r.exploredPct}%`, cols[4], y);
    ctx.fillStyle = r.catches ? '#ff8a7a' : '#f5e9c8';
    ctx.fillText(`${r.catches || 0}×`, cols[5], y);
    ctx.fillStyle = '#7dff9a';
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText(r.score.total.toLocaleString('en-US'), cols[6], y);
    ctx.font = '600 26px system-ui, sans-serif';
  });
  ctx.strokeStyle = '#c9973f';
  ctx.beginPath(); ctx.moveTo(60, 540); ctx.lineTo(1220, 540); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`TOTAL  ${total.toLocaleString('en-US')}`, 70, 606);
  ctx.textAlign = 'right';
  ctx.fillText(`GRADE  ${grade}`, 1210, 606);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '600 23px system-ui, sans-serif';
  ctx.fillText('Score = (1200 + depth×200) − time×2 − steps + oil×5 + chart×3 − catches×150', 640, 648);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(relicDetails.length ? `Relics carried: ${relicDetails.map((r) => r.name).join(' · ')}` : 'No relics carried', 640, 682);
  ctx.fillStyle = '#8fb8b2';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Press ENTER to run the depths again', 640, 710);
  ctx.textAlign = 'left';
}
