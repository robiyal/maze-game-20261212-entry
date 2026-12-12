// levels.js — the five clockwork depths. Each depth adds a printed rule:
// the Warden wakes, the wall clock quickens, floodwater drinks the oil.
// Every number the HUD and the results table print comes from here or from
// the systems below, so a screenshot never disagrees with the code.

export const SHIFT_EVERY_SEC = 20;      // base wall clock (depths quicken it)
export const OIL_DRAIN_PER_SEC = 0.55;  // lantern oil burned per second
export const OIL_FLASK_REFILL = 30;     // percent one oil flask gives back
export const HUNTER_CATCH_OIL_LOSS = 25;
export const HUNTER_CATCH_SCORE_LOSS = 150;

export const LEVELS = [
  { name: 'Depth 1 · The Intake', cols: 15, rows: 11, keys: 2, flasks: 2, hunter: false, hunterSpeed: 0, parSec: 75,
    shiftEvery: 20, oilMult: 1, rule: 'Learn walls · no Warden yet',
    floor: [34, 96, 90], floorAlt: [27, 82, 82], wall: [224, 170, 78] },
  { name: 'Depth 2 · Brass Galleries', cols: 19, rows: 13, keys: 3, flasks: 3, hunter: true, hunterSpeed: 2.2, parSec: 105,
    shiftEvery: 20, oilMult: 1, rule: 'Warden wakes · hunts chart',
    floor: [122, 94, 42], floorAlt: [104, 80, 36], wall: [255, 196, 84] },
  { name: 'Depth 3 · The Gearworks', cols: 23, rows: 15, keys: 3, flasks: 3, hunter: true, hunterSpeed: 2.45, parSec: 135,
    shiftEvery: 15, oilMult: 1, rule: 'Gearworks · walls every 15s',
    floor: [142, 80, 48], floorAlt: [122, 68, 40], wall: [255, 150, 80] },
  { name: 'Depth 4 · Sunken Vaults', cols: 27, rows: 17, keys: 3, flasks: 4, hunter: true, hunterSpeed: 2.65, parSec: 165,
    shiftEvery: 15, oilMult: 1.6, rule: 'Flooded · oil burns ×1.6',
    floor: [44, 82, 138], floorAlt: [36, 68, 116], wall: [140, 200, 255] },
  { name: 'Depth 5 · The Heart Engine', cols: 31, rows: 21, keys: 4, flasks: 4, hunter: true, hunterSpeed: 2.85, parSec: 210,
    shiftEvery: 12, oilMult: 1.3, rule: 'Heart · walls 12s · oil ×1.3',
    floor: [128, 50, 82], floorAlt: [108, 42, 70], wall: [255, 120, 150] },
];

// Relics: after each escaped depth, choose 1 of 3. Effects are numbers the
// panel prints, and they stack across the run — the descent builds a build.
export const RELICS = [
  { id: 'wick', name: 'Ember Wick', effect: 'oil burns −30%' },
  { id: 'boots', name: 'Brass Boots', effect: 'move +15% faster' },
  { id: 'ward', name: 'Warden Ward', effect: 'catch costs half oil' },
  { id: 'ink', name: "Cartographer's Ink", effect: 'chart +40%' },
  { id: 'lens', name: 'Prism Lens', effect: 'lantern light +25%' },
];

// Score for one finished depth: deeper depths pay a higher base, minus the
// run's cost, plus what you kept. Printed on the results table as computed.
export function scoreDepth({ seconds, steps, oilLeft, exploredPct, catches, depthIndex = 0 }) {
  const base = 1200 + depthIndex * 200;
  const timeCost = Math.round(seconds * 2);
  const stepCost = steps;
  const oilBonus = Math.round(oilLeft * 5);
  const mapBonus = Math.round(exploredPct * 3);
  const catchCost = catches * HUNTER_CATCH_SCORE_LOSS;
  const total = Math.max(50, base - timeCost - stepCost + oilBonus + mapBonus - catchCost);
  return { base, timeCost, stepCost, oilBonus, mapBonus, catchCost, total };
}
