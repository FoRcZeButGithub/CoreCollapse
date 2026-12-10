// Run:  node tests/rng_streams.test.js
// Checks that, for ONE seed, the monster spawn order (lane, type, angle) per wave, the shop offers, the level-up options and the
// block sequence do not depend on how the player plays. Three bot styles play the same seed; any mismatch fails the test.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const logic = src.split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
if (/Math\.random/.test(logic)) { console.error('FAIL: Math.random used inside the logic block'); process.exit(1); }
const L = new Function(logic + ';return {CONFIG,newGame,startWave,step,shoot,collapse,canCollapse,useActive,buyCard,nextWave,pickLevel,boardMin,mulberry32};')();

function play(seed, style, lastWave) {
  const G = L.newGame(seed, { cls: 'bulwark', nodes: {}, pool: undefined });
  G.coreMax = G.coreHp = 1e9;                              // nobody dies: we only compare randomness, not balance
  L.startWave(G);
  const pr = L.mulberry32(seed * 31 + style.length * 7 + 5);   // the bot's own private RNG (independent of the game)
  const rec = { spawns: {}, offers: {}, levels: {}, blocks: [] };
  let t = 0, shotT = 0, guard = 0;
  const drain = () => { for (const e of G.events) {
    if (e.type === 'spawn') (rec.spawns[G.wave] = rec.spawns[G.wave] || []).push(e.lane + ':' + e.mtype + ':' + e.ang.toFixed(9));
    else if (e.type === 'shoot') rec.blocks.push(e.c);
    else if (e.type === 'levelUp') rec.levels[e.level] = G.levelChoices.join(',');
  } G.events.length = 0; };
  while (G.phase !== 'end' && G.wave <= lastWave && t < 4000 && guard++ < 1e7) {
    if (G.levelChoices.length) { L.pickLevel(G, style === 'steady' ? 0 : Math.floor(pr() * 3)); drain(); continue; }
    if (G.phase === 'shop') {
      rec.offers[G.wave] = G.offers.map(o => o.id + o.tier).join(',');
      G.coins += 500;
      for (let i = 0; i < 3; i++) { if (style !== 'steady' || i === 0) { let r = L.buyCard(G, i, null); if (r === 'needslot') L.buyCard(G, i, Math.floor(pr() * 3)); } }
      L.nextWave(G); drain(); continue;
    }
    shotT -= 1 / 60;
    if (shotT <= 0) {
      let lane = 0, min = 9; G.board.forEach((c, i) => { if (c.length < min) { min = c.length; lane = i; } });
      if (style === 'chaotic') lane = Math.floor(pr() * 8);
      if (style === 'spammer') lane = Math.floor(pr() * 8);
      L.shoot(G, lane);
      shotT = style === 'steady' ? 0.85 : style === 'chaotic' ? 0.8 + pr() * 2.5 : 0.05;
    }
    if (style !== 'steady' && pr() < 0.05) G.cards.active.forEach((c, i) => c && L.useActive(G, i));
    if (L.canCollapse(G) && (style === 'spammer' || (style === 'steady' ? G.monsters.some(m => m.r < 6) : pr() < 0.01))) L.collapse(G);
    L.step(G, 1 / 60); t += 1 / 60; drain();
  }
  return rec;
}

let fails = 0;
const check = (name, ok, detail) => { if (!ok) { fails++; console.error('FAIL', name, detail || ''); } else console.log('ok  ', name); };
const seeds = [1, 42, 20261208, 777];
for (const seed of seeds) {
  const A = play(seed, 'steady', 6), B = play(seed, 'chaotic', 6), C = play(seed, 'spammer', 6);
  const waves = Object.keys(A.spawns).filter(w => B.spawns[w] && C.spawns[w]);
  check(`seed ${seed}: all styles reached >= 5 waves`, waves.length >= 5, waves.join());
  for (const w of waves) {
    const n = Math.min(A.spawns[w].length, B.spawns[w].length, C.spawns[w].length), wholeWave = w < 6;
    check(`seed ${seed} wave ${w}: spawn (lane,type,angle) order equal across styles (${n} monsters)`,
      JSON.stringify(A.spawns[w].slice(0, n)) === JSON.stringify(B.spawns[w].slice(0, n)) && JSON.stringify(B.spawns[w].slice(0, n)) === JSON.stringify(C.spawns[w].slice(0, n)));
    if (wholeWave) check(`seed ${seed} wave ${w}: the wave was fully spawned in every style`, A.spawns[w].length === B.spawns[w].length && B.spawns[w].length === C.spawns[w].length, [A, B, C].map(x => x.spawns[w].length).join('/'));
  }
  const ow = Object.keys(A.offers).filter(w => B.offers[w] && C.offers[w]);
  check(`seed ${seed}: shop offers equal for waves ${ow.join(',')}`, ow.length >= 4 && ow.every(w => A.offers[w] === B.offers[w] && B.offers[w] === C.offers[w]));
  const lv = Object.keys(A.levels).filter(k => B.levels[k] && C.levels[k]);
  check(`seed ${seed}: level-up options equal for levels ${lv.join(',')}`, lv.length >= 1 && lv.every(k => A.levels[k] === B.levels[k] && B.levels[k] === C.levels[k]));
  const nb = Math.min(A.blocks.length, B.blocks.length, C.blocks.length);
  check(`seed ${seed}: k-th shot colour identical for first ${nb} shots`, nb > 20 && JSON.stringify(A.blocks.slice(0, nb)) === JSON.stringify(B.blocks.slice(0, nb)) && JSON.stringify(B.blocks.slice(0, nb)) === JSON.stringify(C.blocks.slice(0, nb)));
}
const R1 = play(5, 'steady', 4), R2 = play(5, 'steady', 4), R3 = play(6, 'steady', 4);
check('same seed + same style -> identical record', JSON.stringify(R1) === JSON.stringify(R2));
check('different seed -> different spawns', JSON.stringify(R1.spawns) !== JSON.stringify(R3.spawns));
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
