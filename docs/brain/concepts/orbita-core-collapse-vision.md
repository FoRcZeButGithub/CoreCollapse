---
id: orbita-core-collapse-vision
title: "Orbita Core Collapse Vision"
type: concept
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [design, game-loop, roguelite]
links: ["[[ring-collapse-and-block-walls]]", "[[game-logic-engine]]", "[[ui-hud-and-meta-progression]]", "[[balance-and-bot-telemetry-baseline]]"]
---

# Orbita Core Collapse Vision

## 1. Core Vision & Problem Statement
**ORBITA: Core Collapse** is a zero-build, single-file (`index.html`) 3D pixel-art strategy/tower-defense roguelite built with Three.js (`vendor/three.module.min.js`) and WebAudio synthesis. Players defend a central Core by firing colored blocks into 8 radial lanes (up to 4 layers deep) and detonating complete innermost rings via **COLLAPSE** to damage approaching monsters.

The central tactical tension is **timing vs. board management**:
- Firing blocks builds defensive walls and passive/active effects, while completing all 8 lanes in layer 0 arms **COLLAPSE**.
- Waiting until monsters enter the COLLAPSE radius (`0.6 * arenaRadius`, expandable via Spread) maximizes kills and wave-escalating `n^1.6` combo damage, while risking block destruction or Core hits.
- Between waves, players spend coins on 3-offer card shops, level up via kill XP, and earn meta-progression Shards for classes, locked cards, upgrade-tree nodes, and Overload difficulty tiers (0–5).

## 2. Key Principles & Invariants
- **Single-File, Offline-First Runtime:** All HTML, CSS, and ES module JS live in `index.html` with local assets (`vendor/three.module.min.js`, `font/PressStart2P-Latin.woff2`, `font/PixelThai.woff2`), requiring only static HTTP serving (not `file://` due to ES module CORS).
- **Pure Logic Isolation:** Game rules inside `// @@LOGIC-START ... @@LOGIC-END` never touch DOM or Three.js, enabling deterministic Node unit tests (`tests/*.test.js`) and headless bot sweeps.
- **Deterministic Seeded Streams:** One run seed feeds independent `mulberry32` streams (`blocks`, `spawn` per wave, `shop` per wave, `levelup` per level, `boss`), ensuring player shooting decisions cannot shift monster spawn order or shop offers.
- **Truthful UI & Telegraphs:** `collapsePreview(G)` invokes `calcCollapse(G, G.collapseN + 1)` and uses the exact same `m.r <= info.radius` check as `collapse(G)`. Spawn telegraphs draw `G.nextSpawn` `2.5` timer-seconds ahead so telegraphs never lie.
- **Bilingual Accessibility & Readability:** Full Thai (`th`, default) / English (`en`) string table (`STR`), color-blind block shapes (`○ △ □ ◇`), and settings for pixel resolution (`240 | 360 | 480`), pace (`50–100%`), reduced shake/flash, and experimental shot charges.

## 3. Related Systems & Research
- Systems: [[game-logic-engine]], [[threejs-pixel-renderer]], [[ui-hud-and-meta-progression]], [[save-and-playtest-telemetry]]
- Research: [[balance-and-bot-telemetry-baseline]]
