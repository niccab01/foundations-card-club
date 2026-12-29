// AI-vs-AI games for whole blocks: node test/sim_blocks.js tempest,masques [games per pairing]
const fs = require('fs'); const { Game } = require('../src/engine.js'); const { IMPL } = require('../src/cards.js'); const { AI } = require('../src/ai.js');
const data = JSON.parse(fs.readFileSync(__dirname + '/../data/carddata.json'));
const names = (process.argv[2] || 'iceage,tempest,masques,invasion,odyssey,onslaught,future').split(','), N = +(process.argv[3] || 1);
const colorsOf = (d) => { const c = {}; for (const [q, n] of data.decks[d]) { const k = data.cards[n].cost || {}; for (const x of 'WUBRG') if (k[x]) c[x] = (c[x] || 0) + q * k[x]; } return Object.keys(c).sort((a, b) => c[b] - c[a]); };
const errs = {}, note = (e) => { const k = String(e && e.stack || e).split('\n').slice(0, 3).map(s => s.trim()).join(' | '); errs[k] = (errs[k] || 0) + 1; };
const ce = console.error; console.error = (...a) => note(a[1] || a[0]);
(async () => {
  let games = 0, turns = 0, bad = 0; const lines = [], wins = {}, used = {}, t0 = Date.now();
  for (const b of names) {
    const ds = b === 'leaders' ? Object.keys(data.decks).filter(k => k.startsWith('leader_')) : b === 'home' ? ['kjeldorslegion', 'limdulsarmy', 'yavimayawilds', 'zuranswhispers', 'soldeviexcavation', 'balduvianraiders', 'gorillachieftains', 'heroesandghouls'] : data.decks[b] ? [b] : Object.keys(JSON.parse(fs.readFileSync(__dirname + `/../data/${b}/decks.json`)).decks || JSON.parse(fs.readFileSync(__dirname + `/../data/${b}/decks.json`)));
    for (let i = 0; i < ds.length; i++) for (let j = 0; j < N; j++) {
      const x = ds[i], y = ds[(i + 1 + j) % ds.length], cx = colorsOf(x), cy = colorsOf(y);
      const G = new Game(data, IMPL, [{ list: data.decks[x], color: cx[0], colors: cx }, { list: data.decks[y], color: cy[0], colors: cy }], [new AI(), new AI()], { seed: i * 7919 + j * 104729 + 3, names: [x, y] });
      const cast0 = G.cast; G.cast = async function (p, c, v) { const r = await cast0.call(this, p, c, v); if (r) used[c.name] = (used[c.name] || 0) + 1; return r; };
      const timer = Date.now(); const up = G.setStep; G.setStep = async function (s) { if (Date.now() - timer > 60000) throw new Error('slow game ' + x + ' ' + y); return up.call(this, s); };
      try { const w = await G.start(); games++; turns += G.turn; const k = w == null ? 'draw' : w ? y : x; wins[k] = (wins[k] || 0) + 1; } catch (e) { bad++; note(e); }
      lines.push(`##### ${x} vs ${y}`, ...G.logLines);
    }
  }
  fs.writeFileSync('/tmp/simlog.txt', lines.join('\n')); fs.writeFileSync('/tmp/used.json', JSON.stringify(used));
  console.log('games', games, 'crashed', bad, 'avg turns', (turns / Math.max(1, games)).toFixed(1), 'sec', ((Date.now() - t0) / 1000).toFixed(0), JSON.stringify(wins).slice(0, 900)); for (const [k, n] of Object.entries(errs).sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(n, k.slice(0, 330));
  if (typeof FX !== 'undefined' && FX.aiErrs) for (const [k, n] of Object.entries(FX.aiErrs).sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log('eval', n, k.slice(0, 300));
})();
