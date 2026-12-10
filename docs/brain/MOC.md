# Project Knowledge Map of Contents (MOC)

> Auto-generated project second brain index. Run `python3 pm_brain.py reindex` to refresh.

## 1. Systems Architecture
| System | Status | Tags | Dependencies | Research |
| :--- | :--- | :--- | :--- | :--- |
| [[game-logic-engine|Game Logic Engine]] | `active` | `logic`, `simulation`, `rng` | - | [[balance-and-bot-telemetry-baseline]] |
| [[save-and-playtest-telemetry|Save and Playtest Telemetry]] | `active` | `storage`, `telemetry`, `logging` | [[game-logic-engine]] | [[balance-and-bot-telemetry-baseline]] |
| [[threejs-pixel-renderer|ThreeJS Pixel Renderer]] | `active` | `rendering`, `threejs`, `pixel-art` | [[game-logic-engine]] | - |
| [[ui-hud-and-meta-progression|UI HUD and Meta Progression]] | `active` | `ui`, `cards`, `meta` | [[game-logic-engine]], [[threejs-pixel-renderer]], [[save-and-playtest-telemetry]] | [[balance-and-bot-telemetry-baseline]] |

## 2. System Dependency Diagram
```mermaid
graph TD
    classDef sys fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef concept fill:#f3e5f5,stroke:#7b1fa2,stroke-width:1px;
    classDef research fill:#e8f5e9,stroke:#388e3c,stroke-width:1px;
    game_logic_engine["Game Logic Engine"]:::sys
    save_and_playtest_telemetry["Save and Playtest Telemetry"]:::sys
    threejs_pixel_renderer["ThreeJS Pixel Renderer"]:::sys
    ui_hud_and_meta_progression["UI HUD and Meta Progression"]:::sys
    orbita_core_collapse_vision["Orbita Core Collapse Vision"]:::concept
    ring_collapse_and_block_walls["Ring Collapse and Block Walls"]:::concept
    balance_and_bot_telemetry_baseline["Balance and Bot Telemetry Baseline"]:::research
    balance_and_bot_telemetry_baseline -->|evaluates| game_logic_engine
    balance_and_bot_telemetry_baseline -->|evaluates| orbita_core_collapse_vision
    balance_and_bot_telemetry_baseline -->|evaluates| ring_collapse_and_block_walls
    balance_and_bot_telemetry_baseline -->|evaluates| save_and_playtest_telemetry
    orbita_core_collapse_vision --- balance_and_bot_telemetry_baseline
    orbita_core_collapse_vision --- game_logic_engine
    orbita_core_collapse_vision --- ring_collapse_and_block_walls
    orbita_core_collapse_vision --- ui_hud_and_meta_progression
    ring_collapse_and_block_walls --- balance_and_bot_telemetry_baseline
    ring_collapse_and_block_walls --- game_logic_engine
    ring_collapse_and_block_walls --- orbita_core_collapse_vision
    save_and_playtest_telemetry -->|depends on| game_logic_engine
    threejs_pixel_renderer -->|depends on| game_logic_engine
    ui_hud_and_meta_progression -->|depends on| game_logic_engine
    ui_hud_and_meta_progression -->|depends on| save_and_playtest_telemetry
    ui_hud_and_meta_progression -->|depends on| threejs_pixel_renderer
```

## 3. Core Concepts
| Concept | Status | Tags |
| :--- | :--- | :--- |
| [[orbita-core-collapse-vision|Orbita Core Collapse Vision]] | `active` | `design`, `game-loop`, `roguelite` |
| [[ring-collapse-and-block-walls|Ring Collapse and Block Walls]] | `active` | `combat`, `mechanics`, `board` |

## 4. Research Tracks & Spikes
| Research Note | Status | Tags | Evaluates Systems |
| :--- | :--- | :--- | :--- |
| [[balance-and-bot-telemetry-baseline|Balance and Bot Telemetry Baseline]] | `active` | `balance`, `bots`, `playtest` | - |

## 5. Progression & Milestones
| Milestone / Progression Log | Status | Date |
| :--- | :--- | :--- |
| [[2026-12-10-cluster-buffs-charge-gated-collapse-and-dash-on-shoot|Cluster Buffs Charge-Gated Collapse and Dash-on-Shoot]] | `active` | 2026-12-10 |
| [[2026-12-10-build-2026-12-088-clarity-and-walls|Build 2026-12-08.8 Clarity and Walls]] | `active` | 2026-12-10 |
| [[2026-12-10-browser-playtest-build-2026-12-088|Browser Playtest Build 2026-12-08.8]] | `active` | 2026-12-10 |
| [[2026-12-10-block-buffs-stacking-and-level-based-collapse|Block Buffs Stacking and Level-Based Collapse]] | `active` | 2026-12-10 |
