// systems-relics.js — progression: escape a depth, choose 1 of 3 relics.
// Relics stack, so the build you carry into the Heart Engine is yours:
// slower oil, faster boots, a ward against the Warden, wider chart ink,
// brighter light. Every effect is a number the side panel prints.

import { RELICS } from './levels.js';

// Offer 3 relics not yet owned (deterministic rotation by depth cleared).
export function offerRelics(ownedIds, depthCleared) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  const start = depthCleared % Math.max(1, pool.length);
  const rotated = pool.slice(start).concat(pool.slice(0, start));
  return rotated.slice(0, 3);
}

// Multipliers the other systems read each tick.
export function relicEffects(ownedIds) {
  const has = (id) => ownedIds.includes(id);
  return {
    oilDrainMult: has('wick') ? 0.7 : 1,
    speedMult: has('boots') ? 1.15 : 1,
    catchOilMult: has('ward') ? 0.5 : 1,
    chartMult: has('ink') ? 1.4 : 1,
    lightMult: has('lens') ? 1.25 : 1,
  };
}

export function relicById(id) {
  return RELICS.find((r) => r.id === id);
}
