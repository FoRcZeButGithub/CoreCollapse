---
id: save-and-playtest-telemetry
title: "Save and Playtest Telemetry"
type: system
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [storage, telemetry, logging]
concepts: ["[[orbita-core-collapse-vision]]"]
research: ["[[balance-and-bot-telemetry-baseline]]"]
depends_on: ["[[game-logic-engine]]"]
supersedes: []
---

# Save and Playtest Telemetry

## 1. System Overview & Boundaries
Located in `index.html` (`SAVE` lines `948–980` and `LOG` lines `1413–1418`, `1476–1506`, `1603`, `1684–1685`), this subsystem persists player settings/meta progression and records structured playtest telemetry entirely in `localStorage` without a backend.

## 2. Connected Concepts & Research
- Concepts: [[orbita-core-collapse-vision]]
- Research: [[balance-and-bot-telemetry-baseline]]

## 3. Components, Interfaces & Data Contracts
### 3.1 Public Interfaces / APIs
- `SAVE` (`SAVE_KEY = 'orbita_core_collapse_v1'`, `SAVE_VERSION = 3`):
  - `SAVE.load()` / `SAVE.save()` wrapped in `try/catch` with `deepMerge` schema migration so older saves merge safely onto defaults.
  - `?fresh=1` query parameter wipes `SAVE_KEY` and `orbita_log_v1` and strips `?fresh=1` from the URL via `history.replaceState`.
- `LOG` (`LOG_KEY = 'orbita_log_v1'`, rolling buffer of `400` in-memory entries, `300` persisted):
  - `logEv(type, data)` logs `boot`, `run_start`, `first_shot`, `first_ring`, `first_collapse`, `collapse`, `wave_start`, `wave_end`, `perf` (`fps`, `slowPct`, `maxMs`, `res`), `shop_open`, `bought`, `level_pick`, `hint`, `aim_cancel`, `visibility`, `pagehide`, and `run_end`.
  - `logText()` exports a header (`BUILD_ID`, viewport, touch capability, UA) + newline-delimited JSON events, accessible via Settings (tap build tag 5×) or Debug panel (`copy log`).

### 3.2 Internal Data Flow
`processEvents()` and lifecycle listeners (`visibilitychange`, `pagehide`, `startRun`, `endRun`, `renderLevelUp`) call `logEv(...)`, flushing to `localStorage` on `wave_start`, `run_end`, and `pagehide`.

## 4. Dependencies & Downstream Consumers
- Depends On: [[game-logic-engine]], browser `localStorage` & `navigator.clipboard`.
- Consumers: [[ui-hud-and-meta-progression]], `tests/log_flow.page.js`, human playtest analysis.
