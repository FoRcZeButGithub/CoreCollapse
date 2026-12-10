---
id: 2026-12-10-browser-playtest-build-2026-12-088
title: "Browser Playtest Build 2026-12-08.8"
type: progression
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [playtest, qa, browser]
links: ["[[ui-hud-and-meta-progression]]", "[[balance-and-bot-telemetry-baseline]]", "[[save-and-playtest-telemetry]]", "[[2026-12-10-build-2026-12-088-clarity-and-walls]]"]
---

# Browser Playtest Build 2026-12-08.8

## 1. Test Scope & Specialists Used
- **Automated Unit Verification (`test-engineer` specialist):** Ran all 5 Node suites in `tests/*.test.js`.
- **Interactive Browser Playtest (`browser-playtester` specialist preset + `browser` subagent):** Served `index.html` over local HTTP (`http://localhost:8765/?fresh=1&seed=123`) and tested desktop (`862x722`, `1280x920`) and mobile (`390x844`) layouts through Waves 1–3, Shop, Level Up, Pause, Meta Hub, Compendium, and Settings.

## 2. Node Test Results
All 5/5 Node test suites exited with code `0` (`ALL PASSED`, 0 failed, 0 skipped):
- `node tests/features.test.js`: 21 `ok` assertions
- `node tests/laser_stack.test.js`: 4 `ok` assertions (+ 7 simulation rows)
- `node tests/preview.test.js`: 600 randomized preview/collapse states verified
- `node tests/rng_streams.test.js`: 62 `ok` assertions
- `node tests/unlock.test.js`: 5 `ok` assertions

## 3. Browser Playtest Findings (Observed)
- **Boot & Settings:** Clean boot (`0` console errors, `0` failed HTTP requests). Language toggle (`th`/`en`), pace slider (`100%`), `pixelRes` (`360`), and 5-tap `#buildTag` unlock (`#btnCopyLog` -> `LOG COPIED!`) all functioned.
- **Core Loop (Waves 1–3):**
  - Fresh `#btnStart` launched directly into Bulwark Wave 1.
  - Wave 1 cleared via cyan block shots (`COIN 42`) before an 8/8 ring formed; Shop 1 disabled unaffordable 100/200/300 coin offers.
  - Wave 2 (`1280x920`) reached Level Up (`LV 1`, picked `+5% COLLAPSE damage`), armed an 8/8 ring (`COLLAPSE! [SPACE] n=1 · 1 in range · ~160`), and triggered COLLAPSE via `Space` (dealing `155` damage, clearing Wave 2 to `COIN 139`).
  - Shop 2 purchased `Power Surge T1` (`100` coins -> `COIN 39`, equipped in active slot 1) and transitioned cleanly into Wave 3.
- **Screens & Responsive Viewports:** Pause/Resume (`Esc` / `#bPause`), Meta Hub (`#sc-meta`), Compendium (`#sc-comp`), and `390x844` mobile portrait HUD (`#btnCollapse.inStage`) were exercised.
- **UI/UX Observations Reported:**
  1. At `862x722`, stacked `#btnCollapse` sits below the fold (`y=774.4`).
  2. Wave 1 tutorial hint banner can intercept pointer clicks aimed straight up (`-90°`).
  3. Shop `BUY` button coin icon wraps onto a second line under the price.
  4. Level-up card #3 (`1`-line description) misaligns its `PICK` button relative to `2`-line cards.
  5. Sticky `BACK` button in `#sc-meta` overlaps scrolled card controls underneath on desktop and `390x844`.
  6. Mobile `390x844` portrait HUD has tight overlaps (`60 fps` behind `#bPause`, `WAVE 1` touching `SP 20` bar, `#btnCollapse.inStage` over bottom-right lanes, faint HUD behind `#shardPill` on title).
- **Sandbox Limitation:** `tests/log_flow.page.js` could not be executed via `page.evaluate` inside the `browser` subagent because the `webview_browser` sandbox disables guest-JS `window` evaluation (`BLOCKED / EVALUATE_UNSUPPORTED_IN_SANDBOX`).
