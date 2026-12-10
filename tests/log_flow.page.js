// Structural test of the event log, driven through the REAL UI (buttons, screens, frame loop) by bots.
// Run in a browser tab of the served game (rendering is switched off so hundreds of runs finish quickly):
//   const m = await import('/tests/log_flow.page.js'); await m.runLogFlowTest(window.ORBITA, { runs: 60, seedBase: 1 });
// Invariants: one run_start per run, 1 run_end (2 only after win + Continue), consecutive waves, one shop_open per cleared wave and only after its wave_end,
// first_shot -> first_ring -> first_collapse each at most once and in order, COLLAPSE n counts 1,2,3.. inside a wave, 'bought' only inside the shop.
export async function runLogFlowTest(O, { runs = 20, seedBase = 1, styles = ['idle', 'weak', 'ok', 'strong'] } = {}) {
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (C.prototype[f]) C.prototype[f] = function () {};
  const $ = (id) => document.getElementById(id);
  let seed = seedBase * 7919 + 13; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let fake = performance.now(); const pump = () => { fake += 100; O.frame(fake); };
  // the game keeps only the last 400 log entries, so copy new ones out after every frame batch (identity-based) to validate complete runs
  const captured = [], seen = new Set(); const capture = () => { for (const e of O.log) if (!seen.has(e)) { seen.add(e); captured.push(e); } };
  O.ui.speedDebug = 4; O.SAVE.data.meta.runs = Math.max(O.SAVE.data.meta.runs, 1);          // skip the first-run shortcut so every run goes through the class screen
  const pickEnabled = (sel) => { const b = [...document.querySelectorAll(sel)].filter(x => !x.disabled); return b.length ? b[Math.floor(rnd() * b.length)] : null; };
  const outcomes = [], errors = []; window.addEventListener('error', e => errors.push(e.message));
  for (let i = 0; i < runs; i++) {
    const style = styles[i % styles.length];
    if (O.ui.screen === 'end') $('btnRetry').click(); else if (O.ui.screen === 'title') $('btnStart').click();
    pump(); if (O.ui.screen === 'class') pickEnabled('#classes .offer button').click();
    pump(); const G0 = O.G; if (style === 'strong') G0.coreMax = G0.coreHp = 1e9;
    let frames = 0, continued = false, extraWaves = 0, startWave = 0;
    while (frames++ < 20000) {
      pump(); if (frames % 20 === 0) capture(); const G = O.G, scr = O.ui.screen;
      if (scr === 'levelup') { const b = pickEnabled('#lvChoices button'); if (b) b.click(); continue; }
      if (scr === 'shop') {
        const tries = style === 'weak' ? 1 : 4;
        for (let t = 0; t < tries; t++) { const b = pickEnabled('#offers button'); if (!b) break; b.click(); const chip = document.querySelector('#shopOwned button'); if (chip) chip.click(); }
        $('btnNext').click(); continue;
      }
      if (scr === 'end') {
        if (G.phase === 'won' && style === 'strong' && !continued && rnd() < 0.6) { continued = true; startWave = G.wave; $('btnContinue').click(); continue; }
        break;
      }
      if (scr) continue;                                                      // other overlays: wait
      if (G.phase !== 'run') continue;
      if (continued && G.wave >= startWave + 2 && G.phase === 'run') { G.coreHp = 0; G.phase = 'end'; continue; }
      if (style === 'idle') continue;                                           // does nothing: dies in the first waves
      const armed = O.canCollapse ? O.canCollapse(O.G) : O.G.board.every(l => l.length >= 1);
      if (style === 'weak') { if (frames % 6 === 0) { O.G.aimLane = Math.floor(rnd() * 8); O.shoot(O.G, O.G.aimLane); } if (armed && rnd() < 0.02) O.collapse(O.G); if (rnd() < 0.01) O.useActive(O.G, Math.floor(rnd() * 3)); }
      else {
        let lane = 0, min = 9; O.G.board.forEach((c, k) => { if (c.length < min) { min = c.length; lane = k; } }); O.G.aimLane = lane; O.shoot(O.G, lane);
        if (armed && (O.G.monsters.some(m => m.r < 6.6) || O.G.board.every(l => l.length >= 3))) O.collapse(O.G);
        if (rnd() < 0.05) O.useActive(O.G, Math.floor(rnd() * 3));
      }
    }
    capture(); outcomes.push({ style, wave: O.G.wave, phase: O.G.phase, frames, continued });
    if (frames >= 20000) errors.push('run ' + i + ' did not finish in 20000 frames (' + style + ', wave ' + O.G.wave + ')');
  }
  // ---------- validate the log ----------
  capture(); const log = captured, v = []; const bad = (m) => { if (v.length < 15) v.push(m); };
  const starts = []; log.forEach((e, k) => { if (e.type === 'run_start') starts.push(k); });
  const mine = starts; if (mine.length !== runs) bad(`expected ${runs} run_start entries, found ${mine.length}`);
  let totalEnds = 0, winsContinued = 0;
  mine.forEach((a, n) => {
    const seg = log.slice(a, (mine[n + 1] !== undefined ? mine[n + 1] : log.length)), tag = `run#${n}`;
    const of = (t) => seg.filter(e => e.type === t);
    const ends = of('run_end'); totalEnds += ends.length;
    if (ends.length < 1 || ends.length > 2) bad(`${tag}: ${ends.length} run_end entries`);
    if (ends.length === 2) { winsContinued++; if (ends[0].result !== 'win') bad(`${tag}: 2 run_end but the first was not a win`); }
    const ws = of('wave_start').map(e => e.wave); ws.forEach((w, k) => { if (w !== k + 1) bad(`${tag}: wave_start order ${ws.join(',')}`); });
    const we = of('wave_end').map(e => e.wave); we.forEach((w, k) => { if (w !== k + 1) bad(`${tag}: wave_end order ${we.join(',')}`); });
    const shops = of('shop_open').map(e => e.wave); if (new Set(shops).size !== shops.length) bad(`${tag}: shop_open repeated ${shops.join(',')}`);
    shops.forEach(w => { const iEnd = seg.findIndex(e => e.type === 'wave_end' && e.wave === w), iShop = seg.findIndex(e => e.type === 'shop_open' && e.wave === w), iNext = seg.findIndex(e => e.type === 'wave_start' && e.wave === w + 1);
      if (iEnd < 0 || iShop < iEnd) bad(`${tag}: shop_open ${w} without a preceding wave_end`); if (iNext >= 0 && iNext < iShop) bad(`${tag}: shop_open ${w} after wave ${w + 1} started`); });
    for (const t of ['first_shot', 'first_ring', 'first_collapse']) if (of(t).length > 1) bad(`${tag}: ${t} logged ${of(t).length} times`);
    const ix = (t) => seg.findIndex(e => e.type === t); if (ix('first_ring') >= 0 && ix('first_shot') > ix('first_ring')) bad(`${tag}: first_ring before first_shot`); if (ix('first_collapse') >= 0 && ix('first_ring') > ix('first_collapse')) bad(`${tag}: first_collapse before first_ring`);
    const byWave = {}; of('collapse').forEach(e => { (byWave[e.wave] = byWave[e.wave] || []).push(e.n); }); Object.entries(byWave).forEach(([w, ns]) => ns.forEach((x, k) => { if (x !== k + 1) bad(`${tag}: wave ${w} collapse n sequence ${ns.join(',')}`); }));
    let inShop = false; seg.forEach(e => { if (e.type === 'shop_open') inShop = true; else if (e.type === 'wave_start') inShop = false; else if (e.type === 'bought' && !inShop) bad(`${tag}: bought outside the shop`); });
    if (ends.length && ws.length && ends[ends.length - 1].wave < Math.max(...ws)) bad(`${tag}: run_end.wave ${ends[ends.length - 1].wave} < last wave_start ${Math.max(...ws)}`);
    if (of('level_pick').length > 8) bad(`${tag}: more than 8 level picks`);
  });
  const waves = {}; outcomes.forEach(o => { const k = o.style + ':' + (o.phase === 'won' ? 'win' : 'w' + o.wave); waves[k] = (waves[k] || 0) + 1; });
  return { runs, logEntries: log.length, runStarts: mine.length, runEnds: totalEnds, winsThenContinued: winsContinued, metaRuns: O.SAVE.data.meta.runs, wavesReached: waves, violations: v, pageErrors: errors, ok: v.length === 0 && errors.length === 0 && mine.length === runs };
}
