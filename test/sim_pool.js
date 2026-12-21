// random "sealed" decks from a set's ready pool, to shake out errors in booster cards
const fs = require('fs');
const { Game } = require('../src/engine.js'); const { IMPL } = require('../src/cards.js'); const { AI } = require('../src/ai.js'); const { cardReady } = require('../src/auto.js');
const data = JSON.parse(fs.readFileSync(__dirname + '/../data/carddata.json'));
const set = process.argv[2] || 'plc', N = +(process.argv[3] || 10);
const pool = [...new Set(data.sets[set].cards)].filter(n => !['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].includes(n) && cardReady(IMPL, data, n));
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const BASIC = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
function deck() {
  const cols = ['W', 'U', 'B', 'R', 'G'].sort(() => rnd() - 0.5).slice(0, 2);
  const ok = pool.filter(n => { const k = data.cards[n].cost || {}; return ['W', 'U', 'B', 'R', 'G'].every(c => !k[c] || cols.includes(c)); });
  const list = []; for (let i = 0; i < 23; i++) list.push([1, ok[Math.floor(rnd() * ok.length)]]);
  list.push([9, BASIC[cols[0]]], [8, BASIC[cols[1]]]);
  return { list, color: cols[0], colors: cols };
}
(async () => {
  let errs = 0; const used = new Set(); const lines = [];
  for (let i = 0; i < N; i++) {
    const G = new Game(data, IMPL, [deck(), deck()], [new AI(), new AI()], { seed: i * 31 + 7, names: ['A', 'B'] });
    try { await G.start(); } catch (e) { errs++; console.log('ERR', e.stack.split('\n').slice(0, 4).join(' | ')); }
    lines.push(...G.logLines);
  }
  const txt = lines.join('\n'); for (const n of pool) if (txt.includes(n)) used.add(n);
  fs.writeFileSync('/tmp/poollog.txt', txt);
  console.log(set, 'pool', pool.length, 'games', N, 'errors', errs, 'cards seen', used.size);
})();
