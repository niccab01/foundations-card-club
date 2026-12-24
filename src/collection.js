// ---------------- collection, boosters and custom decks ----------------
// Pure logic (no drawing). Uses the globals DATA, SAVE, DECK_INFO at call time.
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const SET_INFO = {
  fdn: { name: 'FOUNDATIONS', short: 'FDN', ready: true, kind: 'play', size: 14 },
  tsp: { name: 'TIME SPIRAL', short: 'TSP', ready: true, kind: 'classic', size: 15, counts: { C: 10, U: 3, R: 1, S: 1 } }, // S: the timeshifted card in every pack
  plc: { name: 'PLANAR CHAOS', short: 'PLC', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  usg: { name: "URZA'S SAGA", short: 'USG', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  mir: { name: 'MIRAGE', short: 'MIR', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  vis: { name: 'VISIONS', short: 'VIS', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  wth: { name: 'WEATHERLIGHT', short: 'WTH', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  ulg: { name: 'URZA\'S LEGACY', short: 'ULG', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
  uds: { name: 'URZA\'S DESTINY', short: 'UDS', ready: true, kind: 'classic', size: 15, counts: { C: 11, U: 3, R: 1 } },
};
// only cards the engine can actually play go into packs
function cardIsReady(n) { if (typeof cardReady === 'function' && typeof IMPL !== 'undefined') return cardReady(IMPL, DATA, n); return true; }
function isBasic(n) { return BASICS.includes(n); }
function anyNumberOK(n) { const d = DATA.cards[n]; return !!d && (isBasic(n) || /any number of cards named/i.test(d.oracle || '')); }
function owned(n) { return isBasic(n) ? Infinity : (SAVE.coll[n] || 0); }
function rng() { return Math.random(); }
function pickW(items, weight) { let t = 0; for (const it of items) t += weight(it); let r = rng() * t; for (const it of items) { r -= weight(it); if (r <= 0) return it; } return items[items.length - 1]; }

// rarity and collector number of a card in one set: a card reprinted in several of our sets keeps the others in sets[s].prints
function printIn(n, set) { const p = DATA.sets[set] && DATA.sets[set].prints && DATA.sets[set].prints[n], c = DATA.cards[n]; return p ? { num: p[0], rarity: p[1] } : { num: c.num, rarity: c.rarity || 'C' }; }
// Foundations Play Booster, after Forge's edition file:
// 6 Common, 1 Common (guest slot -> common), 3 Uncommon, 1 Rare/Mythic, 1 Land, 1 Wildcard, 1 Wildcard (foil)
function boosterPool(set) {
  // Time Spiral has no set list in the card data: its boosters use every Time Spiral and timeshifted card in the game
  const names = set === 'tsp' ? Object.keys(DATA.cards).filter(n => DATA.cards[n].set === 'tsp' || DATA.cards[n].set === 'tsb') : (DATA.sets[set] || { cards: [] }).cards;
  const by = { C: [], U: [], R: [], M: [], L: [], B: [], S: [] };
  for (const n of names) { const r = printIn(n, set).rarity; if (isBasic(n)) by.B.push(n); else if (!cardIsReady(n)) continue; else if (by[r]) by[r].push(n); }
  return by;
}
function openBooster(set) {
  const info = SET_INFO[set] || {};
  if (info.kind === 'classic') return openClassicBooster(set, info);
  const p = boosterPool(set), out = [], taken = new Set();
  const draw = (arr) => { const free = arr.filter(n => !taken.has(n)); const n = (free.length ? free : arr)[Math.floor(rng() * (free.length ? free : arr).length)]; taken.add(n); return n; };
  const rareMythic = () => draw(rng() < p.M.length / (p.R.length * 2 + p.M.length) ? p.M : p.R);
  const wild = () => { const r = rng(); return r < 0.5 ? ['C', draw(p.C)] : r < 0.8 ? ['U', draw(p.U)] : r < 0.97 ? ['R', draw(p.R)] : ['M', draw(p.M)]; };
  for (let i = 0; i < 7; i++) out.push({ name: draw(p.C), slot: 'C' });
  for (let i = 0; i < 3; i++) out.push({ name: draw(p.U), slot: 'U' });
  out.push({ name: rng() < 0.6 ? draw(p.L) : p.B[Math.floor(rng() * p.B.length)], slot: 'L' });
  const w1 = wild(); out.push({ name: w1[1], slot: w1[0] });
  const w2 = wild(); out.push({ name: w2[1], slot: w2[0], foil: true });
  out.push({ name: rareMythic(), slot: 'RM' });
  return out.map(c => Object.assign(c, { rarity: printIn(c.name, set).rarity }));
}
// pre-2008 booster: commons, uncommons and one rare (empty rarities borrow from the next one down)
function openClassicBooster(set, info) {
  const p = boosterPool(set), out = [], taken = new Set();
  const fallback = { S: ['S', 'R', 'U', 'C'], R: ['R', 'U', 'C'], U: ['U', 'C', 'R'], C: ['C', 'U', 'R'] };
  const draw = (r) => { for (const rr of fallback[r]) { const arr = p[rr]; if (!arr.length) continue; const free = arr.filter(n => !taken.has(n)); const src = free.length ? free : arr; const n = src[Math.floor(rng() * src.length)]; taken.add(n); return [n, rr]; } return [null, r]; };
  const counts = info.counts || { C: 11, U: 3, R: 1 };
  for (const r of ['C', 'U', 'S', 'R']) for (let i = 0; i < (counts[r] || 0); i++) { const [n, rr] = draw(r); if (n) out.push({ name: n, slot: rr }); }
  return out.map(c => Object.assign(c, { rarity: printIn(c.name, set).rarity }));
}
function addToCollection(names) {
  const fresh = [];
  for (const n of names) { if (isBasic(n)) continue; if (!SAVE.coll[n]) fresh.push(n); SAVE.coll[n] = (SAVE.coll[n] || 0) + 1; }
  return fresh;
}
function grantPrecon(deck) {
  if (SAVE.gotPrecon[deck] || !DATA.decks[deck] || SAVE.custom.some(d => d.id === deck)) return false;
  SAVE.gotPrecon[deck] = true;
  for (const [k, n] of DATA.decks[deck]) for (let i = 0; i < k; i++) addToCollection([n]);
  return true;
}
function collectionSize() { return Object.values(SAVE.coll).reduce((s, k) => s + k, 0); }

// ---- custom decks: {id:'c1', name, cards:{name:count}} registered into DATA.decks / DECK_INFO ----
function deckCount(cards) { return Object.values(cards).reduce((s, k) => s + k, 0); }
// tower: set inside a tower, where only cards from its block are allowed (see towers.js)
function deckIssues(cards, tower) {
  const out = [], n = deckCount(cards);
  if (n < 60) out.push(`Needs ${60 - n} more card${60 - n === 1 ? '' : 's'} (60 minimum).`);
  for (const [name, k] of Object.entries(cards)) {
    if (k > 4 && !anyNumberOK(name)) out.push(`Too many ${name} (max 4).`);
    if (k > owned(name)) out.push(`You only own ${owned(name)} ${name}.`);
  }
  if (tower && typeof TOWERS !== 'undefined') { const bad = outsiders(cards, tower); if (bad.length) out.push(`${bad[0]} isn't from the ${TOWERS[tower].block}${bad.length > 1 ? ` (and ${bad.length - 1} more)` : ''}.`); }
  return out;
}
function deckColors(cards) {
  const w = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const [n, k] of Object.entries(cards)) { const c = DATA.cards[n].cost; if (c) for (const col in w) w[col] += (c[col] || 0) * k; }
  const cols = Object.keys(w).filter(c => w[c] > 0).sort((a, b) => w[b] - w[a]);
  return cols.length ? cols : ['W'];
}
function registerCustom(d) {
  const cols = deckColors(d.cards);
  DATA.decks[d.id] = Object.entries(d.cards).filter(([, k]) => k > 0).map(([n, k]) => [k, n]);
  DECK_INFO[d.id] = { col: cols[0], cols: cols.slice(0, 3), name: d.name, theme: 'Your own deck', kind: 'custom deck', set: 'CUSTOM' };
}
function registerAllCustom() { for (const d of SAVE.custom) registerCustom(d); }
function newCustomDeck(fromCards, name) {
  const id = 'cust' + (SAVE.nextDeck++);
  const d = { id, name: name || `DECK ${SAVE.nextDeck - 1}`, cards: Object.assign({}, fromCards || {}) };
  if (SAVE.tower) d.tower = SAVE.tower; // made inside a tower: it stays a deck of that block
  SAVE.custom.push(d); registerCustom(d); return d;
}
function deleteCustomDeck(id) {
  SAVE.custom = SAVE.custom.filter(d => d.id !== id); delete DATA.decks[id]; delete DECK_INFO[id];
  if (SAVE.deck === id) SAVE.deck = null;
  if (SAVE.homeDeck === id) SAVE.homeDeck = null;
  for (const t in SAVE.towerDeck || {}) if (SAVE.towerDeck[t] === id) SAVE.towerDeck[t] = null;
}
function deckCardsOf(key) { const d = SAVE.custom.find(x => x.id === key); if (d) return d.cards; const out = {}; for (const [k, n] of DATA.decks[key] || []) out[n] = (out[n] || 0) + k; return out; }
function setOfDeck(key) { if (typeof DECK_ORDER5 !== 'undefined' && DECK_ORDER5.includes(key)) return 'mir'; if (typeof DECK_ORDER6 !== 'undefined' && DECK_ORDER6.includes(key)) return 'vis'; if (typeof DECK_ORDER7 !== 'undefined' && DECK_ORDER7.includes(key)) return 'wth'; if (typeof DECK_ORDER8 !== 'undefined' && DECK_ORDER8.includes(key)) return 'ulg'; if (typeof DECK_ORDER9 !== 'undefined' && DECK_ORDER9.includes(key)) return 'uds'; if (typeof DECK_ORDER3 !== 'undefined' && DECK_ORDER3.includes(key)) return 'plc'; if (typeof DECK_ORDER4 !== 'undefined' && DECK_ORDER4.includes(key)) return 'usg'; return DECK_ORDER2.includes(key) ? 'tsp' : 'fdn'; }

if (typeof module !== 'undefined') module.exports = { openBooster, boosterPool, deckIssues, deckColors };
