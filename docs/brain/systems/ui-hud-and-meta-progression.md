---
id: ui-hud-and-meta-progression
title: "UI HUD and Meta Progression"
type: system
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [ui, cards, meta]
concepts: ["[[orbita-core-collapse-vision]]"]
research: ["[[balance-and-bot-telemetry-baseline]]"]
depends_on: ["[[game-logic-engine]]", "[[threejs-pixel-renderer]]", "[[save-and-playtest-telemetry]]"]
supersedes: []
---

# UI HUD and Meta Progression

## 1. System Overview & Boundaries
Spans `STR`, `AUDIO`, `UI / HUD`, `INPUT`, and `DEBUG PANEL` in `index.html` (`lines 876–946`, `1262–1737`). Manages screen routing (`title`, `class`, `shop`, `levelup`, `meta`, `comp`, `settings`, `pause`, `end`, `copybox`), HUD updates, synthesized pixel card icons, WebAudio SFX, keyboard/mouse/touch controls, and the live `CONFIG` debug panel.

## 2. Connected Concepts & Research
- Concepts: [[orbita-core-collapse-vision]]
- Research: [[balance-and-bot-telemetry-baseline]]

## 3. Components, Interfaces & Data Contracts
### 3.1 Public Interfaces / APIs
- `showScreen(name)` / `applyLang()` -> manages modal overlays and `th`/`en` DOM localization.
- `startRun(cls, opts)` -> builds run setup (`setupFromMeta`), resets views, starts Wave 1, and triggers the first-time `aim` hint. First-ever Start skips class selection and launches directly as `bulwark`.
- `updateHud()` -> diffs HUD state (`ui.lastHud`) for wave, coins, `n`, level/XP, Core HP/SP bars, Boss bar, yellow charges, shot-charge pips, **COLLAPSE** preview (`ring a/8`, `ring2 a/8 · or ⚡1` when 1 ring is full with 0 charges, or `LVx · k in range · ~dmg`), active cooldown overlays, and danger screen tint.
- `openShop()` / `tryBuy(idx)` -> renders 3 card offers (`100/200/300` coins) and handles slot replacement when active (`3`) or passive (`5`) slots are full.
- `renderMeta()` / `renderComp()` -> Upgrade Hub (classes `striker`/`tempest`, 5 unlockable cards, 9 tree nodes across Survival/Economy/Offense) and Card Compendium (`???` until seen).
- `processEvents()` -> maps `G.events` to hit-stop (`80 ms`), screen flash/shake, floating numbers, particles, WebAudio `Sound.play(...)`, and one-time hints.
- `INPUT` -> pointer aim/shoot + touch Core-drag cancel (`CANCEL_R = 2.4`), `Space` COLLAPSE/Retry, `1–3` active cards, `Esc` pause/back, `` ` `` debug toggle.

### 3.2 Internal Data Flow
User input triggers `shoot` / `collapse` / `useActive` or screen buttons -> updates `G` or `SAVE.data` -> `frame()` pumps `step()` and `processEvents()` -> transitions into `levelup`, `shop`, or `end` overlays automatically based on `G.levelChoices` and `G.phase`.

## 4. Dependencies & Downstream Consumers
- Depends On: [[game-logic-engine]], [[threejs-pixel-renderer]], [[save-and-playtest-telemetry]].
- Consumers: Player browser session, `tests/log_flow.page.js`.
