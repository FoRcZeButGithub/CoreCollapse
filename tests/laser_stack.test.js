// Run: node tests/laser_stack.test.js
// Guard for lasers + walls: one cyan block among walls must not stop the late-game monsters by itself, and plain walls must not kill anything.
// Lasers only hit monsters in their OWN lane, so stacking is bounded to 4 blocks x laserPct per 1.5 s (4 cyan in one lane is a 0.4% chance).
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,newGame,startWave,step,waveHp};')();
const C = L.CONFIG.game;
// Blocks are walls now: a monster stops at the nearest block, chews through it, and cyan blocks shoot it meanwhile.
// lane = list of block colours from the Core outwards (0 = cyan). Returns % HP left when the monster reaches the Core, or null if it died on the way.
function walk(wave, type, colours) {
  const G = L.newGame(1, { cls: 'bulwark', nodes: {}, pool: undefined }); G.coreMax = G.coreHp = 1e9; G.wave = wave - 1; L.startWave(G); G.spawnTimer = 1e9;
  G.board[0] = colours.map(c => ({ c, t: 0.75, hp: C.blockHp }));
  const def = type === 'boss' ? C.boss : C[type], hp = L.waveHp(wave) * def.hpMul;
  G.monsters.push({ id: 1, type, lane: 0, ang: 0, r: C.spawnRadius, maxHp: hp, hp, speed: def.speed, dmg: def.dmg, stun: 0, destroyT: 99, boss: type === 'boss' });
  let t = 0, lastPct = 100, killed = false, reached = false;
  while (t < 600 && !killed && !reached) {
    L.step(G, 1 / 60); t += 1 / 60;
    for (const e of G.events) { if (e.type === 'kill') killed = true; if (e.type === 'coreHit') reached = true; }
    G.events.length = 0; if (G.monsters[0]) lastPct = Math.round(G.monsters[0].hp / G.monsters[0].maxHp * 100);
  }
  return killed ? null : lastPct;          // null = killed on the way, otherwise % HP left when it touched the Core
}
let fails = 0; const check = (n, ok, d) => { if (!ok) { fails++; console.error('FAIL', n, d === undefined ? '' : d); } else console.log('ok  ', n, d === undefined ? '' : d); };
const lanes = { '1 cyan of 4': [3, 3, 3, 0], '2 cyan of 4': [3, 0, 3, 0], '4 cyan': [0, 0, 0, 0], 'no cyan x4': [3, 3, 3, 3] };
console.log('% HP left when the monster reaches the Core (null = killed first), one lane of 4 blocks:');
for (const [w, ty] of [[4, 'grunt'], [4, 'tank'], [7, 'grunt'], [7, 'tank'], [10, 'grunt'], [10, 'tank'], [10, 'boss']]) console.log(`  wave ${w} ${ty}: ` + Object.entries(lanes).map(([k, v]) => `${k}: ${walk(w, ty, v)}`).join(' | '));
check('wave 10 tank still reaches the Core through a lane with 1 cyan + 3 other blocks', walk(10, 'tank', lanes['1 cyan of 4']) !== null);
check('wave 10 boss still reaches the Core through 1 cyan + 3 other blocks', walk(10, 'boss', lanes['1 cyan of 4']) !== null);
check('wave 10 grunt cannot be killed by an all-wall lane without lasers', walk(10, 'grunt', lanes['no cyan x4']) !== null);
function timeToCore(colours) {
  const G = L.newGame(1, { cls: 'bulwark', nodes: {}, pool: undefined }); G.coreMax = G.coreHp = 1e9; G.wave = 6; L.startWave(G); G.spawnTimer = 1e9;
  G.board[0] = colours.map(c => ({ c, t: 99, hp: C.blockHp }));
  G.monsters.push({ id: 1, type: 'grunt', lane: 0, ang: 0, r: C.spawnRadius, maxHp: 1e12, hp: 1e12, speed: C.grunt.speed, dmg: C.grunt.dmg, stun: 0, destroyT: 99, boss: false });
  let t = 0; while (t < 900) { L.step(G, 1 / 60); t += 1 / 60; if (G.events.some(e => e.type === 'coreHit')) return t; G.events.length = 0; } return t;
}
const tFree = timeToCore([]), tWall = timeToCore([3, 3, 3, 3]);
check(`walls buy time: grunt reaches the Core in ${tFree.toFixed(0)} s with an empty lane vs ${tWall.toFixed(0)} s behind 4 blocks`, tWall > tFree + 20);
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
