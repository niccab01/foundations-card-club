'use strict';
// ===================== Tower rules: block-only decks and the receptionist's checkpoint =====================
// Inside a tower you duel with a deck made of cards from that tower's block. Your usual deck waits outside:
//   SAVE.tower       tower you're in (null outside)      SAVE.homeDeck   the deck you carry outside
//   SAVE.towerDeck   { tower: deck you last used there; null = met the receptionist but has no deck; missing = never been }
// SAVE.deck is always the deck in your hands, inside or outside, so nothing else needs to know about any of this.
// To open a tower: add an entry here with its sets (first floor first) and the decks of each floor.
const TOWERS = {
  tsp: { name: 'TIME SPIRAL TOWER', block: 'Time Spiral block', sets: ['tsp', 'plc'], entrance: 'tsp_entrance', floors: () => [['1F TIME SPIRAL', DECK_ORDER2], ['2F PLANAR CHAOS', DECK_ORDER3]] },
  usg: { name: 'URZA\'S TOWER', block: 'Urza block', sets: ['usg', 'ulg', 'uds'], entrance: 'usg_entrance', floors: () => [['1F URZA\'S SAGA', DECK_ORDER4], ['2F URZA\'S LEGACY', DECK_ORDER8], ['3F URZA\'S DESTINY', DECK_ORDER9]] },
  mir: { name: 'MIRAGE TOWER', block: 'Mirage block', sets: ['mir', 'vis', 'wth'], entrance: 'mir_entrance', floors: () => [['1F MIRAGE', DECK_ORDER5], ['2F VISIONS', DECK_ORDER6], ['3F WEATHERLIGHT', DECK_ORDER7]] },
};
const towerDecks = (t) => TOWERS[t] ? [].concat(...TOWERS[t].floors().map(f => f[1])) : [];
let _blocks = {};
// every card allowed in a tower: its sets, plus whatever its own precons play
function blockPool(t) { return _blocks[t] || (_blocks[t] = new Set([].concat(...TOWERS[t].sets.map(poolOf), ...towerDecks(t).map(d => (DATA.decks[d] || []).map(e => e[1]))))); }
const inBlock = (n, t) => !t || !TOWERS[t] || isBasic(n) || blockPool(t).has(n);
const outsiders = (cards, t) => Object.keys(cards).filter(n => cards[n] > 0 && !inBlock(n, t));
// decks you can pick from where you are: inside a tower, its precons you own and your block-legal or tower-made decks
function usableDecks(t) {
  const pre = (t ? towerDecks(t) : DECK_ORDER.concat(...Object.keys(TOWERS).map(towerDecks))).filter(k => SAVE.gotPrecon[k]);
  return pre.concat(SAVE.custom.filter(d => !t || d.tower === t || (!d.tower && deckCount(d.cards) && !outsiders(d.cards, t).length)).map(d => d.id));
}
// called on every arrival, in a room or on the map: swaps the deck in your hands when you cross a tower's door
function syncTower(t) {
  t = t || null; if ((SAVE.tower || null) === t) return false;
  if (SAVE.tower) SAVE.towerDeck[SAVE.tower] = SAVE.deck; else SAVE.homeDeck = SAVE.deck;
  SAVE.tower = t; const d = t ? SAVE.towerDeck[t] : SAVE.homeDeck;
  SAVE.deck = d && DATA.decks[d] ? d : null; SAVE.save(); return true;
}
const needsPrecon = (t) => !!t && !SAVE.deck && towerDecks(t).length > 0;

// ---------- the receptionist ----------
const Greeter = {
  cut: null, // { p, path, i, t, home, then }
  towerRoom() { const c = Room.cfg; return c.tower && TOWERS[c.tower].entrance === c.id ? c.tower : null; },
  person() { return (Room.cfg.people || [])[0]; },
  // shortest walk to the cell in front of the player
  path(p) {
    const start = [p.x, p.y], goals = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([x, y]) => [Room.px + x, Room.py + y]), key = (c) => c[0] + ',' + c[1], prev = { [key(start)]: null }, q = [start];
    while (q.length) {
      const c = q.shift(), g = goals.find(o => o[0] === c[0] && o[1] === c[1]);
      if (g) { const out = []; let k = c; while (k) { out.unshift(k); k = prev[key(k)]; } return out; }
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (prev[key(n)] !== undefined || Room.solid(n[0], n[1]) || 'DE'.includes(Room.map[n[1]][n[0]]) || (n[0] === Room.px && n[1] === Room.py)) continue; prev[key(n)] = c; q.push(n); }
    }
    return [start];
  },
  // true when it takes over the room for this frame
  update() {
    const c = this.cut; if (c) { this.step(c); return true; }
    const t = this.towerRoom(); if (!t || Room.greeted || Room.moving || SAVE.towerDeck[t] !== undefined) return false;
    Room.greeted = true; const p = this.person(), home = { x: p.x, y: p.y, dir: p.dir }; SAVE.towerDeck[t] = null; SAVE.save();
    Sound.sfx('text');
    this.walk(p, this.path(p), home, () => { Room.dir = Room.px === p.x ? (p.y < Room.py ? 'up' : 'down') : p.x < Room.px ? 'left' : 'right'; p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[Room.dir]; this.talk(t, () => this.goBack(p, home)); });
    return true;
  },
  walk(p, path, home, then) { this.cut = { p, path, i: 0, t: 0, home, then, n: 0 }; },
  goBack(p, home) { const path = this.pathTo(p, home); this.walk(p, path, home, () => Object.assign(p, home)); },
  pathTo(p, home) { const px = Room.px, py = Room.py; try { Room.px = home.x; Room.py = home.y; const l = this.path(p); return l.concat([[home.x, home.y]]); } finally { Room.px = px; Room.py = py; } },
  step(c) {
    const a = c.path[c.i], b = c.path[c.i + 1];
    if (!b) { c.p.x = a[0]; c.p.y = a[1]; c.p.ox = c.p.oy = 0; c.p.walking = false; this.cut = null; c.then(); return; }
    c.t++; const k = c.t / 7; c.p.dir = b[0] > a[0] ? 'right' : b[0] < a[0] ? 'left' : b[1] > a[1] ? 'down' : 'up';
    c.p.x = a[0]; c.p.y = a[1]; c.p.ox = Math.round((b[0] - a[0]) * 16 * k); c.p.oy = Math.round((b[1] - a[1]) * 16 * k); c.p.walking = c.t < 5; c.p.stepN = c.i;
    if (c.t >= 7) { c.t = 0; c.i++; c.p.x = b[0]; c.p.y = b[1]; c.p.ox = c.p.oy = 0; }
  },
  // someone walked out of the room halfway through: put the receptionist back at the desk
  reset() { if (this.cut) { Object.assign(this.cut.p, this.cut.home, { ox: 0, oy: 0, walking: false }); this.cut = null; } },
  talk(t, after) {
    const T = TOWERS[t], who = this.person().name, say = (s) => `${who}: ${s}`;
    if (!towerDecks(t).length) { Room.dialog = new Dialog([say(`Welcome to the ${titleCase(T.name)}! We've only just unlocked the doors.`), say('The duelists haven\'t moved in yet, and neither have their theme decks. Have a look around, though: the hall and the library are ready.'), say(`Your usual deck stays at the door: once we open, only cards from the ${T.block} are played here.`)], { onDone: after }); return; }
    Room.dialog = new Dialog([say(`Hold on, please! Welcome to the ${titleCase(T.name)}.`), say(`In here we only play cards from the ${T.block}, so I'll keep your usual deck safe until you leave.`), say('Pick one of our precons to challenge the tower with. Its cards are yours to keep, and you can change it at the deck desk in the library.')], { onDone: () => this.offer(t, after) });
  },
  offer(t, after) { Room.menu = new TowerPicker(t, after || (() => {})); },
  picked(t, k, after) {
    const who = this.person().name, got = grantPrecon(k); SAVE.deck = k; SAVE.towerDeck[t] = k; SAVE.save(); Sound.sfx('heal');
    Room.dialog = new Dialog([`You took the ${DECK_INFO[k].name} ${DECK_INFO[k].kind}!`].concat(got ? ['Its cards were added to your collection.'] : [], [`${who}: ${DECK_INFO[k].name}, good choice. To change it, make a copy at the deck desk. Every deck you build in here is limited to the ${TOWERS[t].block}. Good luck!`]), { onDone: after });
  },
  declined(after) { Room.dialog = new Dialog([`${this.person().name}: Take your time. Come and see me at the desk when you've decided: nobody goes past this hall without a deck.`], { onDone: after }); },
};

// list of a tower's precons, floor by floor
class TowerPicker {
  constructor(t, after) {
    this.t = t; this.after = after; this.done = false; this.sel = 0; this.scroll = 0; this.sub = null; this.rows = [];
    for (const [f, decks] of TOWERS[t].floors()) { this.rows.push({ head: f }); decks.forEach(d => this.rows.push({ d })); }
    this.list = this.rows.filter(r => r.d);
  }
  close(fn) { this.done = true; fn(); }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) this.sub = null; return; }
    this.sel = navUD(this.sel, this.list.length);
    const at = this.rows.indexOf(this.list[this.sel]), N = 13; if (at - 1 < this.scroll) this.scroll = Math.max(0, at - 1); if (at >= this.scroll + N) this.scroll = at - N + 1;
    const k = this.list[this.sel].d;
    if (pA()) this.sub = new MiniMenu(DECK_INFO[k].name, [DECK_INFO[k].theme], ['TAKE THIS DECK', 'SEE THE CARDS', 'BACK'], (i, m) => { m.done = true; if (i === 0) this.close(() => Greeter.picked(this.t, k, this.after)); else if (i === 1) this.sub = new DeckViewer(k, false); }, { w: 190 });
    else if (pB()) this.close(() => Greeter.declined(this.after));
  }
  draw() {
    if (this.sub && !(this.sub instanceof MiniMenu)) return this.sub.draw();
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'CHOOSE A PRECON', 8, 6, PAL.frame); drawMini(ctx, TOWERS[this.t].name, 312 - miniWidth(TOWERS[this.t].name), 8, PAL.mid);
    this.rows.slice(this.scroll, this.scroll + 13).forEach((r, i) => {
      const y = 20 + i * 13;
      if (r.head) { drawMini(ctx, r.head, 8, y + 4, PAL.navy); ctx.fillStyle = PAL.light; ctx.fillRect(8, y + 11, 140, 1); return; }
      const info = DECK_INFO[r.d]; info.cols.forEach((c, j) => drawManaSym(ctx, c, 14 + j * 8, y + 1));
      drawText(ctx, fit(info.name, 112), 40, y + 1, SAVE.gotPrecon[r.d] ? PAL.mid : PAL.ink);
      if (r === this.list[this.sel]) drawText(ctx, '▶', 5, y + 1);
    });
    const k = this.list[this.sel].d, info = DECK_INFO[k], best = DATA.decks[k].map(e => e[1]).filter(n => !isBasic(n)).sort((a, b) => 'CURSM'.indexOf(rarityOf(b)) - 'CURSM'.indexOf(rarityOf(a)) || cmcOfName(b) - cmcOfName(a))[0];
    drawArtPanel(best, 155, 20);
    drawText(ctx, fit(info.name, 156), 156, 142, PAL.frame); textLines(wrapRich(info.theme, 158).slice(0, 2), 156, 153, PAL.ink);
    if (SAVE.gotPrecon[k]) drawMini(ctx, 'YOU ALREADY OWN ITS CARDS', 156, 172, PAL.mid);
    drawMini(ctx, 'A: CHOOSE   B: NOT NOW', 8, 190, PAL.mid);
    if (this.sub) this.sub.draw();
  }
}

// ---------- hook the towers up to their rooms ----------
function setupTowers() {
  for (const o of PLANES) TOWERS[o.id] = { name: o.town, block: o.block, sets: o.sets, entrance: o.id + '_entrance', floors: () => SET_FLOOR[o.sets[0]] ? o.sets.map((s, i) => [`${i + 1}F ${BLOCK_SETS[s].name}`, SET_FLOOR[s].order]) : [] }; // without duelists: open to visitors
  for (const t in TOWERS) {
    const T = TOWERS[t], rooms = Object.keys(ROOMS).filter(id => [t].concat(T.sets).some(s => id.startsWith(s + '_')));
    for (const id of rooms) ROOMS[id].tower = t;
    const E = ROOMS[T.entrance], p = E.people[0], talk = p.talk, atDesk = E.interact.W;
    p.talk = () => needsPrecon(t) ? new Dialog([`${p.name}: Ready to pick a precon? In here it's ${T.block} cards only.`], { onDone: () => Greeter.offer(t) }) : talk();
    E.interact.W = (x, y) => needsPrecon(t) ? p.talk() : atDesk(x, y);
    for (const d of E.doors) if (d.to !== 'world') { d.locked = () => needsPrecon(t); d.lockedMsg = () => [`${p.name}: Not so fast! You need a deck from the ${T.block} to go in. Come and see me at the desk.`]; }
  }
}
