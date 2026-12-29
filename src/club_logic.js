// ===================== Club economy: rewards, card traders and binder lists (pure logic, no drawing) =====================
// Uses the globals DATA, SAVE, SET_INFO at call time. Unit tests: node test/unit_club.js
const PLAYSET = 4;
const PACK_TOKENS = 5;               // price of a booster at any vending machine
const LOSS_TOKENS = 2, DRAW_TOKENS = 3;
const MIN_TURNS = 5;                 // a loss or draw pays only after this many turns of your own (stops instant concedes)
const TOKEN_CAP = 5;                 // most tokens losses and draws can pay between two wins (= one booster)
const WIN_PACKS = 2, REMATCH_PACKS = 1;
const FLOOR_TOKENS = 10;             // once per floor, for beating every duelist on it
const LEADER_TOKENS = 15;            // once per Tower Leader, on top of the medal
const OWN_DECK_TOKENS = 2;           // once per duelist, for beating them with a deck you built

// ---------- cards by set ----------
let _pools = {};
// every card of a set you can own, in collector order. 'tsp' and 'start' have no booster list: they come from the decks
// you borrow (Time Spiral + its timeshifted cards; whatever isn't in any set list goes to the starter binder)
function poolOf(set) {
  if (_pools[set]) return _pools[set];
  const ok = (n) => !isBasic(n) && cardIsReady(n), C = DATA.cards;
  let l;
  if (set === 'tsp') l = Object.keys(C).filter(n => (C[n].set === 'tsp' || C[n].set === 'tsb') && ok(n));
  else if (set === 'start') {
    const listed = new Set(['tsp'].flatMap(poolOf)); for (const s of BINDERS) if (DATA.sets[s]) DATA.sets[s].cards.forEach(n => listed.add(n));
    // sets whose floor isn't open yet (Future Sight) stay out, except for what the starter decks already play
    const mine = new Set(['white', 'blue', 'black', 'red', 'green'].flatMap(k => (DATA.decks[k] || []).map(e => e[1]))); for (const s in DATA.sets) if (!BINDERS.includes(s)) DATA.sets[s].cards.forEach(n => { if (!mine.has(n)) listed.add(n); });
    l = Object.keys(C).filter(n => !listed.has(n) && ok(n));
  } else l = [...new Set((DATA.sets[set] || { cards: [] }).cards)].filter(ok);
  const part = (n) => C[n].set === 'tsb' ? 1 : 0;
  return _pools[set] = l.sort((a, b) => part(a) - part(b) || (printIn(a, set).num || 0) - (printIn(b, set).num || 0) || a.localeCompare(b));
}
const BINDERS = ['fdn', 'start', 'ice', 'all', 'csp', 'mir', 'vis', 'wth', 'tmp', 'sth', 'exo', 'usg', 'ulg', 'uds', 'mmq', 'nem', 'pcy', 'inv', 'pls', 'apc', 'ody', 'tor', 'jud', 'ons', 'lgn', 'scg', 'tsp', 'plc'];
const binderName = (id) => id === 'start' ? 'STARTER DECKS' : SET_INFO[id].name;
const collected = (id) => poolOf(id).filter(n => SAVE.coll[n] > 0).length;
// a binder opens like a book: page 1 alone on the right, then pairs, and the last page alone on the left if one is left over
function binderSpreads(cards) {
  const pages = Math.max(1, Math.ceil(cards / 9)), out = [[null, 0]];
  for (let p = 1; p < pages; p += 2) out.push([p, p + 1 < pages ? p + 1 : null]);
  return out;
}

// ---------- card traders ----------
// Odds modelled on the chip traders of the first Battle Network game (their five tiers squeezed into three); the
// duplicate reroll is the sixth game's. The cards you put in never change the odds, as in those games.
const TRADERS = {
  blue: { cost: 3, name: 'BLUE TRADER', odds: { C: 79, U: 19, R: 2 } },
  red: { cost: 10, name: 'RED TRADER', odds: { C: 6, U: 69, R: 25 } },
};
const REROLL = [0, 0.25, 0.5, 0.625, 0.75]; // chance to roll again, by copies already owned (4 = 4 or more)
const spareCount = (n) => isBasic(n) || anyNumberOK(n) ? 0 : Math.max(0, (SAVE.coll[n] || 0) - PLAYSET);
const spareNames = () => Object.keys(SAVE.coll).filter(n => DATA.cards[n] && spareCount(n) > 0).sort((a, b) => spareCount(b) - spareCount(a) || a.localeCompare(b));
const spareTotal = () => spareNames().reduce((s, n) => s + spareCount(n), 0);
// picks the most plentiful spares first; `have` = names already in the machine
function autoPick(have, cost) {
  const out = have.slice(), left = {}; for (const n of spareNames()) left[n] = spareCount(n);
  for (const n of out) left[n]--;
  while (out.length < cost) { const best = Object.keys(left).filter(n => left[n] > 0).sort((a, b) => left[b] - left[a] || a.localeCompare(b))[0]; if (!best) break; left[best]--; out.push(best); }
  return out;
}
const tradeTier = (n, set) => { const r = printIn(n, set).rarity; return r === 'U' ? 'U' : r === 'R' || r === 'M' || r === 'S' ? 'R' : 'C'; }; // mythics and timeshifted cards count as rares
function rollPrize(color, set) {
  const by = { C: [], U: [], R: [] }; for (const n of poolOf(set)) by[tradeTier(n, set)].push(n);
  const odds = TRADERS[color].odds, tiers = ['C', 'U', 'R'].filter(t => by[t].length); // a tier with no cards gives its share to the others
  const tier = pickW(tiers, t => odds[t]);
  const pick = (l) => pickW(l, n => printIn(n, set).rarity === 'M' ? 0.5 : 1);
  let n = pick(by[tier]);
  if (rng() < REROLL[Math.min(4, SAVE.coll[n] || 0)]) { const rest = by[tier].filter(m => m !== n); if (rest.length) n = pick(rest); } // same rarity, another card
  return n;
}
// takes the spares, adds the prize and saves at once, so reloading can't change the result
function doTrade(color, set, names) {
  const T = TRADERS[color], use = {}; for (const n of names) use[n] = (use[n] || 0) + 1;
  if (names.length !== T.cost || Object.keys(use).some(n => use[n] > spareCount(n))) return null;
  for (const n in use) SAVE.coll[n] -= use[n];
  const prize = rollPrize(color, set), isNew = !SAVE.coll[prize];
  addToCollection([prize]); SAVE.trades = (SAVE.trades || 0) + 1; SAVE.save();
  return { name: prize, isNew };
}

// ---------- boosters owed ----------
// Packs open as soon as you get them. They're counted in SAVE.packs until the moment each one is opened, so closing the
// game halfway through never loses any: the rest open the next time you're in a room.
function owedPacks() { for (const s in SAVE.packs) if (SAVE.packs[s] > 0 && SET_INFO[s] && SET_INFO[s].ready) return { set: s, n: SAVE.packs[s] }; return null; }
function buyPacks(set, n) {
  if (SAVE.tokens < n * PACK_TOKENS) return false;
  SAVE.tokens -= n * PACK_TOKENS; SAVE.packs[set] = (SAVE.packs[set] || 0) + n; SAVE.save(); return true;
}

// ---------- duel rewards ----------
// result: 'win' | 'lose' | 'draw'. first = first win against this duelist. Returns the lines to show.
function duelReward(npc, result, ownTurns, first) {
  const out = [], set = setOfDeck(npc.deck);
  if (result === 'win' && npc.leader) { // a Tower Leader: one booster of each set of the block the first time, one of any of them after that
    const sets = TOWERS[npc.leader].sets, won = first ? sets : [sets[Math.floor(rng() * sets.length)]];
    for (const s of won) SAVE.packs[s] = (SAVE.packs[s] || 0) + 1; SAVE.lossTokens = 0;
    out.push(first ? `You received a booster pack from every set of the ${TOWERS[npc.leader].block}, and ${LEADER_TOKENS} club tokens!` : `You received a ${SET_INFO[won[0]].name} booster pack!`);
    if (first) SAVE.tokens += LEADER_TOKENS;
    if (SAVE.custom.some(d => d.id === SAVE.deck) && !SAVE.ownWins[npc.deck]) { SAVE.ownWins[npc.deck] = true; SAVE.tokens += OWN_DECK_TOKENS; out.push(`You beat ${npc.name} with a deck of your own! Bonus: ${OWN_DECK_TOKENS} club tokens.`); }
  } else if (result === 'win') {
    const n = first ? WIN_PACKS : REMATCH_PACKS;
    SAVE.packs[set] = (SAVE.packs[set] || 0) + n; SAVE.lossTokens = 0;
    out.push(`You received ${n} ${SET_INFO[set].name} booster pack${n > 1 ? 's' : ''}! Let's see what's inside...`);
    if (SAVE.custom.some(d => d.id === SAVE.deck) && !SAVE.ownWins[npc.deck]) {
      SAVE.ownWins[npc.deck] = true; SAVE.tokens += OWN_DECK_TOKENS;
      out.push(`You beat ${npc.name} with a deck of your own! Bonus: ${OWN_DECK_TOKENS} club tokens.`);
    }
  } else if (ownTurns < MIN_TURNS) out.push(`No tokens this time: a duel has to last at least ${MIN_TURNS} of your turns.`);
  else {
    const n = Math.min(result === 'draw' ? DRAW_TOKENS : LOSS_TOKENS, TOKEN_CAP - (SAVE.lossTokens || 0));
    if (n > 0) { SAVE.lossTokens = (SAVE.lossTokens || 0) + n; SAVE.tokens += n; out.push(`You received ${n} club token${n > 1 ? 's' : ''} (you have ${SAVE.tokens}). ${PACK_TOKENS} tokens buy a booster at any vending machine.`); }
    else out.push('You\'ve had all the tokens losing can pay for now. Win a duel to earn more!');
  }
  SAVE.save();
  return out;
}
// floors: { id (= its set), name, npcs() }, filled in by club.js
const FLOORS = [];
const floorCleared = (id) => { const f = FLOORS.find(x => x.id === id); return !!f && f.npcs().every(n => SAVE.beaten[n.deck]); };
// pays each cleared floor once; also catches up floors cleared before this rule existed
function payFloors() {
  const due = FLOORS.filter(f => !SAVE.floorPaid[f.id] && floorCleared(f.id)); if (!due.length) return [];
  for (const f of due) SAVE.floorPaid[f.id] = true;
  const n = due.length * FLOOR_TOKENS; SAVE.tokens += n; SAVE.save();
  return [`Floor cleared: ${due.map(f => f.name).join(', ')}! You receive ${n} club tokens.`, `The RED card trader ${due.length > 1 ? 'on those floors is' : 'there is'} now switched on.`];
}
if (typeof module !== 'undefined') module.exports = { poolOf, binderSpreads, spareCount, spareNames, autoPick, rollPrize, doTrade, duelReward, payFloors, floorCleared, owedPacks, buyPacks, FLOORS, TRADERS, BINDERS, collected, resetPools: () => { _pools = {}; } };
