---
id: game-logic-engine
title: "Game Logic Engine"
type: system
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [logic, simulation, rng]
concepts: ["[[orbita-core-collapse-vision]]", "[[ring-collapse-and-block-walls]]"]
research: ["[[balance-and-bot-telemetry-baseline]]"]
depends_on: []
supersedes: []
---

# Game Logic Engine

## 1. System Overview & Boundaries
Bounded by `// @@LOGIC-START` through `// @@LOGIC-END` in `index.html` (lines `431–874`), this module owns `CONFIG`, `CARDS`, deterministic RNG streams, and all pure state transitions (`newGame`, `startWave`, `step`, `shoot`, `collapse`, `useActive`, `buyCard`, `addXp`, `pickLevel`, `nextWave`). It has **zero DOM and zero Three.js dependencies**, enabling direct Node extraction for unit tests and headless bot simulations.

## 2. Connected Concepts & Research
- Concepts: [[orbita-core-collapse-vision]], [[ring-collapse-and-block-walls]]
- Research: [[balance-and-bot-telemetry-baseline]]

## 3. Components, Interfaces & Data Contracts
### 3.1 Public Interfaces / APIs
- `CONFIG`: Central balance table (`CONFIG.game` for combat/wave/class/XP/Overload values; `CONFIG.meta` for shard payouts, unlock costs, and 9 upgrade-tree nodes).
- `CARDS`: 12 card definitions (`double`, `surge`, `aegis`, `rush` active; `reflect`, `siphon`, `spread`, `frost`, `shock`, `echo`, `glass` passive; `swarm` data-only co-op placeholder).
- `deriveSeed(seed, name, n)` / `makeStream(seed, name, n)`: FNV-style hash + `mulberry32` PRNG creating isolated streams (`blocks`, `spawn` per wave, `shop` per wave, `levelup` per level, `boss`).
- Core State Mutators:
  - `newGame(seed, setup)` -> initializes `G` (`phase: 'title'`, `board` of 8 lane arrays, `next` 2-block queue, `zapT`, `clusterCounts`, class/node modifiers).
  - `computeClusters(G)` / `canCollapse(G)` / `requiredRings(G)` -> flood-fills 3+ orthogonal matching clusters (`lane ± 1 mod 8`, `layer ± 1`), fortifies green cluster HP, and gates COLLAPSE (`2` rings at `0` charges, `1` ring at `>= 1` charge).
  - `startWave(G)` -> increments `G.wave`, builds `G.spawnTypes`, draws `G.nextSpawn`, emits `waveStart`.
  - `step(G, dt)` -> fixed-timestep (`1/60 s`) simulation: cooldowns, Yellow charge & neighbor buff pulses (`buffT = 1.0 s` every `2.0 s`) + static zap, Green passive & cluster shield regen, Purple miasma DoT & adjacent slow, Cyan/Yellow/Purple lane shots (Cyan stacked `count^2` damage + cluster arc, Purple 3-hit freeze), monster movement/dash-on-shoot/block-chewing (Green reflect)/Core hits, echo repeat (`0.55 s`), collapse slow-mo (`0.1x` for `1.5 s`), and wave-end transitions (`won` at W10 if not continued, else `shop`).
  - `calcCollapse(G, n)` -> level-based damage `collapseBase * baseMul * (G.level + 1)^collapseExp` + charge/card/level modifiers.
  - `shoot(G, lane)` (triggers `dashT` on active monsters + `cluster` events) / `collapse(G)` (applies damage + outward pushback + stun) / `useActive(G, slot)` / `buyCard(G, idx, replace)` / `pickLevel(G, i)` / `collapsePreview(G)`.
- Exposed via `window.ORBITA` for debug/test harnesses (`tests/log_flow.page.js`).

### 3.2 Internal Data Flow
1. `MAIN LOOP` calls `step(G, FIXED * pace * ui.speedDebug)` while `G.phase === 'run'` and `!ui.screen`.
2. Actions (`shoot`, `collapse`, `useActive`) and `step` append structured event objects to `G.events`.
3. `processEvents()` in the UI/HUD layer consumes `G.events` to drive VFX, audio, hints, and `LOG` telemetry, then clears `G.events`.

## 4. Dependencies & Downstream Consumers
- Depends On: None (pure JS; only `CONFIG` constants).
- Consumers: [[threejs-pixel-renderer]], [[ui-hud-and-meta-progression]], [[save-and-playtest-telemetry]], `tests/*.test.js`.
