// AI vs AI games between the new theme decks (and vs old ones) to shake out engine errors
const fs = require('fs');
const { Game } = require('../src/engine.js'); const { IMPL } = require('../src/cards.js'); const { AI } = require('../src/ai.js');
const data = JSON.parse(fs.readFileSync(__dirname + '/../data/carddata.json'));
const decks = (process.argv[2] || 'endless,ixidor,rituals,unraveling').split(',');
const others = (process.argv[3] || decks.join(',')).split(',');
const N = +(process.argv[4] || 2);
const colorsOf = (d) => { const c = {}; for (const [q, n] of data.decks[d]) { const k = data.cards[n].cost || {}; for (const x of 'WUBRG') if (k[x]) c[x] = (c[x] || 0) + q * k[x]; } return Object.keys(c).sort((a, b) => c[b] - c[a]); };
(async () => {
  let errs = 0, games = 0, turns = 0; const wins = {}; const lines = [];
  for (const a of decks) for (const b of others) for (let i = 0; i < N; i++) {
    const ca = colorsOf(a), cb = colorsOf(b);
    const G = new Game(data, IMPL, [{ list: data.decks[a], color: ca[0], colors: ca }, { list: data.decks[b], color: cb[0], colors: cb }], [new AI(), new AI()], { seed: i * 7919 + a.length * 31 + b.length, names: [a, b] });
    try { const w = await G.start(); games++; turns += G.turn; const k = w == null ? 'draw' : (w === 0 ? a : b); wins[k] = (wins[k] || 0) + 1; }
    catch (e) { errs++; console.log('ERR', a, b, e.stack.split('\n').slice(0, 4).join(' | ')); }
    lines.push(...G.logLines);
  }
  fs.writeFileSync('/tmp/simlog.txt', lines.join('\n'));
  console.log('games', games, 'errors', errs, 'avg turns', (turns / Math.max(1, games)).toFixed(1), wins);
})();
