# ORBITA: Core Collapse

A single-file browser roguelite (strategy / tower defense). Shoot colored blocks into rings around the Core, then press **COLLAPSE** to blast the monsters walking toward it. Rendered in 3D pixel art with Three.js, no build step.

- **Run it:** no internet needed. Serve the folder locally and open it, e.g. `python -m http.server` then `http://localhost:8000`. (Opening `index.html` directly as `file://` is blocked by many browsers for ES modules; the game then shows a readable message instead of a blank page.)
- **Local assets:** `vendor/three.module.min.js` (three@0.160.0), `font/PressStart2P-Latin.woff2`, `font/PixelThai.woff2`. No CDN is used.
- **URL options:** `?seed=123` fixes the seed of normal runs (Daily still uses the UTC date), `?res=240|360|480` sets the render resolution for that session, `?debug=1` opens the debug panel, `?fresh=1` wipes this device's save, hints and log (a first-time experience for the next tester; the flag removes itself from the URL).
- **Languages:** Thai / English (string table, switchable in Settings).
- **Saves:** `localStorage` (try/catch), key `orbita_core_collapse_v1`.

```
Collapse/
├─ index.html      the whole game (HTML + CSS + JS)
├─ font/           PixelThai.* (Thai pixel font), PressStart2P-Latin.woff2
├─ vendor/         three.module.min.js
├─ tests/          rng_streams.test.js  (node tests/rng_streams.test.js)
└─ README.md       this file
```

---

## How to play

| Input | Action |
|---|---|
| Mouse move / touch drag | Aim at the nearest of 8 lanes (highlighted) |
| Click / release finger | Fire the next block onto that lane (0.8 s launcher cooldown, 1 shot = 1 move) |
| `Space` or the COLLAPSE button | Blast the innermost complete ring |
| `1` `2` `3` or tap a card | Use an active card |
| `Esc` / pause button | Pause (also auto-pauses when the tab is hidden) |
| `` ` `` or `?debug=1` | Debug panel |

**Board:** 8 lanes x 4 layers (max 32 blocks). When all 8 lanes have a block in the innermost layer, the ring is **ARMED**. COLLAPSE removes that ring and the outer blocks drop in by one layer.

**Block colors (each also has a shape for color-blind players):**

| Color | Shape | Effect while on the board |
|---|---|---|
| Cyan | circle | Laser down its lane every 1.5 s, `max(10 x 1.25^(wave-1), 3% of target max HP)` damage |
| Yellow | triangle | +1 charge per 2 s (max 5); COLLAPSE spends it for +10% damage each |
| Green | square | +10 shield on the Core per green block (absorbs damage before HP) |
| Purple | diamond | Monsters in that lane move x0.8 (stacking, floor x0.5) |

**COLLAPSE damage:** `d = collapseBase x baseMul x n^collapseExp` (n = COLLAPSEs this wave, resets each wave), then `total = d x (1 + sum of additive bonuses) x product of multipliers`. The shockwave hits every monster inside the radius (60% of the arena, plus Spread). Waiting for monsters to enter the faint circle is the core decision.

**Wave flow:** `5 + floor(wave/2)` monsters, spawned every `7 / 1.1^floor((wave-1)/2)` seconds. Grunt from wave 1, Runner from wave 3, Tank from wave 5. Wave 10 adds the boss **Ring Eater**, which destroys an outer block every 6 s, then parks at the Core and keeps hitting it until killed. Beating it wins the run (Continue = endless). After each wave you get +25 coins (+150 for a boss) and a card shop.

---

## Features by phase

### Phase 0: art spike
Static 3D pixel scene with the full render pipeline: orthographic camera tilted 55 degrees, 360 px internal resolution (240 / 360 / 480 selectable) upscaled with `image-rendering: pixelated`, pixel-snapped camera and shake, toon materials with a 3-step gradient, inverted-hull outlines, blob shadows, stepped 10 fps animation, voxel models defined as layers of strings (Core ~7x7x9 that cracks as HP drops, Grunt / Runner / Tank / Ring Eater), and a pixel-glyph top on every block.

### Phase 1: core loop
Everything above: lanes, layers, launcher with 2-block preview, the four block colors, COLLAPSE (hit-stop 80 ms, expanding ring, big damage number, pitch rising with n, 10% time scale for 1.5 s), waves, boss, coins, the card shop (3 offers at 100 / 200 / 300 coins, no duplicate types, replace-a-card flow when slots are full), 9 working cards, WebAudio synth sound with mute, settings (reduce shake/flash, Relaxed x0.7 / Normal, language, pixelRes), pause/auto-pause, fixed 60 Hz timestep, seedable RNG (`?seed=123`), particle cap 300, and a debug panel with live sliders for every gameplay number.

**Cards** (active = 3 slots, passive = 5 slots; one of each type, higher tier replaces lower):

| Card | Kind | Tier 1 / 2 / 3 |
|---|---|---|
| Double Strike | Active | next COLLAPSE x1.5 / x1.75 / x2 |
| Power Surge | Active | next COLLAPSE +25% / +50% / +75% |
| Aegis | Active | Core invulnerable 3 / 5 / 8 s (cooldown 45 s) |
| Rush | Active | 8 s of 2x spawns, kill coins x1.5 / x2 / x3 (cooldown 40 s) |
| Reflect | Passive | Core-touching monsters splash 25% / 50% / 100% of your next COLLAPSE damage nearby |
| Siphon | Passive | COLLAPSE heals 8% / 15% / 25% max HP |
| Spread | Passive | COLLAPSE radius +15% / +30% / +50% |
| Frostbite | Passive | all monsters x0.85 / x0.75 / x0.65 speed |
| Shock Pulse | Passive | every 20 / 15 / 10 shots, stun all monsters 3 s |
| Echo Collapse | Passive | every 3rd COLLAPSE of a wave repeats at 35% / 50% / 75% power |
| Glass Core | Passive | COLLAPSE damage and damage taken both x1.5 / x1.75 / x2 |
| Send Swarm | Active | data only, never offered (needs a second player) |

### Phase 2: RPG layer
- **Core classes** (chosen before a run): **Bulwark** (HP x1.3, 20 shield; free), **Striker** (COLLAPSE base x1.2, HP x0.8; 150 shards), **Tempest** (monsters x0.9 speed, starts with Shock Pulse T1; 250 shards).
- **XP and level-ups:** kills give XP, up to 8 level-ups per run. Each level-up pauses the game and offers 3 of 4 options: Core HP +10, COLLAPSE damage +5%, coins +10%, launcher cooldown -5%.
- **Meta progression:** shards (8 per wave reached + 60 per boss) unlock classes, add Rush / Spread / Shock Pulse to the card pool (80 / 80 / 120), and buy 9 upgrade-tree nodes in 3 branches (Survival, Economy, Offense; each branch bought in order).
- **Compendium:** shows every card you have been offered or held; the rest appear as `???`.

### Phase 3 (partial)
- **Daily Run:** seed = today's UTC date. Fixed setup so scores are comparable (Bulwark, no meta bonuses, 6 starter cards, Overload 0). Best wave and tries are saved per day.
- **Overload 0-5:** difficulty tiers picked on the class screen. Per level: monster HP +12%, speed +4%, +1 monster per wave every 2 levels, shards +25%. Winning the wave-10 boss at your top unlocked level unlocks the next level.
- **Not built (skipped on request):** Duo co-op and Send Swarm.

### Look and feel
- **In-game colors:** a rainbow palette (`RAINBOW` array / `--rainbow` CSS variable): block colors cyan `#70CCD9`, yellow `#F7E814`, green `#77C043`, purple `#AA53A0`; monsters red `#DC2E30`; dark navy background `#0B0E1F` kept for readability.
- **UI chrome:** violet-blue glass panels with beveled corners and gradient edges, animated menu buttons (stripes, shine sweep, icon badges), floating pixel cubes on the title screen, a shard pill, run-status panel, separate HP and SP bars, and a rainbow COLLAPSE button when armed.
- **Card art:** 9 pixel-art icons drawn entirely by code on a canvas (24x24 sprite on a 32x32 glowing plate, cached as data URLs). No image files, no AI-generated assets.
- **Type:** larger and bold everywhere (PixelThai / Press Start 2P have one weight, so bold is synthesized). Latin text uses Press Start 2P, Thai uses PixelThai then Noto Sans Thai.

---

### Clarity pass (build 2026-12-08.3)
Small changes that make existing mechanics easier to read; no balance or rule changes.
- **COLLAPSE button preview:** second line shows ring progress (`ring 5/8`) until armed, then `n=3 · 2 in range · ~2.1k` (rounded on purpose; the exact number appears on the blast). The radius circle on the floor gets brighter when a monster is inside.
- **First run:** the very first Start goes straight into a Bulwark run (no class screen). Overload stays hidden until the first unlock.
- **One-time hints** (saved, never repeat): aim/shoot, first ring armed, first block of each color, first shop.
- **Run end:** PLAY AGAIN is the main button (`Space`/`Enter` on desktop). Near-miss lines (Ring Eater HP left, waves to the boss, new best), the cheapest next unlock and its shard gap, and a richer copyable summary (UTC date and a `?seed=` play link on http).
- **Event log:** run_start, first_shot, first_ring, collapse, wave_start/end, shop_open, bought, level_pick, hint, run_end (kept in localStorage). Hidden Copy log: Settings, tap the build tag 5 times, or the debug panel.

### Held-back items, now in (build 2026-12-08.4)
- **Shot charges (experimental, OFF by default):** Settings checkbox. Bank up to 2 shots; each recharges in one launcher cooldown, so the long-run fire rate is unchanged (tested). Two small pips show next to the block preview. Not used in Daily. Meant for A/B playtesting (`charges` is written to the run_start log).
- **Echo Collapse** (every 3rd COLLAPSE of a wave repeats 0.55 s later at 35/50/75% power) and **Glass Core** (COLLAPSE damage and damage taken both x1.5/1.75/2): passive cards, locked, 100 shards each, with pixel icons.
- **Laser:** `max(10 x 1.25^(wave-1), 3% of the target's max HP)`; bosses use 0.4% so they are not melted.
- **Curve:** waves 1-3 gentler (HP x0.7 / 0.85 / 0.92), a breather at wave 5 (HP x0.8, spawn interval x1.25), spawn interval capped at 1/1.4 of base. Boss HP multiplier re-tuned 5 to 6 to compensate.
- **Spawn telegraph:** the next monster's entry point (ring + arrow, colored by type, bigger for the boss) appears 2.5 timer-seconds before it spawns. The game picks the spawn first, so the telegraph cannot lie (tested under rush, collapses and slow-mo).
- **Touch aim cancel:** on touch, drag back over the Core and release to cancel; the lane highlight turns red, with a light vibration when the lane changes. Mouse behaviour is unchanged.
- **Game pace:** a 50-100% slider replaces the two Relaxed/Normal buttons (scales the whole simulation).

## Code map (`index.html`)

| Section | Contents |
|---|---|
| `CONFIG` | **All** balance numbers: `CONFIG.game` (gameplay, classes, XP, Overload), `CONFIG.meta` (shards, unlock costs, tree nodes), plus visual constants |
| `// @@LOGIC-START ... @@LOGIC-END` | Pure game rules, **no DOM and no Three.js**: `newGame`, `startWave`, `step`, `shoot`, `collapse`, `useActive`, `buyCard`, `addXp`, `pickLevel`, `shardsFor`, `dailyKey`, `CARDS` data |
| `STR` | Thai / English string table |
| `SAVE` | localStorage load/save with defaults |
| `RENDERER` | The only Three.js code: arena, voxel models, blocks, particles, beams, camera, pointer-to-lane. Takes the game state and draws it |
| `AUDIO` | WebAudio synth sound effects |
| `UI / HUD` | Screens, shop, class select, level-up, hub, compendium, icon generator, event-to-juice mapping |
| `INPUT`, `DEBUG`, `MAIN LOOP` | Pointer/keyboard, debug sliders, fixed 60 Hz loop |

Because the rules never touch Three.js, the renderer could be replaced later without changing gameplay. The logic block can also be run in Node for testing (see below).

Console handle: `window.ORBITA` exposes `G`, `CONFIG`, `shoot`, `collapse`, `buyCard`, `addXp`, `startRun`, `frame`, and more.

---

## Playtest checklist (build 2026-12-08.8)
Freeze this build id before handing it out. Echo Collapse and Glass Core are locked behind 100 shards each: treat them as untested and leave them out of the first round's conclusions. Pace slider and shot charges are recorded in every summary and log (`Pace`, `Shot charges`, `Build`); Daily always runs at 100% pace without charges.

The thresholds below are hypotheses, not standards. What each one reads from the log (Settings: tap the build tag 5 times, then COPY LOG):

| Question | Log events |
|---|---|
| Time to the first ARMED ring is about 90 s or less | `first_ring.sinceRunS` |
| Most players COLLAPSE at least once in the first 3 minutes | `first_collapse.sinceRunS` |
| Most players press PLAY AGAIN at least once | `play_again` |
| Most beginners reach about wave 3-5 | `run_end.wave` |
| Players can say why they died | ask them; if they cannot, the telegraph and preview are not communicating |

Extra log fields for pilots: `run_end` carries `cards` (filter out runs with Echo/Glass), `radius` (COLLAPSE radius vs `spawnRadius` 10.6: Spread tier 3 gives 9.9, so almost every monster is always inside), `slowFloor` (best-case combined speed multiplier: class x Frostbite x purple floor, as low as about 0.29) and `perf`. A `perf` entry after every wave gives the real frame rate (`fps`, `slowPct` = share of frames slower than 30 fps, `maxMs`, current render `res`); if a phone shows low `fps`, try `?res=240`. `aim_cancel` is a prompt to ask the player, not proof of accidental cancels. `visibility` and `pagehide` entries show tab switches and reloads (a reload mid-run appears as a `run_start` without `run_end`; there is no mid-run save). Read the first few pilot logs by eye: the bot test cannot cover a person refreshing, going back or switching tabs.

Design question left open: Spread's +50% radius and the stacked slow (about 0.29x) may reduce the value of choosing the COLLAPSE moment; decide from `radius`/`slowFloor` versus winning runs.

Laser stacking data (lasers only hit their own lane, so stacking is capped at 4 blocks x 3% per 1.5 s; % HP left when the monster reaches the Core, lane with 1/2/3/4 cyan blocks): wave 7 tank 70/46/28/16, wave 10 grunt 81/64/52/45, wave 10 tank 70/46/28/16, wave 10 boss 85/74/65/59. Wave 4 grunts die in lanes with 2 or more cyan blocks. Boss HP is now 6 x grunt HP of wave 10 (about 13.8k). Bot win rates are a sanity check only; use logs from real players for difficulty.

## Balance

All numbers are starting points, tuned with a headless bot (40 seeds per skill level) and meant to be adjusted in the debug panel.

| Value | Spec start | Now |
|---|---|---|
| `collapseExp` | 2 | 1.6 |
| `hpGrowth` | 1.3 | 1.5 |
| Boss HP multiplier | x25 | x6 |
| Boss speed | 0.25 | 0.22 |
| Boss attack | 50 on touch | 30 every 3 s |

Last bot results on a fresh save (Bulwark, no meta upgrades, current build): skilled bot 40/40 wins, average bot about 23/40 (57%), sloppy bot 0/40 (dies at wave 9-10). Average run length about 9 minutes. Other classes (average bot): Striker 21/40, Tempest 38/40. With 7 of 9 tree nodes: Overload 0 about 38/40, Overload 5 about 11/40.

Known balance risks: Tempest is much stronger than the other classes (average bot about 90% vs 55% for Bulwark); the upgrade tree makes Overload 0 very easy; the skilled bot beats even Overload 5. Real playtests are needed.

---

## Assumptions and judgment calls

Where the spec was ambiguous I chose a default (also listed in the header comment of `index.html`):

1. Blocks stack densely per lane, so the innermost complete ring is always ring 0.
2. Blocks are walls: a monster stops at the nearest block between it and the Core and chews through it (block hp 120, monster dmg per second, none while stunned). Lanes of 3+ blocks hold monsters outside the 6.6 COLLAPSE radius (Spread reaches them).
3. Speed 1.0 = 0.9 world units per second; spawn radius 10.6; touch radius 1.5.
4. Green shield has no regeneration; each green block adds +10 cap and +10 immediately.
5. Lasers hit the closest-to-Core monster in the lane and are not boosted by COLLAPSE bonuses.
6. Double Strike / Power Surge stay armed until the next COLLAPSE, then go on a 30 s cooldown.
7. Reflect splashes nearby monsters (the monster that touched the Core disappears anyway).
8. Coins: `round(15 x (1 + 0.1 x wave))` per kill x Rush; start with 0.
9. The boss is about 2.3x the Tank's width (3x does not fit the arena) and parks at the Core instead of vanishing.
10. Bulwark's 20 shield is a permanent +20 cap with no regeneration.
11. Overload is interpreted as difficulty tiers (the spec did not define it).
12. Daily day changes at midnight UTC.
13. Duo co-op was skipped on request; Send Swarm stays data-only.

---

## Testing performed

- **Helpers in Node:** `unlock.test.js` (next-unlock helper), `features.test.js` (shot charges, Echo, Glass, laser %, wave mods and spawn cap, telegraph truth), `preview.test.js` (the COLLAPSE button preview equals the real blast on 600 random card/buff/class/overload states: damage, radius, in-range count, echo), `laser_stack.test.js` (4 cyan blocks in one lane never replace COLLAPSE late game). The browser test `tests/log_flow.page.js` drives the REAL UI (buttons, screens, frame loop) through many bot runs and checks the event log: one `run_start` per run, 1 `run_end` (2 only after win + Continue), consecutive waves, one `shop_open` per cleared wave, ordered `first_*` events, COLLAPSE n sequence, `bought` only in the shop. Run it from a tab of the served game: `const m = await import('/tests/log_flow.page.js'); await m.runLogFlowTest(window.ORBITA, { runs: 40, seedBase: 1 })` (rendering is switched off; open the page without `?seed=` so runs differ). Run them with `node tests/<name>.test.js`.
- **Rules in Node:** the logic block is extracted and driven by bots (win rates, run length). `tests/rng_streams.test.js` checks that for one seed three differently-behaving bots see the same monster (lane, type, angle) order per wave, the same shop offers, level-up options and block colors.
- **Random streams:** one seed feeds independent streams (`blocks`, `spawn` per wave, `shop` per wave, `levelup` per level, `boss`), so player actions cannot change what spawns.
- **Browser (headless):** title, class select, in-run HUD, collapse effects, level-up, shop and buying, upgrade hub, compendium, defeat/victory screens, daily record and shard payout, desktop and phone-width layouts. No script errors in these runs.
- **Not tested:** real phones and real touch input (phone sizes were tested only as 360x640, 390x844 and 412x915 viewports), sustained 60 fps on a mid-range phone, real audio output, and opening `index.html` as `file://` in each browser.

## Known issues

- Long Thai or English card names can still clip in the small HUD card slots.
- The title-screen status panel sits at the far right on wide screens and overlaps the dock.
- The Upgrades screen is tall and scrolls on small screens.
- The game must be served over `http://` (see Run it); the fonts need the `font/` folder and Three.js needs `vendor/`.

## Not implemented

- Duo co-op, Send Swarm, online leaderboards, early-call wave, Tithe, mid-run save.
- Rewards for defeat other than shards.
- Gamepad support, accessibility options beyond reduce shake/flash and shapes on blocks.

## Testing tips

- Debug panel (`` ` ``): speed x0.5 / 1 / 2 / 4, +500 coins, +XP 100, +1000 shards, skip wave, summon boss, heal, live sliders for every `CONFIG` number.
- URL params: `?seed=123` (fixed RNG), `?debug=1` (open the debug panel), `?res=480` (pixel resolution).
- To reset progress, clear the `orbita_core_collapse_v1` key in `localStorage`.
