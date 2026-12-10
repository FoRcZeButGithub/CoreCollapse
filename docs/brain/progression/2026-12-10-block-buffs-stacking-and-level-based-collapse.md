---
id: 2026-12-10-block-buffs-stacking-and-level-based-collapse
title: "Block Buffs Stacking and Level-Based Collapse"
type: progression
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [balance, blocks, collapse]
links: ["[[ring-collapse-and-block-walls]]", "[[game-logic-engine]]", "[[ui-hud-and-meta-progression]]", "[[2026-12-10-cluster-buffs-charge-gated-collapse-and-dash-on-shoot]]"]
---

# Block Buffs, Stacking, and Level-Based Collapse

## 1. Summary of Changes
Updated [index.html](file:///c:/Users/ASUS/projects/CoreCollapse/index.html) and test suites (`tests/features.test.js`, `tests/laser_stack.test.js`) to strengthen block-driven combat and make COLLAPSE scale with RPG level:
- **Buffed Block Damage Growth:** Increased `laserGrowth` from `1.25` to `1.42` per wave across shooting and passive block effects.
- **Yellow & Purple Lane Shots:** Enabled Yellow (`chargeShot`) and Purple (`slowShot`) blocks to fire lane projectiles on `laserInterval` with color-matched beams.
- **Cyan Stacked Passive (`count^2`):** Stacked/clustered Cyan blocks scale damage by `stackN^2` (`2` = `4x`, `3` = `9x`, `4` = `16x`).
- **Green Shield Block (`reflect` + `build shield`):** Green blocks passively regenerate Core shield (`+0.5 SP/s` per block + `+1.5 SP/s` per cluster) and reflect damage to monsters hitting Green blocks or shielded Core.
- **Purple Slow Block (`3-hit freeze`):** Every `3` Purple lane hits freezes (`stun`) the hit monster for `1.5 s` with `FREEZE` VFX.
- **Yellow Charge Block (`neighbor buff pulse`):** Pulses every `2.0 s` (`1.25 s` clustered) to buff orthogonal neighbor blocks for `1.0 s` (`2x` fire/regen rate, `1.5x` damage, golden highlight).
- **Level-Based COLLAPSE (`calcCollapse`):** Replaced wave-collapse-count `n^exp` scaling with `(G.level + 1)^1.35` (`collapseBase = 35`), and updated `#btnCollapse` preview to display `LV<level>`.

## 2. Verification Results
- **Node Unit Suites (5/5 passed, exit code `0`):**
  - `node tests/features.test.js` (`37` assertions passed)
  - `node tests/laser_stack.test.js` (`5` assertions passed)
  - `node tests/preview.test.js` (`600` random states verified)
  - `node tests/rng_streams.test.js` (`66` assertions passed)
  - `node tests/unlock.test.js` (`5` assertions passed)
- Note: Interactive browser playtest was canceled prior to completion at user request to proceed directly with git commit/merge/push.
