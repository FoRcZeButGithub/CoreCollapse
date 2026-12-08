// Run: node tests/features.test.js
// Rules-level checks for: shot charges, Echo/Glass cards, laser %HP, wave mods + spawn cap, truthful spawn telegraph.
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,newGame,startWave,step,shoot,collapse,useActive,calcCollapse,boardMin,damageCore,spawnIntervalFor,waveHp,mulberry32,nextWave,buyCard};')();
let fails = 0; const check = (n, ok, d) => { if (!ok) { fails++; console.error('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } else console.log('ok  ', n); };
const C = L.CONFIG.game;
const mk = (setup, seed = 1) => { const G = L.newGame(seed, Object.assign({ cls: 'striker', nodes: {}, pool: undefined }, setup)); G.coreMax = G.coreHp = 1e9; L.startWave(G); G.spawnTimer = 1e9; G.events.length = 0; return G; };   // spawns paused: we place monsters by hand
const run = (G, sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { L.step(G, 1 / 60); G.events.length = 0; } };
const fill = (G, layers = 1) => { for (let l = 0; l < 8; l++) G.board[l] = Array.from({ length: layers }, () => ({ c: 3, t: 99 })); };
const mon = (G, o) => { const m = Object.assign({ id: G.nextId++, type: 'tank', lane: 2, ang: Math.PI / 2, r: 4, maxHp: 1e9, hp: 1e9, speed: 0, dmg: 10, stun: 0, destroyT: 0, boss: false }, o); G.monsters.push(m); return m; };

// ---- shot charges ----
{
  const off = mk({ charges: false }), on = mk({ charges: true });
  check('charges OFF: 2nd immediate shot is refused', L.shoot(off, 0) && !L.shoot(off, 1));
  check('charges ON: two immediate shots work, the 3rd is refused', L.shoot(on, 0) && L.shoot(on, 1) && !L.shoot(on, 2));
  run(on, 0.81); check('charges ON: one charge is back after one launcher cooldown', L.shoot(on, 2));
  const count = (G, sec) => { let n = 0; for (let i = 0; i < sec * 60; i++) { for (let l = 0; l < 8; l++) if (L.shoot(G, l)) n++; L.step(G, 1 / 60); G.events.length = 0; if (G.board.every(c => c.length >= 4)) G.board = Array.from({ length: 8 }, () => []); } return n; };
  const a = count(mk({ charges: false }), 20), b = count(mk({ charges: true }), 20);
  check('long-run fire rate is unchanged (charges only bank, they do not add rate): off ' + a + ' vs on ' + b, Math.abs(b - a) <= 2 + 1, { a, b });
}
// ---- Echo ----
{
  const G = mk({}); G.cards.passive[0] = { id: 'echo', tier: 2 }; const targets = [];
  const hits = [];
  const origEv = G.events; const watch = () => { for (const e of G.events) if (e.type === 'hit' && (e.src === 'echo' || e.src === 'collapse')) hits.push(e); };
  mon(G, { id: 50 });
  let totals = [];
  for (let n = 1; n <= 3; n++) {
    fill(G); G.collapseAnim = null; const before = hits.length;
    const info = L.calcCollapse(G, n); totals.push(info.total);
    L.collapse(G); watch(); G.events.length = 0;
    for (let i = 0; i < 80; i++) { L.step(G, 1 / 60); watch(); G.events.length = 0; }
    G.collapseAnim = null;
  }
  const echoHits = hits.filter(h => h.src === 'echo'), colHits = hits.filter(h => h.src === 'collapse');
  check('Echo: exactly one echo hit in 3 collapses (the 3rd)', echoHits.length === 1 && colHits.length === 3, { echo: echoHits.length, col: colHits.length });
  check('Echo: echo damage = 50% of the 3rd collapse', echoHits.length === 1 && Math.abs(echoHits[0].dmg - totals[2] * 0.5) < 1e-6, { e: echoHits[0] && echoHits[0].dmg, t: totals[2] });
}
// ---- Glass Core ----
{
  const A = mk({}), B = mk({}); B.cards.passive[0] = { id: 'glass', tier: 3 };
  check('Glass tier 3: COLLAPSE total x2', Math.abs(L.calcCollapse(B, 1).total / L.calcCollapse(A, 1).total - 2) < 1e-9);
  const m1 = mon(A, { r: 1.4 }), m2 = mon(B, { r: 1.4 }); A.coreHp = B.coreHp = 100; A.shield = B.shield = 0; A.aegisT = B.aegisT = 0;
  L.damageCore(A, 10, m1); L.damageCore(B, 10, m2);
  check('Glass tier 3: Core takes x2 damage (10 -> 20)', A.coreHp === 90 && B.coreHp === 80, { a: A.coreHp, b: B.coreHp });
}
// ---- laser %HP ----
{
  const G = mk({}); G.wave = 8; G.board[0] = [{ c: 0, t: 0 }];
  const tank = mon(G, { lane: 0, ang: 0, r: 8, maxHp: 4000, hp: 4000 }); const before = tank.hp;
  L.step(G, 1 / 60);
  const dealt = before - tank.hp, flat = C.laserDamage * Math.pow(C.laserGrowth, 7);
  check('laser: max(flat, 3% max HP) on a normal monster (' + dealt.toFixed(1) + ' vs flat ' + flat.toFixed(1) + ')', Math.abs(dealt - Math.max(flat, 4000 * C.laserPct)) < 1e-6, { dealt });
  const G2 = mk({}); G2.wave = 10; G2.board[0] = [{ c: 0, t: 0 }]; const boss = mon(G2, { lane: 0, ang: 0, r: 8, maxHp: 10000, hp: 10000, boss: true, type: 'boss' }); L.step(G2, 1 / 60);
  check('laser on a boss uses the small boss percentage', Math.abs((10000 - boss.hp) - Math.max(C.laserDamage * Math.pow(C.laserGrowth, 9), 10000 * C.laserPctBoss)) < 1e-6, { d: 10000 - boss.hp });
}
// ---- curve: wave mods + spawn cap ----
{
  const iv = (w) => L.spawnIntervalFor(w);
  check('wave 5 breather: longer spawn interval than wave 4', iv(5) > iv(4) * 1.1, { w4: iv(4), w5: iv(5) });
  check('spawn interval never shrinks below base / spawnSpeedCap (waves 6-14)', [6, 8, 10, 12, 14].every(w => iv(w) >= C.spawnInterval / C.spawnSpeedCap - 1e-9), [6, 8, 10, 12, 14].map(iv));
  check('waves 1-3 are gentler than the raw curve', L.waveHp(1) < C.hpBase && L.waveHp(2) < C.hpBase * C.hpGrowth && L.waveHp(3) < C.hpBase * C.hpGrowth ** 2);
  check('wave 4 and wave 10 HP are untouched by waveMods', Math.abs(L.waveHp(4) - C.hpBase * C.hpGrowth ** 3) < 1e-9 && Math.abs(L.waveHp(10) - C.hpBase * C.hpGrowth ** 9) < 1e-9);
}
// ---- blocks are walls ----
{
  const G = mk({}); G.board[0] = [{ c: 3, t: 99, hp: C.blockHp }, { c: 3, t: 99, hp: C.blockHp }];       // 2 blocks in lane 0 (layers 0,1)
  const m = mon(G, { lane: 0, ang: 0, r: 10, type: 'grunt', speed: 1, dmg: 10, maxHp: 1e9, hp: 1e9 });
  const R = L.CONFIG.board.layerRadius, stop1 = R[1] + L.CONFIG.board.blockDepth / 2 + C.blockStopMargin;
  run(G, 14);
  check('monster stops at the outer block (r = ' + m.r.toFixed(2) + ', wall at ' + stop1.toFixed(2) + ') and does not reach the Core', Math.abs(m.r - stop1) < 1e-6 && G.board[0].length >= 1);
  const hpNow = G.board[0].length === 2 ? G.board[0][1].hp : null;
  check('the outer block is being damaged (hp ' + hpNow + ' < ' + C.blockHp + ')', hpNow !== null && hpNow < C.blockHp && hpNow > 0, hpNow);
  run(G, C.blockHp / 10 * C.blockAttackInterval + 2);
  check('after chewing through it the block is gone (1 block left)', G.board[0].length === 1, G.board[0].length);
  const coreHpBefore = G.coreHp; run(G, 60);
  check('after all blocks fall the monster reaches the Core and hits it', G.coreHp < coreHpBefore || G.monsters.every(x => x.id !== m.id), { hp: G.coreHp });
  const H = mk({}); H.board[0] = [{ c: 3, t: 99, hp: C.blockHp }]; const s = mon(H, { lane: 0, ang: 0, r: 10, type: 'grunt', speed: 1, dmg: 10, maxHp: 1e9, hp: 1e9 }); s.stun = 5; run(H, 4);
  check('a stunned monster does not attack blocks', H.board[0][0].hp === C.blockHp, H.board[0][0].hp);
  const K = mk({}); const free = mon(K, { lane: 5, ang: 5 * Math.PI / 4, r: 10, type: 'grunt', speed: 1, dmg: 10, maxHp: 1e9, hp: 1e9 }); run(K, 20);
  check('with an empty lane monsters walk straight to the Core as before', K.monsters.every(x => x.id !== free.id) && K.coreHp < 1e9);
}
// ---- telegraph truth under chaotic play (rush, collapses, slow-mo) ----
{
  let ok = true, spawns = 0, bad = null;
  for (const seed of [3, 9, 27, 81]) {
    const G = L.newGame(seed, { cls: 'bulwark', nodes: {}, pool: undefined }); G.coreMax = G.coreHp = 1e9; G.cards.active[0] = { id: 'rush', tier: 3 }; G.cards.passive[0] = { id: 'frost', tier: 3 }; L.startWave(G);
    const pr = L.mulberry32(seed * 5 + 1); let guard = 0;
    while (G.wave <= 6 && guard++ < 600000) {
      if (G.phase === 'shop') { G.coins += 999; L.nextWave(G); continue; }
      if (pr() < 0.02) L.shoot(G, Math.floor(pr() * 8)); if (pr() < 0.005) L.useActive(G, 0); if (L.boardMin(G) >= 1 && pr() < 0.01) L.collapse(G);
      const pre = G.nextSpawn ? Object.assign({}, G.nextSpawn) : null, timer = G.spawnTimer, spawnedBefore = G.spawned;
      L.step(G, 1 / 60);
      if (G.spawned > spawnedBefore) {
        spawns++; const e = G.events.find(x => x.type === 'spawn');
        if (!pre || !e || e.lane !== pre.lane || e.mtype !== pre.type || Math.abs(e.ang - pre.ang) > 1e-12 || timer > C.telegraphLead + 1e-6 + 2 / 60 * 2) { ok = false; bad = { pre, e, timer }; break; }
      }
      G.events.length = 0;
    }
    if (!ok) break;
  }
  check('telegraph: every spawn matches what was announced (' + spawns + ' spawns checked), and the timer was inside the telegraph window', ok && spawns > 20, bad);
}
console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
