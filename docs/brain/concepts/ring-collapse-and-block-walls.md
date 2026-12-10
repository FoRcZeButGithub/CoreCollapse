---
id: ring-collapse-and-block-walls
title: "Ring Collapse and Block Walls"
type: concept
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [combat, mechanics, board]
links: ["[[orbita-core-collapse-vision]]", "[[game-logic-engine]]", "[[balance-and-bot-telemetry-baseline]]"]
---

# Ring Collapse and Block Walls

## 1. Core Vision & Problem Statement
The board consists of `8` radial lanes × `4` concentric layers (`layerRadius = [3.0, 4.6, 6.2, 7.8]`, max `32` blocks). Each shot appends a block to the outer end of the targeted lane (`shoot(G, lane)`), stacking densely inward so layer `0` is always the innermost ring.

## 2. Key Principles & Invariants
- **Blocks as Destructible Walls:** Monsters march inward from `spawnRadius = 10.6` toward `coreTouchRadius = 1.5` at `baseSpeed = 0.9` units/s. `blockerIndex(G, m)` checks for the outermost block in the monster's lane with `R[L] < m.r - 0.01`; if found, the monster halts at `stopR = R[L] + blockDepth/2 + blockStopMargin` (`+0.7 + 0.8`) and chews through the `120` HP block every `1 s` (`hitBlock`).
- **Block Colors & Shapes:**
  - `0` Cyan (`○`): Fires a laser down its lane every `1.5 s` at the closest-to-Core monster in front of it, dealing `max(10 * 1.25^(wave-1), 3% maxHp)` (`0.4% maxHp` vs. bosses).
  - `1` Yellow (`△`): Generates `+1` charge every `2 s` (cap `5`); each charge adds `+10%` additive damage to the next COLLAPSE.
  - `2` Green (`□`): Adds `+10` shield cap and `+10` immediate shield while on board (capped when blocks are removed/destroyed).
  - `3` Purple (`◇`): Multiplies lane monster speed by `0.8` per purple block, floored at `0.5x`.
- **3+ Orthogonal Block Clusters & Color Passives (`computeClusters`):** Any 3+ orthogonally connected blocks of the same color (wrapping across lanes `7 <-> 0` and layers `0..3`) gain a pulsing visual highlight and color-specific passives:
  - `0` Cyan (`○`): `2x` laser fire rate + `50%` chain arc to a nearby monster within `4.5` units (`0.4% maxHp` vs. bosses on base hit).
  - `1` Yellow (`△`): `2x` charge generation + periodic static zap (`2.5 s` per cluster) on the closest monster + `+1` bonus coin.
  - `2` Green (`□`): `1.5x` fortified block HP + `+1.5 SP/sec` Core shield regeneration per green cluster.
  - `3` Purple (`◇`): Deeper lane slow (`0.68x`, floor `0.4x`), `0.85x` adjacent-lane slow spill, and void miasma DoT.
- **Charge-Gated COLLAPSE & Pushback (`canCollapse`):** Requires `2` full rings when `0` Yellow charges are banked, or `1` ring when spending `>= 1` Yellow charge (`+60%` additive damage per charge, `collapseBase = 35`, `collapseExp = 1.25`). In-range survivors are pushed outward (`+2.8` uncharged / `+1.6` charged) and stunned (`0.8 s` / `0.4 s`).
- **Dash-on-Shoot Pacing:** Placing a block (`shoot`) triggers a `0.2 s` (`4.2x` speed) inward dash on active non-stunned monsters (halting cleanly at block walls), paired with faster `0.5 s` launcher cooldown and `4.5 s` base spawn interval.
- **Wave & Boss Escalation:** Waves spawn `5 + floor(wave/2) + floor(overload/2)` monsters (Grunts from W1, Runners from W3, Tanks from W5, and **Ring Eater** boss on W10). The Ring Eater destroys a random outer block every `6 s` and parks at `coreTouchRadius` attacking every `3 s` until defeated.

## 3. Related Systems & Research
- Systems: [[game-logic-engine]], [[threejs-pixel-renderer]]
- Research: [[balance-and-bot-telemetry-baseline]]
