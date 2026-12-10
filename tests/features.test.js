// Run: node tests/features.test.js
// Rules-level checks for: shot charges, Echo/Glass cards, laser %HP, wave mods + spawn cap, truthful spawn telegraph.
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,newGame,startWave,step,shoot,collapse,canCollapse,computeClusters,collapsePreview,useActive,calcCollapse,boardMin,damageCore,spawnIntervalFor,waveHp,mulberry32,nextWave,buyCard};')();
let fails = 0; const check = (n, ok, d) => { if (!ok) { fails++; console.error('FAIL', n, d === undefined ? '' : JSON.stringify(d)); } else console.log('ok  ', n); };
const C = L.CONFIG.game;
const mk = (setup, seed = 1) => { const G = L.newGame(seed, Object.assign({ cls: 'striker', nodes: {}, pool: undefined }, setup)); G.coreMax = G.coreHp = 1e9; L.startWave(G); G.spawnTimer = 1e9; G.events.length = 0; return G; };   // spawns paused: we place monsters by hand
const run = (G, sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { L.step(G, 1 / 60); G.events.length = 0; } };
const fill = (G, layers = 2) => { for (let l = 0; l < 8; l++) G.board[l] = Array.from({ length: layers }, () => ({ c: 3, t: 99 })); };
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
  const em = mon(G, { id: 50, r: 2 });
  let totals = [];
  for (let n = 1; n <= 3; n++) {
    em.r = 2; fill(G); G.collapseAnim = null; const before = hits.length;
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
// ---- 3+ orthogonal clusters & color passives ----
{
  const G = mk({});
  // Wrap-around across lanes 7 <-> 0 + layer 1: forms a 3-block Cyan cluster
  G.board[7] = [{ c: 0, t: 99, hp: C.blockHp }];
  G.board[0] = [{ c: 0, t: 99, hp: C.blockHp }, { c: 0, t: 99, hp: C.blockHp }];
  // Non-matching 2-block Purple group in lane 2 (must NOT cluster)
  G.board[2] = [{ c: 3, t: 99, hp: C.blockHp }, { c: 3, t: 99, hp: C.blockHp }];
  const newly = L.computeClusters(G);
  check('clusters: 3 orthogonal matching blocks wrap 7<->0 and register clusterSize=3', newly === 1 && G.board[7][0].clusterSize === 3 && G.board[0][1].clusterSize === 3 && G.clusterCounts[0] === 1);
  check('clusters: <3 matching blocks do not cluster', G.board[2][0].clusterSize === 0 && G.clusterCounts[3] === 0);

  // Cyan cluster: 2x laser rate + count^2 damage + arc bounce
  G.wave = 5;
  G.board[7][0].t = 0.4;
  const mMain = mon(G, { lane: 7, ang: 7 * Math.PI / 4, r: 6, maxHp: 5000, hp: 5000 });
  const mNear = mon(G, { lane: 6, ang: 6 * Math.PI / 4, r: 5.5, maxHp: 5000, hp: 5000 });
  run(G, 0.25); // 0.25s * 2x rate = 0.5s > 0.4s
  const mainLost = 5000 - mMain.hp, nearLost = 5000 - mNear.hp;
  check('cyan cluster fires 2x faster and arcs 50% damage to nearby monster', mainLost > 0 && nearLost > 0 && Math.abs(nearLost - mainLost * C.clusterArcFrac) < 1e-6, { mainLost, nearLost });

  // Cyan stacked count^2 scaling (2 stacked = 4x single cyan)
  const C1 = mk({}), C2 = mk({}); C1.wave = C2.wave = 5;
  C1.board[0] = [{ c: 0, t: 0 }];
  C2.board[0] = [{ c: 0, t: 0 }, { c: 0, t: 99 }];
  const cm1 = mon(C1, { lane: 0, ang: 0, r: 9, maxHp: 5000, hp: 5000 });
  const cm2 = mon(C2, { lane: 0, ang: 0, r: 9, maxHp: 5000, hp: 5000 });
  L.step(C1, 1 / 60); L.step(C2, 1 / 60);
  check('laser stacked passive: 2 cyan blocks deal 4x (2^2) damage vs 1 cyan', Math.abs((5000 - cm2.hp) - (5000 - cm1.hp) * 4) < 1e-6, { d1: 5000 - cm1.hp, d2: 5000 - cm2.hp });

  // Yellow & Purple blocks deal lane-shot damage like laser, and growth rate is buffed (>= 1.4)
  check('block damage growth rate buffed (>= 1.4)', C.laserGrowth >= 1.4, C.laserGrowth);
  const YP = mk({}); YP.wave = 3;
  YP.board[1] = [{ c: 1, t: 0 }];
  YP.board[2] = [{ c: 3, t: 0 }];
  const ymShot = mon(YP, { lane: 1, ang: Math.PI / 4, r: 9, maxHp: 5000, hp: 5000 });
  const pmShot = mon(YP, { lane: 2, ang: Math.PI / 2, r: 9, maxHp: 5000, hp: 5000 });
  L.step(YP, 1 / 60);
  check('yellow charge block and purple slow block deal lane damage', ymShot.hp < 5000 && pmShot.hp < 5000, { yHp: ymShot.hp, pHp: pmShot.hp });

  // Slow block freezes enemy every 3 hits
  const Fr = mk({}); Fr.board[2] = [{ c: 3, t: 0 }];
  const fm = mon(Fr, { lane: 2, ang: Math.PI / 2, r: 9, maxHp: 5000, hp: 5000 });
  L.step(Fr, 1 / 60); const stun1 = fm.stun; // hit 1
  run(Fr, C.laserInterval + 0.05); const stun2 = fm.stun; // hit 2
  run(Fr, C.laserInterval + 0.05); const stun3 = fm.stun; // hit 3 -> freeze!
  check('slow block freezes enemy on every 3rd hit', stun1 === 0 && stun2 === 0 && stun3 > 1, { stun1, stun2, stun3 });

  // Yellow charge block buffs orthogonal neighbor blocks every chargeBuffInterval for 1s
  const Y = mk({}); Y.board[1] = [{ c: 1, t: 99 }, { c: 1, t: 99 }]; Y.board[2] = [{ c: 1, t: 99 }]; Y.board[0] = [{ c: 0, t: 99 }];
  L.computeClusters(Y);
  const ym = mon(Y, { lane: 4, ang: Math.PI, r: 9, maxHp: 5000, hp: 5000 });
  const coins0 = Y.coins;
  run(Y, C.clusterZapInterval + 0.05);
  check('yellow cluster generates 2x charge, zaps + coin, and buffs neighbor blocks', Y.charge > 3 && ym.hp < 5000 && Y.coins >= coins0 + C.clusterZapCoin && Y.board[0][0].buffT > 0, { chg: Y.charge, hp: ym.hp, coins: Y.coins, buffT: Y.board[0][0].buffT });

  // Green shield block: fortifies HP (x1.5), builds Core shield, and reflects damage when attacked
  const Gr = mk({}); Gr.board[3] = [{ c: 2, t: 99, hp: C.blockHp }, { c: 2, t: 99, hp: C.blockHp }]; Gr.board[4] = [{ c: 2, t: 99, hp: C.blockHp }];
  L.computeClusters(Gr);
  Gr.shield = 0;
  const gMon = mon(Gr, { lane: 3, ang: 3 * Math.PI / 4, r: 7.2, speed: 1, dmg: 15, maxHp: 500, hp: 500 });
  run(Gr, 2.2);
  check('green shield block fortifies HP, builds shield, and reflects damage to attackers', Gr.board[3][0].hp <= C.blockHp * C.clusterGreenHpMul && Gr.shield > 0 && gMon.hp < 500, { bhp: Gr.board[3][0].hp, sh: Gr.shield, gMonHp: gMon.hp });

  // Purple cluster: adjacent slow + miasma DoT
  const Pu = mk({}); Pu.board[0] = [{ c: 3, t: 99 }, { c: 3, t: 99 }, { c: 3, t: 99 }];
  L.computeClusters(Pu);
  const pm = mon(Pu, { lane: 0, ang: 0, r: 9.5, maxHp: 500, hp: 500 });
  run(Pu, 1);
  check('purple cluster spills slow to adjacent lane and deals miasma DoT', Pu.laneSlow[1] < 1 && pm.hp < 500, { adjSlow: Pu.laneSlow[1], hp: pm.hp });
}
// ---- Charge-gated COLLAPSE & pushback + Dash-on-shoot ----
{
  const G = mk({});
  fill(G, 1); G.charge = 0;
  check('COLLAPSE with 1 ring and 0 charges is refused', !L.canCollapse(G) && !L.collapse(G));
  fill(G, 2);
  const mPush = mon(G, { lane: 0, ang: 0, r: 4, maxHp: 1e6, hp: 1e6 });
  check('COLLAPSE with 2 rings and 0 charges succeeds and pushes monster back', L.canCollapse(G) && L.collapse(G) && Math.abs(mPush.r - (4 + C.collapsePushUncharged)) < 1e-6 && mPush.stun >= C.collapseStunUncharged - 1e-6, { r: mPush.r, stun: mPush.stun });
  G.collapseAnim = null; G.charge = 1.5; fill(G, 1);
  check('COLLAPSE with 1 ring and >=1 charge succeeds and spends 1 integer charge', L.canCollapse(G) && L.collapse(G) && Math.abs(G.charge - 0.5) < 1e-6, G.charge);

  // Level-based COLLAPSE damage scaling
  const Lv0 = mk({}), Lv2 = mk({}); Lv2.level = 2;
  check('COLLAPSE damage scales with level (not wave collapse count n)', L.calcCollapse(Lv0, 1).total === L.calcCollapse(Lv0, 3).total && L.calcCollapse(Lv2, 1).total > L.calcCollapse(Lv0, 1).total * 2, { lv0: L.calcCollapse(Lv0, 1).total, lv2: L.calcCollapse(Lv2, 1).total });

  // Dash-on-shoot stops cleanly at block walls
  const D = mk({});
  D.board[0] = [{ c: 3, t: 99, hp: C.blockHp }];
  const dmFree = mon(D, { lane: 4, ang: Math.PI, r: 10, speed: 1, maxHp: 1e6, hp: 1e6 });
  const dmWall = mon(D, { lane: 0, ang: 0, r: 5, speed: 1, maxHp: 1e6, hp: 1e6 });
  const stop0 = L.CONFIG.board.layerRadius[0] + L.CONFIG.board.blockDepth / 2 + C.blockStopMargin;
  L.shoot(D, 2);
  check('shoot() triggers dashT on active monsters', dmFree.dashT > 0 && dmWall.dashT > 0);
  run(D, C.dashTime + 0.05);
  check('dashing monster advances faster in open lane and halts at block wall', dmFree.r < 9.2 && Math.abs(dmWall.r - stop0) < 1e-6, { freeR: dmFree.r, wallR: dmWall.r, stop0 });
}
console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
