// ---------------- deck editing, collection browser, booster vending ----------------
const RAR_COL = { S: '#9858c8', C: '#404050', U: '#7888a8', R: '#c89820', M: '#e05818', L: '#806040' };
const RAR_NAME = { S: 'TIMESHIFTED', C: 'COMMON', U: 'UNCOMMON', R: 'RARE', M: 'MYTHIC RARE', L: 'LAND' };
const CAT_ORDER = ['W', 'U', 'B', 'R', 'G', 'M', 'C', 'L'];
function catOf(n) {
  const d = DATA.cards[n]; if (d.types.includes('Land')) return 'L';
  const cols = d.cost ? ['W', 'U', 'B', 'R', 'G'].filter(k => d.cost[k]) : [];
  return cols.length > 1 ? 'M' : cols.length ? cols[0] : 'C';
}
function cardSort(a, b) { return CAT_ORDER.indexOf(catOf(a)) - CAT_ORDER.indexOf(catOf(b)) || cmcOfName(a) - cmcOfName(b) || a.localeCompare(b); }
function setCode(n) { const d = DATA.cards[n]; return d.set === 'tsp' || d.set === 'tsb' ? 'tsp' : 'fdn'; }
function rarityOf(n) { const d = DATA.cards[n]; return isBasic(n) ? 'L' : (d.rarity || 'C'); }

// small framed list menu used by the vending machine and the deck menu
class MiniMenu {
  constructor(title, lines, items, onPick, opts = {}) { this.title = title; this.lines = lines; this.items = items; this.onPick = onPick; this.sel = 0; this.done = false; this.opts = opts; }
  update() {
    this.sel = navUD(this.sel, this.items.length);
    if (pA()) this.onPick(this.sel, this);
    else if (pB()) this.done = true;
  }
  draw() {
    const w = this.opts.w || 168, h = 20 + this.lines.length * 8 + this.items.length * 11, x = Math.round(160 - w / 2), y = Math.round(100 - h / 2);
    box(ctx, x, y, w, h);
    drawText(ctx, this.title, x + 8, y + 6, PAL.frame);
    this.lines.forEach((l, i) => drawRich(ctx, fit(l, w - 16), x + 8, y + 16 + i * 8, PAL.mid));
    const iy = y + 18 + this.lines.length * 8;
    this.items.forEach((s, i) => { drawText(ctx, fit(s, w - 24), x + 16, iy + i * 11); if (i === this.sel) drawText(ctx, '▶', x + 7, iy + i * 11); });
  }
}

// ---------- vending machine ----------
class VendingMenu {
  constructor(set) { this.set = set; this.done = false; this.sub = null; this.build(); }
  build() {
    const info = SET_INFO[this.set], tk = SAVE.tokens || 0, max = Math.floor(tk / PACK_TOKENS), items = [], acts = [];
    const buy = (n) => () => { if (buyPacks(this.set, n)) { Sound.sfx('coin'); this.sub = new PackOpening(this.set, n, true); } };
    if (max >= 1) { items.push(`BUY 1 BOOSTER (${PACK_TOKENS} TOKENS)`); acts.push(buy(1)); }
    if (max >= 2) { items.push(`BUY ${max} BOOSTERS (${max * PACK_TOKENS} TOKENS)`); acts.push(buy(max)); }
    if (SAVE.testDock) for (const n of [1, 5]) { // the red TEST button in the Foundations Spire
      items.push(`${n} FREE PACK${n > 1 ? 'S' : ''} (TEST MODE)`); acts.push(() => { Sound.sfx('coin'); this.sub = new PackOpening(this.set, n); });
    }
    items.push('CLOSE'); acts.push(() => { this.done = true; });
    this.menu = new MiniMenu(`${info.name} BOOSTERS`, [max ? `You have ${tk} club tokens.` : `A booster costs ${PACK_TOKENS} tokens. You have ${tk}.`, `Set collected: ${collected(this.set)}/${poolOf(this.set).length} cards`], items, (i) => acts[i](), { w: 216 });
  }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) { this.sub = null; this.build(); } return; }
    this.menu.update(); if (this.menu.done) this.done = true;
  }
  draw() { if (this.sub) return this.sub.draw(); this.menu.draw(); }
}
function setOwnedCount(set) { return new Set(DATA.sets[set].cards.filter(n => !isBasic(n) && SAVE.coll[n])).size; }

// booster wrapper, drawn procedurally (crimped foil ends, set colors, art window)
const PACK_STYLE = {
  fdn: { body: ['#e86828', '#f8a040', '#a03810'], trim: '#f8e070', label: 'FOUNDATIONS', key: ['Sire of Seven Deaths', 'Chandra, Flameshaper', 'Niv-Mizzet, Visionary', 'Ajani, Caller of the Pride', 'Vivien Reid', 'Kiora, the Rising Tide'] },
  tsp: { body: ['#6848b8', '#9878e0', '#302060'], trim: '#e8c860', label: 'TIME SPIRAL', key: ['Deep-Sea Kraken', 'Pardic Dragon', 'Pentarch Paladin', 'Thelon of Havenwood', 'Avalanche Riders', 'Twisted Abomination'] },
  plc: { body: ['#2a8078', '#48b0a0', '#7a2858'], trim: '#f0a8d8', label: 'PLANAR CHAOS', key: ['Teneb, the Harvester', 'Aeon Chronicler', 'Dust Elemental', 'Jodah\'s Avenger', 'Phantasmagorian'] },
  usg: { body: ['#3a5a9a', '#5a7ac0', '#1c2c50'], trim: '#d0a848', label: "URZA'S SAGA", key: ['Opal Titan', 'Argothian Wurm', 'Pestilence', 'Abyssal Horror', 'Somnophore'] },
  mir: { body: ['#c87828', '#e8a040', '#6a3010'], trim: '#f8e070', label: 'MIRAGE', key: ['Mist Dragon', 'Shauku, Endbringer', 'Femeref Enchantress', 'Telim\'Tor', 'Lion\'s Eye Diamond'] },
  vis: { body: ['#6a3888', '#9058b0', '#301840'], trim: '#e8c040', label: 'VISIONS', key: ['Man-o\'-War', 'Nekrataal', 'Natural Order', 'Fireblast', 'Viashivan Dragon'] },
  wth: { body: ['#2a5a88', '#4a80b0', '#142c48'], trim: '#c8a040', label: 'WEATHERLIGHT', key: ['Maraxus of Keld', 'Alabaster Dragon', 'Morinfen', 'Aboroth', 'Crypt Rats'] },
  ulg: { body: ['#3a4a80', '#5a70b0', '#1c2848'], trim: '#d0a848', label: "URZA'S LEGACY", key: ['Phyrexian Plaguelord', 'Yavimaya Wurm', 'Radiant\'s Dragoons', 'Molten Hydra', 'Thran War Machine'] },
  uds: { body: ['#3a5a30', '#5a8048', '#1c2c18'], trim: '#b89040', label: "URZA'S DESTINY", key: ['Ancient Silverback', 'Rayne, Academy Chancellor', 'Goblin Marshal', 'Thran Golem', 'Body Snatcher'] },
};
for (const s in BLOCK_SETS) { const b = BLOCK_SETS[s]; PACK_STYLE[s] = { body: b.pack.slice(0, 3), trim: b.pack[3], label: b.label || b.name, key: b.key }; }
function drawPack(x0, y0, set, keyCard, tear = 0) {
  const st = PACK_STYLE[set], w = 64, h = 96;
  const crimp = (y) => { for (let i = 0; i < w; i += 4) { ctx.fillStyle = '#c8c8d8'; ctx.fillRect(x0 + i, y, 4, 5); ctx.fillStyle = '#f0f0f8'; ctx.fillRect(x0 + i, y + 1, 2, 3); } ctx.fillStyle = INK; ctx.fillRect(x0, y + 5, w, 1); };
  ctx.fillStyle = INK; ctx.fillRect(x0 - 1, y0 + 5, w + 2, h - 10);
  for (let y = 0; y < h - 12; y++) { ctx.fillStyle = y < 10 ? st.body[2] : (y % 16 < 8 ? st.body[0] : st.body[1]); ctx.fillRect(x0, y0 + 6 + y, w, 1); }
  // diagonal sheen
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < h - 12; y++) ctx.fillRect(x0 + ((y * 2 + (frame >> 1)) % (w + 30)) - 15, y0 + 6 + y, 6, 1);
  // art window
  ctx.fillStyle = INK; ctx.fillRect(x0 + 6, y0 + 20, 52, 40); ctx.fillStyle = st.trim; ctx.fillRect(x0 + 7, y0 + 21, 50, 38);
  if (keyCard) ctx.drawImage(ArtStore.bigOf(keyCard), 20, 4, 104, 76, x0 + 8, y0 + 22, 48, 36);
  ctx.fillStyle = st.trim; ctx.fillRect(x0 + 4, y0 + 64, 56, 1);
  drawMini(ctx, st.label, x0 + Math.round((w - miniWidth(st.label)) / 2), y0 + 68, '#fff8e0');
  const kindT = (SET_INFO[set] && SET_INFO[set].kind === 'classic') ? 'BOOSTER' : 'PLAY BOOSTER', sizeT = ((SET_INFO[set] && SET_INFO[set].size) || 14) + ' CARDS';
  drawMini(ctx, kindT, x0 + Math.round((w - miniWidth(kindT)) / 2), y0 + 76, st.trim);
  drawMini(ctx, sizeT, x0 + Math.round((w - miniWidth(sizeT)) / 2), y0 + 84, '#fff8e0');
  crimp(y0 + h - 6);
  if (tear < 1) crimp(y0);
  if (tear > 0) { // torn strip flies away
    const k = tear, sx = x0 + Math.round(k * 50), sy = y0 - Math.round(k * 30 - k * k * 10);
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k); ctx.fillStyle = '#c8c8d8'; ctx.fillRect(sx, sy, w, 6); ctx.restore();
    ctx.fillStyle = '#f8f8f0'; for (let i = 0; i < w; i += 3) ctx.fillRect(x0 + i, y0 + 5 + (i % 2), 2, 1);
  }
}

class PackOpening {
  // owed: these packs are counted in SAVE.packs, and each one is taken off as it opens
  constructor(set, count, owed = false) {
    this.set = set; this.owed = owed; this.left = count; this.total = count; this.done = false; this.detail = null; this.all = [];
    this.nextPack();
  }
  nextPack() {
    this.addPack();
    const keys = PACK_STYLE[this.set].key.filter(n => DATA.cards[n]);
    this.key = keys.length ? keys[Math.floor(Math.random() * keys.length)] : null;
    this.phase = 'pack'; this.t = 0; this.idx = 0; this.sel = 0; this.scroll = 0;
  }
  // B on the list: opens every pack that's left and shows all their cards together
  openRest() { let all = []; while (this.left > 0) { this.addPack(); all = all.concat(this.cards); } this.cards = all; this.rest = true; this.phase = 'summary'; this.t = 0; this.sel = 0; this.scroll = 0; }
  addPack() {
    this.left--; this.cards = openBooster(this.set); if (this.owed) SAVE.packs[this.set]--;
    const before = new Set(Object.keys(SAVE.coll).filter(n => SAVE.coll[n] > 0));
    const fresh = new Set(addToCollection(this.cards.map(c => c.name)));
    for (const c of this.cards) c.isNew = fresh.has(c.name) && !before.has(c.name);
    // only the first copy of a name in the pack counts as new
    const seen = new Set(); for (const c of this.cards) { if (c.isNew && seen.has(c.name)) c.isNew = false; seen.add(c.name); }
    SAVE.opened = (SAVE.opened || 0) + 1; SAVE.save();
    this.all = this.all.concat(this.cards);
  }
  update() {
    if (this.detail) { this.detail.update(); if (this.detail.done) this.detail = null; return; }
    this.t++;
    if (this.phase === 'pack') {
      if (this.t > 10 && (Input.p('a') || Input.p('start'))) { Sound.sfx('rip'); this.phase = 'tear'; this.t = 0; }
      if (pB()) { this.phase = 'summary'; this.t = 0; }
    } else if (this.phase === 'tear') {
      if (this.t >= 28) { this.phase = 'reveal'; this.t = 0; this.revealSfx(); }
    } else if (this.phase === 'reveal') {
      if (Input.p('select')) { Sound.sfx('select'); this.detail = new CardDetail(fakeCard(this.cards[this.idx].name), []); return; }
      if (this.t > 8 && (Input.p('a') || Input.p('right'))) {
        if (this.idx < this.cards.length - 1) { this.idx++; this.t = 0; this.revealSfx(); }
        else { this.phase = 'summary'; this.t = 0; Sound.sfx('select'); }
      }
      if (Input.p('start') || pB()) { this.phase = 'summary'; this.t = 0; }
    } else if (this.phase === 'summary') {
      this.sel = navUD(this.sel, this.cards.length);
      if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 18) this.scroll = this.sel - 17;
      if (Input.p('select')) { Sound.sfx('select'); this.detail = new CardDetail(fakeCard(this.cards[this.sel].name), []); return; }
      if (pA() || Input.p('start')) { if (this.left > 0) this.nextPack(); else this.done = true; }
      else if (pB()) { if (this.left > 0) this.openRest(); else this.done = true; }
    }
  }
  revealSfx() { const c = this.cards[this.idx]; Sound.sfx(c.rarity === 'M' || c.rarity === 'R' || c.rarity === 'S' ? 'rare' : 'draw'); }
  draw() {
    if (this.detail) return this.detail.draw();
    const st = PACK_STYLE[this.set];
    ctx.fillStyle = st.body[2]; ctx.fillRect(0, 0, 320, 200);
    for (let y = 0; y < 200; y += 8) for (let x = (y / 8) % 2 * 8; x < 320; x += 16) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x, y, 8, 8); }
    const packNo = this.total - this.left;
    if (this.phase === 'pack' || this.phase === 'tear') {
      const wob = this.phase === 'pack' ? Math.round(Math.sin(this.t / 6) * 1.5) : 0;
      const k = this.phase === 'tear' ? Math.min(1, this.t / 18) : 0;
      // cards peeking out after the tear
      if (this.phase === 'tear' && this.t > 10) { const up = Math.min(18, (this.t - 10) * 2); ctx.drawImage(BACK_SMALL(), 0, 0, 12, 16, 136, 42 - up, 48, 64); }
      drawPack(128, 40 + wob, this.set, this.key, k);
      box(ctx, 40, 166, 240, 26);
      drawText(ctx, this.total > 1 ? `PACK ${packNo} OF ${this.total}` : `${SET_INFO[this.set].name} BOOSTER`, 48, 170, PAL.frame);
      drawMini(ctx, this.phase === 'pack' ? 'A: TEAR IT OPEN   B: SKIP TO LIST' : 'Opening...', 48, 181, PAL.mid);
      if (this.phase === 'pack' && blinkOn()) drawText(ctx, '▼', 156, 30, '#fff8e0');
      return;
    }
    if (this.phase === 'reveal') return this.drawReveal(this.cards[this.idx], packNo);
    // summary list
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, this.rest ? 'OTHER PACKS' : this.total > 1 ? `PACK ${packNo}/${this.total}` : 'YOUR PACK', 8, 6, PAL.frame);
    const nNew = this.cards.filter(c => c.isNew).length;
    drawMini(ctx, `${nNew} NEW`, 150 - miniWidth(`${nNew} NEW`), 8, PAL.green);
    this.cards.slice(this.scroll, this.scroll + 18).forEach((c, i) => {
      const y = 18 + i * 9, idx = this.scroll + i;
      ctx.fillStyle = RAR_COL[c.rarity]; ctx.fillRect(14, y + 1, 5, 6);
      const cs = costString(DATA.cards[c.name].cost), cw = DATA.cards[c.name].cost ? richWidth(cs) : 0;
      const tag = (c.isNew ? 'NEW' : '') + (c.foil ? (c.isNew ? ' F' : 'F') : ''), tw = tag ? miniWidth(tag) + 4 : 0;
      drawText(ctx, fit(c.name, 126 - cw - tw), 24, y, c.foil ? '#6040b0' : PAL.ink);
      if (tag) drawMini(ctx, tag, 150 - cw - tw + 2, y + 1, c.isNew ? PAL.green : '#8060d0');
      if (cw) drawRich(ctx, cs, 150 - cw, y);
      if (idx === this.sel) drawText(ctx, '▶', 4, y);
    });
    const cur = this.cards[this.sel].name, cd = DATA.cards[cur];
    drawArtPanel(cur, 155, 18);
    textLines(wrapRich(cd.types.join(' ') + (cd.types.includes('Creature') ? `  ${cd.p}/${cd.t}` : ''), 160).slice(0, 2), 156, 139, PAL.mid);
    drawMini(ctx, RAR_NAME[this.cards[this.sel].rarity] + (this.cards[this.sel].foil ? '  FOIL' : ''), 156, 158, RAR_COL[this.cards[this.sel].rarity]);
    drawMini(ctx, `OWNED: ${own2(cur)}`, 156, 167, PAL.mid);
    drawMini(ctx, this.left > 0 ? 'A: NEXT PACK  SELECT: READ CARD  B: OPEN THE REST' : 'A: DONE   SELECT: READ CARD', 8, 190, PAL.mid);
  }
  drawReveal(c, packNo) {
    const d = DATA.cards[c.name], [light, dark] = CARD_COL[cardKeyColor(d)];
    const slide = Math.max(0, 12 - this.t * 2), W2 = ART_W + 16, X = Math.round(160 - W2 / 2), Y = 4 + slide;
    if ((c.rarity === 'R' || c.rarity === 'M' || c.rarity === 'S') && this.t < 14) { // rare burst
      ctx.fillStyle = c.rarity === 'M' ? '#f8a040' : '#f8e070';
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + this.t / 10, r1 = 36 + this.t * 7; ctx.fillRect(Math.round(160 + Math.cos(a) * r1) - 2, Math.round(100 + Math.sin(a) * r1 * 0.7) - 2, 4, 4); }
    }
    box(ctx, X, Y, W2, 192 - slide);
    ctx.fillStyle = dark; ctx.fillRect(X + 4, Y + 4, W2 - 8, 11); ctx.fillStyle = light; ctx.fillRect(X + 5, Y + 5, W2 - 10, 9);
    const cs = costString(d.cost), cw = d.cost ? richWidth(cs) : 0;
    drawText(ctx, fit(c.name, W2 - 14 - cw), X + 7, Y + 6);
    if (d.cost) drawRich(ctx, cs, X + W2 - 7 - cw, Y + 6);
    const ax = X + 7, ay = Y + 18;
    drawArtPanel(c.name, ax, ay);
    if (c.foil) { ctx.save(); ctx.globalAlpha = 0.28; const g = ['#f86080', '#f8e060', '#60e8a0', '#60a8f8', '#c070f8']; for (let i = 0; i < ART_W; i += 2) { ctx.fillStyle = g[Math.floor((i + this.t * 2) / 12) % g.length]; ctx.fillRect(ax + 1 + i, ay + 1, 2, ART_H); } ctx.restore(); }
    const ty = ay + ART_H + 6;
    const tl = (d.super.length ? d.super.join(' ') + ' ' : '') + d.types.join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : '');
    const pt = d.types.includes('Creature') ? `${d.p}/${d.t}`.replace(/\*/g, 'X') : '';
    drawRich(ctx, fit(tl, W2 - 16 - (pt ? richWidth(pt) + 6 : 0)), X + 6, ty, '#585068');
    if (pt) drawText(ctx, pt, X + W2 - 8 - richWidth(pt), ty);
    ctx.fillStyle = RAR_COL[c.rarity]; ctx.fillRect(X + 6, ty + 13, 6, 6);
    drawMini(ctx, RAR_NAME[c.rarity] + (c.foil ? '  FOIL' : ''), X + 15, ty + 14, RAR_COL[c.rarity]);
    drawMini(ctx, `${this.idx + 1}/${this.cards.length}`, X + W2 - 8 - miniWidth(`${this.idx + 1}/${this.cards.length}`), ty + 14, PAL.mid);
    drawMini(ctx, 'A:NEXT  SELECT:READ  B:LIST', X + 6, ty + 25, PAL.mid);
    if (c.isNew) { const by = ay + 3 + ((frame >> 3) & 1), bx = ax + ART_W - 30; ctx.fillStyle = INK; ctx.fillRect(bx, by, 28, 11); ctx.fillStyle = PAL.red; ctx.fillRect(bx + 1, by + 1, 26, 9); drawText(ctx, 'NEW!', bx + 3, by + 2, '#ffffff'); }
  }
}

// ---------- deck menu (from the START menu) ----------
function allDeckKeys() { return usableDecks(SAVE.tower); }
// the block a custom deck has to stick to: where it was made, or where you're standing
function deckTower(k) { const d = SAVE.custom.find(x => x.id === k); return d ? d.tower || SAVE.tower || null : null; }
function isCustom(k) { return SAVE.custom.some(d => d.id === k); }
class DeckMenu {
  constructor() { this.done = false; this.sel = 0; this.sub = null; this.scroll = 0; }
  keys() { return allDeckKeys(); }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) this.sub = null; return; }
    const keys = this.keys(), n = keys.length + 1;
    this.sel = navUD(this.sel, n);
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 15) this.scroll = this.sel - 14;
    if (pB()) { this.done = true; return; }
    if (!pA()) return;
    if (this.sel === keys.length) { const d = newCustomDeck(); SAVE.save(); this.sel = this.keys().indexOf(d.id); this.sub = new DeckEditor(d); return; }
    const k = keys[this.sel], cust = isCustom(k), info = DECK_INFO[k];
    const issues = cust ? deckIssues(deckCardsOf(k), deckTower(k)) : [];
    const items = [], acts = [];
    if (SAVE.deck !== k) { items.push('USE THIS DECK'); acts.push(() => { if (issues.length) { this.sub = new MiniMenu(info.name, ["This deck can't be used yet:", issues[0]], ['OK'], (i, m) => { m.done = true; }, { w: 200 }); return; } SAVE.deck = k; SAVE.save(); Sound.sfx('heal'); this.sub = null; }); }
    if (cust) { items.push('EDIT'); acts.push(() => { this.sub = new DeckEditor(SAVE.custom.find(d => d.id === k)); }); }
    items.push('VIEW LIST'); acts.push(() => { this.sub = new DeckViewer(k, false); });
    items.push(cust ? 'DUPLICATE' : 'COPY AS NEW DECK'); acts.push(() => { const d = newCustomDeck(deckCardsOf(k), cust ? fit(info.name + ' 2', 90) : info.name + ' COPY'); SAVE.save(); this.sel = this.keys().indexOf(d.id); this.sub = new DeckEditor(d); });
    if (cust) { items.push('RENAME'); acts.push(() => { this.sub = new NameEntry(SAVE.custom.find(d => d.id === k)); }); }
    if (cust) { items.push('DELETE'); acts.push(() => { this.sub = new MiniMenu(`DELETE ${info.name}?`, ['Your cards stay in the collection.'], ['NO', 'YES, DELETE'], (i, m) => { m.done = true; if (i === 1) { deleteCustomDeck(k); SAVE.save(); this.sel = 0; } }); }); }
    items.push('BACK'); acts.push(() => { this.sub = null; });
    this.sub = new MiniMenu(info.name, [cust ? (issues.length ? issues[0] : 'Legal: ready to duel.') : `${info.set} ${info.kind}`], items, (i, m) => { m.done = true; acts[i](); if (this.sub === m) this.sub = null; }, { w: 196 });
  }
  draw() {
    if (this.sub && !(this.sub instanceof MiniMenu)) return this.sub.draw();
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'YOUR DECKS', 8, 6, PAL.frame); if (SAVE.tower) drawMini(ctx, `${TOWERS[SAVE.tower].block.toUpperCase()} ONLY`, 76, 8, PAL.navy);
    drawMini(ctx, `COLLECTION: ${collectionSize()} CARDS`, 312 - miniWidth(`COLLECTION: ${collectionSize()} CARDS`), 8, PAL.mid);
    const keys = this.keys(), rows = keys.concat(['+NEW']);
    rows.slice(this.scroll, this.scroll + 15).forEach((k, i) => {
      const y = 20 + i * 11, idx = this.scroll + i;
      if (idx === this.sel) drawText(ctx, '▶', 4, y);
      if (k === '+NEW') { drawText(ctx, '+ NEW DECK', 14, y, PAL.navy); return; }
      const info = DECK_INFO[k], cust = isCustom(k), n = deckCount(deckCardsOf(k));
      info.cols.forEach((c, j) => drawManaSym(ctx, c, 14 + j * 8, y));
      drawText(ctx, fit(info.name, 180), 40, y, SAVE.deck === k ? PAL.frame : PAL.ink);
      const ok = !cust || !deckIssues(deckCardsOf(k), deckTower(k)).length;
      drawMini(ctx, `${n}`, 240, y + 1, ok ? PAL.mid : PAL.red);
      drawMini(ctx, cust ? (ok ? 'CUSTOM' : 'NOT LEGAL') : 'PRECON', 260, y + 1, ok ? PAL.mid : PAL.red);
      if (SAVE.deck === k) drawText(ctx, '★', 226, y, PAL.gold);
    });
    if (!keys.length) drawRich(ctx, 'Take a starter deck from the shelf first.', 14, 40, PAL.mid);
    drawText(ctx, '★', 8, 188, PAL.gold); drawMini(ctx, '= DECK YOU DUEL WITH    A: OPTIONS   B: BACK', 18, 190, PAL.mid);
    if (this.sub) this.sub.draw();
  }
}

// letter grid for naming a deck
class NameEntry {
  constructor(deck) { this.deck = deck; this.name = deck.name; this.done = false; this.sel = 0; this.chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 \'-!&.'.split('').concat(['DEL', 'OK']); }
  update() {
    const cols = 10, n = this.chars.length;
    if (Input.p('left')) { this.sel = (this.sel + n - 1) % n; Sound.sfx('move'); }
    if (Input.p('right')) { this.sel = (this.sel + 1) % n; Sound.sfx('move'); }
    if (Input.p('up')) { this.sel = (this.sel - cols + n) % n; Sound.sfx('move'); }
    if (Input.p('down')) { this.sel = Math.min(n - 1, this.sel + cols); Sound.sfx('move'); }
    if (pB()) { if (this.name.length) this.name = this.name.slice(0, -1); else this.done = true; }
    if (Input.p('start')) this.finish();
    if (pA()) { const ch = this.chars[this.sel]; if (ch === 'DEL') this.name = this.name.slice(0, -1); else if (ch === 'OK') this.finish(); else if (this.name.length < 14) this.name += ch; }
  }
  finish() { const nm = this.name.trim(); if (nm) { this.deck.name = nm; registerCustom(this.deck); SAVE.save(); } this.done = true; Sound.sfx('select'); }
  draw() {
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'NAME YOUR DECK', 8, 6, PAL.frame);
    box(ctx, 80, 24, 160, 18); drawText(ctx, this.name + (blinkOn() ? '_' : ''), 88, 29);
    this.chars.forEach((ch, i) => { const x = 66 + (i % 10) * 20, y = 60 + Math.floor(i / 10) * 18; drawText(ctx, ch === ' ' ? '_' : ch, x, y, ch.length > 1 ? PAL.navy : PAL.ink); if (i === this.sel) drawText(ctx, '▶', x - 8, y); });
    drawMini(ctx, 'A: TYPE   B: ERASE   START: DONE', 8, 190, PAL.mid);
  }
}

// ---------- deck editor / collection browser ----------
const FILTERS = ['ALL', 'W', 'U', 'B', 'R', 'G', 'M', 'C', 'L', 'DECK'];
class DeckEditor {
  // deck = custom deck object, or null to just browse the collection
  constructor(deck) { this.deck = deck; this.tower = deck ? deckTower(deck.id) : null; this.done = false; this.sel = 0; this.scroll = 0; this.filter = 0; this.sub = null; this.flash = 0; this.msg = ''; this.rebuild(); }
  rebuild() {
    const f = FILTERS[this.filter], cards = this.deck ? this.deck.cards : {};
    let names = Object.keys(SAVE.coll).filter(n => SAVE.coll[n] > 0 && DATA.cards[n]).concat(BASICS);
    if (this.tower) names = names.filter(n => inBlock(n, this.tower)); // cards from outside the block only show if they're already in the deck
    names = [...new Set(names.concat(Object.keys(cards)))];
    if (f === 'DECK') names = names.filter(n => cards[n] > 0);
    else if (f !== 'ALL') names = names.filter(n => catOf(n) === f);
    if (!this.deck) names = names.filter(n => !isBasic(n));
    this.list = names.sort(cardSort);
    if (this.sel >= this.list.length) this.sel = Math.max(0, this.list.length - 1);
  }
  inDeck(n) { return this.deck ? (this.deck.cards[n] || 0) : 0; }
  canAdd(n) { const k = this.inDeck(n); if (!inBlock(n, this.tower)) return `Only ${TOWERS[this.tower].block} cards here.`; if (k >= owned(n)) return 'You don\'t own more copies.'; if (k >= 4 && !anyNumberOK(n)) return 'Max 4 copies of a card.'; return ''; }
  add(n) { const why = this.canAdd(n); if (why) { this.msg = why; this.flash = 50; Sound.sfx('bump'); return; } this.deck.cards[n] = this.inDeck(n) + 1; Sound.sfx('move'); this.dirty = true; }
  remove(n) { const k = this.inDeck(n); if (!k) { Sound.sfx('bump'); return; } if (k === 1) delete this.deck.cards[n]; else this.deck.cards[n] = k - 1; Sound.sfx('back'); this.dirty = true; if (FILTERS[this.filter] === 'DECK' && !this.deck.cards[n]) this.rebuild(); }
  close() { if (this.deck) { registerCustom(this.deck); SAVE.save(); } this.done = true; }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) { this.sub = null; this.rebuild(); } return; }
    if (this.flash > 0) this.flash--;
    this.sel = navUD(this.sel, this.list.length);
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 17) this.scroll = this.sel - 16;
    const n = this.list[this.sel];
    if (this.deck && n) { if (Input.p('right')) this.add(n); if (Input.p('left')) this.remove(n); }
    else if (!this.deck && (Input.p('right') || Input.p('left'))) { this.filter = (this.filter + (Input.p('right') ? 1 : FILTERS.length - 1)) % (FILTERS.length - 1); this.sel = 0; this.scroll = 0; this.rebuild(); Sound.sfx('move'); }
    if (Input.p('select')) { this.filter = (this.filter + 1) % (this.deck ? FILTERS.length : FILTERS.length - 1); this.sel = 0; this.scroll = 0; this.rebuild(); Sound.sfx('move'); }
    if (pA() && n) this.sub = new CardDetail(fakeCard(n), []);
    if (Input.p('start') && this.deck) {
      Sound.sfx('select');
      const issues = deckIssues(this.deck.cards, this.tower);
      this.sub = new MiniMenu(this.deck.name, [issues.length ? issues[0] : 'Deck is legal!'], ['DONE (SAVE)', 'ADD 1 OF EACH BASIC', 'SUGGEST LANDS', 'CLEAR DECK', 'RENAME', 'KEEP EDITING'], (i, m) => {
        m.done = true;
        if (i === 0) this.close();
        else if (i === 1) { for (const b of BASICS) this.deck.cards[b] = (this.deck.cards[b] || 0) + 1; }
        else if (i === 2) this.suggestLands();
        else if (i === 3) { this.sub = new MiniMenu('CLEAR DECK?', ['Removes every card from this deck.'], ['NO', 'YES'], (j, m2) => { m2.done = true; if (j === 1) this.deck.cards = {}; }); }
        else if (i === 4) this.sub = new NameEntry(this.deck);
      }, { w: 196 });
      return;
    }
    if (pB()) this.close();
  }
  // fill up to 60 with basics split by the deck's colour weight (17 lands for 23 spells, typical limited ratio)
  suggestLands() {
    const c = this.deck.cards; for (const b of BASICS) delete c[b];
    const spells = deckCount(c), nonbasicLands = Object.keys(c).filter(n => DATA.cards[n].types.includes('Land')).reduce((s, n) => s + c[n], 0);
    const want = Math.max(0, Math.max(60 - spells, Math.round((spells - nonbasicLands) * 0.68) - nonbasicLands));
    const w = { W: 0, U: 0, B: 0, R: 0, G: 0 }; for (const [n, k] of Object.entries(c)) { const cost = DATA.cards[n].cost; if (cost) for (const col in w) w[col] += (cost[col] || 0) * k; }
    const tot = Object.values(w).reduce((s, v) => s + v, 0) || 1, LAND = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
    let given = 0; const cols = Object.keys(w).filter(k => w[k] > 0).sort((a, b) => w[b] - w[a]);
    cols.forEach((col, i) => { const k = i === cols.length - 1 ? want - given : Math.round(want * w[col] / tot); if (k > 0) { c[LAND[col]] = k; given += k; } });
    if (!cols.length && want) c.Plains = want;
    this.msg = `Added ${want} basic lands.`; this.flash = 60; Sound.sfx('heal');
  }
  draw() {
    if (this.sub && !(this.sub instanceof MiniMenu)) return this.sub.draw();
    box(ctx, 0, 0, 320, 200);
    if (this.deck) {
      const n = deckCount(this.deck.cards);
      drawText(ctx, fit(this.deck.name, 130), 8, 5, PAL.frame);
      drawText(ctx, `${n}/60`, 150, 5, n >= 60 ? PAL.green : PAL.red);
      if (this.tower) drawMini(ctx, TOWERS[this.tower].block.toUpperCase(), 186, 7, PAL.navy);
    } else {
      drawText(ctx, 'COLLECTION', 8, 5, PAL.frame);
      drawMini(ctx, `FDN ${setOwnedCount('fdn')}/${DATA.sets.fdn.cards.length - 5}   ${collectionSize()} CARDS`, 96, 7, PAL.mid);
    }
    const tabs = this.deck ? FILTERS : FILTERS.slice(0, -1), cur = tabs[this.filter] || 'ALL', tx = 256;
    drawMini(ctx, 'SHOW:', tx - 2, 7, PAL.mid);
    if (['W', 'U', 'B', 'R', 'G'].includes(cur)) drawManaSym(ctx, cur, tx + 20, 5);
    else drawMini(ctx, { ALL: 'ALL', M: 'MULTI', C: 'ARTIF', L: 'LANDS', DECK: 'DECK' }[cur], tx + 20, 7, PAL.navy);
    ctx.fillStyle = PAL.light; ctx.fillRect(6, 15, 308, 1);
    // list (left half)
    this.list.slice(this.scroll, this.scroll + 17).forEach((n, i) => {
      const y = 18 + i * 10, idx = this.scroll + i, d = DATA.cards[n], k = this.inDeck(n), own = owned(n);
      if (idx === this.sel) { ctx.fillStyle = '#f8e8c0'; ctx.fillRect(4, y - 1, 146, 10); }
      ctx.fillStyle = RAR_COL[rarityOf(n)]; ctx.fillRect(7, y + 1, 3, 6);
      const cs = costString(d.cost), cw = d.cost ? richWidth(cs) : 0;
      if (this.deck) drawText(ctx, k ? String(k) : '-', 13, y, k ? PAL.frame : PAL.light);
      else drawMini(ctx, 'x' + own, 13, y + 1, PAL.mid);
      drawText(ctx, fit(n, 124 - cw), 25, y);
      if (cw) drawRich(ctx, cs, 149 - cw, y);
    });
    if (!this.list.length) drawRich(ctx, 'No cards here.', 14, 40, PAL.mid);
    if (this.list.length > 17) { const th = Math.max(6, Math.round(170 * 17 / this.list.length)), ty = 18 + Math.round((170 - th) * this.scroll / (this.list.length - 17)); ctx.fillStyle = PAL.light; ctx.fillRect(152, 18, 1, 170); ctx.fillStyle = PAL.frame; ctx.fillRect(152, ty, 1, th); }
    // preview at the card-detail size
    const n = this.list[this.sel];
    if (n) {
      const d = DATA.cards[n];
      drawArtPanel(n, 155, 18);
      const tl = d.types.join(' ') + (d.types.includes('Creature') ? ` ${d.p}/${d.t}`.replace(/\*/g, 'X') : '');
      textLines(wrapRich(tl, this.deck ? 92 : 160).slice(0, 2), 156, 139, PAL.mid);
      drawMini(ctx, RAR_NAME[rarityOf(n)], 156, 158, RAR_COL[rarityOf(n)]);
      drawMini(ctx, `OWN ${own2(n)}` + (this.deck ? `   IN DECK ${this.inDeck(n)}` : ''), 156, 167, PAL.ink);
    }
    if (this.deck) this.drawCurve(254, 140);
    if (this.flash > 0) { box(ctx, 20, 160, 280, 18); drawRich(ctx, fit(this.msg, 266), 28, 165, PAL.frame); }
    drawMini(ctx, this.deck ? '<>: REMOVE/ADD   A: READ   SELECT: FILTER   START: MENU   B: DONE' : '<> / SELECT: FILTER   A: READ   B: BACK', 6, 190, PAL.mid);
    if (this.sub) this.sub.draw();
  }
  drawCurve(x, y) { // mana curve of the deck's spells, 0..6+
    const bins = [0, 0, 0, 0, 0, 0, 0]; let lands = 0;
    for (const [n, k] of Object.entries(this.deck.cards)) { if (DATA.cards[n].types.includes('Land')) { lands += k; continue; } bins[Math.min(6, Math.max(0, cmcOfName(n)))] += k; }
    const mx = Math.max(4, ...bins);
    bins.forEach((v, i) => { const h = Math.round(v / mx * 26); ctx.fillStyle = PAL.navy; ctx.fillRect(x + i * 9, y + 36 - h, 7, h); drawMini(ctx, i === 6 ? '+' : String(i), x + i * 9 + 2, y + 38, PAL.mid); });
    drawMini(ctx, `LANDS ${lands}`, x, y, PAL.mid);
  }
}
function own2(n) { const o = owned(n); return o === Infinity ? '--' : o; }
class CollectionView extends DeckEditor { constructor() { super(null); } }
