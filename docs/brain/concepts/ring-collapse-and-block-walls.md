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
- **Block Roles & Passives (Buffed `1.42x/wave` growth):**
  - `0` Cyan (`○`): Laser down its lane (`max(12 * 1.42^(w-1), 3% maxHp)`). Stacked/clustered Cyan blocks deal **`damage * count^2`** (`2` stacked = `4x`, `3` = `9x`, `4` = `16x`), and `3+` clusters fire `2x` faster + `50%` arc bounce (`4.5` units).
  - `1` Yellow (`△`): Fires lane charge shots (`max(8 * 1.42^(w-1), 2% maxHp)`), generates COLLAPSE charge, pulses every `2.0 s` (`1.25 s` clustered) to **buff orthogonal neighbor blocks for `1.0 s`** (`2x` rate, `1.5x` dmg), and `3+` clusters emit static zaps (`+1` coin).
  - `2` Green (`□`): Builds Core shield passively (`+0.5 SP/s` per block + `+1.5 SP/s` per `3+` cluster), fortifies `3+` cluster HP (`1.5x`), and **reflects damage** back when chewed by monsters or when shield absorbs Core hits.
  - `3` Purple (`◇`): Fires lane slow shots (`max(7 * 1.42^(w-1), 1.8% maxHp)`), slows lane monsters (`0.8x`, `0.68x` clustered), and **freezes enemies (`1.5 s` stun) every 3 hits**; `3+` clusters spill `0.85x` slow to adjacent lanes + miasma DoT.
- **Level-Based & Charge-Gated COLLAPSE (`canCollapse`, `calcCollapse`):** Base damage scales with **player level `(G.level + 1)^1.35`** (`collapseBase = 35`) instead of wave collapse count `n`. Requires `2` full rings at `0` Yellow charges, or `1` ring when spending `>= 1` Yellow charge (`+60%` per charge). In-range survivors are pushed outward (`+2.8` uncharged / `+1.6` charged) and stunned (`0.8 s` / `0.4 s`).
- **Dash-on-Shoot Pacing:** Placing a block (`shoot`) triggers a `0.2 s` (`4.2x` speed) inward dash on active non-stunned monsters (halting cleanly at block walls), paired with faster `0.5 s` launcher cooldown and `4.5 s` base spawn interval.
- **Wave & Boss Escalation:** Waves spawn `5 + floor(wave/2) + floor(overload/2)` monsters (Grunts from W1, Runners from W3, Tanks from W5, and **Ring Eater** boss on W10). The Ring Eater destroys a random outer block every `6 s` and parks at `coreTouchRadius` attacking every `3 s` until defeated.

## 3. Related Systems & Research
- Systems: [[game-logic-engine]], [[threejs-pixel-renderer]]
- Research: [[balance-and-bot-telemetry-baseline]]
