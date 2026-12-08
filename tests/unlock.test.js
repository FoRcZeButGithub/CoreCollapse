// Run: node tests/unlock.test.js   (checks the "next unlock" helper used on the run-end screen)
const fs = require('fs'), path = require('path');
const logic = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('// @@LOGIC-START')[1].split('// @@LOGIC-END')[0];
const L = new Function(logic + ';return {CONFIG,nextUnlockTarget};')();
let fails = 0; const check = (n, ok, d) => { if (!ok) { fails++; console.error('FAIL', n, d || ''); } else console.log('ok  ', n); };
const fresh = () => ({ classes: { bulwark: true }, cards: { double: 1, surge: 1, aegis: 1, reflect: 1, siphon: 1, frost: 1 }, nodes: {} });
let m = fresh(), t = L.nextUnlockTarget(m);
check('fresh save: cheapest is a 40-shard tree root (hp1 or co1)', t && t.cost === 40 && t.kind === 'node' && ['hp1', 'co1'].includes(t.id), JSON.stringify(t));
m.nodes = { hp1: 1, sh1: 1, hp2: 1, co1: 1, cm1: 1, co2: 1, dm1: 1, cd1: 1, dm2: 1 }; m.cards.rush = 1;
t = L.nextUnlockTarget(m); check('with tree + rush done: next is spread (80)', t && t.id === 'spread' && t.cost === 80, JSON.stringify(t));
// keep taking the cheapest target: costs never go down, and once everything is owned the helper returns null
let last = 0, steps = 0, ordered = true;
while ((t = L.nextUnlockTarget(m)) && steps++ < 50) { if (t.cost < last) ordered = false; last = t.cost; if (t.kind === 'class') m.classes[t.id] = 1; else if (t.kind === 'card') m.cards[t.id] = 1; else m.nodes[t.id] = 1; }
check('cheapest-first order never decreases', ordered); check('everything owned -> null', L.nextUnlockTarget(m) === null && steps > 3, steps);
m = fresh(); m.nodes = { hp1: 1 }; t = L.nextUnlockTarget(m); check('node with an unowned prerequisite is never offered (dm2 needs cd1)', t.id !== 'dm2' && t.id !== 'hp2');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
