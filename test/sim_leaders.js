// How strong are the Tower Leaders? Each plays every precon of its own tower: node test/sim_leaders.js [games per deck] [tower]
const fs = require('fs'); const { Game } = require('../src/engine.js'); const { IMPL } = require('../src/cards.js'); const { AI } = require('../src/ai.js');
const data = JSON.parse(fs.readFileSync(__dirname + '/../data/carddata.json')), N = +(process.argv[2] || 2), only = process.argv[3];
const mirv = { mir: ['burningsky', 'junglejam', 'nightterrors', 'ridelikethewind', 'legionofglory', 'savagestompdown', 'unnaturalforces', 'wildeyedfrenzy', 'airforces', 'deadandalive', 'fieryfury', 'gatecrasher'], usg: ['crusher', 'phyrexianassault', 'radiantsrevenge', 'timedrain', 'assassin', 'battlesurge', 'enchanter', 'fiendishnature'] };
const keys = (b) => Object.keys(JSON.parse(fs.readFileSync(__dirname + `/../data/${b}/decks.json`)));
const T = { ice: ['kjeldorslegion', 'limdulsarmy', 'yavimayawilds', 'zuranswhispers', 'soldeviexcavation', 'balduvianraiders', 'gorillachieftains', 'heroesandghouls', ...keys('iceage')], tmp: keys('tempest'), mmq: keys('masques'), inv: keys('invasion'), ody: keys('odyssey'), ons: keys('onslaught'), ...mirv };
const cols = (d) => { const c = {}; for (const [q, n] of data.decks[d]) { const k = data.cards[n].cost || {}; for (const x of 'WUBRG') if (k[x]) c[x] = (c[x] || 0) + q * k[x]; } return Object.keys(c).sort((a, b) => c[b] - c[a]); };
const errs = {}; console.error = (...a) => { const k = String(a[1] && a[1].stack || a[0]).split('\n').slice(0, 3).join(' | '); errs[k] = (errs[k] || 0) + 1; };
(async () => {
  for (const t in T) { if (only && t !== only) continue; let w = 0, g = 0, turns = 0; const L = 'leader_' + t;
    for (const d of T[t]) for (let j = 0; j < N; j++) {
      const s = j & 1, pair = s ? [d, L] : [L, d], G = new Game(data, IMPL, pair.map(x => ({ list: data.decks[x], color: cols(x)[0], colors: cols(x) })), [new AI(), new AI()], { seed: g * 7919 + 17, names: pair });
      const t0 = Date.now(), st = G.setStep; G.setStep = async function (x) { if (Date.now() - t0 > 60000) throw new Error('slow ' + pair); return st.call(this, x); };
      try { const r = await G.start(); g++; turns += G.turn; if (r !== null && pair[r] === L) w++; } catch (e) { console.error(e, e); }
    }
    console.log(t, `wins ${w}/${g} = ${Math.round(100 * w / g)}%`, 'avg turns', (turns / g).toFixed(1));
  }
  console.log('errors', JSON.stringify(errs).slice(0, 1500));
})();
