---
id: 2026-12-10-cluster-buffs-charge-gated-collapse-and-dash-on-shoot
title: "Cluster Buffs Charge-Gated Collapse and Dash-on-Shoot"
type: progression
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [gameplay, balance, clusters]
links: ["[[ring-collapse-and-block-walls]]", "[[game-logic-engine]]", "[[threejs-pixel-renderer]]", "[[ui-hud-and-meta-progression]]"]
---

# Cluster Buffs, Charge-Gated Collapse, and Dash-on-Shoot

## 1. Summary of Changes
Implemented the block-focused gameplay rework across [index.html](file:///c:/Users/ASUS/projects/CoreCollapse/index.html) and updated tests in `tests/`:
1. **3+ Orthogonal Block Clusters (`computeClusters` + Additive Visual Highlight):**
   - Flood-fills orthogonally adjacent same-color blocks (`lane ± 1 mod 8`, `layer ± 1`).
   - Clustered blocks render a pulsing additive glow collar (`s.hl`) and gain color-specific passives:
     - **Cyan (`○`):** `2x` laser cadence + `50%` arc bounce within `4.5` units.
     - **Yellow (`△`):** `2x` charge rate + static zap every `2.5 s` (`max(12 * 1.25^(wave-1), 2% maxHp)`) + `+1` coin.
     - **Green (`□`):** `1.5x` fortified block HP + `+1.5 SP/sec` Core shield regen per cluster.
     - **Purple (`◇`):** `0.68x` lane slow (floor `0.4x`), `0.85x` adjacent-lane slow spill, and miasma DoT.
2. **Charge-Gated COLLAPSE & Pushback (`canCollapse` / `collapse`):**
   - Lowered baseline COLLAPSE (`collapseBase: 35`, `collapseExp: 1.25`) and raised Yellow charge scaling (`chargeBonus: 0.6`).
   - Requires **2 full rings** when `0` Yellow charges are banked, or **1 ring** when spending `>= 1` Yellow charge (`#btnCollapse` displays `ring2 a/8 · or ⚡1` when 1 ring is full without charge).
   - Pushes in-range survivors outward (`+2.8` uncharged / `+1.6` charged) and stuns (`0.8 s` / `0.4 s`).
3. **Snappier Pacing & Dash-on-Shoot (`shoot` / `step`):**
   - Tightened `launcherCooldown` (`0.5 s`), `spawnInterval` (`4.5 s`), `firstSpawnDelay` (`0.6 s`), and `baseSpeed` (`1.05`).
   - Placing any block triggers a `0.2 s` (`4.2x` speed) inward dash on active non-stunned monsters, halting cleanly at block walls (`stopR`).

## 2. Verification Results
- **Node Unit Tests (5/5 passed, exit code `0`):**
  - `node tests/features.test.js` (`32` assertions)
  - `node tests/laser_stack.test.js` (`4` assertions)
  - `node tests/preview.test.js` (`600` random states)
  - `node tests/rng_streams.test.js` (`66` assertions)
  - `node tests/unlock.test.js` (`5` assertions)
- **Browser Playtest (`browser` subagent at `http://localhost:8765/?fresh=1&seed=123`):**
  - Verified fresh boot, EN language toggle, Wave 1–2 pacing/dash-on-shoot, `3+ CLUSTER BUFF!` toast + glow, `ring2 .../8 · or ⚡1` uncharged 1-ring gate vs 1-charge armed `COLLAPSE!`, and `#sc-shop` -> Wave 2 transition with `0` console errors and `0` failed requests.
