// levels.js — the five clockwork depths: size, keys, hunter, oil and par time.
// Every number the HUD and the results table print comes from here or from
// the systems below, so a screenshot never disagrees with the code.

export const SHIFT_EVERY_SEC = 20;      // walls move on this clock
export const OIL_DRAIN_PER_SEC = 0.55;  // lantern oil burned per second
export const OIL_FLASK_REFILL = 30;     // percent one oil flask gives back
export const HUNTER_CATCH_OIL_LOSS = 25;
export const HUNTER_CATCH_SCORE_LOSS = 150;

export const LEVELS = [
  { name: 'Depth 1 · The Intake',    cols: 15, rows: 11, keys: 2, flasks: 2, hunter: false, hunterSpeed: 0,    parSec: 75 },
  { name: 'Depth 2 · Brass Galleries', cols: 19, rows: 13, keys: 3, flasks: 3, hunter: true,  hunterSpeed: 2.2,  parSec: 105 },
  { name: 'Depth 3 · The Gearworks', cols: 23, rows: 15, keys: 3, flasks: 3, hunter: true,  hunterSpeed: 2.45, parSec: 135 },
  { name: 'Depth 4 · Sunken Vaults', cols: 27, rows: 17, keys: 3, flasks: 4, hunter: true,  hunterSpeed: 2.65, parSec: 165 },
  { name: 'Depth 5 · The Heart Engine', cols: 31, rows: 21, keys: 4, flasks: 4, hunter: true, hunterSpeed: 2.85, parSec: 210 },
];

// Score for one finished depth: a base for escaping, minus the run's cost,
// plus what you kept. Printed on the results table exactly as computed.
export function scoreDepth({ seconds, steps, oilLeft, exploredPct, catches }) {
  const base = 1200;
  const timeCost = Math.round(seconds * 2);
  const stepCost = steps;
  const oilBonus = Math.round(oilLeft * 5);
  const mapBonus = Math.round(exploredPct * 3);
  const catchCost = catches * HUNTER_CATCH_SCORE_LOSS;
  const total = Math.max(50, base - timeCost - stepCost + oilBonus + mapBonus - catchCost);
  return { base, timeCost, stepCost, oilBonus, mapBonus, catchCost, total };
}
