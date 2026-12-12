// systems-lantern-oil.js — lantern oil is the run's currency: it burns
// every second, the light radius shrinks with it, flasks refill it, and a
// dry lantern halves your speed while the Warden keeps its pace.

import { OIL_DRAIN_PER_SEC, OIL_FLASK_REFILL } from './levels.js';

export function makeLantern() {
  return { oil: 100, flicker: 0 };
}

export function tickLantern(lantern, dt, t, drainMult = 1) {
  lantern.oil = Math.max(0, lantern.oil - OIL_DRAIN_PER_SEC * drainMult * dt);
  lantern.flicker = Math.sin(t * 11) * 0.05 + Math.sin(t * 23 + 1.7) * 0.03;
  return lantern.oil;
}

export function refillOil(lantern) {
  const before = lantern.oil;
  lantern.oil = Math.min(100, lantern.oil + OIL_FLASK_REFILL);
  return Math.round(lantern.oil - before);
}

export function loseOil(lantern, amount) {
  lantern.oil = Math.max(0, lantern.oil - amount);
}

// Light radius in cells: generous at full oil, a candle stub when dry.
export function lanternRadiusCells(lantern, lightMult = 1) {
  return (2.1 + 3.4 * (lantern.oil / 100) + lantern.flicker) * lightMult;
}

export function playerSpeedCells(lantern, speedMult = 1) {
  return (lantern.oil > 0 ? 3.4 : 2.3) * speedMult;
}
