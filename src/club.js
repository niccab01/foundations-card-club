// ===================== Binders and card traders: screens, machines and where they stand =====================
// Rules (odds, spares, rewards, binder pages) are in club_logic.js.
const BINDER_COL = { fdn: ['#a02830', '#6a1820'], start: ['#6a5a48', '#3a3024'], tsp: ['#6a48a0', '#3e2868'], plc: ['#2a8078', '#184c48'], mir: ['#c87828', '#6a3010'], vis: ['#6a3888', '#301840'], wth: ['#2a5a88', '#142c48'], usg: ['#3a5a9a', '#1c2c50'], ulg: ['#4a4a88', '#24244c'], uds: ['#3a5a30', '#1c2c18'] };
for (const s in BLOCK_SETS) BINDER_COL[s] = [BLOCK_SETS[s].pack[0], BLOCK_SETS[s].pack[2]];
const GEM = { C: '#383040', U: '#a8b8c8', R: '#e8b030', M: '#e86020', S: '#9858c8' };
const GEM_NAME = { C: 'COMMON', U: 'UNCOMMON', R: 'RARE', M: 'MYTHIC RARE', S: 'TIMESHIFTED' };
const GOLD = '#e8b030';
const gemOf = (n, set) => { const r = printIn(n, set).rarity; return GEM[r] ? r : 'C'; };

// grayed-out copy of a card's art. Remembered per source image, so it's redone when the real art replaces a placeholder
const _gray = new WeakMap();
function grayArt(src) {
  if (_gray.has(src)) return _gray.get(src);
  const w = src.width, h = src.height, c = mkCanvas(w, h), g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.45 + 78; d[i] = d[i + 1] = v; d[i + 2] = v + 6; }
  g.putImageData(id, 0, 0); _gray.set(src, c); return c;
}
function woodTable(w, h) { for (let y = 0; y < h; y += 20) { R(ctx, (y / 20) & 1 ? '#6a4428' : '#704a2c', 0, y, w, 20); R(ctx, '#4e3018', 0, y + 19, w, 1); for (let i = 0; i < 9; i++) R(ctx, '#5e3c22', (i * 97 + y * 13) % w, y + 4 + (i * 7) % 12, 26, 1); } }
function goldBar(x, y, w, a, b) { outlineRect(ctx, x, y, w, 7, '#383040'); if (b) R(ctx, GOLD, x + 1, y + 1, Math.round((w - 2) * a / b), 5); }
function footer(s) { R(ctx, '#202030', 0, SH - 12, SW, 12); drawMini(ctx, s, (SW - miniWidth(s)) >> 1, SH - 8, '#d0d8e8'); }
const centerMini = (s, cx, y, col) => drawMini(ctx, s, cx - (miniWidth(s) >> 1), y, col);
function nameRows(n, w) { const l = wrapMini(n.toUpperCase(), w); return l.length > 2 ? [l[0], fitMini(l.slice(1).join(' '), w)] : l; }
// a card in a plastic pocket (62x78): color with a copy count if you have it, gray if you don't
function drawPocket(n, x, y, sel, set) {
  const w = 62, h = 78, ah = 42, d = DATA.cards[n], k = SAVE.coll[n] || 0, [lt, dk] = CARD_COL[cardKeyColor(d)], art = midArt(fakeCard(n));
  if (sel) R(ctx, blinkOn() ? '#f8d840' : '#c89820', x - 2, y - 2, w + 4, h + 4);
  outlineRect(ctx, x, y, w, h, k ? lt : '#8c8c94', k ? INK : '#5c5c66');
  ctx.drawImage(k ? art : grayArt(art), (MID_W - w + 4) >> 1, (MID_H - ah) >> 1, w - 4, ah, x + 2, y + 2, w - 4, ah);
  R(ctx, k ? dk : '#6c6c76', x + 1, y + ah + 2, w - 2, 1);
  nameRows(n, w - 5).forEach((s, i) => drawMini(ctx, s, x + 3, y + ah + 5 + i * 7, k ? INK : '#5c5c66'));
  drawMini(ctx, '#' + printIn(n, set).num, x + 3, y + h - 8, k ? dk : '#6c6c76');
  if (k) { const s = 'X' + k, bw = miniWidth(s) + 4; outlineRect(ctx, x + w - bw - 2, y + h - 11, bw, 9, k >= PLAYSET ? '#f8d040' : '#fffbf0'); drawMini(ctx, s, x + w - bw, y + h - 9, INK); }
  outlineRect(ctx, x + w - 8, y + 3, 5, 5, k ? GEM[gemOf(n, set)] : '#7c7c86');
  R(ctx, 'rgba(255,255,255,0.35)', x + 1, y + 1, w - 2, 1); R(ctx, 'rgba(255,255,255,0.25)', x + 1, y + 1, 1, h - 2);
}

// ---------- binder shelf (480x300) ----------
class BinderShelf {
  constructor() { this.done = false; this.sel = 0; this.sub = null; setRes(480, 300); }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) this.sub = null; return; }
    const N = BINDERS.length, go = (d) => { const s = this.sel + d; if (s >= 0 && s < N) { this.sel = s; Sound.sfx('move'); } };
    if (Input.p('left')) go(-1); else if (Input.p('right')) go(1); else if (Input.p('up')) go(-5); else if (Input.p('down')) go(5);
    if (pA()) this.sub = new BinderView(BINDERS[this.sel]);
    else if (pB() || Input.p('start')) { this.done = true; setRes(320, 200); }
  }
  // the cover shows your best card of the set
  cover(id) { const val = { C: 0, U: 1, S: 2, R: 2, M: 3 }; return poolOf(id).filter(n => SAVE.coll[n]).sort((a, b) => val[gemOf(b, id)] - val[gemOf(a, id)])[0]; }
  draw() {
    if (this.sub) return this.sub.draw();
    woodTable(480, 300); R(ctx, '#202030', 0, 0, 480, 20); R(ctx, GOLD, 0, 19, 480, 1); drawText(ctx, 'MY BINDERS', 8, 6, '#fffbf0');
    const all = new Set(BINDERS.flatMap(poolOf)), t = `TOTAL ${[...all].filter(n => SAVE.coll[n]).length}/${all.size} CARDS`; drawMini(ctx, t, 472 - miniWidth(t), 8, '#fffbf0');
    const row0 = Math.max(0, Math.floor(this.sel / 5) - 1); // two rows on screen; scrolls when there are more
    BINDERS.forEach((id, i) => {
      const r = Math.floor(i / 5) - row0; if (r < 0 || r > 1) return;
      const x = 14 + (i % 5) * 92, y = 32 + r * 126, [a, b] = BINDER_COL[id], got = collected(id), tot = poolOf(id).length;
      R(ctx, 'rgba(0,0,0,0.35)', x + 4, y + 4, 84, 112); if (i === this.sel) R(ctx, blinkOn() ? '#f8d840' : '#c89820', x - 3, y - 3, 90, 118);
      outlineRect(ctx, x, y, 84, 112, a); R(ctx, b, x + 1, y + 1, 11, 110); for (const q of [18, 54, 90]) outlineRect(ctx, x + 2, y + q, 8, 5, '#c0c0c8');
      R(ctx, GOLD, x + 15, y + 6, 65, 1); R(ctx, GOLD, x + 15, y + 105, 65, 1);
      outlineRect(ctx, x + 19, y + 14, 58, 46, GOLD); const c = this.cover(id);
      if (c) ctx.drawImage(midArt(fakeCard(c)), 9, 5, 54, 42, x + 21, y + 16, 54, 42); else { R(ctx, b, x + 21, y + 16, 54, 42); drawText(ctx, '?', x + 45, y + 33, GOLD); }
      centerMini((BLOCK_SETS[id] || {}).label || binderName(id), x + 48, y + 67, '#fffbf0'); goldBar(x + 17, y + 78, 61, got, tot); centerMini(got === tot ? 'COMPLETE!' : `${got}/${tot}`, x + 48, y + 91, got === tot ? '#f8d840' : '#fffbf0');
    });
    footer('ARROWS: CHOOSE   A: OPEN BINDER   B: CLOSE');
  }
}

// ---------- open binder: book spreads of 3x3 pages ----------
class BinderView {
  constructor(id) { this.id = id; this.cards = poolOf(id); this.spreads = binderSpreads(this.cards.length); this.pages = Math.max(1, Math.ceil(this.cards.length / 9)); this.sel = 0; this.done = false; this.close = null; }
  get page() { return Math.floor(this.sel / 9); }
  get spread() { return this.spreads.findIndex(s => s.includes(this.page)); }
  sideOf(p) { return this.spreads[this.spread][0] === p ? 0 : 1; }
  turn(d) { // L/R: whole spreads
    const s = this.spreads[this.spread + d]; if (!s) { Sound.sfx('bump'); return; }
    this.sel = (s[0] === null ? s[1] : s[0]) * 9; Sound.sfx('shuffle');
  }
  move(dx, dy) {
    const i = this.sel % 9, c = i % 3 + dx, r = Math.floor(i / 3) + dy; let p = this.page;
    if (r < 0 || r > 2) return;
    let col = c; if (c < 0) { p--; col = 2; } else if (c > 2) { p++; col = 0; }
    if (p < 0 || p >= this.pages) return;
    let n = p * 9 + r * 3 + col; if (n >= this.cards.length) { if (p === this.page) return; n = this.cards.length - 1; } // short last page
    const was = this.spread; this.sel = n; Sound.sfx(this.spread === was ? 'move' : 'shuffle');
  }
  update() {
    if (this.close) { this.close.update(); if (this.close.done) this.close = null; return; }
    if (Input.p('left')) this.move(-1, 0); else if (Input.p('right')) this.move(1, 0); else if (Input.p('up')) this.move(0, -1); else if (Input.p('down')) this.move(0, 1);
    if (Input.p('l')) this.turn(-1); else if (Input.p('r')) this.turn(1);
    if (pA() && this.cards.length) this.close = new BinderClose(this);
    else if (pB()) this.done = true;
  }
  draw() {
    const [a, b] = BINDER_COL[this.id], got = collected(this.id), tot = this.cards.length;
    woodTable(480, 300); R(ctx, b, 0, 0, 480, 20); R(ctx, GOLD, 0, 19, 480, 1); drawText(ctx, binderName(this.id), 8, 6, '#fffbf0');
    const s = `${got}/${tot} CARDS  ${tot ? Math.floor(got * 100 / tot) : 0}%`; drawMini(ctx, s, 472 - miniWidth(s), 8, '#fffbf0'); goldBar(472 - miniWidth(s) - 108, 7, 100, got, tot);
    outlineRect(ctx, 6, 22, 468, 265, a);
    this.spreads[this.spread].forEach((p, side) => {
      const px = side ? 245 : 11;
      if (p === null) return this.lining(px, side, a, b, got, tot);
      outlineRect(ctx, px, 26, 224, 257, '#383844'); R(ctx, '#44444f', px + 1, 27, 222, 2);
      for (let j = 0; j < 9; j++) {
        const x = px + (side ? 13 : 7) + (j % 3) * 68, y = 30 + Math.floor(j / 3) * 82, n = this.cards[p * 9 + j];
        if (n) drawPocket(n, x, y, p * 9 + j === this.sel, this.id); else outlineRect(ctx, x, y, 62, 78, '#30303a', '#4a4a56');
      }
      const t = `PAGE ${p + 1}/${this.pages}`; drawMini(ctx, t, side ? px + 220 - miniWidth(t) : px + 4, 277, '#a0a0b0');
    });
    for (const y of [50, 150, 250]) { outlineRect(ctx, 230, y, 20, 6, '#c0c0c8'); R(ctx, '#f0f0f8', 232, y + 1, 16, 1); }
    footer('ARROWS: MOVE   L/R (Q/W): TURN PAGE   A: LOOK CLOSER   B: BACK');
    if (this.close) this.close.draw();
  }
  // inside of the cover, where a page is missing: front (left) or back (right)
  lining(px, side, a, b, got, tot) {
    outlineRect(ctx, px, 26, 224, 257, b); for (let y = 34; y < 278; y += 12) for (let x = px + 8 + (y % 24 ? 6 : 0); x < px + 218; x += 12) R(ctx, a, x, y, 2, 2);
    outlineRect(ctx, px + 42, 104, 140, 92, '#f8f0d8'); R(ctx, GOLD, px + 46, 108, 132, 1); R(ctx, GOLD, px + 46, 191, 132, 1);
    const cx = px + 112, nm = binderName(this.id); drawText(ctx, side ? 'THE END' : nm, cx - richWidth(side ? 'THE END' : nm) / 2, 116, PAL.frame);
    const by = {}, have = {}; for (const n of this.cards) { const g = gemOf(n, this.id); by[g] = (by[g] || 0) + 1; if (SAVE.coll[n]) have[g] = (have[g] || 0) + 1; }
    if (side) { centerMini(got === tot ? 'EVERY CARD COLLECTED!' : `${tot - got} CARDS STILL TO FIND`, cx, 146, got === tot ? PAL.green : PAL.ink); return; }
    ['C', 'U', 'R', 'M', 'S'].filter(g => by[g]).forEach((g, i) => { outlineRect(ctx, px + 58, 132 + i * 12, 5, 5, GEM[g]); drawMini(ctx, GEM_NAME[g], px + 68, 132 + i * 12, PAL.ink); const t = `${have[g] || 0}/${by[g]}`; drawMini(ctx, t, px + 168 - miniWidth(t), 132 + i * 12, PAL.ink); });
  }
}
// close-up: big art, rules and flavor text, how many copies you have
class BinderClose {
  constructor(view) { this.v = view; this.done = false; this.scroll = 0; this.build(); }
  build() {
    const n = this.v.cards[this.v.sel], d = DATA.cards[n], k = SAVE.coll[n] || 0; this.scroll = 0;
    this.rules = k ? wrapRich(d.oracle || (d.types.includes('Creature') ? '(No abilities.)' : ''), 166) : wrapRich('You don\'t have this card yet.', 166);
    this.lines = this.rules.concat(k ? Flavor.lines(fakeCard(n), 166) : []);
  }
  step(d) { const s = this.v.sel + d; if (s < 0 || s >= this.v.cards.length) { Sound.sfx('bump'); return; } this.v.sel = s; Sound.sfx('move'); this.build(); }
  update() {
    if (Input.p('left')) this.step(-1); else if (Input.p('right')) this.step(1);
    if (Input.p('up')) this.scroll = Math.max(0, this.scroll - 1); if (Input.p('down')) this.scroll = Math.min(Math.max(0, this.lines.length - this.room), this.scroll + 1);
    if (pA() || pB()) this.done = true;
  }
  draw() {
    const n = this.v.cards[this.v.sel], d = DATA.cards[n], k = SAVE.coll[n] || 0, [lt, dk] = CARD_COL[cardKeyColor(d)], art = ArtStore.bigOf(fakeCard(n));
    R(ctx, 'rgba(16,16,32,0.6)', 0, 20, 480, 268); box(ctx, 60, 34, 360, 236);
    R(ctx, INK, 70, 44, ART_W + 2, ART_H + 2); ctx.drawImage(k ? art : grayArt(art), 71, 45);
    let y = 46; for (const l of wrapRich(n, 166)) { drawText(ctx, l, 242, y, PAL.ink); y += 10; }
    if (d.cost) { drawRich(ctx, costString(d.cost), 242, y + 2); y += 14; }
    for (const l of wrapRich([...d.super, ...d.types].join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : ''), 166)) { drawText(ctx, l, 242, y, PAL.mid); y += 9; }
    if (d.p !== undefined) { drawText(ctx, `${d.p}/${d.t}`, 242, y + 1); y += 11; }
    R(ctx, '#d0c0a8', 242, y + 2, 166, 1); y += 7;
    this.room = Math.floor((262 - y) / 9);
    this.lines.slice(this.scroll, this.scroll + this.room).forEach((l, i) => drawRich(ctx, l, 242, y + i * 9, !k ? PAL.mid : this.scroll + i >= this.rules.length ? FLAVOR_COL : PAL.ink));
    if (this.scroll > 0) drawText(ctx, '▲', 410, y); if (this.scroll + this.room < this.lines.length) drawText(ctx, '▼', 410, 256);
    outlineRect(ctx, 70, 172, 162, 88, k ? '#f8f0d8' : '#d8d8dc'); drawMini(ctx, 'COPIES YOU HAVE', 78, 179, PAL.frame);
    ctx.save(); ctx.scale(3, 3); drawText(ctx, 'x' + k, 26, 64, k ? PAL.ink : PAL.mid); ctx.restore();
    for (let i = 0; i < PLAYSET; i++) { const x = 146 + i * 20; outlineRect(ctx, x, 188, 17, 24, i < k ? lt : '#c8c8cc', i < k ? INK : '#9a9aa4'); if (i < k) R(ctx, dk, x + 2, 190, 13, 11); }
    const sp = k - PLAYSET; drawMini(ctx, k >= PLAYSET ? 'FULL PLAYSET' + (sp ? ` + ${sp} SPARE${sp > 1 ? 'S' : ''}` : '') : k ? `${PLAYSET - k} MORE FOR A PLAYSET` : 'NOT COLLECTED YET', 78, 222, k >= PLAYSET ? PAL.green : PAL.mid);
    drawMini(ctx, `${binderName(this.v.id)}  #${printIn(n, this.v.id).num}`, 78, 236, PAL.mid); outlineRect(ctx, 78, 246, 5, 5, GEM[gemOf(n, this.v.id)]); drawMini(ctx, GEM_NAME[gemOf(n, this.v.id)], 87, 246, PAL.ink);
    footer('LEFT/RIGHT: NEXT CARD   UP/DOWN: SCROLL   B: BACK TO THE PAGE');
  }
}

// ---------- card trader screen (320x200) ----------
const TRADER_COL = { blue: ['#2858b0', '#5890e8', '#183468'], red: ['#b82828', '#f06050', '#701414'] };
class TraderView {
  constructor(color, set) { this.color = color; this.set = set; this.done = false; this.inside = []; this.sel = 0; this.scroll = 0; this.phase = 'pick'; this.t = 0; this.refresh(); }
  get T() { return TRADERS[this.color]; }
  refresh() { this.list = spareNames(); this.sel = Math.min(this.sel, Math.max(0, this.list.length - 1)); }
  leftOf(n) { return spareCount(n) - this.inside.filter(m => m === n).length; }
  update() {
    this.t++;
    if (this.detail) { this.detail.update(); if (this.detail.done) this.detail = null; return; }
    if (this.phase === 'work') { if (this.t % 12 === 0) Sound.sfx('move'); if (this.t > 70) { this.phase = 'prize'; this.t = 0; Sound.sfx(tradeTier(this.prize.name, this.set) === 'R' ? 'win' : 'coin'); } return; }
    if (this.phase === 'prize') { if (Input.p('select')) { this.detail = new CardDetail(fakeCard(this.prize.name), []); return; } if (this.t > 20 && (Input.p('a') || Input.p('b') || Input.p('start'))) { Sound.sfx('select'); this.phase = 'pick'; this.inside = []; this.refresh(); } return; }
    const full = this.inside.length === this.T.cost;
    this.sel = navUD(this.sel, this.list.length);
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 14) this.scroll = this.sel - 13;
    if (Input.p('select')) { const p = autoPick(this.inside, this.T.cost); if (p.length > this.inside.length) { this.inside = p; Sound.sfx('coin'); } else Sound.sfx('bump'); return; }
    if (Input.p('start') || (full && Input.p('a'))) {
      if (!full) { Sound.sfx('bump'); return; }
      const r = doTrade(this.color, this.set, this.inside); if (!r) { Sound.sfx('bump'); this.inside = []; this.refresh(); return; } // already saved here, before the reveal
      this.prize = r; this.phase = 'work'; this.t = 0; Sound.sfx('start'); return;
    }
    if (Input.p('a')) { const n = this.list[this.sel]; if (n && this.leftOf(n) > 0) { this.inside.push(n); Sound.sfx('select'); } else Sound.sfx('bump'); }
    else if (pB()) { if (this.inside.length) this.inside.pop(); else this.done = true; }
  }
  draw() {
    if (this.detail) return this.detail.draw();
    const [m, hi, lo] = TRADER_COL[this.color], T = this.T, N = this.inside.length;
    R(ctx, lo, 0, 0, 320, 200); R(ctx, m, 0, 0, 320, 16); R(ctx, hi, 0, 15, 320, 1);
    drawText(ctx, T.name, 6, 4, '#fffbf0'); const h = `PRIZE: 1 ${SET_INFO[this.set].name} CARD`; drawMini(ctx, h, 314 - miniWidth(h), 5, '#fffbf0');
    if (this.phase === 'prize') return this.drawPrize(m, hi);
    // your spares
    box(ctx, 4, 20, 172, 166); drawMini(ctx, 'YOUR SPARES (COPIES BEYOND 4)', 11, 26, PAL.frame);
    if (!this.list.length) wrapRich('You have no spare cards yet. Open more boosters: every copy after the 4th can be traded here.', 154).forEach((l, i) => drawText(ctx, l, 11, 42 + i * 9, PAL.mid));
    this.list.slice(this.scroll, this.scroll + 14).forEach((n, i) => {
      const y = 36 + i * 10, k = this.leftOf(n), on = this.scroll + i === this.sel; if (on) drawText(ctx, '▶', 9, y);
      outlineRect(ctx, 18, y + 1, 5, 5, GEM[gemOf(n)]); drawText(ctx, fit(n, 122), 27, y, k ? PAL.ink : PAL.mid); const s = 'x' + k; drawText(ctx, s, 169 - richWidth(s), y, k ? PAL.ink : PAL.mid);
    });
    if (this.scroll) drawText(ctx, '▲', 160, 25); if (this.scroll + 14 < this.list.length) drawText(ctx, '▼', 160, 176);
    // the machine: glass window with the slots, then the odds
    const sx = this.phase === 'work' ? [0, 1, 0, -1][this.t % 4] : 0;
    outlineRect(ctx, 182 + sx, 20, 134, 100, m); R(ctx, hi, 183 + sx, 21, 132, 2); outlineRect(ctx, 188 + sx, 28, 122, 66, '#182838');
    for (let i = 0; i < T.cost; i++) {
      const three = T.cost === 3, x = sx + (three ? 201 + i * 34 : 194 + (i % 5) * 23), y = three ? 45 : 32 + Math.floor(i / 5) * 30, n = this.inside[i];
      const gone = this.phase === 'work' && this.t > 8 + i * (three ? 14 : 5);
      if (n && !gone) { const [lt] = CARD_COL[cardKeyColor(DATA.cards[n])]; outlineRect(ctx, x, y, 20, 27, lt); ctx.drawImage(ArtStore.thumbOf(fakeCard(n)), 3, 4, 18, 16, x + 1, y + 1, 18, 16); outlineRect(ctx, x + 7, y + 20, 5, 5, GEM[gemOf(n)]); }
      else { R(ctx, '#384858', x, y, 20, 27); R(ctx, '#182838', x + 1, y + 1, 18, 25); }
    }
    const msg = this.phase === 'work' ? 'TRADING...' : N === T.cost ? 'START: TRADE!' : `${N}/${T.cost} CARDS IN`; if (this.phase === 'work' || N < T.cost || blinkOn()) centerMini(msg, 249 + sx, 103, '#fffbf0');
    box(ctx, 182, 124, 134, 62); drawMini(ctx, 'ODDS', 190, 131, PAL.frame);
    [['C', 'COMMON'], ['U', 'UNCOMMON'], ['R', 'RARE']].forEach(([r, s], i) => { outlineRect(ctx, 190, 141 + i * 10, 5, 5, GEM[r]); drawMini(ctx, s, 199, 141 + i * 10, PAL.ink); const p = T.odds[r] + '%'; drawMini(ctx, p, 308 - miniWidth(p), 141 + i * 10, PAL.ink); });
    drawMini(ctx, 'WHAT YOU PUT IN DOESN\'T MATTER', 188, 174, PAL.mid);
    footer('A: PUT IN   B: TAKE OUT / LEAVE   SELECT: AUTO-PICK   START: TRADE');
  }
  drawPrize(m, hi) {
    const n = this.prize.name, d = DATA.cards[n], c = fakeCard(n), k = SAVE.coll[n], w = 180, x = 70, pop = Math.min(1, this.t / 10), y0 = 22 + Math.round((1 - pop) * 24);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 16, 320, 184); ctx.clip();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + this.t / 60; ctx.fillStyle = i & 1 ? hi : m; ctx.beginPath(); ctx.moveTo(160, 96); ctx.arc(160, 96, 200, a, a + 0.2); ctx.fill(); }
    ctx.restore();
    box(ctx, x, y0, w, 160); drawText(ctx, fit(n, w - 20), x + 10, y0 + 7); drawArtPanel(c, x + 9, y0 + 17);
    outlineRect(ctx, x + 10, y0 + 141, 5, 5, GEM[gemOf(n, this.set)]); drawMini(ctx, GEM_NAME[gemOf(n, this.set)], x + 19, y0 + 141, PAL.ink);
    const s = this.prize.isNew ? 'NEW CARD!' : `YOU HAVE ${k}`; drawMini(ctx, s, x + w - 10 - miniWidth(s), y0 + 141, this.prize.isNew ? PAL.green : PAL.mid);
    footer('A: DONE   SELECT: READ THE CARD');
  }
}

// ---------- the machines in the rooms ----------
// squat cabinet with a card slot, a price sign and a lever; the red one stays dark until its floor is cleared
function propTrader(x, px, py, color, on, t) {
  const [m, hi, lo] = on ? TRADER_COL[color] : ['#6a5a5a', '#857474', '#443a3a'];
  outlineRect(x, px + 1, py - 8, 15, 40, m); R(x, hi, px + 2, py - 7, 1, 38); R(x, lo, px + 14, py - 7, 1, 38);
  R(x, INK, px + 2, py - 6, 12, 7); R(x, on ? '#f8f0a0' : '#504848', px + 3, py - 5, 10, 5); const s = String(TRADERS[color].cost); drawMini(x, s, px + 8 - (miniWidth(s) >> 1), py - 5, on ? lo : '#2a2424');
  outlineRect(x, px + 3, py + 4, 9, 11, on ? '#182838' : '#282020'); // window with a card inside
  if (on) { const b = (t >> 4) & 1; outlineRect(x, px + 5, py + 6 + b, 5, 7, '#fffbf0'); R(x, m, px + 6, py + 7 + b, 3, 2); }
  R(x, INK, px + 13, py + 5, 1, 7); R(x, on ? '#f8d040' : '#585050', px + 12, py + 4, 3, 3); // lever
  R(x, INK, px + 3, py + 19, 9, 2); R(x, on && ((t >> 3) & 3) === 0 ? '#f8f8a0' : '#585058', px + 3, py + 22, 2, 1); // slot and lamp
  R(x, INK, px + 4, py + 25, 8, 4); R(x, '#383038', px + 5, py + 26, 6, 2);
}
FLOORS.push(
  { id: 'fdn', name: 'FOUNDATIONS', npcs: () => NPCS, room: 'room1' }, { id: 'tsp', name: 'TIME SPIRAL', npcs: () => NPCS2, room: 'tsp_library' }, { id: 'plc', name: 'PLANAR CHAOS', npcs: () => NPCS3, room: 'plc_library' },
  { id: 'usg', name: 'URZA\'S SAGA', npcs: () => NPCS4, room: 'usg_library' }, { id: 'ulg', name: 'URZA\'S LEGACY', npcs: () => NPCS8, room: 'ulg_library' }, { id: 'uds', name: 'URZA\'S DESTINY', npcs: () => NPCS9, room: 'uds_library' },
  { id: 'mir', name: 'MIRAGE', npcs: () => NPCS5, room: 'mir_library' }, { id: 'vis', name: 'VISIONS', npcs: () => NPCS6, room: 'vis_library' }, { id: 'wth', name: 'WEATHERLIGHT', npcs: () => NPCS7, room: 'wth_library' },
);
for (const s in SET_FLOOR) FLOORS.push({ id: s, name: BLOCK_SETS[s].name, npcs: () => SET_FLOOR[s].npcs, room: s + '_library' });
// both machines stand against the right wall, above the vending machine: red at rows 3-4, blue at rows 6-7
for (const f of FLOORS) {
  const room = ROOMS[f.room], put = (y, ch) => { const r = room.map[y]; if (r[19] !== '.') throw new Error(`no space for the trader in ${f.room}`); room.map[y] = r.slice(0, 19) + ch; };
  put(3, '='); put(4, '='); put(6, '+'); put(7, '+');
  const anim = room.anim;
  room.anim = (g, t) => { if (anim) anim(g, t); propTrader(g, 304, 48, 'red', floorCleared(f.id), t); propTrader(g, 304, 96, 'blue', true, t); };
  room.interact = Object.assign(room.interact || {}, {
    '+': () => new TraderView('blue', f.id),
    '=': () => floorCleared(f.id) ? new TraderView('red', f.id) : ['The RED card trader takes 10 spare cards and gives back a better one. Its lights are off.', `It switches on when you beat every duelist of ${f.name}: ${f.npcs().filter(n => !SAVE.beaten[n.deck]).map(n => n.name).join(', ')} to go.`],
  });
}
setupTowers();
