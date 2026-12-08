// Run: node tests/laser_stack.test.js
// Guard for the laser rework: even the unluckiest lane (4 cyan blocks) must not replace COLLAPSE in the late game.
// Lasers only hit monsters in their OWN lane, so stacking is bounded to 4 blocks x laserPct per 1.5 s.
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,newGame,startWave,step,waveHp};')();
const C = L.CONFIG.game;
function walk(wave, type, k) {
  const G = L.newGame(1, { cls: 'bulwark', nodes: {}, pool: undefined }); G.coreMax = G.coreHp = 1e9; G.wave = wave - 1; L.startWave(G); G.spawnTimer = 1e9;
  G.board[0] = Array.from({ length: k }, () => ({ c: 0, t: 0.75 }));
  const def = type === 'boss' ? C.boss : C[type], hp = L.waveHp(wave) * def.hpMul;
  G.monsters.push({ id: 1, type, lane: 0, ang: 0, r: C.spawnRadius, maxHp: hp, hp, speed: def.speed, dmg: 1, stun: 0, destroyT: 99, boss: type === 'boss' });
  let t = 0; while (G.monsters.length && t < 400) { L.step(G, 1 / 60); t += 1 / 60; G.events.length = 0; if (G.monsters[0] && G.monsters[0].r <= C.coreTouchRadius + 0.01) break; }
  return G.monsters[0] ? Math.round(G.monsters[0].hp / G.monsters[0].maxHp * 100) : null;   // % HP left on arrival, null = killed on the way
}
let fails = 0; const check = (n, ok, d) => { if (!ok) { fails++; console.error('FAIL', n, d === undefined ? '' : d); } else console.log('ok  ', n, d === undefined ? '' : d); };
console.log('% HP left when the monster reaches the Core (null = killed before), lane with 1..4 cyan blocks:');
for (const [w, ty] of [[4, 'grunt'], [4, 'tank'], [7, 'grunt'], [7, 'tank'], [10, 'grunt'], [10, 'tank'], [10, 'boss']]) console.log(`  wave ${w} ${ty}: ` + [1, 2, 3, 4].map(k => walk(w, ty, k)).join(' / '));
for (const ty of ['grunt', 'tank', 'boss']) check(`wave 10 ${ty} survives even 4 cyan blocks in its lane`, walk(10, ty, 4) !== null, walk(10, ty, 4) + '% left');
for (const ty of ['grunt', 'tank']) check(`wave 7 ${ty} survives 4 cyan blocks`, walk(7, ty, 4) !== null);
check('wave 4 tank survives 3 cyan blocks', walk(4, 'tank', 3) !== null);
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
