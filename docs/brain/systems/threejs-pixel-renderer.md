---
id: threejs-pixel-renderer
title: "ThreeJS Pixel Renderer"
type: system
status: active
created: 2026-12-10
updated: 2026-12-10
tags: [rendering, threejs, pixel-art]
concepts: ["[[orbita-core-collapse-vision]]", "[[ring-collapse-and-block-walls]]"]
research: []
depends_on: ["[[game-logic-engine]]"]
supersedes: []
---

# ThreeJS Pixel Renderer

## 1. System Overview & Boundaries
Located in `index.html` (`// ============================== RENDERER`, lines `982–1260`), `Renderer` translates pure game state `G` into a low-resolution (`240 | 360 | 480` px) pixelated 3D scene using `vendor/three.module.min.js` (`three@0.160.0`), upscaled via CSS `image-rendering: pixelated`.

## 2. Connected Concepts & Research
- Concepts: [[orbita-core-collapse-vision]], [[ring-collapse-and-block-walls]]

## 3. Components, Interfaces & Data Contracts
### 3.1 Public Interfaces / APIs
- `Renderer.polar(lane, r)` -> converts `(lane, radius)` to world `(x, z, angle)`.
- `Renderer.toScreen(x, y, z)` -> projects world coordinates into `#stage` CSS pixel coordinates for floating damage numbers and monster HP bars.
- `Renderer.pointerToLane(clientX, clientY)` -> raycasts pointer onto the `y = 0` plane, computes `Renderer.lastDist`, and snaps to the nearest of `8` lanes.
- `Renderer.sync(G, t, dt)` -> synchronizes board blocks (fly-in/fall offsets, pulsing additive cluster highlight collars `s.hl` when `clusterSize >= 3`), armed ring highlights, aim strip, touch cancel ring, spawn telegraph (`tele`), launcher + ghost block, COLLAPSE radius ring (`canCollapse(G)`), shockwave, laser/arc/zap beams, pooled monster voxel meshes (stepped at `animFps: 10`), and particles (capped at `300`).
- `setPixelRes(res)` / `updateCamera()` -> configures orthographic camera (`55°` elevation, integer-pixel snapped shake).

### 3.2 Internal Data Flow
1. `WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })` renders into `#stage` at `CONFIG.pixelRes`.
2. Voxel models for Core (cracks as HP drops) and monsters (`grunt`, `runner`, `tank`, `boss`) use 3-step `MeshToonMaterial` + `BackSide` outline hulls + blob shadows.
3. Every frame, `frame(now)` calls `Renderer.sync(G, t, real)` followed by `renderer.render(scene, camera)`.

## 4. Dependencies & Downstream Consumers
- Depends On: [[game-logic-engine]] (`G`, `CONFIG`, `BLOCK_COLORS`, `monPos`, `boardMin`, `collapseRadius`), `vendor/three.module.min.js`.
- Consumers: `MAIN LOOP`, `INPUT` (`pointerToLane`), `UI / HUD` (`toScreen`, `burst`, `fireBeam`).
