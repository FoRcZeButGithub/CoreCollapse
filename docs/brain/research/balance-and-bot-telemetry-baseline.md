---
id: balance-and-bot-telemetry-baseline
title: "Balance and Bot Telemetry Baseline"
type: research
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [balance, bots, playtest]
links: ["[[orbita-core-collapse-vision]]", "[[ring-collapse-and-block-walls]]", "[[game-logic-engine]]", "[[save-and-playtest-telemetry]]"]
---

# Balance and Bot Telemetry Baseline

## 1. Research Goal & Context
Document the current balance tuning, automated test invariants, bot benchmark results, and open playtest hypotheses prior to live human/browser playtesting (from `README.md` and `docs/ไอเดียเพิ่มความสนุก เกม ORBITA จากเกมต้นแบบ.md`).

## 2. Automated Verification & Bot Findings
- **Node Unit Suites (`tests/*.test.js`):**
  - `rng_streams.test.js`: Verifies identical monster/shop/level-up/block streams for a fixed seed across divergent player strategies.
  - `preview.test.js`: Confirms `collapsePreview(G)` matches real `collapse(G)` damage, radius, in-range count, and echo state across 600 random states.
  - `features.test.js`: Covers shot charges, Echo Collapse, Glass Core, laser `% maxHp` scaling, wave modifiers, spawn speed cap, and truthful spawn telegraphs.
  - `laser_stack.test.js`: Confirms 4 cyan blocks in one lane do not replace COLLAPSE late-game (wave 10 boss retains ~59% HP reaching Core).
  - `unlock.test.js`: Validates `nextUnlockTarget(meta)`.
- **Headless Bot Benchmarks (40 seeds, fresh Bulwark save, from `README.md`):**
  - Skilled bot: `40/40` wins; Average bot: ~`23/40` (`57%`); Sloppy bot: `0/40` (dies wave 9–10); avg run ~9 min.
  - Class disparity risk: Tempest averages ~`38/40` vs. Striker `21/40` and Bulwark `23/40`.
  - Meta tree + skill risk: With 7/9 nodes, average bot reaches `38/40` on OL0 and `11/40` on OL5; skilled bot clears OL5.

## 3. Open Playtest Hypotheses (Build `2026-12-08.8`)
1. `first_ring.sinceRunS <= 90 s` — players grasp lane filling and arming quickly.
2. `first_collapse.sinceRunS <= 180 s` — players execute COLLAPSE early.
3. `play_again` triggered by most players; beginners reach waves 3–5 (`run_end.wave`).
4. Players understand cause of death from telegraphs/preview.
5. **Open Design Tension:** Spread T3 (`radius = 9.9` vs `spawnRadius = 10.6`) and stacked slow (~`0.29x`) may trivialize COLLAPSE timing.
6. **Untested Features Excluded from First Pilot Conclusions:** `echo` and `glass` cards (locked behind 100 shards each).
7. **Known UI Issues:** Long card names clipping in small HUD slots; title status panel overlapping dock on wide viewports; tall Upgrades screen scrolling on small viewports.
