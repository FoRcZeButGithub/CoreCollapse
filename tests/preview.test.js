// Run: node tests/preview.test.js
// The COLLAPSE button preview must equal the real blast, for any card set / armed buff / charge / class / overload.
// (The HUD shows collapsePreview(); collapse() uses calcCollapse() + the same radius test. This test compares them on 600 random states.)
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,CARDS,newGame,startWave,step,collapse,collapsePreview,canCollapse,mulberry32};')();
const rnd = L.mulberry32(20261208), pick = (a) => a[Math.floor(rnd() * a.length)], C = L.CONFIG.game;
let bad = 0, checked = 0, echoSeen = 0, glassSeen = 0, spreadSeen = 0;
const fail = (msg, d) => { if (bad++ < 8) console.error('FAIL', msg, JSON.stringify(d)); };
for (let k = 0; k < 600; k++) {
  const G = L.newGame(1000 + k, { cls: pick(['bulwark', 'striker', 'tempest']), nodes: rnd() < 0.5 ? { dm1: 1, dm2: 1 } : {}, pool: undefined, overload: Math.floor(rnd() * 4) });
  G.coreMax = G.coreHp = 1e9; L.startWave(G); G.spawnTimer = 1e9; G.wave = 1 + Math.floor(rnd() * 12); G.events.length = 0;
  const pass = ['spread', 'glass', 'echo', 'frost', 'siphon', 'reflect', 'shock'].filter(() => rnd() < 0.45);
  pass.slice(0, 5).forEach((id, i) => { G.cards.passive[i] = { id, tier: 1 + Math.floor(rnd() * 3) }; });
  if (rnd() < 0.4) G.armDouble = pick(L.CARDS.double.vals); if (rnd() < 0.4) G.armSurge = pick(L.CARDS.surge.vals);
  G.charge = rnd() * 5; G.mods.dmg += rnd() < 0.5 ? 0.05 * Math.floor(rnd() * 6) : 0; G.collapseN = Math.floor(rnd() * 6); G.collapseAnim = null;
  const minLayers = G.charge >= 1 ? 1 : 2;
  for (let l = 0; l < 8; l++) G.board[l] = Array.from({ length: minLayers + Math.floor(rnd() * (4 - minLayers)) }, () => ({ c: Math.floor(rnd() * 4), t: 99 }));
  const nm = Math.floor(rnd() * 9); for (let i = 0; i < nm; i++) G.monsters.push({ id: G.nextId++, type: 'tank', lane: i % 8, ang: i * 0.7, r: 1.6 + rnd() * 9, maxHp: 1e12, hp: 1e12, speed: 0, dmg: 1, stun: 0, destroyT: 0, boss: false });
  const pv = L.collapsePreview(G);
  const push = pv.spent >= 1 ? C.collapsePushCharged : C.collapsePushUncharged;
  const expectedAtEcho = G.monsters.filter(m => { const nr = m.r <= pv.radius ? Math.min(C.spawnRadius, m.r + push) : m.r; return nr <= pv.radius; }).length;
  const hasEcho = G.cards.passive.some(c => c && c.id === 'echo'), hasGlass = G.cards.passive.some(c => c && c.id === 'glass'), hasSpread = G.cards.passive.some(c => c && c.id === 'spread');
  L.collapse(G); const ev = G.events.slice(); G.events.length = 0;
  const ce = ev.find(e => e.type === 'collapse'), hits = ev.filter(e => e.type === 'hit' && e.src === 'collapse');
  checked++; if (hasGlass) glassSeen++; if (hasSpread) spreadSeen++;
  if (!pv.armed) { fail('preview not armed', { k, charge: G.charge, minLayers }); continue; }
  if (!ce) { fail('no collapse event', { k }); continue; }
  if (ce.dmg !== pv.total) fail('damage mismatch', { k, preview: pv.total, real: ce.dmg });
  if (ce.radius !== pv.radius) fail('radius mismatch', { k, preview: pv.radius, real: ce.radius });
  if (ce.n !== pv.n) fail('n mismatch', { k });
  if (ce.hits !== pv.inRange || hits.length !== pv.inRange) fail('in-range mismatch', { k, preview: pv.inRange, hits: ce.hits, events: hits.length });
  if (hits.some(h => h.dmg !== pv.total)) fail('per-hit damage differs from the preview', { k });
  // echo: predicted flag, damage and targets (accounting for collapse pushback)
  let echoEv = null, echoHits = [];
  for (let i = 0; i < 90; i++) { L.step(G, 1 / 60); for (const e of G.events) { if (e.type === 'echo') echoEv = e; if (e.type === 'hit' && e.src === 'echo') echoHits.push(e); } G.events.length = 0; }
  if (pv.echo) { echoSeen++; if (!echoEv || echoEv.dmg !== pv.echoDmg) fail('echo damage mismatch', { k, preview: pv.echoDmg, real: echoEv && echoEv.dmg }); if (echoHits.length !== expectedAtEcho) fail('echo target count', { k, want: expectedAtEcho, got: echoHits.length }); }
  else if (echoEv) fail('echo fired but was not previewed', { k });
}
console.log(`${checked} random states checked (glass in ${glassSeen}, spread in ${spreadSeen}, echo previewed+fired in ${echoSeen})`);
console.log(bad ? bad + ' MISMATCHES' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
