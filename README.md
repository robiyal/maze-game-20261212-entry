# THE SHIFTING WALLS

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/robiyal/maze-game-20261212-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/robiyal/maze-game-20261212-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A complete, original clockwork maze game in plain 2D canvas — no libraries,
no network requests, no build step. Descend five brass depths whose walls
move every 20 seconds, by lantern light that burns down as you go.

## How it plays

- **Move** with WASD or the arrow keys, or **click a corridor** to pathfind
  there. **M** mutes, **R** restarts the depth.
- **The walls shift every 20 seconds** — brass panels slide shut and open
  (the countdown is always on the HUD). A shift is only allowed when the
  exit and every remaining key stay reachable, so the maze can betray your
  route but can never seal you in.
- **Lantern oil burns** at 0.55%/s and the light radius shrinks with it.
  Oil flasks refill +30%. A dry lantern halves your pace.
- **The chart fills as you go** and never un-fills: explored halls stay
  inked on the map, with the explored share counted on screen.
- **2–4 brass keys** per depth unlock the ★ exit gate, which is marked on
  the chart from the start — the way out is known, the route is not.
- **The Warden hunts only through halls you have charted.** Every cell you
  map is a road it may use; unexplored dark is the only safe country. A
  catch costs 25% oil and 150 points, and banishes it to the gate.
- **Each depth adds a printed rule**: the Warden wakes on depth 2, the
  Gearworks quickens the wall clock to 15s, the flooded Sunken Vaults burn
  oil ×1.6, and the Heart Engine shifts every 12s. Each depth has its own
  stone and brass.
- **Relics**: escape a depth and choose 1 of 3 relics — Ember Wick (oil
  −30%), Brass Boots (+15% speed), Warden Ward (catch costs half oil),
  Cartographer's Ink (chart +40%), Prism Lens (light +25%). They stack;
  the build you carry down is yours.
- Five depths grow 15×11 → 31×21, deeper depths pay a higher score base.
  Every run is **timed and counted**: time, steps, oil left, chart % and
  catches all feed the score, shown per depth on the results table.

## Files

- `game/index.html` — the page, canvas 1280x720
- `game/src/levels.js` — the five depths and the score formula
- `game/src/maze-gen.js` — seeded carving, BFS, connectivity proofs
- `game/src/systems-shifting-walls.js` — the 20-second wall clock
- `game/src/systems-hunter.js` — the Warden, hunting charted halls
- `game/src/systems-lantern-oil.js` — oil, light radius, pace
- `game/src/systems-relics.js` — choose 1 of 3 relics per depth, stacking build
- `game/src/map-explored.js` — the chart that fills as you go
- `game/src/hud-score.js` — counted run HUD, chart, results table
- `game/src/render.js` — brass panels and teal stone under lantern light
- `game/src/input.js` — keyboard + click-to-pathfind
- `game/src/audio-synth.js` — synthesized steps, gears, chimes, sting
- `game/src/main.js` — game state, loop, staged screenshot scenes

Play it locally with `node serve.ts`, then open http://localhost:8080.
