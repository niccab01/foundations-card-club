// ===================== Scenes (320x200, full screen): title, club rooms, duel =====================
'use strict';
const canvas = document.getElementById('lcd');
let SW = 320, SH = 200; // logical screen size: 320x200 in the rooms, 576x300 in duels (Duel.res), 480x300 in the binders
function setRes(w, h) {
  if (SW === w && SH === h) return;
  SW = w; SH = h; canvas.width = w; canvas.height = h; ctx.imageSmoothingEnabled = false;
  if (window.fitScreen) window.fitScreen();
}
const screenCtx = canvas.getContext('2d');
let ctx = screenCtx;
ctx.imageSmoothingEnabled = false;
// full-screen overlay views (menus, card details) draw straight onto the screen
function withInner(fn) { fn(); }
// framed card illustration at the card-detail size (ART_W x ART_H), used by every preview
function drawArtPanel(card, x, y) { ctx.fillStyle = INK; ctx.fillRect(x, y, ART_W + 2, ART_H + 2); ctx.drawImage(ArtStore.bigOf(card), x + 1, y + 1); }
let frame = 0;

// ---------------- input ----------------
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyZ: 'a', Space: 'a', KeyJ: 'a', KeyX: 'b', Backspace: 'b', KeyK: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select', KeyC: 'select', KeyQ: 'l', KeyW: 'r' }; // L and R shoulder buttons, GBA style
const Input = {
  down: {}, pressed: {}, held: {},
  init() {
    const press = (k) => { Sound.ensure(); if (!this.down[k]) { this.pressed[k] = true; this.held[k] = 0; } this.down[k] = true; };
    addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); press(k); });
    addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); this.down[k] = false; });
    document.querySelectorAll('[data-btn]').forEach(b => {
      const k = b.dataset.btn;
      b.addEventListener('pointerdown', e => { e.preventDefault(); press(k); });
      const off = (e) => { e.preventDefault(); this.down[k] = false; };
      b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off);
    });
  },
  p(k) {
    if (this.pressed[k]) return true;
    if (['up', 'down', 'left', 'right'].includes(k) && this.down[k] && this.held[k] > 16 && this.held[k] % 4 === 0) return true;
    return false;
  },
  endFrame() { for (const k in this.down) if (this.down[k]) this.held[k] = (this.held[k] || 0) + 1; this.pressed = {}; },
};
// navigation helpers with sound
function navUD(sel, n) {
  if (!n) return sel;
  if (Input.p('up')) { Sound.sfx('move'); return (sel + n - 1) % n; }
  if (Input.p('down')) { Sound.sfx('move'); return (sel + 1) % n; }
  // L / R: page up / down through long lists (no wrap-around)
  if (Input.p('l') && sel > 0) { Sound.sfx('move'); return Math.max(0, sel - 6); }
  if (Input.p('r') && sel < n - 1) { Sound.sfx('move'); return Math.min(n - 1, sel + 6); }
  return sel;
}
function pA() { if (Input.p('a')) { Sound.sfx('select'); return true; } return false; }
function pB() { if (Input.p('b')) { Sound.sfx('back'); return true; } return false; }

let DATA = null;
let scene = null;
function setScene(s) { scene = s; const r = s.res || [320, 200]; setRes(r[0], r[1]); if (s.enter) s.enter(); }
const DECK_INFO = {
  white: { col: 'W', cols: ['W'], name: 'WHITE', theme: 'Angels, soldiers & lifegain', kind: 'starter deck', set: 'FOUNDATIONS' },
  blue: { col: 'U', cols: ['U'], name: 'BLUE', theme: 'Flyers, card draw & tricks', kind: 'starter deck', set: 'FOUNDATIONS' },
  black: { col: 'B', cols: ['B'], name: 'BLACK', theme: 'Vampires, drain & removal', kind: 'starter deck', set: 'FOUNDATIONS' },
  red: { col: 'R', cols: ['R'], name: 'RED', theme: 'Dragons & burn spells', kind: 'starter deck', set: 'FOUNDATIONS' },
  green: { col: 'G', cols: ['G'], name: 'GREEN', theme: 'Big creatures & fights', kind: 'starter deck', set: 'FOUNDATIONS' },
  fungus: { col: 'G', cols: ['G', 'B'], name: 'FUN WITH FUNGUS', theme: 'Thallids, spores & Saprolings', kind: 'theme deck', set: 'TIME SPIRAL' },
  crusaders: { col: 'W', cols: ['W'], name: "HOPE'S CRUSADERS", theme: 'Flanking knights & white weenies', kind: 'theme deck', set: 'TIME SPIRAL' },
  fracture: { col: 'U', cols: ['U', 'R'], name: 'REALITY FRACTURE', theme: 'Suspend & storm', kind: 'theme deck', set: 'TIME SPIRAL' },
  slivers: { col: 'G', cols: ['W', 'R', 'G'], name: 'SLIVER EVOLUTION', theme: 'Slivers sharing abilities', kind: 'theme deck', set: 'TIME SPIRAL' },
};
const DECK_ORDER = ['white', 'blue', 'black', 'red', 'green'];
const DECK_ORDER2 = ['fungus', 'crusaders', 'fracture', 'slivers'];
const NPCS = [
  { deck: 'white', name: 'CELESTE', pal: ['#f8d0a8', '#e8c040', '#302820'], hi: 'The light of the angels guides my deck!' },
  { deck: 'blue', name: 'MARIN', pal: ['#f8d0a8', '#4880e0', '#182038'], hi: 'Every spell you cast... I might just counter.' },
  { deck: 'black', name: 'NOX', pal: ['#e8c8b8', '#8858b0', '#201828'], hi: 'My vampires thirst for your life total.' },
  { deck: 'red', name: 'BLAZE', pal: ['#f8d0a8', '#e85830', '#301810'], hi: 'Dragons! Fire! Burn it all!' },
  { deck: 'green', name: 'FERN', pal: ['#f8d0a8', '#48a848', '#182818'], hi: 'Nature grows big. Bigger than you.' },
];
const NPCS2 = [
  { deck: 'fungus', name: 'SPORA', pal: ['#e8d0b0', '#709038', '#281830'], hi: 'Spores in the air... can you smell them? My Thallids can.' },
  { deck: 'crusaders', name: 'SIR ROLAND', pal: ['#f8d0a8', '#d8d8e8', '#383050'], hi: 'For Benalia! My knights ride on the flanks.' },
  { deck: 'fracture', name: 'CHRONO', pal: ['#f0c8a0', '#5868d8', '#301818'], hi: 'Time is just a counter. Watch me remove it.' },
  { deck: 'slivers', name: 'VESPA', pal: ['#f8d0a8', '#d89030', '#302010'], hi: 'One Sliver is weak. A hive of them is unstoppable.' },
];
const SAVE = {
  portrait: null, portraits: [],
  deck: null, beaten: {}, coll: {}, gotPrecon: {}, custom: [], nextDeck: 1, packs: { fdn: 0, tsp: 0, plc: 0, usg: 0, mir: 0, vis: 0, wth: 0, ulg: 0, uds: 0 }, tokens: 0, lossTokens: 0, floorPaid: {}, ownWins: {}, trades: 0, medals: {}, awards: [], oldPass: false, testDock: false, opened: 0, tower: null, homeDeck: null, towerDeck: {}, opts: { msgSpeed: 1, oppStops: true, music: true, sfx: true, popups: true, popMode: 2, drawPopups: true },
  load() { try { const d = JSON.parse(Platform.loadSave() || '{}'); this.deck = d.deck || null; this.beaten = d.beaten || {}; Object.assign(this.opts, d.opts || {});
    this.coll = d.coll || {}; this.gotPrecon = d.gotPrecon || {}; this.custom = d.custom || []; this.nextDeck = d.nextDeck || 1; Object.assign(this.packs, d.packs || {}); this.tokens = d.tokens || 0; this.lossTokens = d.lossTokens || 0; this.floorPaid = d.floorPaid || {}; this.ownWins = d.ownWins || {}; this.trades = d.trades || 0; this.medals = d.medals || {}; this.awards = d.awards || [];
    // saves from before the medals: whoever already played in the Time Spiral tower keeps the right to sail there
    this.oldPass = d.oldPass !== undefined ? !!d.oldPass : !!(d.towerDeck && d.towerDeck.tsp !== undefined) || NPCS2.concat(NPCS3).some(n => this.beaten[n.deck]); this.testDock = !!d.testDock; this.opened = d.opened || 0; this.tower = d.tower || null; this.homeDeck = d.homeDeck || null; this.towerDeck = d.towerDeck || {}; this.loc = d.loc || null; this.portrait = d.portrait || null; this.portraits = d.portraits || []; } catch (e) { } },
  // start over: everything except the options goes back to a brand-new save
  reset() { const opts = this.opts; Object.assign(this, { portrait: null, portraits: [], deck: null, beaten: {}, coll: {}, gotPrecon: {}, custom: [], nextDeck: 1, packs: { fdn: 0, tsp: 0, plc: 0, usg: 0, mir: 0, vis: 0, wth: 0, ulg: 0, uds: 0 }, tokens: 0, lossTokens: 0, floorPaid: {}, ownWins: {}, trades: 0, medals: {}, awards: [], oldPass: false, testDock: false, opened: 0, tower: null, homeDeck: null, towerDeck: {}, loc: null }); this.opts = opts; this.save(); },
  save() { try { Platform.writeSave(JSON.stringify({ deck: this.deck, beaten: this.beaten, opts: this.opts, coll: this.coll, gotPrecon: this.gotPrecon, custom: this.custom, nextDeck: this.nextDeck, packs: this.packs, tokens: this.tokens, lossTokens: this.lossTokens, floorPaid: this.floorPaid, ownWins: this.ownWins, trades: this.trades, medals: this.medals, awards: this.awards, oldPass: this.oldPass, testDock: this.testDock, opened: this.opened, tower: this.tower, homeDeck: this.homeDeck, towerDeck: this.towerDeck, loc: this.loc, portrait: this.portrait, portraits: this.portraits })); } catch (e) { } },
};
const MSG_FRAMES = [70, 40, 18];

// ---------------- common helpers ----------------
function textLines(lines, x, y, color, lh = 8) { lines.forEach((l, i) => drawRich(ctx, l, x, y + i * lh, color)); }
function blinkOn() { return ((frame >> 3) & 1) === 0; }
function fit(s, w) { while (s.length && richWidth(s) > w) s = s.slice(0, -1); return s; }
function cmcOfName(n) { const k = DATA.cards[n].cost; if (!k) return -1; return (k.g || 0) + ['W', 'U', 'B', 'R', 'G'].reduce((s, c) => s + (k[c] || 0), 0); }
function fakeCard(name) { return { name, def: DATA.cards[name], im: IMPL[name] || {}, zone: 'library', counters: 0, mods: [], flags: {}, damage: 0 }; }
function cardKeyColor(def) {
  const cols = def.cost ? ['W', 'U', 'B', 'R', 'G'].filter(k => def.cost[k]) : [];
  return def.types.includes('Land') ? 'L' : (cols.length === 1 ? cols[0] : (cols.length ? 'W' : 'C'));
}
const BACK_SMALL = (() => { let c = null; return () => c || (c = cardBack(12, 16)); })();

// ---------------- dialog (room) ----------------
class Dialog {
  constructor(pages, opts = {}) {
    this.speakers = pages.map(p => { const m = /^([A-Z][A-Z' .]{1,14}): /.exec(p); return m ? m[1] : null; });
    pages = pages.map((p, i) => this.speakers[i] ? p.slice(this.speakers[i].length + 2) : p);
    this.pages = pages.map(p => wrapRich(p, 302)); this.page = 0; this.line = 0; this.choice = opts.choice || null; this.sel = 0; this.done = false; this.onDone = opts.onDone; this.onPick = opts.onPick; }
  update() {
    const lines = this.pages[this.page];
    const atEnd = this.line + 3 >= lines.length;
    const last = this.page === this.pages.length - 1 && atEnd;
    if (last && this.choice) {
      this.sel = navUD(this.sel, this.choice.length);
      if (pA()) { this.done = true; this.onPick && this.onPick(this.sel); }
      else if (pB()) { this.done = true; this.onPick && this.onPick(this.choice.length - 1); }
      return;
    }
    if (Input.p('a') || Input.p('b')) {
      Sound.sfx('text');
      if (!atEnd) this.line += 3;
      else if (this.page < this.pages.length - 1) { this.page++; this.line = 0; }
      else { this.done = true; this.onDone && this.onDone(); }
    }
  }
  draw() {
    const sp = this.speakers[this.page];
    const pid = sp === 'YOU' ? 'player' : sp;
    if (pid && PortraitPNG.get(pid, 'normal', 96)) drawPortrait(ctx, pid, 'normal', 10, 44, 2);
    box(ctx, 0, 152, 320, 48);
    if (sp) { const w = richWidth(sp) + 16; box(ctx, 8, 144, w, 14); ctx.fillStyle = PAL.paper; ctx.fillRect(11, 155, w - 6, 3); drawText(ctx, sp, 16, 147, PAL.frame); }
    this.pages[this.page].slice(this.line, this.line + 3).forEach((l, i) => drawRich(ctx, l, 9, 159 + i * 12));
    const atEnd = this.line + 3 >= this.pages[this.page].length;
    const last = this.page === this.pages.length - 1 && atEnd;
    if (last && this.choice) {
      const w = 60, h = this.choice.length * 10 + 8; box(ctx, 320 - w, 152 - h, w, h);
      this.choice.forEach((c, i) => { drawText(ctx, c, 320 - w + 15, 152 - h + 5 + i * 10); if (i === this.sel) drawText(ctx, '▶', 320 - w + 6, 152 - h + 5 + i * 10); });
    } else if (blinkOn()) drawText(ctx, '▼', 306, 190);
  }
}

// ---------------- options ----------------
class OptionsView {
  constructor(onClose) {
    this.onClose = onClose; this.sel = 0; this.full = true;
    this.items = [
      { label: 'MESSAGE SPEED', vals: ['SLOW', 'NORMAL', 'FAST'], get: () => SAVE.opts.msgSpeed, set: (v) => SAVE.opts.msgSpeed = v },
      { label: "STOP ON OPP. TURN", vals: ['OFF', 'ON'], get: () => SAVE.opts.oppStops ? 1 : 0, set: (v) => SAVE.opts.oppStops = !!v, help: 'OFF: only stop to respond to spells' },
      { label: 'OPP. CARD POP-UPS', vals: ['OFF', 'TIMED', 'HOLD'], get: () => SAVE.opts.popMode, set: (v) => { SAVE.opts.popMode = v; SAVE.opts.popups = v > 0; }, help: 'HOLD: each card the opponent plays waits until you press A' },
      { label: '"YOU DREW" WINDOW', vals: ['OFF', 'ON'], get: () => SAVE.opts.drawPopups ? 1 : 0, set: (v) => SAVE.opts.drawPopups = !!v, help: 'Shows each card you draw after the opening hand' },
      { label: 'SPELL EFFECTS', vals: ['OFF', 'ON'], get: () => SAVE.opts.spellFx === false ? 0 : 1, set: (v) => SAVE.opts.spellFx = !!v, help: 'Fire, growth and counterspell animations' },
      { label: 'SCREEN SCALE', vals: ['SHARP', 'FILL'], get: () => SAVE.opts.scale || 0, set: (v) => { SAVE.opts.scale = v; if (window.fitScreen) fitScreen(); }, help: 'SHARP: crisp pixels. FILL: uses the whole window, pixels may be uneven' },
      { label: 'MUSIC', vals: ['OFF', 'ON'], get: () => SAVE.opts.music ? 1 : 0, set: (v) => { SAVE.opts.music = !!v; Sound.setMusic(!!v); } },
      { label: 'SOUND EFFECTS', vals: ['OFF', 'ON'], get: () => SAVE.opts.sfx ? 1 : 0, set: (v) => { SAVE.opts.sfx = !!v; Sound.sfxOn = !!v; } },
    ];
    this.done = false;
  }
  update() {
    this.sel = navUD(this.sel, this.items.length);
    const it = this.items[this.sel];
    if (Input.p('left') || Input.p('right') || Input.p('a')) {
      const d = Input.p('left') ? -1 : 1; Sound.sfx('move');
      it.set((it.get() + d + it.vals.length) % it.vals.length); SAVE.save();
    }
    if (pB() || Input.p('start')) { this.done = true; this.onClose && this.onClose(); }
  }
  draw() {
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'OPTIONS', 12, 10, PAL.frame);
    this.items.forEach((it, i) => {
      const y = 28 + i * 15;
      drawText(ctx, it.label, 24, y);
      const v = it.vals[it.get()];
      drawText(ctx, '<' + v + '>', 306 - richWidth('<' + v + '>'), y, i === this.sel ? PAL.red : PAL.ink);
      if (i === this.sel) drawText(ctx, '▶', 12, y);
    });
    const h = this.items[this.sel].help;
    if (h) drawMini(ctx, h, 14, 160, PAL.mid);
    drawMini(ctx, '<>: CHANGE   B: BACK', 14, 188, PAL.mid);
  }
}

// ---------------- ART PREP (first launch: download + bake card art) ----------------
const ArtPrep = {
  enter() { this.t = 0; this.start = ArtStore.loaded; ArtStore.prepareAll(); },
  update() {
    this.t++;
    const done = !ArtStore.busy && !ArtStore.queue.length;
    if (done || Input.p('b') || Input.p('start')) { setScene(Title); }
  },
  draw() {
    ctx.fillStyle = '#183058'; ctx.fillRect(0, 0, W, H);
    box(ctx, 40, 52, 240, 96);
    drawText(ctx, 'PREPARING CARD ART', 160 - richWidth('PREPARING CARD ART') / 2, 62, PAL.frame);
    const tot = ArtStore.total, got = ArtStore.loaded;
    drawText(ctx, `${got} / ${tot}`, 160 - richWidth(`${got} / ${tot}`) / 2, 78);
    ctx.fillStyle = PAL.ink; ctx.fillRect(58, 90, 204, 10); ctx.fillStyle = '#f8f0e0'; ctx.fillRect(59, 91, 202, 8);
    ctx.fillStyle = '#48a848'; ctx.fillRect(59, 91, Math.round(202 * got / Math.max(1, tot)), 8);
    const cur = ArtStore.offline ? 'NO CONNECTION: PLACEHOLDERS FOR NOW' : fitMini((ArtStore.current || '').toUpperCase(), 200);
    drawMini(ctx, cur, 160 - miniWidth(cur) / 2, 106, ArtStore.offline ? PAL.red : PAL.mid);
    drawMini(ctx, 'ONCE PER CARD: DOWNLOADS AND PIXELIZES', 160 - miniWidth('ONCE PER CARD: DOWNLOADS AND PIXELIZES') / 2, 120, PAL.mid);
    drawMini(ctx, 'B: SKIP (ART KEEPS LOADING AS YOU PLAY)', 160 - miniWidth('B: SKIP (ART KEEPS LOADING AS YOU PLAY)') / 2, 132, PAL.mid);
  },
};

// ---------------- TITLE ----------------
const Title = {
  enter() { this.t = 0; Sound.music('title'); this.opts = null; this.menu = null; },
  hasSave() { return !!(SAVE.loc || SAVE.deck || Object.keys(SAVE.beaten).length || SAVE.opened); },
  update() {
    this.t++;
    if (this.opts) { this.opts.update(); if (this.opts.done) this.opts = null; return; }
    if (this.menu) { this.menu.update(); if (this.menu.done) this.menu = null; return; }
    if (Input.p('select')) { this.opts = new OptionsView(); return; }
    if (Input.p('start') || Input.p('a')) {
      Sound.sfx('select');
      const items = this.hasSave() ? ['CONTINUE', 'NEW GAME', 'OPTIONS'] : ['NEW GAME', 'OPTIONS'];
      this.menu = new MiniMenu('FOUNDATIONS CARD CLUB', [], items, (i, m) => {
        const it = items[i];
        if (it === 'CONTINUE') { Sound.sfx('start'); m.done = true; resumeGame(); }
        else if (it === 'OPTIONS') { m.done = true; this.opts = new OptionsView(); }
        else if (!this.hasSave()) { Sound.sfx('start'); m.done = true; this.newGame(); }
        else this.menu = new MiniMenu('START A NEW GAME?', ['This erases your decks, cards, packs,', 'tokens, wins and portraits.', 'Your options are kept.'], ['NO, GO BACK', 'YES, ERASE AND START OVER'], (j, m2) => { m2.done = true; if (j === 1) { Sound.sfx('start'); this.newGame(); } }, { w: 240 });
      }, { w: 140 });
    }
  },
  newGame() { SAVE.reset(); Room.visited = {}; Room.bgs = {}; Room.cfg = ROOM1; Room.px = 10; Room.py = 10; Room.dir = 'up'; if (typeof World !== 'undefined') World.node = 'fdn'; this.menu = null; setScene(Room); },
  draw() {
    if (this.opts) return this.opts.draw();
    ctx.fillStyle = '#183058'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = (i * 37 + (this.t >> 2) * (i % 3 + 1)) % 320, y = (i * 53) % 200; ctx.fillStyle = i % 4 ? '#5878b8' : '#f8f0b0'; ctx.fillRect(x, y, 1, 1); }
    ['W', 'U', 'B', 'R', 'G'].forEach((c, i) => {
      const a = this.t / 40 + i * Math.PI * 2 / 5, x = 160 + Math.cos(a) * 56 - 3, y = 46 + Math.sin(a) * 20 - 3;
      drawManaBig(ctx, c, Math.round(x) - 3, Math.round(y) - 3);
    });
    const bw = 196, bx = 160 - bw / 2; box(ctx, bx, 76, bw, 46);
    const tw = richWidth('FOUNDATIONS') * 2, tx = (160 - tw / 2) / 2;
    ctx.save(); ctx.scale(2, 2); drawText(ctx, 'FOUNDATIONS', tx + 0.5, 41.5, '#681810'); drawText(ctx, 'FOUNDATIONS', tx, 41, PAL.frame); ctx.restore();
    drawText(ctx, 'CARD CLUB', 160 - richWidth('CARD CLUB') / 2, 100, PAL.ink);
    drawMini(ctx, 'A GBC-STYLE FAN GAME', 160 - miniWidth('A GBC-STYLE FAN GAME') / 2, 111, PAL.mid);
    if (!this.menu && (this.t >> 5) & 1) drawText(ctx, 'PRESS START', 160 - richWidth('PRESS START') / 2, 132, '#f8f0b0');
    // the club members parade along the bottom
    const ids = ['player', ...(typeof ALL_NPCS === 'function' ? ALL_NPCS() : NPCS.concat(NPCS2)).map(n => n.name)];
    ctx.fillStyle = '#284878'; ctx.fillRect(0, 168, 320, 32); ctx.fillStyle = '#3a5a90'; ctx.fillRect(0, 168, 320, 1);
    ids.forEach((id, i) => { const x = Math.round(((this.t * 0.5 + i * 36) % 366) - 30); drawChar(ctx, id, 'right', ((this.t >> 3) + i) % 2 === 0, 0, x, 152); });
    const st = !Platform.native ? 'TEST BUILD: NO CARD ART' : ArtStore.offline ? 'CARD ART: OFFLINE (PLACEHOLDERS)' : `CARD ART ${ArtStore.loaded}/${ArtStore.total}${ArtStore.failed ? ' (' + ArtStore.failed + ' FAILED)' : ''}`;
    drawMini(ctx, st, 160 - miniWidth(st) / 2, 178, '#c8d8f8');
    drawMini(ctx, 'Z=A  X=B  Q=L  W=R  ENTER=START  SHIFT=SELECT', 160 - miniWidth('Z=A  X=B  Q=L  W=R  ENTER=START  SHIFT=SELECT') / 2, 189, '#a8c0e8');
    if (this.menu) this.menu.draw();
  },
};

// ---------------- ROOMS (20x12 cells of 16px; an 8px status bar below) ----------------
const ROOM1 = {
  id: 'room1', name: 'FOUNDATIONS SPIRE', music: 'room',
  map: ['####################', 'PBB....SSSSS....CC.P', '....................', '...NN....NN....NN...', '...TT....TT....TT...', '....................', '....................', '......NN....NN......', '......TT....TT......', '...................V', 'OO.QQ..............V', '.........EE.........'],
  tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 9 }, { npc: 2, row: 4, x: 15 }, { npc: 3, row: 8, x: 6 }, { npc: 4, row: 8, x: 12 }],
  npcs: () => NPCS, decks: DECK_ORDER, shelfX: 7, set: 'fdn', trophy: true,
  doors: [{ cell: [9, 11], to: 'world', node: 'fdn' }, { cell: [10, 11], to: 'world', node: 'fdn' }],
  drawBg: () => drawRoom1Bg(),
  interact: { Q: () => new DeckMenu() },
  welcome: () => ['Welcome to the FOUNDATIONS SPIRE, heart of the Foundations Citadel!', SAVE.deck ? `You are carrying the ${DECK_INFO[SAVE.deck].name} deck. Talk to a duelist at a table to play, or buy boosters with club tokens at the vending machine. The exit at the bottom leads out to Citadel Isle; the door in the back wall leads to the skyship dock once you beat all five duelists here. Press START for DECKS to build your own.` : 'Grab a starter deck from the shelf at the back of the room, then challenge a duelist at one of the tables. Press START for the menu.'],
  look: { P: 'A healthy potted plant. It looks well watered.', B: 'A shelf full of strategy books. "The Fundamentals of Combat", "So You Drew Seven Lands"...', O: 'A comfy sofa. Not now, there are duels to play!' },
};
const ROOMS = { room1: ROOM1 };
// pick up where the save left off: a room position or a node on the world map
function resumeGame() {
  const L2 = SAVE.loc;
  const OLD_NODES = { s1: 'usg', s2: 'fdn', s3: 'fdn' }; // world-map nodes of saves made before the skyship
  if (L2 && L2.world && OLD_NODES[L2.world]) L2.world = OLD_NODES[L2.world];
  if (L2 && L2.world && typeof World !== 'undefined' && WORLD_NODES[L2.world]) { World.node = L2.world; setScene(World); return; }
  if (L2 && L2.room && ROOMS[L2.room]) { Room.cfg = ROOMS[L2.room]; Room.px = L2.px; Room.py = L2.py; Room.dir = L2.dir || 'down'; Room.visited[L2.room] = true; }
  else { Room.cfg = ROOM1; Room.px = 10; Room.py = 10; Room.dir = 'up'; }
  setScene(Room);
}
const Room = {
  cfg: ROOM1, bgs: {}, px: 10, py: 10, dir: 'up', moving: 0, mdx: 0, mdy: 0, step: 0, dialog: null, menu: null, visited: {}, fade: 0, banner: null,
  get map() { return this.cfg.map; },
  enter() {
    Greeter.reset(); this.greeted = false;
    syncTower(this.cfg.tower);
    // a save from before the tower rules can wake up deep inside a tower without a block deck: back to its entrance
    if (this.cfg.tower && SAVE.towerDeck[this.cfg.tower] === undefined && this.cfg.id !== TOWERS[this.cfg.tower].entrance && towerDecks(this.cfg.tower).length) { this.cfg = ROOMS[TOWERS[this.cfg.tower].entrance]; this.px = 9; this.py = 10; this.dir = 'up'; }
    const id = this.cfg.id;
    if (!this.bgs[id]) this.bgs[id] = roomBg(id);
    Sound.music(this.cfg.music);
    this.dialog = null; this.menu = null;
    this.saveLoc();
    const paid = payFloors().concat(towerAvatars()); // floor-clear tokens (once per floor; also for floors cleared before the rule existed)
    if (this.returnMsg || paid.length) { const m = (this.returnMsg || []).concat(paid); this.returnMsg = null; this.dialog = new Dialog(m); }
    else {
      if (this.cfg.name && this.showBanner) this.banner = { text: this.cfg.name, t: 0 };
      this.showBanner = false;
      if (!this.visited[id] && this.cfg.welcome) { this.visited[id] = true; this.dialog = new Dialog(this.cfg.welcome()); }
    }
  },
  saveLoc() { SAVE.loc = { room: this.cfg.id, px: this.px, py: this.py, dir: this.dir }; SAVE.save(); },
  // arrive in a room (from a door, or from the world map)
  goto(roomId, px, py, dir) { this.cfg = ROOMS[roomId]; this.px = px; this.py = py; this.dir = dir; this.mdx = this.mdy = 0; this.moving = 0; this.fade = 16; this.showBanner = true; Sound.sfx('door'); if (scene !== Room) setScene(Room); else this.enter(); },
  people() { return this.cfg.people || []; },
  personAt(cx, cy) { return this.people().find(p => p.x === cx && p.y === cy); },
  solid(cx, cy) {
    if (cx < 0 || cy < 0 || cy >= this.map.length || cx >= this.map[0].length) return true;
    if (this.personAt(cx, cy)) return true;
    const ch = this.map[cy][cx]; return ch !== '.' && ch !== 'D' && ch !== 'E';
  },
  update() {
    if (this.banner) { this.banner.t++; if (this.banner.t > 150) this.banner = null; }
    if (this.fade > 0) { this.fade--; return; }
    if (this.menu) { this.menu.update(); if (this.menu.done) this.menu = null; return; }
    if (this.dialog) { this.dialog.update(); if (this.dialog.done) this.dialog = this.dialog.next || null; return; }
    if (SAVE.awards.length) { const w = SAVE.awards.shift(); SAVE.save(); this.menu = new AwardView(w); return; } // medals and the ticket
    { const o = owedPacks(); if (o) { Sound.sfx('coin'); this.menu = new PackOpening(o.set, o.n, true); return; } } // boosters open as soon as you get them
    if (Greeter.update()) return;
    if (this.moving) {
      this.moving--;
      if (this.moving === 0) {
        this.px += this.mdx; this.py += this.mdy;
        const d = (this.cfg.doors || []).find(d => d.cell[0] === this.px && d.cell[1] === this.py);
        if (d) {
          if (d.to === 'world') { Sound.sfx('door'); World.arrive(d.node); return; }
          this.goto(d.to, d.px, d.py, d.dir); return;
        }
      }
      return;
    }
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const d in dirs) if (Input.down[d]) {
      this.dir = d;
      const [dx, dy] = dirs[d];
      const door = (this.cfg.doors || []).find(o => o.cell[0] === this.px + dx && o.cell[1] === this.py + dy);
      if (door && door.locked && door.locked()) { if (Input.pressed[d]) { Sound.sfx('bump'); this.dialog = new Dialog(door.lockedMsg()); } return; }
      if (!this.solid(this.px + dx, this.py + dy)) { this.mdx = dx; this.mdy = dy; this.moving = 10; this.step++; }
      else if (Input.pressed[d]) Sound.sfx('bump');
      return;
    }
    if (Input.p('a')) this.interact();
    if (Input.p('start')) { Sound.sfx('select'); this.menu = new PauseMenu(); }
  },
  interact() {
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = dirs[this.dir]; const fx = this.px + dx, fy = this.py + dy;
    const who = this.personAt(fx, fy);
    if (who) { Sound.sfx('text'); const r = who.talk(); if (r instanceof Dialog) this.dialog = r; else if (r) this.dialog = new Dialog(r.map(t => /^[A-Z][A-Z' .]{1,14}: /.test(t) ? t : who.name + ': ' + t)); return; }
    const cell = this.map[fy] && this.map[fy][fx];
    if (!cell) return;
    if (this.cfg.interact && this.cfg.interact[cell]) { Sound.sfx('text'); const r = this.cfg.interact[cell](fx, fy); if (r instanceof Dialog) this.dialog = r; else if (Array.isArray(r)) this.dialog = new Dialog(r); else if (r) this.menu = r; return; }
    Sound.sfx('text');
    if (cell === 'V' && this.cfg.set) { this.menu = new VendingMenu(this.cfg.set); return; }
    if (cell === 'S' && this.cfg.shelfX !== undefined) { const deck = this.cfg.decks[fx - this.cfg.shelfX]; if (deck) this.menu = new DeckViewer(deck, true); return; }
    if (cell === 'C' && this.cfg.trophy) { const n = ALL_NPCS().filter(n => SAVE.beaten[n.deck]).length; this.dialog = new Dialog([`The club trophy case. You have beaten ${n} of ${ALL_NPCS().length} duelists.`, n >= ALL_NPCS().length ? 'Your name is engraved at the top! You are the club champion!' : 'Beat every duelist in every tower to become the champion.']); return; }
    if (this.cfg.look && this.cfg.look[cell]) { const l = this.cfg.look[cell]; this.dialog = new Dialog(typeof l === 'function' ? l(fx, fy) : [l]); return; }
    if ((cell === 'T' || cell === 'N') && this.cfg.tables) {
      const t = this.cfg.tables.find(t => (fy === t.row || fy === t.row - 1) && (fx === t.x || fx === t.x + 1));
      if (t) return this.talk(this.cfg.npcs()[t.npc]);
    }
  },
  talk(npc) {
    const info = DECK_INFO[npc.deck], beaten = SAVE.beaten[npc.deck];
    const intro = `${npc.name}: ${beaten ? 'Good to see you again, champ!' : npc.hi}`;
    if (!SAVE.deck) { this.dialog = new Dialog([intro, `${npc.name}: I play the ${info.name} deck. Grab a deck first, then we can duel!`]); return; }
    const bad = SAVE.custom.some(d => d.id === SAVE.deck) ? deckIssues(deckCardsOf(SAVE.deck), SAVE.tower) : [];
    if (bad.length) { this.dialog = new Dialog([intro, `Your deck ${DECK_INFO[SAVE.deck].name} isn't ready to play: ${bad[0]}`, 'Open DECKS from the START menu to fix it, or pick another deck.']); return; }
    this.dialog = new Dialog([intro, `${npc.name}: My ${info.name} deck: ${info.theme}. Ready to duel?`], {
      choice: ['YES', 'NO'],
      onPick: (i) => { if (i === 0) { this.saveLoc(); startDuel(npc); } else this.dialog.next = new Dialog([`${npc.name}: Come back when you're ready.`]); },
    });
  },
  draw() {
    ctx.drawImage(this.bgs[this.cfg.id], 0, 0);
    // animated time rift
    for (let yy = 0; yy < this.map.length; yy++) for (let xx = 0; xx < this.map[yy].length; xx++) if (this.map[yy][xx] === 'R' && (this.map[yy][xx - 1] !== 'R') && (!this.map[yy - 1] || this.map[yy - 1][xx] !== 'R')) drawRift(xx * 16, yy * 16, 48, 32);
    if (this.cfg.anim) this.cfg.anim(ctx, frame);
    (this.cfg.tables || []).forEach(t => {
      const n = this.cfg.npcs()[t.npc], x = t.x * 16 + 8, y = (t.row - 1) * 16 + 2;
      drawChar(ctx, n.name, 'down', false, 0, x, y);
      if (SAVE.beaten[n.deck]) { const by = y - 9 + ((frame >> 4) & 1); drawText(ctx, '★', x + 5, by, '#e8b030'); }
    });
    const prog = this.moving ? (10 - this.moving) / 10 : 0;
    const x = Math.round((this.px + this.mdx * prog) * 16), y = Math.round((this.py + this.mdy * prog) * 16) - 2;
    const walking = this.moving > 0 && this.moving < 6;
    const actors = this.people().map(p => ({ y: p.y * 16 - 2, draw: () => drawChar(ctx, p.sprite || p.name, p.dir || 'down', !!p.walking, p.stepN || 0, p.x * 16 + (p.ox || 0), p.y * 16 - 2 + (p.oy || 0)) }));
    actors.push({ y, draw: () => drawChar(ctx, 'player', this.dir, walking, this.step, x, y) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    // status bar under the room
    ctx.fillStyle = '#202030'; ctx.fillRect(0, 192, 320, 8);
    const hint = (SAVE.deck ? `DECK: ${DECK_INFO[SAVE.deck].name}` : 'NO DECK'), tk = SAVE.tokens || 0;
    drawMini(ctx, hint, 3, 193, '#f8f0d8');
    const right = (tk ? `TOKENS: ${tk}   ` : '') + 'START: MENU';
    drawMini(ctx, right, 317 - miniWidth(right), 193, '#f8f0d8');
    if (this.banner && !this.dialog) {
      const t = this.banner.t, k = t < 12 ? t / 12 : t > 130 ? (150 - t) / 20 : 1, w = richWidth(this.banner.text) + 24, bx = Math.round(160 - w / 2), by = Math.round(-22 + 26 * k);
      box(ctx, bx, by, w, 18); drawText(ctx, this.banner.text, bx + 12, by + 5, PAL.frame);
    }
    if (this.dialog) this.dialog.draw();
    if (this.menu) this.menu.draw();
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade / 16})`; ctx.fillRect(0, 0, 320, 200); }
  },
};
function drawRift(x0, y0, w, h) {
  const cx = x0 + w / 2, cy = y0 + h / 2, t = frame / 20;
  ctx.fillStyle = '#201030'; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
  const cols = ['#4020a0', '#7040e0', '#a080f8', '#f0e8ff'];
  for (let i = 0; i < 90; i++) {
    const a = i * 0.35 + t * (1 + (i % 3) * 0.3), r = (i / 90);
    const px = Math.round(cx + Math.cos(a) * r * (w / 2 - 2)), py = Math.round(cy + Math.sin(a) * r * (h / 2 - 2));
    ctx.fillStyle = cols[Math.floor((1 - r) * 3.99)]; ctx.fillRect(px, py, 2, 2);
  }
}
// Player portraits: the starter deck's color is yours from the start; the other four are prizes
// for beating the Foundations duelist who plays that color.
const PORTRAIT_PRIZE = { white: 'CELESTE', blue: 'MARIN', black: 'NOX', red: 'BLAZE', green: 'FERN' };
function unlockPortrait(color, isStarter) {
  if (!PORTRAIT_COLORS.includes(color)) return null;
  if (isStarter && !SAVE.portraits.length) SAVE.portrait = color;
  if (SAVE.portraits.includes(color)) return null;
  SAVE.portraits.push(color);
  if (!SAVE.portrait) SAVE.portrait = color;
  return isStarter ? null : color;
}
// every duelist of a tower beaten: its avatar is yours (checked on entering a room, so towers cleared earlier count too)
function towerAvatars() {
  const got = TOWER_PORTRAITS.filter(p => !SAVE.portraits.includes(p.id) && towerDecks(p.tower).length && towerDecks(p.tower).every(d => SAVE.beaten[d]));
  if (!got.length) return []; for (const p of got) SAVE.portraits.push(p.id); SAVE.save();
  return got.map(p => `You cleared the ${titleCase(TOWERS[p.tower].name)}! New portrait: the ${p.name}. (START > PORTRAIT)`);
}
class PortraitPicker {
  constructor() {
    this.rows = PORTRAIT_COLORS.map(c => ({ id: c, name: `${c.toUpperCase()} WIZARD`, how: `BEAT ${PORTRAIT_PRIZE[c]} TO UNLOCK`, sym: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[c] }))
      .concat(TOWER_PORTRAITS.map(p => ({ id: p.id, name: p.name, how: `CLEAR THE ${TOWERS[p.tower].name}` })));
    this.done = false; this.sel = Math.max(0, this.rows.findIndex(r => r.id === playerPortrait())); this.scroll = 0;
  }
  update() {
    this.sel = navUD(this.sel, this.rows.length); this.scroll = Math.max(this.sel - 4, Math.min(this.scroll, this.sel));
    const c = this.rows[this.sel].id;
    if (pA() && SAVE.portraits.includes(c)) { SAVE.portrait = c; SAVE.save(); Sound.sfx('select'); }
    if (pB() || Input.p('start')) this.done = true;
  }
  draw() {
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'PORTRAIT', 12, 8, PAL.frame); { const n = `${this.sel + 1}/${this.rows.length}`; drawMini(ctx, n, 306 - miniWidth(n), 10, PAL.mid); }
    const it = this.rows[this.sel], c = it.id, open = SAVE.portraits.includes(c);
    if (open) drawPortrait(ctx, 'player_' + c, 'normal', 16, 34, 2);
    else { ctx.fillStyle = INK; ctx.fillRect(15, 33, 98, 98); drawText(ctx, '?', 61, 78, '#f8f0d8'); }
    drawText(ctx, open ? it.name : 'LOCKED', 16, 140, open ? PAL.ink : PAL.mid);
    if (!open) drawMini(ctx, it.how, 16, 152, PAL.mid);
    else if (c === playerPortrait()) drawMini(ctx, 'IN USE', 16, 152, PAL.red);
    this.rows.slice(this.scroll, this.scroll + 5).forEach((r, i) => {
      const k = r.id, y = 26 + i * 32, x = 140, has = SAVE.portraits.includes(k);
      ctx.fillStyle = INK; ctx.fillRect(x, y, 30, 30);
      if (has) { const ic = PortraitPNG.get('player_' + k, 'normal', 64); if (ic) { const [wx, wy] = PortraitPNG.window('player_' + k, 'normal'); ctx.drawImage(ic, wx + 2, wy + 2, 28, 28, x + 1, y + 1, 28, 28); } }
      else drawText(ctx, '?', x + 12, y + 11, '#f8f0d8');
      if (r.sym) drawManaSym(ctx, r.sym, x + 38, y + 11);
      drawText(ctx, has ? `${r.name}${k === playerPortrait() ? '  ★' : ''}` : '???', x + 50, y + 10, has ? PAL.ink : PAL.mid);
      if (r === it) drawText(ctx, '▶', x - 10, y + 10);
    });
    if (this.scroll > 0) drawText(ctx, '▲', 304, 28, PAL.mid); if (this.scroll + 5 < this.rows.length) drawText(ctx, '▼', 304, 172, PAL.mid);
    drawMini(ctx, 'A: USE   B: BACK', 14, 188, PAL.mid);
  }
}
class PauseMenu {
  constructor() { this.sel = 0; this.done = false; this.sub = null; this.items = ['DECKS', 'BINDERS', 'MEDALS', 'CARD LIST', 'PORTRAIT', 'OPTIONS', 'CLOSE']; }
  update() {
    if (this.sub) { this.sub.update(); if (this.sub.done) this.sub = null; return; }
    this.sel = navUD(this.sel, this.items.length);
    if (pB() || Input.p('start')) { this.done = true; return; }
    if (pA()) {
      const it = this.items[this.sel];
      if (it === 'DECKS') this.sub = new DeckMenu();
      else if (it === 'BINDERS') this.sub = new BinderShelf();
      else if (it === 'MEDALS') this.sub = new MedalCase();
      else if (it === 'CARD LIST') this.sub = new CollectionView();
      else if (it === 'OPTIONS') this.sub = new OptionsView();
      else if (it === 'PORTRAIT') this.sub = new PortraitPicker();
      else this.done = true;
    }
  }
  draw() {
    if (this.sub) return this.sub.draw();
    const w = 92, h = this.items.length * 12 + 10; box(ctx, 320 - w, 0, w, h);
    this.items.forEach((s, i) => { drawText(ctx, s, 320 - w + 16, 6 + i * 12); if (i === this.sel) drawText(ctx, '▶', 320 - w + 7, 6 + i * 12); });
  }
}
class DeckViewer {
  constructor(deck, canTake) {
    this.deck = deck; this.canTake = canTake; this.done = false; this.scroll = 0; this.sel = 0; this.detail = null; this.confirm = null;
    this.items = DATA.decks[deck].slice().sort((a, b) => cmcOfName(a[1]) - cmcOfName(b[1]));
  }
  update() {
    if (this.detail) { this.detail.update(); if (this.detail.done) this.detail = null; return; }
    if (this.confirm) { this.confirm.update(); if (this.confirm.done) this.confirm = null; return; }
    this.sel = navUD(this.sel, this.items.length);
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 17) this.scroll = this.sel - 16;
    if (pA()) this.detail = new CardDetail(fakeCard(this.items[this.sel][1]), []);
    if (Input.p('start') && this.canTake) {
      Sound.sfx('select');
      this.confirm = new Dialog([`Take the ${DECK_INFO[this.deck].name} ${DECK_INFO[this.deck].kind}?`], { choice: ['YES', 'NO'], onPick: (i) => { if (i === 0) { SAVE.deck = this.deck; unlockPortrait(this.deck, true); const got = grantPrecon(this.deck); SAVE.save(); this.done = true; Sound.sfx('heal'); Room.dialog = new Dialog([`You took the ${DECK_INFO[this.deck].name} ${DECK_INFO[this.deck].kind}!`].concat(got ? ['Its cards were added to your collection. Open DECKS from the START menu to build your own deck.'] : []).concat(['Now challenge one of the duelists at the tables.'])); } } });
    }
    if (pB()) this.done = true;
  }
  draw() {
    if (this.detail) return this.detail.draw();
    box(ctx, 0, 0, 320, 200);
    const info = DECK_INFO[this.deck], total = this.items.reduce((s2, [q]) => s2 + q, 0);
    info.cols.forEach((c, i) => drawManaSym(ctx, c, 8 + i * 8, 7));
    drawText(ctx, fit(`${info.name} (${total})`, 300 - info.cols.length * 8), 11 + info.cols.length * 8, 6, PAL.frame);
    drawMini(ctx, fitMini(`${info.set} ${info.kind.toUpperCase()} - ${info.theme.toUpperCase()}`, 300 - info.cols.length * 8), 11 + info.cols.length * 8, 15, PAL.mid);
    this.items.slice(this.scroll, this.scroll + 17).forEach(([q, n], i) => {
      const y = 24 + i * 9, idx = this.scroll + i;
      drawText(ctx, q + 'x', q >= 10 ? 8 : 14, y);
      const cs = costString(DATA.cards[n].cost), cw = DATA.cards[n].cost ? richWidth(cs) : 0;
      drawText(ctx, fit(n, 148 - 32 - cw - 4), 32, y);
      if (cw) drawRich(ctx, cs, 150 - cw, y);
      if (idx === this.sel) drawText(ctx, '▶', 5, y);
    });
    // preview at the card-detail size
    const cur = this.items[this.sel][1], d = DATA.cards[cur];
    drawArtPanel(cur, 155, 24);
    const tl = (d.super.length ? d.super.join(' ') + ' ' : '') + d.types.join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : '');
    textLines(wrapRich(tl, 160 - (d.types.includes('Creature') ? 28 : 0)).slice(0, 2), 156, 145, PAL.mid);
    if (d.types.includes('Creature')) { const pt = `${d.p}/${d.t}`.replace(/\*/g, 'X'); drawText(ctx, pt, 316 - richWidth(pt), 145); }
    drawMini(ctx, this.canTake ? (SAVE.deck === this.deck ? 'A:CARD  (YOU HAVE THIS DECK)  B:BACK' : 'A:CARD  START:TAKE THIS DECK  B:BACK') : 'A:CARD  B:BACK', 8, 190, PAL.mid);
    if (this.confirm) this.confirm.draw();
  }
}

// ---------------- CARD DETAIL (full screen) ----------------
class ArtView {
  constructor(name, card) { this.name = name; this.img = null; this.done = false; ArtStore.getFull(name, card).then(c => this.img = c); }
  update() { if (Input.p('a') || Input.p('b') || Input.p('select')) { Sound.sfx('back'); this.done = true; } }
  draw() {
    ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, 320, 200);
    const x0 = (320 - FULL_W) / 2;
    if (this.img) ctx.drawImage(this.img, x0, 2);
    else { drawText(ctx, 'Pixelizing...', 160 - 39, 90, PAL.white); }
    drawText(ctx, fit(this.name, 270), 6, 190, PAL.white);
    drawMini(ctx, 'B: BACK', 314 - miniWidth('B: BACK'), 192, PAL.mid);
  }
}
class CardDetail {
  constructor(card, actions, G) {
    this.card = card; this.actions = actions || []; this.G = G; this.done = false; this.scroll = 0; this.menu = false; this.sel = 0; this.art = null;
    const d = card.def;
    this.typeLine = (d.super.length ? d.super.join(' ') + ' ' : '') + d.types.join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : '');
    let text = d.oracle || '';
    if (!text && d.types.includes('Creature')) text = '(No abilities.)';
    this.lines = wrapRich(text, 304);
    this.rules = this.lines.length; this.lines = this.lines.concat(Flavor.lines(card, 304)); // flavor text after the rules
  }
  update() {
    if (this.art) { this.art.update(); if (this.art.done) this.art = null; return; }
    if (this.menu) {
      this.sel = navUD(this.sel, this.actions.length + 1);
      if (pA()) { if (this.sel === this.actions.length) this.menu = false; else { this.done = true; this.actions[this.sel].fn(); } }
      if (pB()) this.menu = false;
      return;
    }
    if (Input.p('select')) { Sound.sfx('select'); this.art = new ArtView(this.card.name, this.card); return; }
    if (Input.p('up')) this.scroll = Math.max(0, this.scroll - 1);
    if (Input.p('down')) this.scroll = Math.min(Math.max(0, this.lines.length - 7), this.scroll + 1);
    if (this.actions.length && pA()) { if (this.actions.length === 1) { this.done = true; this.actions[0].fn(); } else { this.menu = true; this.sel = 0; } }
    else if (pB()) this.done = true;
  }
  draw() {
    if (this.art) return this.art.draw();
    const c = this.card, d = c.def, G = this.G;
    const [light, dark] = CARD_COL[cardKeyColor(d)];
    ctx.fillStyle = dark; ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = light; ctx.fillRect(2, 2, 316, 196);
    const cs = costString(d.cost), cw = d.cost ? richWidth(cs) : 0;
    drawText(ctx, fit(c.name, 306 - cw), 5, 4, PAL.ink);
    if (d.cost) drawRich(ctx, cs, 315 - cw, 4);
    ctx.fillStyle = PAL.ink; ctx.fillRect(3, 13, ART_W + 2, ART_H + 2);
    ctx.drawImage(ArtStore.bigOf(c), 4, 14);
    // right column (x 170..316)
    const rx = 170, rw = 146;
    let y = 15;
    for (const l of wrapRich(this.typeLine, rw).slice(0, 4)) { drawText(ctx, l, rx, y, PAL.ink); y += 8; }
    y += 3;
    if (c.zone === 'battlefield' && G) {
      const bits = [];
      if (c.tapped) bits.push('TAPPED');
      if (c.counters) bits.push(`+${c.counters}/+${c.counters} COUNTERS`);
      if (c.damage) bits.push(`${c.damage} DAMAGE`);
      if (G.isCreature(c) && c.sick && !G.hasKW(c, 'haste')) bits.push('SUMMONING SICK');
      const kws = ['flying', 'first strike', 'double strike', 'deathtouch', 'lifelink', 'vigilance', 'trample', 'haste', 'reach', 'unblockable'].filter(k => G.hasKW(c, k) && !(c.im.kw || []).includes(k));
      if (kws.length) bits.push('GAINS ' + kws.join(', ').toUpperCase());
      if (c.attachedTo) bits.push('ON ' + c.attachedTo.name.toUpperCase());
      if (c._linked) bits.push('HOLDS ' + c._linked.name.toUpperCase());
      if (c.controller !== c.owner) bits.push('BORROWED');
      for (const b of bits) for (const l of wrapRich(b, rw)) { if (y > 96) break; drawMini(ctx, l, rx, y, dark); y += 7; }
    }
    if (d.types.includes('Creature')) {
      const pt = (c.zone === 'battlefield' && G) ? `${G.power(c)}/${G.toughness(c)}` : `${d.p}/${d.t}`.replace(/\*/g, 'X');
      const w = pt.length * 6 + 8;
      box(ctx, 316 - w, 113, w, 16, PAL.paper, PAL.ink);
      drawText(ctx, pt, 316 - w + 4, 117);
    }
    if (this.actions.length && !this.menu) {
      const lbl = this.actions.length === 1 ? 'A:' + this.actions[0].short : 'A:ACTIONS';
      ctx.fillStyle = PAL.ink; ctx.fillRect(rx, 101, Math.min(rw, richWidth(lbl) + 6), 10);
      drawRich(ctx, fit(lbl, rw - 4), rx + 3, 102, PAL.white);
    }
    drawMini(ctx, 'SELECT:ART', rx, 123, dark);
    // text box (7 lines)
    ctx.fillStyle = PAL.paper; ctx.fillRect(3, 133, 314, 64);
    this.lines.slice(this.scroll, this.scroll + 7).forEach((l, i) => drawRich(ctx, l, 6, 136 + i * 8, this.scroll + i >= this.rules ? FLAVOR_COL : PAL.ink));
    if (this.lines.length > 7) { if (this.scroll > 0) drawText(ctx, '▲', 310, 136); if (this.scroll + 7 < this.lines.length) drawText(ctx, '▼', 310, 186); }
    if (this.menu) {
      const items = this.actions.map(a => a.label).concat(['BACK']);
      const w = Math.min(316, Math.max(...items.map(s => richWidth(s))) + 20), h = items.length * 10 + 8;
      box(ctx, 320 - w, 200 - h, w, h);
      items.forEach((s, i) => { drawRich(ctx, s, 320 - w + 13, 200 - h + 5 + i * 10); if (i === this.sel) drawText(ctx, '▶', 320 - w + 5, 200 - h + 5 + i * 10); });
    }
  }
}

// ---------------- DUEL ----------------
function startDuel(npc) { setScene(new Duel(npc)); }
const PHASE_NAME = { untap: 'UNTAP', upkeep: 'UPKEEP', draw: 'DRAW', main1: 'MAIN 1', begincombat: 'BEGIN COMBAT', attackers: 'ATTACK', blockers: 'BLOCK', fsdamage: 'FIRST STRIKE', damage: 'DAMAGE', endcombat: 'END COMBAT', main2: 'MAIN 2', end: 'END', cleanup: 'CLEANUP' };
const LAMPS = [['untap', 'UT'], ['upkeep', 'UK'], ['draw', 'DR'], ['main1', 'M1'], ['begincombat', 'BC'], ['attackers', 'AT'], ['blockers', 'BL'], ['damage', 'DM'], ['main2', 'M2'], ['end', 'EN']];
const LAMP_OF = { fsdamage: 'damage', endcombat: 'damage', cleanup: 'end' };
// duel views draw inside the message panel: translated to (80, 140), panel(y) spans y..160 (screen 224..300)
const L = { panel: 84, tall: 84 };
const PNL_W = 400, PTW = 386, PTR = 393; // panel width, text width, right edge for right-aligned text

class HumanAgent { constructor(duel) { this.duel = duel; } choose(G, pid, req) { return this.duel.request(G, pid, req); } }
// ---------------- card window (opponent's plays, your draws): scrollable ----------------
const CW = { x: 196, w: 182, frameY: 8, viewY: 12, viewH: 280 };
const TYPE_BANNER = ['Creature', 'Planeswalker', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land'];
function cardWinLayout(a, card) {
  if (a.layout && a.layout.card === card) return a.layout;
  const d = card.def, iw = CW.w - 14;
  const typeLine = (d.super.length ? d.super.join(' ') + ' ' : '') + d.types.join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : '');
  const isCre = d.types.includes('Creature');
  const tl = wrapRich(typeLine, iw - (isCre ? 30 : 0));
  const text = wrapRich(d.oracle || (isCre ? '(No abilities.)' : ''), iw);
  const rules = text.length; text.push(...Flavor.lines(card, iw));
  const h = 26 + ART_H + 4 + tl.length * 8 + 5 + text.length * 8 + 6;
  return a.layout = { card, tl, text, rules, h, banner: (TYPE_BANNER.find(t => d.types.includes(t)) || d.types[0] || 'CARD').toUpperCase() };
}
function drawCardWindow(a, card, caption) {
  const lay = cardWinLayout(a, card), d = card.def, [light, dark] = CARD_COL[cardKeyColor(d)];
  const pop = Math.min(1, a.t / 6), X = a.winX !== undefined ? a.winX : CW.x, Wd = CW.w, Y0 = CW.frameY + Math.round((1 - pop) * 30);
  box(ctx, X, Y0, Wd, SH - Y0 - 1);
  ctx.save(); ctx.beginPath(); ctx.rect(X + 3, Y0 + 3, Wd - 6, SH - Y0 - 7); ctx.clip();
  let y = Y0 + 4 - a.scroll;
  // type banner
  const bw = richWidth(lay.banner) + 12, bx = X + Wd / 2 - bw / 2;
  ctx.fillStyle = INK; ctx.fillRect(bx, y + 1, bw, 11); ctx.fillStyle = dark; ctx.fillRect(bx + 1, y + 2, bw - 2, 9); ctx.fillStyle = light; ctx.fillRect(bx + 1, y + 2, bw - 2, 1);
  drawText(ctx, lay.banner, bx + 6, y + 3, '#ffffff');
  y += 14;
  const cs = costString(d.cost), cw = d.cost ? richWidth(cs) : 0;
  drawText(ctx, fit(card.name, Wd - 16 - cw), X + 7, y);
  if (d.cost) drawRich(ctx, cs, X + Wd - 7 - cw, y);
  y += 10;
  const ax = X + Math.round((Wd - ART_W) / 2) - 1;
  ctx.fillStyle = INK; ctx.fillRect(ax, y, ART_W + 2, ART_H + 2); ctx.drawImage(ArtStore.bigOf(card), ax + 1, y + 1);
  y += ART_H + 4;
  lay.tl.forEach((l, i) => drawRich(ctx, l, X + 7, y + i * 8, '#585068'));
  if (d.types.includes('Creature')) { const pt = `${d.p}/${d.t}`.replace(/\*/g, 'X'), w = richWidth(pt) + 6; ctx.fillStyle = INK; ctx.fillRect(X + Wd - 7 - w, y - 1, w, 10); ctx.fillStyle = PAL.paper; ctx.fillRect(X + Wd - 6 - w, y, w - 2, 8); drawText(ctx, pt, X + Wd - 4 - w, y); }
  y += lay.tl.length * 8 + 1;
  ctx.fillStyle = dark; ctx.fillRect(X + 6, y, Wd - 12, 1);
  y += 4;
  lay.text.forEach((l, i) => drawRich(ctx, l, X + 7, y + i * 8, i >= lay.rules ? FLAVOR_COL : PAL.ink));
  ctx.restore();
  // caption tab
  const cwid = richWidth(caption) + 14;
  box(ctx, X + 6, Y0 - 6, cwid, 13); drawText(ctx, caption, X + 13, Y0 - 3, PAL.frame);
  const maxS = Math.max(0, lay.h - CW.viewH);
  if (maxS > 0) {
    const hint = a.scroll < maxS ? 'DOWN:READ' : 'A:OK';
    const hw = miniWidth(hint) + 6; ctx.fillStyle = INK; ctx.fillRect(X + Wd - hw - 6, Y0 - 4, hw, 9); drawMini(ctx, hint, X + Wd - hw - 3, Y0 - 2, '#f8f0c0');
    if (a.scroll < maxS && blinkOn()) drawText(ctx, '▼', X + Wd - 12, SH - 12, PAL.red);
    if (a.scroll > 0 && blinkOn()) drawText(ctx, '▲', X + Wd - 12, Y0 + 4, PAL.red);
    // scroll bar
    const th = Math.max(8, Math.round((SH - Y0 - 14) * CW.viewH / lay.h)), ty = Y0 + 6 + Math.round((SH - Y0 - 14 - th) * a.scroll / maxS);
    ctx.fillStyle = '#e8d8c0'; ctx.fillRect(X + Wd - 5, Y0 + 6, 1, SH - Y0 - 14); ctx.fillStyle = PAL.frame; ctx.fillRect(X + Wd - 5, ty, 1, th);
  }
  if (a.item && a.item.targets && a.item.targets.length) {
    const names = a.item.targets.filter(t => t && t.o).map(t => t.o.life !== undefined && !t.o.def ? (t.o.id === 0 ? 'YOU' : t.o.name) : t.o.name);
    if (names.length) { const s = fitMini('TARGET: ' + names.join(', ').toUpperCase(), Wd - 16), w = miniWidth(s) + 8; ctx.fillStyle = INK; ctx.fillRect(X + Wd / 2 - w / 2, SH - 21, w, 9); ctx.fillStyle = '#f8f040'; ctx.fillRect(X + Wd / 2 - w / 2 + 1, SH - 20, w - 2, 7); drawMini(ctx, s, X + Wd / 2 - w / 2 + 4, SH - 19, INK); }
  }
  if (a.hold && a.t > 16) { const h = 'A: CONTINUE   SELECT: FULL CARD', w = miniWidth(h) + 8; ctx.fillStyle = INK; ctx.fillRect(X + Wd / 2 - w / 2, SH - 11, w, 9); drawMini(ctx, h, X + Wd / 2 - w / 2 + 4, SH - 9, '#f8f0c0'); }
  else if (a.t > 16) { const k = 1 - a.t / a.dur; ctx.fillStyle = '#e0a050'; ctx.fillRect(X + 4, SH - 3, Math.round((Wd - 8) * k), 1); }
}

function fixYou(s) {
  return s.replace(/\bYOU (goes|loses|casts|plays|discards|attacks|sacrifices|mulligans|draws|pays|surveils|activates|finds|mills|gains|keeps)\b/g, (m, v) => 'YOU ' + (v === 'goes' ? 'go' : v === 'sacrifices' ? 'sacrifice' : v.replace(/s$/, '')));
}

// Black Lotus coin face: a 34x34 pixel sprite built from rotated ellipses, alpha thresholded to hard pixels
function lotusSprite() {
  if (lotusSprite.c) return lotusSprite.c;
  const S = 34, c = mkCanvas(S, S), g = c.getContext('2d'), cx = 17, cy = 19;
  const petal = (ang, len, wid, fill, line) => {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    g.beginPath(); g.ellipse(0, -len / 2, wid, len / 2, 0, 0, Math.PI * 2);
    g.fillStyle = line; g.fill(); g.restore();
    g.save(); g.translate(cx, cy); g.rotate(ang);
    g.beginPath(); g.ellipse(0, -len / 2, wid - 1.2, len / 2 - 1.2, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
    g.fillStyle = '#6a4a8a'; g.fillRect(-0.5, -len + 3, 1, len - 6); g.restore(); // centre vein
  };
  const D = Math.PI / 180;
  for (const a of [-100, 100, -60, 60]) petal(a * D, 15, 4.6, '#241830', '#0c0810');   // back petals, spread wide
  for (const a of [-32, 32]) petal(a * D, 16, 4.8, '#302040', '#0c0810');              // middle petals
  petal(0, 17, 5, '#3a2850', '#0c0810');                                                 // front petal
  // golden heart and the little stem/leaves underneath
  g.fillStyle = '#0c0810'; g.beginPath(); g.ellipse(cx, cy + 1, 5, 3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8b830'; g.beginPath(); g.ellipse(cx, cy + 1, 3.6, 2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f8e890'; g.fillRect(cx - 2, cy, 1, 1); g.fillRect(cx + 1, cy, 1, 1); g.fillRect(cx, cy - 1, 1, 1);
  g.fillStyle = '#0c0810'; g.beginPath(); g.ellipse(cx - 6, cy + 6, 6, 2, -0.25, 0, Math.PI * 2); g.ellipse(cx + 6, cy + 6, 6, 2, 0.25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a4a30'; g.beginPath(); g.ellipse(cx - 6, cy + 6, 4.6, 0.9, -0.25, 0, Math.PI * 2); g.ellipse(cx + 6, cy + 6, 4.6, 0.9, 0.25, 0, Math.PI * 2); g.fill();
  // hard pixels: no anti-aliased edges
  const im = g.getImageData(0, 0, S, S), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  g.putImageData(im, 0, 0);
  return (lotusSprite.c = c);
}

// coin tails: the five glossy dots of the card back's pentagon (W top, then U, B, R, G clockwise), drawn in code
// with colors and layout measured from a card back (no image of it is stored)
function pentagonSprite() {
  if (pentagonSprite.c) return pentagonSprite.c;
  const S = 34, c = mkCanvas(S, S), g = c.getContext('2d'), cx = 17, cy = 17.5, r = 10.5;
  const DOTS = [['#f0dca0', '#fbf2d0', '#c8a860'], ['#30b0c8', '#a0e8f0', '#1a7088'], ['#5a4c34', '#a09070', '#2c2418'], ['#e05a20', '#f8a070', '#982c10'], ['#8aa818', '#d0e060', '#4a6808']];
  DOTS.forEach(([base, hi, sh], i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
    pxEll(g, x, y, 4.2, 4.2, '#1c140c');                 // dark outline
    pxEll(g, x, y, 3.3, 3.3, sh);                        // shaded ball
    pxEll(g, x - 0.6, y - 0.6, 2.6, 2.6, base);          // lit face
    g.fillStyle = hi; g.fillRect(x - 2, y - 2, 2, 1); g.fillRect(x - 2, y - 1, 1, 1); // glint
  });
  return (pentagonSprite.c = c);
}

class Duel {
  constructor(npc) {
    this.npc = npc; this.views = []; this.msgs = []; this.pendingSay = null; this.req = null; this.result = null;
    this.anim = null;       // blocking animation {kind,...,t,dur,res}
    this.fxs = [];          // non-blocking effects
    this.lifeFlash = [0, 0];
    const me = SAVE.deck, them = npc.deck;
    this.G = new Game(DATA, IMPL,
      [{ list: DATA.decks[me], color: DECK_INFO[me].col, colors: DECK_INFO[me].cols }, { list: DATA.decks[them], color: DECK_INFO[them].col, colors: DECK_INFO[them].cols }],
      [new HumanAgent(this), new AI()],
      {
        names: ['YOU', npc.name], say: (s) => this.say(fixYou(s)),
        anim: {
          draw: (pid, cards) => this.playAnim({ kind: 'draw', pid, n: cards.length, dur: 6 + cards.length * 5 }).then(() => {
            if (pid === 0 && this.G.turn > 0 && SAVE.opts.drawPopups && !(this.G.over && this.conceded)) return this.playAnim({ kind: 'drew', pid, cards: cards.slice(), idx: 0, dur: 150, scroll: 0, hold: true, keepHold: true });
          }),
          shuffle: (pid) => this.playAnim({ kind: 'shuffle', pid, dur: 34 }),
          coin: (winner) => this.playAnim({ kind: 'coin', winner, dur: 170 }),
          cast: (pid, card, item) => (item && item.v && item.v.morph && pid === 1) ? (Sound.sfx('cast'), Promise.resolve()) : this.castAnim(pid, card, item),
          strike: (cards) => { for (const c of cards) this.fxs.push({ kind: 'lunge', card: c, t: 0, dur: 18 }); Sound.sfx('attack'); return this.playAnim({ kind: 'strike', dur: 18 }); },
          step: (st) => {
            if (!['cleanup', 'endcombat'].includes(st)) Sound.sfx('phase');
            // pause on the phases that are easy to miss, so you can tell combat, main 2 and the end step apart
            const label = { begincombat: 'COMBAT', main2: 'MAIN PHASE 2', end: 'END STEP' }[st];
            if (label && !(this.G.over && this.conceded)) return this.playAnim({ kind: 'step', label, pid: this.G.active, dur: 34 });
            return Promise.resolve();
          },
          turn: (pid) => { Sound.sfx(pid === 0 ? 'turn' : 'oppturn'); return this.playAnim({ kind: 'turn', pid, dur: 56 }); },
          suspend: () => { Sound.sfx('suspend'); return Promise.resolve(); },
          leave: (cards, reason) => { const vis = cards.filter(c => this.posOf(c)); if (!vis.length) return Promise.resolve(); Sound.sfx('die'); return this.playAnim({ kind: 'leave', cards: vis, reason, dur: 40 }); },
          resolve: (item) => { const fx = SAVE.opts.spellFx === false ? null : spellFxFor(this, item); return fx ? this.playAnim(fx) : Promise.resolve(); },
          countered: (item) => { if (SAVE.opts.spellFx === false) return Promise.resolve(); Sound.sfx('suspend'); return this.playAnim({ kind: 'spellfx', fx: 'fizzle', card: item.card || item.source, box: this.stackSpot(), dur: 44 }); },
          faceUp: (c) => { this.onFx('blink', { card: c }); return Promise.resolve(); },
        },
        fx: (type, d) => this.onFx(type, d),
      });
    [SAVE.deck, npc.deck].forEach((k, pid) => { const set = landSetOf(k); for (const c of this.G.P(pid).library.concat(this.G.P(pid).hand)) if (isBasic(c.name)) c.artSet = set; }); // basic lands show their set's art
    // "outside the game" (the Wishes): the cards of your collection that aren't in this deck
    { const inDeck = {}; for (const [q, n] of DATA.decks[me]) inDeck[n] = (inDeck[n] || 0) + q; this.G.players[0].outsideNames = Object.keys(SAVE.coll || {}).filter(n => DATA.cards[n] && SAVE.coll[n] > (inDeck[n] || 0)); }
    this.intro = { t: 0 };
    this.wide = true;
    this.res = [576, 300];
  }
  enter() {
    Sound.music(this.npc.leader ? 'leader' : 'duel');
    this.G.start().then(w => this.finish(w)).catch(e => { console.error(e); this.finish(null, true); });
  }
  finish(w, err) {
    this.result = err ? 'error' : (w === 0 ? 'win' : w === 1 ? 'lose' : 'draw');
    this.firstWin = !SAVE.beaten[this.npc.deck];
    if (this.result === 'win') { SAVE.beaten[this.npc.deck] = true; if (this.npc.leader) winMedal(this.npc.leader); this.unlocked = unlockPortrait(this.npc.deck, false); SAVE.save(); }
    Sound.stopMusic(); Sound.sfx(this.result === 'win' ? 'win' : 'lose');
    this.views = [];
  }
  // ---- animations ----
  playAnim(a) {
    if (this.G.over && this.conceded) return Promise.resolve();
    if (a.kind === 'shuffle') Sound.sfx('shuffle');
    if (a.kind === 'coin') Sound.sfx('coin');
    return new Promise(res => { a.t = 0; a.res = res; this.anim = a; });
  }
  castAnim(pid, card, item) {
    Sound.sfx('cast');
    this.lastCard = card;
    if (pid === 1 && SAVE.opts.popMode) return this.playAnim({ kind: 'cast', pid, card, item, dur: 130, scroll: 0, hold: SAVE.opts.popMode === 2 });
    return Promise.resolve();
  }
  onFx(type, d) {
    if (type === 'damage') { this.fxs.push({ kind: 'float', card: d.card, text: '-' + d.n, col: PAL.red, t: 0, dur: 44 }); this.fxs.push({ kind: 'blink', card: d.card, t: 0, dur: 24 }); if (this.lastHit !== frame) { Sound.sfx('hit'); this.lastHit = frame; } }
    if (type === 'life') {
      this.fxs.push({ kind: 'float', pid: d.pid, text: (d.delta > 0 ? '+' : '') + d.delta, col: d.delta > 0 ? PAL.green : PAL.red, t: 0, dur: 50 });
      this.lifeFlash[d.pid] = 30;
      if (this.lastLife !== frame) { Sound.sfx(d.delta > 0 ? 'heal' : 'hit'); this.lastLife = frame; }
    }
    if (type === 'attack') { for (const c of d.cards) this.fxs.push({ kind: 'lunge', card: c, t: 0, dur: 22 }); Sound.sfx('attack'); }
  }
  // ---- messages ----
  say(s) {
    this.msgs.push(s); if (this.msgs.length > 200) this.msgs.shift();
    if (/ dies\.$/.test(s)) Sound.sfx('die'); else if (/ plays /.test(s)) Sound.sfx('land'); else Sound.sfx('text');
    if (this.G.over && this.conceded) return Promise.resolve();
    return new Promise(res => { this.pendingSay = { res, t: MSG_FRAMES[SAVE.opts.msgSpeed] }; });
  }
  // ---- requests ----
  request(G, pid, req) {
    if (G.over) return Promise.resolve(req.type === 'priority' ? { kind: 'pass' } : (req.type === 'yesno' ? true : null));
    if (req.type === 'priority') {
      this.activating = false;
      const acts = req.actions, myTurn = G.active === pid;
      const top = G.stack[G.stack.length - 1];
      let stop = false;
      if (myTurn && (G.step === 'main1' || G.step === 'main2') && !G.stack.length) stop = true;
      else if (top && top.controller !== pid) stop = acts.length > 0;
      else if (!top) {
        if (!myTurn && ['attackers', 'blockers', 'end'].includes(G.step)) stop = acts.length > 0 && SAVE.opts.oppStops;
        if (myTurn && G.step === 'blockers') stop = acts.length > 0;
      }
      if (!stop) return Promise.resolve({ kind: 'pass' });
    }
    return new Promise(res => { this.req = req; this.reqRes = res; this.views = []; this.openForRequest(req); });
  }
  answer(v) { const r = this.reqRes; this.req = null; this.reqRes = null; this.views = []; r(v); }
  openForRequest(req) {
    const G = this.G;
    switch (req.type) {
      case 'priority': this.views.push(new MenuView(this)); break;
      case 'target': this.views.push(new ListView(this, req.prompt, req.options.map(o => ({ label: this.optLabel(o), right: this.optRight(o), obj: o })), {
        optional: req.optional, cancelable: this.isOwnAction(req), onPick: (o) => this.answer(o.obj), onCancel: () => this.answer(null) })); break;
      case 'card': this.views.push(new ListView(this, req.prompt, (req.options.length && req.options.every(o => o.zone === 'hand' && o.owner === 0) ? sortHand(req.options) : req.options).map(o => ({ label: o.name, right: o.zone === 'battlefield' && G.isCreature(o) ? `${G.power(o)}/${G.toughness(o)}` : '', obj: o, cost: (o.zone === 'hand' || o.zone === 'library') && o.def.cost ? costString(o.def.cost) : '' })), {
        optional: req.optional, cancelable: !!req.optional, onPick: (o) => this.answer(o.obj), onCancel: () => this.answer(null) })); break;
      case 'yesno': this.views.push(req.kind === 'mulligan' ? new MulliganView(this, req) : new YesNoView(this, req)); break;
      case 'choice': this.views.push(new ListView(this, req.prompt, req.options.map(o => ({ label: o, obj: o })), { onPick: (o) => this.answer(o.obj) })); break;
      case 'color': this.views.push(new ListView(this, req.prompt, (req.options && req.options.every(x => typeof x === 'string') ? req.options : ['W', 'U', 'B', 'R', 'G']).map(c => ({ label: `{${c}} ${COLOR_NAME[c].toUpperCase()}`, obj: c })), { onPick: (o) => this.answer(o.obj) })); break;
      case 'number': this.views.push(new NumberView(this, req)); break;
      case 'attackers': this.views.push(new AttackView(this, req)); break;
      case 'blockers': this.views.push(new BlockView(this, req)); break;
      default: this.answer(null);
    }
  }
  isOwnAction(req) { const c = req.ctx; if (!c || this.G.stack.includes(c)) return false; return c.kind === 'spell' || (c.kind === 'ability' && this.activating); }
  optLabel(o) { if (o.life !== undefined) return `${o.id === 0 ? 'YOU' : o.name} (player)`; if (o.kind === 'spell') return `Spell: ${o.name}`; if (o.kind === 'ability') return `Ability: ${o.name}`; return o.name; }
  optRight(o) {
    const G = this.G;
    if (o.life !== undefined) return `${o.life} LIFE`;
    if (o.kind === 'spell' || o.kind === 'ability') return o.controller === 0 ? 'YOURS' : 'OPP';
    if (o.zone === 'graveyard') return 'GRAVE';
    return (G.isCreature(o) ? `${G.power(o)}/${G.toughness(o)} ` : '') + (o.controller === 0 ? 'YOU' : 'OPP');
  }
  // ---- loop ----
  update() {
    for (const f of this.fxs) f.t++;
    this.fxs = this.fxs.filter(f => f.t < f.dur);
    this.lifeFlash = this.lifeFlash.map(v => Math.max(0, v - 1));
    if (this.intro) {
      this.intro.t++;
      if ((this.intro.t > 24 && (Input.p('a') || Input.p('start'))) || this.intro.t > 200) { Sound.sfx('select'); this.intro = null; }
      return;
    }
    if (this.result) {
      this.resultT = (this.resultT || 0) + 1;
      if (this.resultT > 40 && (Input.p('a') || Input.p('start'))) {
        const npc = this.npc;
        const rmsg = this.result === 'error' ? [] : duelReward(npc, this.result, this.G.P(0).turnsTaken || 0, this.firstWin); // see club_logic.js
        Room.returnMsg = (this.result === 'win' ? [npc.bye ? `${npc.name}: ${npc.bye}` : `${npc.name}: Wow, you beat my ${DECK_INFO[npc.deck].name} deck! Nice dueling!`]
          : this.result === 'lose' ? [`${npc.name}: Ha! Better luck next time. Come challenge me again!`]
            : this.result === 'error' ? ['Something went wrong in the duel engine. (See the browser console.)'] : [`${npc.name}: A draw! Let's play again sometime.`]).concat(rmsg);
        setScene(Room);
      }
      return;
    }
    if (this.anim) {
      const a = this.anim; a.t += (Input.down.b ? 3 : 1);
      if (a.kind === 'draw') { const k = Math.floor((a.t - 1) / 5); if (k !== a.lastK && k < a.n && a.t % 5 === 1) { Sound.sfx('draw'); a.lastK = k; } }
      if (a.kind === 'cast' || a.kind === 'drew') {
        const card = a.kind === 'cast' ? a.card : a.cards[a.idx];
        if (a.hold) a.t = Math.min(a.t, a.dur - 1);
        if (Input.p('select')) { Sound.sfx('select'); this.views.push(new CardDetailView(this, card, [])); this.anim = null; this.pausedAnim = a; return; }
        const lay = cardWinLayout(a, card), maxS = Math.max(0, lay.h - CW.viewH);
        if (Input.p('down') || (Input.down.down && frame % 3 === 0)) { if (a.scroll < maxS) { a.scroll = Math.min(maxS, a.scroll + 8); a.hold = true; Sound.sfx('move'); } }
        if (Input.p('up') || (Input.down.up && frame % 3 === 0)) { if (a.scroll > 0) { a.scroll = Math.max(0, a.scroll - 8); a.hold = true; Sound.sfx('move'); } }
        if (a.t > 16 && (Input.p('a') || (a.hold && Input.p('b')))) { Sound.sfx('select'); a.hold = false; a.t = a.dur; }
        if (a.t >= a.dur && a.kind === 'drew' && a.idx < a.cards.length - 1) { a.idx++; a.t = 8; a.scroll = 0; a.hold = !!a.keepHold; a.layout = null; Sound.sfx('draw'); return; }
      }
      if ((a.kind === 'turn' || a.kind === 'step' || a.kind === 'leave') && a.t > 8 && Input.p('a')) a.t = a.dur;
      if (a.t >= a.dur) { this.anim = null; a.res(); }
      return;
    }
    if (this.pausedAnim && !this.views.length) { this.anim = this.pausedAnim; this.pausedAnim = null; this.anim.t = Math.max(this.anim.t, 30); this.anim.hold = true; return; }
    const top = this.views[this.views.length - 1];
    if (top) { top.update(); return; }
    if (this.pendingSay) {
      const ps = this.pendingSay;
      ps.t -= Input.down.b ? 5 : 1;
      if (Input.p('a') || ps.t <= 0) { this.pendingSay = null; ps.res(); }
    }
  }
  // ---- layout (320x200: side panel | phase column | battlefield; panel views below) ----
  rowItems(pid) {
    const G = this.G;
    const perms = G.battlefield.filter(c => !G.isLand(c) && !(c.attachedTo && c.attachedTo.zone === 'battlefield' && c.attachedTo !== c) && c.controller === pid);
    const cre = perms.filter(c => G.isCreature(c)).sort((a, b) => a.id - b.id), oth = perms.filter(c => !G.isCreature(c)).sort((a, b) => a.id - b.id);
    const Y = BF[pid];
    const lay = this.combatColumns();
    if (lay) {
      const pos = lay.get(pid);
      return cre.map(c => ({ c, x: pos.has(c) ? pos.get(c) : BF.x + 2, y: Y.cre })).concat(this.placeRight(oth, Y.land));
    }
    return this.placeRow(cre, Y.cre).concat(this.placeRight(oth, Y.land));
  }
  // non-creature permanents line up from the right end of the support row
  placeRight(list, y) {
    const n = list.length, maxW = Math.floor(BF.w / 2), step = n * (TW + 2) - 2 <= maxW ? TW + 2 : Math.max(10, Math.floor((maxW - TW) / Math.max(1, n - 1)));
    const right = BF.x + BF.w - 2;
    return list.map((c, i) => ({ c, x: right - TW - (n - 1 - i) * step, y }));
  }
  othLeft(pid) { const xs = this.rowItems(pid).filter(it => it.y === BF[pid].land).map(it => it.x); return xs.length ? Math.min(...xs) - 4 : BF.x + BF.w - 2; }
  placeRow(list, y) {
    {
      const n = list.length, maxW = BF.w - 4, step = TW + 2, fitN = Math.floor((maxW + 2) / step);
      const sp = n <= fitN ? step : Math.floor((maxW - TW) / (n - 1));
      const total = n <= fitN ? n * step - 2 : maxW;
      const x0 = Math.round(BF.x + 2 + (maxW - total) / 2);
      return list.map((c, i) => ({ c, x: x0 + i * sp, y }));
    }
  }
  // during combat, blockers stand right across from the attacker they block
  combatColumns() {
    const G = this.G, cb = G.combat;
    if (!cb || !cb.attackers.length || !cb.attackers.some(e => e.blockers && e.blockers.length)) return null;
    const ap = G.active, dp = 1 - ap, isCre = (c, pid) => c.zone === 'battlefield' && c.controller === pid && G.isCreature(c) && !(c.attachedTo && c.attachedTo.zone === 'battlefield' && c.attachedTo !== c);
    const cols = { [ap]: [], [dp]: [] }; // each column: { a: attacker, bs: [blockers] }
    const used = new Set(), groups = [];
    for (const e of cb.attackers) { if (!isCre(e.c, ap)) continue; const bs = (e.blockers || []).filter(b => isCre(b, dp) && !used.has(b)); bs.forEach(b => used.add(b)); groups.push({ a: e.c, bs }); used.add(e.c); }
    const restA = G.battlefield.filter(c => isCre(c, ap) && !used.has(c)).sort((a, b) => a.id - b.id);
    const restD = G.battlefield.filter(c => isCre(c, dp) && !used.has(c)).sort((a, b) => a.id - b.id);
    const slots = groups.reduce((n, g) => n + Math.max(1, g.bs.length), 0) + Math.max(restA.length, restD.length);
    const maxW = BF.w - 4, step = Math.min(TW + 2, Math.floor((maxW - TW) / Math.max(1, slots - 1)));
    const x0 = Math.round(BF.x + 2 + (maxW - ((slots - 1) * step + TW)) / 2);
    const pos = new Map([[ap, new Map()], [dp, new Map()]]);
    let k = 0;
    for (const g of groups) {
      const w = Math.max(1, g.bs.length);
      pos.get(ap).set(g.a, x0 + Math.round((k + (w - 1) / 2) * step));
      g.bs.forEach((b, i) => pos.get(dp).set(b, x0 + (k + i) * step));
      k += w;
    }
    restA.forEach((c, i) => pos.get(ap).set(c, x0 + (k + i) * step));
    restD.forEach((c, i) => pos.get(dp).set(c, x0 + (k + i) * step));
    return pos;
  }
  posOf(card) {
    for (const pid of [0, 1]) for (const it of this.rowItems(pid)) if (it.c === card) return it;
    for (const pid of [0, 1]) for (const it of this.landItems(pid)) if (it.c === card) return it;
    if (card && card.attachedTo && card.zone === 'battlefield') { const h = this.posOf(card.attachedTo); if (h) { const i = this.attachmentsOf(card.attachedTo).indexOf(card); const b = this.tileBox(card.attachedTo, h.x, h.y); const r = this.tabRect(card.attachedTo, b, Math.min(i, 2)); return { c: card, x: r.x, y: r.y, w: r.w, h: r.h, strip: true, host: card.attachedTo }; } }
    return null;
  }
  // one tile per land, grouped by name; squeezed together when there are many
  landItems(pid) {
    const G = this.G, lands = G.lands(pid).slice().sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id);
    const sus = G.suspended(pid), susW = sus.reduce((w, c) => w + 14 + miniWidth(String(c.ctr.time || 0)), 0);
    const avail = this.othLeft(pid) - BF.x - 6 - susW, n = lands.length, y = BF[pid].land;
    const step = n <= 1 ? LSLOT : Math.min(LSLOT + 2, Math.floor((avail - LSLOT) / (n - 1)));
    return lands.map((c, i) => {
      const x = BF.x + 3 + i * step;
      return c.tapped ? { c, x, y: y + 2, w: LTH, h: LTW, land: true } : { c, x: x + 2, y, w: LTW, h: LTH, land: true };
    });
  }
  renderLandTile(c) {
    const cv = this._landCv || (this._landCv = document.createElement('canvas'));
    cv.width = LTW; cv.height = LTH; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const [light, dark] = CARD_COL.L;
    g.fillStyle = c.controller === 0 ? PAL.ink : '#602020'; g.fillRect(0, 0, LTW, LTH);
    const AH = LTH - 12; // art window, then a strip with the mana symbol
    g.drawImage(midArt(c), Math.round((MID_W - (LTW - 2)) / 2), Math.round((MID_H - AH) / 2), LTW - 2, AH, 1, 1, LTW - 2, AH);
    g.fillStyle = light; g.fillRect(1, AH + 1, LTW - 2, LTH - AH - 2); g.fillStyle = dark; g.fillRect(1, AH + 1, LTW - 2, 1);
    const sy = String(c.im.mana || '*'), mx = (LTW - 7) >> 1, my = AH + 2;
    if (/^[WUBRG]{2}$/.test(sy)) { drawManaSym(g, sy[0], mx, my); g.save(); g.beginPath(); g.rect(mx + 4, my, 4, 8); g.clip(); drawManaSym(g, sy[1], mx, my); g.restore(); }
    else drawManaSym(g, sy === 'any' ? '*' : sy, mx, my);
    if (this.fxs.some(f => f.card === c && f.kind === 'blink' && (f.t >> 2) % 2 === 0)) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(1, 1, LTW - 2, LTH - 2); }
    return cv;
  }
  drawLand(it, opts = {}) {
    const t = this.renderLandTile(it.c);
    if (opts.border) { ctx.fillStyle = opts.border; ctx.fillRect(it.x - 1, it.y - 1, it.w + 2, it.h + 2); }
    if (it.c.tapped) { ctx.save(); ctx.translate(it.x + it.w, it.y); ctx.rotate(Math.PI / 2); ctx.drawImage(t, 0, 0); ctx.restore(); ctx.fillStyle = 'rgba(24,16,40,0.25)'; ctx.fillRect(it.x, it.y, it.w, it.h); }
    else ctx.drawImage(t, it.x, it.y);
    if (opts.cursor && blinkOn()) { ctx.strokeStyle = '#f8f8f8'; ctx.lineWidth = 1; ctx.strokeRect(it.x - 1.5, it.y - 1.5, it.w + 3, it.h + 3); ctx.strokeStyle = PAL.ink; ctx.strokeRect(it.x - 2.5, it.y - 2.5, it.w + 5, it.h + 5); }
  }
  // ---- picking things by where they are ----
  // screen box of anything you can point at: a permanent, a land, an attachment tab, a suspended card, a player, a stack item
  boxOf(o) {
    if (!o) return null;
    if (o.life !== undefined && !o.def) { const h = this.sideY(o.id).head; return { x: 3, y: h + 3, w: 48, h: 48 }; }
    if (o.kind === 'spell' || o.kind === 'ability') return this.stackBoxes().get(o) || null;
    if (o.suspended) return this.suspendedBoxes().get(o) || null;
    if (o.zone !== 'battlefield') return null;
    const p = this.posOf(o); return !p ? null : p.land || p.strip ? { x: p.x, y: p.y, w: p.w, h: p.h } : this.tileBox(o, p.x, p.y);
  }
  // the stack laid out as a row of tiles across the middle of the board: the next to resolve is on the left
  stackBoxes() {
    const l = this.G.stack.slice().reverse(), n = l.length, step = n <= 1 ? 0 : Math.min(TW + 4, Math.floor((BF.w - 12 - TW) / (n - 1))), x0 = Math.round(BF.cx - ((n - 1) * step + TW) / 2);
    return new Map(l.map((it, i) => [it, { x: x0 + i * step, y: BF.mid - 20, w: TW, h: TH }]));
  }
  suspendedBoxes() {
    const out = new Map();
    for (const pid of [1, 0]) { let x = this.othLeft(pid); for (const c of this.G.suspended(pid).slice().reverse()) { const w = miniWidth(String(c.ctr.time || 0)); x -= 14 + w; out.set(c, { x: x - 1, y: BF[pid].land - 1, w: 12 + w, h: 10 }); } }
    return out;
  }
  stackSpot() { return { x: Math.round(BF.cx - TW / 2), y: BF.mid - 20, w: TW, h: TH }; }
  // where an arrow key leads from the current box. Straight ahead first; sideways at the end of a row wraps around it
  spatial(boxes, sel, dir) {
    const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2], [cx, cy] = mid(boxes[sel]), horiz = dir === 'left' || dir === 'right', sg = dir === 'right' || dir === 'down' ? 1 : -1;
    let best = -1, bs = Infinity, wrap = -1, ws = 0;
    boxes.forEach((b, i) => {
      if (i === sel) return; const [x, y] = mid(b), along = (horiz ? x - cx : y - cy) * sg, across = Math.abs(horiz ? y - cy : x - cx);
      if (along > 3) { const s = along + across * (horiz ? 4 : 1.2); if (s < bs && !(horiz && across > along * 3 + 30)) { bs = s; best = i; } }
      else if (horiz && across < 14 && along < ws) { ws = along; wrap = i; }
    });
    return best >= 0 ? best : wrap;
  }
  // arrows move by position; L and R step through everything in order, so nothing is ever out of reach
  pickNav(objs, sel) {
    if (!objs.length) return 0; sel = Math.max(0, Math.min(sel, objs.length - 1));
    const step = Input.p('l') ? -1 : Input.p('r') ? 1 : 0; if (step) { Sound.sfx('move'); return (sel + step + objs.length) % objs.length; }
    const dir = ['left', 'right', 'up', 'down'].find(k => Input.p(k)); if (!dir) return sel;
    const boxes = objs.map(o => this.boxOf(o)); if (!boxes[sel] || boxes.some(b => !b)) { Sound.sfx('move'); return (sel + (dir === 'left' || dir === 'up' ? -1 : 1) + objs.length) % objs.length; }
    const n = this.spatial(boxes, sel, dir); if (n < 0) { Sound.sfx('bump'); return sel; } Sound.sfx('move'); return n;
  }
  // gold frames on everything you can choose, a pulsing white one with an arrow on the one you're on
  drawPicks(view) {
    const objs = view.picks && view.picks(); if (!objs) return;
    const cur = view.picked(), marks = (view.highlight && view.highlight().marks) || new Map(), frameBox = (b, col, g) => { ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(b.x - g - 1.5, b.y - g - 1.5, b.w + g * 2 + 3, b.h + g * 2 + 3); ctx.strokeStyle = col; ctx.strokeRect(b.x - g - 0.5, b.y - g - 0.5, b.w + g * 2 + 1, b.h + g * 2 + 1); };
    if (!view.quietPicks) for (const o of objs) { const b = o !== cur && this.boxOf(o); if (b) frameBox(b, marks.get(o) || '#f8c830', 0); }
    const b = cur && this.boxOf(cur); if (!b) return;
    const g = 1 + ((frame >> 3) & 1); frameBox(b, '#ffffff', g); ctx.strokeStyle = marks.get(cur) || '#ffffff'; ctx.strokeRect(b.x - g + 0.5, b.y - g + 0.5, b.w + g * 2 - 1, b.h + g * 2 - 1);
    const ax = Math.round(b.x + b.w / 2), up = b.y > 14, ay = up ? b.y - 9 - g : b.y + b.h + 3 + g; for (let i = 0; i < 5; i++) { const w = up ? 4 - i : i; ctx.fillStyle = INK; ctx.fillRect(ax - w - 1, ay + i, w * 2 + 3, 1); ctx.fillStyle = '#f84838'; ctx.fillRect(ax - w, ay + i, w * 2 + 1, 1); }
  }
  drawStackRow() {
    const m = this.stackBoxes(), items = [...m].reverse(); if (!items.length) return;
    ctx.fillStyle = 'rgba(16,12,28,0.72)'; ctx.fillRect(BF.x, BF.mid - 34, BF.w, 64);
    drawMini(ctx, 'THE STACK: LEFT RESOLVES FIRST', BF.x + 5, BF.mid - 31, '#f8e070');
    for (const [it, b] of items) {
      const card = it.card || it.source; if (!card || !card.def) continue;
      ctx.fillStyle = INK; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); ctx.drawImage(this.renderTile(card, TW, TH), b.x, b.y);
      const s = it.controller === 0 ? 'YOU' : 'OPP', t = it.kind === 'ability' ? 'ABILITY' : 'SPELL', w = miniWidth(t) + 4;
      ctx.fillStyle = it.controller === 0 ? '#2860d0' : '#b82828'; ctx.fillRect(b.x, b.y + b.h + 1, b.w, 7); drawMini(ctx, fitMini(`${s} ${t}`, b.w - 4), b.x + 2, b.y + b.h + 2, '#ffffff');
    }
  }
  sideY(pid) { return pid === 1 ? { head: 0, stats: 60 } : { head: SH - 60, stats: SH - 82 }; }
  pilePos(pid) { const y = this.sideY(pid).stats; return { lib: { x: 3, y: y + 3 }, grave: { x: 28, y: y + 3 }, hand: { x: 53, y: y + 3 } }; }
  handPos(pid) { return this.pilePos(pid).hand; }
  // ---- drawing ----
  attachmentsOf(c) { return this.G.battlefield.filter(a => a.attachedTo === c && a !== c); }
  // Shandalar-style tile rendered off-screen: attachment name strips, name strip, art crop, P/T badge
  renderTile(c, W, H) {
    const G = this.G, cv = this._tileCv || (this._tileCv = document.createElement('canvas'));
    cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const hidden = c.faceDown && c.controller !== 0;
    g.fillStyle = c.controller === 0 ? PAL.ink : '#602020'; g.fillRect(0, 0, W, H);
    const top = 1; // attachments hang behind the tile as folder tabs (see drawTabs)
    const [light] = hidden || c.faceDown ? ['#a8a0b8'] : CARD_COL[cardKeyColor(c.def)];
    g.fillStyle = light; g.fillRect(1, top, W - 2, 7);
    drawMini(g, fitMini((hidden ? 'FACE-DOWN' : (c.faceDown ? 'FD ' : '') + c.name).toUpperCase(), W - 4), 2, top + 1, '#201820');
    const artY = top + 7, artH = Math.max(2, H - artY - 1);
    if (c.faceDown) { for (let yy = 0; yy < artH; yy++) for (let xx = 0; xx < W - 2; xx++) { g.fillStyle = ((xx >> 2) + (yy >> 2)) % 2 ? '#4a3878' : '#6a58a0'; g.fillRect(1 + xx, artY + yy, 1, 1); } }
    else g.drawImage(midArt(c), 16, 13 + Math.max(0, top - 1), W - 2, artH, 1, artY, W - 2, artH);
    if (this.fxs.some(f => f.card === c && f.kind === 'blink' && (f.t >> 2) % 2 === 0)) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(1, 1, W - 2, H - 2); }
    if (G.isCreature(c) && c.sick && !G.hasKW(c, 'haste') && G.active === c.controller) { g.fillStyle = INK; g.fillRect(W - 8, artY, 7, 7); drawMini(g, 'Z', W - 6, artY + 1, '#f8f8f8'); }
    const badges = [];
    const CT = { spore: 'S', javelin: 'J', arrowhead: 'A', mining: 'M', storage: 'ST', time: 'TM', stun: 'SN', oil: 'OIL', flying: 'FLY', page: 'PG', verse: 'V', m1: '-1' };
    for (const k in c.ctr) if (c.ctr[k] > 0) { const pm = /^([pm])(\d)([pm])(\d)$/.exec(k); badges.push(pm ? `${pm[1] === 'p' ? '+' : '-'}${pm[2]}/${pm[3] === 'p' ? '+' : '-'}${pm[4]}x${c.ctr[k]}` : (CT[k] || k.slice(0, 3).toUpperCase()) + (k === 'm1' ? 'x' + c.ctr[k] : c.ctr[k])); }
    if (c.regen > 0) badges.push('RG');
    if (c.isToken) badges.push('TKN');
    badges.slice(0, artH > 14 ? 2 : 1).forEach((b, i) => { const w = miniWidth(b); g.fillStyle = 'rgba(16,16,32,0.85)'; g.fillRect(1, H - 8 - i * 7, w + 2, 7); drawMini(g, b, 2, H - 7 - i * 7, '#f8f0a0'); });
    let tag, tcol = PAL.ink;
    if (G.isCreature(c)) { const p = G.power(c), t = G.toughness(c) - c.damage; tag = `${p}/${t}`; tcol = c.damage ? PAL.red : (c.counters || c.mods.some(m => m.p || m.t) ? '#206830' : PAL.ink); }
    else if (G.isPW(c)) { tag = `L${c.ctr.loyalty || 0}`; tcol = '#7038b0'; }
    else tag = G.hasSub(c, 'Aura') ? 'AURA' : G.hasSub(c, 'Equipment') ? 'EQUIP' : G.hasSub(c, 'Food') ? 'FOOD' : G.hasSub(c, 'Treasure') ? 'TREAS' : G.isType(c, 'Artifact') ? 'ARTI' : 'ENCH';
    const w = miniWidth(tag) + 4, strong = G.isCreature(c) || G.isPW(c);
    g.fillStyle = INK; g.fillRect(W - w - 1, H - 8, w + 1, 8); g.fillStyle = G.isPW(c) ? '#f0e0ff' : G.isCreature(c) ? PAL.paper : '#e8e0f0'; g.fillRect(W - w, H - 7, w - 1, 6);
    drawMini(g, tag, W - w + 1, H - 7, strong ? tcol : PAL.mid);
    return cv;
  }
  // tile footprint on screen: tapped permanents are turned 90 degrees clockwise (24 wide x 32 tall)
  tileBox(c, x, y) { return c.tapped ? { x: x + Math.floor((TW - TAPW) / 2), y, w: TAPW, h: TH } : { x, y, w: TW, h: TH }; }
  // attachments (auras, equipment) hang behind their host like hanging-file tabs: they peek out toward the middle
  // of the battlefield (above your permanents, below the opponent's), one step further out per attachment
  tabRect(host, b, i) {
    const h = 7, w = b.w - 6, x = b.x + 3 + (i % 2) * 2, out = (i + 1) * 6;
    return host.controller === 0 ? { x, y: b.y - out, w, h: h + 2 } : { x, y: b.y + b.h - h - 2 + out, w, h: h + 2 };
  }
  drawTabs(host, b) {
    const atts = this.attachmentsOf(host); if (!atts.length) return;
    const shown = atts.slice(0, 3);
    for (let i = shown.length - 1; i >= 0; i--) {
      const a = shown[i], r = this.tabRect(host, b, i), [al, ad] = CARD_COL[cardKeyColor(a.def)], up = host.controller === 0;
      ctx.fillStyle = INK; ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
      ctx.fillStyle = al; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = ad; ctx.fillRect(r.x, up ? r.y + r.h - 1 : r.y, r.w, 1);
      const label = (i === shown.length - 1 && atts.length > 3 ? '+' + (atts.length - 3) + ' ' : '') + a.name.toUpperCase();
      drawMini(ctx, fitMini(label, r.w - 2), r.x + 1, up ? r.y + 1 : r.y + 3, a.controller === host.controller ? '#201820' : '#901818');
    }
  }
  // a card exiled "until this leaves" (Oblivion Ring, Journey to Nowhere...) sits underneath its jailer, peeking out
  // toward the jailer's other row with an EXILED label
  linkedOf(c) { const t = c._linked || (c.flags && c.flags.linked); return t && t.zone === 'exile' && t.def ? t : null; }
  heldBy(card) { return this.G.battlefield.find(c => this.linkedOf(c) === card) || null; }
  drawHeld(c, b) {
    const t = this.linkedOf(c); if (!t) return;
    const onCre = this.G.isCreature(c) && !(c.attachedTo);
    const dir = (c.controller === 0) ? (onCre ? 1 : -1) : (onCre ? -1 : 1); // +1 = peek downward
    const r = { x: b.x + 2, y: b.y + dir * 9, w: b.w - 4, h: b.h };
    ctx.fillStyle = INK; ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
    ctx.fillStyle = '#5838a0'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.drawImage(midArt(t), 16, 13, r.w - 2, r.h - 10, r.x + 1, r.y + (dir > 0 ? 1 : 9), r.w - 2, r.h - 10);
    const ly = dir > 0 ? r.y + r.h - 8 : r.y + 1;
    ctx.fillStyle = '#5838a0'; ctx.fillRect(r.x, ly, r.w, 7);
    drawMini(ctx, fitMini(t.name.toUpperCase(), r.w - 2), r.x + 1, ly + 1, '#f8f0ff');
  }
  drawPerm(c, x, y, opts = {}) {
    let dy = 0;
    for (const f of this.fxs) if (f.card === c && f.kind === 'lunge') dy = Math.round(Math.sin(f.t / f.dur * Math.PI) * 6) * (c.controller === 0 ? -1 : 1);
    y += dy;
    const b = this.tileBox(c, x, y);
    this.drawTabs(c, b);
    this.drawHeld(c, b);
    if (opts.border) { ctx.fillStyle = opts.border; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); }
    if (c.tapped) {
      const t = this.renderTile(c, TH, TAPW);
      ctx.save(); ctx.translate(b.x + TAPW, b.y); ctx.rotate(Math.PI / 2); ctx.drawImage(t, 0, 0); ctx.restore();
    } else ctx.drawImage(this.renderTile(c, TW, TH), b.x, b.y);
    if (opts.border) { ctx.strokeStyle = opts.border; ctx.lineWidth = 1; ctx.strokeRect(b.x - 0.5, b.y - 0.5, b.w + 1, b.h + 1); }
    x = b.x; y = b.y;
    const TWs = b.w, THs = b.h;
    if (this.attackTargets && this.attackTargets.has(c)) { ctx.fillStyle = PAL.red; ctx.fillRect(x + 1, y + 8, 8, 7); drawMini(ctx, '!' , x + 4, y + 9, '#ffffff'); }
    if (opts.cursor && blinkOn()) { ctx.strokeStyle = '#f8f8f8'; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, TWs + 3, THs + 3); ctx.strokeStyle = PAL.ink; ctx.strokeRect(x - 2.5, y - 2.5, TWs + 5, THs + 5); }
  }
  drawSide(pid, hl) {
    const G = this.G, p = G.P(pid), { head, stats } = this.sideY(pid);
    // header: portrait, name, life
    // header (80x60): a 48px portrait, life on the right, name underneath
    box(ctx, 0, head, 80, 60);
    const id = pid === 0 ? 'player' : this.npc.name, mood = p.life <= 5 ? 'sad' : (G.P(1 - pid).life <= 5 ? 'happy' : 'normal');
    ctx.fillStyle = INK; ctx.fillRect(2, head + 2, 50, 50);
    drawPortraitBig(ctx, id, mood, 3, head + 3, 48);
    { const nm = fitMini((pid === 0 ? 'YOU' : p.name).toUpperCase(), 46); ctx.fillStyle = 'rgba(24,16,32,0.8)'; ctx.fillRect(3, head + 44, 48, 7); drawMini(ctx, nm, 27 - (miniWidth(nm) >> 1), head + 45, '#f8f0d8'); }
    const flash = this.lifeFlash[pid] && ((this.lifeFlash[pid] >> 2) & 1);
    drawD20(ctx, 61, head + 4, flash ? '#f8f8f8' : '#d83830', INK);
    const ls = String(p.life), lw = richWidth(ls) * 2;
    ctx.save(); ctx.scale(2, 2); drawText(ctx, ls, (66 - lw / 2) / 2, (head + 15) / 2, flash ? PAL.red : PAL.ink); ctx.restore();
    if (G.active === pid) { ctx.fillStyle = blinkOn() ? '#f8c040' : '#c88820'; ctx.fillRect(55, head + 32, 22, 2); }
    if (p.poison) { outlineRect(ctx, 54, head + 22, 24, 9, '#58a040'); drawMini(ctx, 'PSN' + p.poison, 56, head + 24, '#102008'); }
    let pk = 0;
    for (const col in p.pool) for (let i = 0; i < p.pool[col] && pk < 6; i++, pk++) drawManaSym(ctx, col, 54 + (pk % 3) * 8, head + 37 + Math.floor(pk / 3) * 8);
    if (hl.player === pid && blinkOn()) { ctx.strokeStyle = '#f8f8f8'; ctx.strokeRect(0.5, head + 0.5, 79, 59); ctx.strokeStyle = PAL.red; ctx.strokeRect(1.5, head + 1.5, 77, 57); }
    // stats: library, graveyard, hand
    box(ctx, 0, stats, 80, 22);
    const pp = this.pilePos(pid), n = p.library.length;
    let lx = pp.lib.x;
    const sh = this.anim && this.anim.kind === 'shuffle' && this.anim.pid === pid;
    if (sh) lx += Math.round(Math.sin(this.anim.t / 2.2) * 2);
    if (n) ctx.drawImage(BACK_SMALL(), lx, pp.lib.y); else { ctx.fillStyle = '#d8d0c0'; ctx.fillRect(pp.lib.x, pp.lib.y, 12, 16); }
    if (sh) ctx.drawImage(BACK_SMALL(), pp.lib.x - Math.round(Math.sin(this.anim.t / 2.2) * 3), pp.lib.y - (this.anim.t % 6 < 3 ? 2 : 0));
    drawMini(ctx, String(n), pp.lib.x + 13, pp.lib.y + 6, PAL.ink);
    const top = p.graveyard[p.graveyard.length - 1];
    ctx.fillStyle = '#504858'; ctx.fillRect(pp.grave.x, pp.grave.y, 12, 16);
    if (top) ctx.drawImage(ArtStore.thumbOf(top), 4, 0, 16, 24, pp.grave.x, pp.grave.y, 12, 16); else { ctx.fillStyle = '#c8c0b8'; ctx.fillRect(pp.grave.x + 1, pp.grave.y + 1, 10, 14); }
    drawMini(ctx, String(p.graveyard.length), pp.grave.x + 13, pp.grave.y + (p.exile.length ? 2 : 6), PAL.ink);
    if (p.exile.length) drawMini(ctx, 'X' + p.exile.length, pp.grave.x + 13, pp.grave.y + 10, '#6838b0'); // exile count
    const hn = p.hand.length;
    for (let i = 0; i < Math.min(3, Math.max(1, hn)); i++) { ctx.fillStyle = INK; ctx.fillRect(pp.hand.x + i * 3, pp.hand.y + 2 - i, 8, 13); ctx.fillStyle = hn ? '#8858b8' : '#d8d0c0'; ctx.fillRect(pp.hand.x + 1 + i * 3, pp.hand.y + 3 - i, 6, 11); }
    drawMini(ctx, String(hn), pp.hand.x + 16, pp.hand.y + 6, PAL.ink);
  }
  drawPreview(card) {
    const y0 = 82, h = SH - 164;
    box(ctx, 0, y0, 80, h);
    if (!card) { drawMini(ctx, 'NO CARD', 24, y0 + h / 2 - 3, PAL.mid); return; }
    ctx.fillStyle = INK; ctx.fillRect(3, y0 + 3, 74, 54); ctx.drawImage(midArt(card), 4, y0 + 4);
    const d = card.def, G = this.G, hidden = card.faceDown && card.controller !== 0;
    drawMini(ctx, fitMini(hidden ? 'FACE-DOWN' : card.name.toUpperCase(), 72), 4, y0 + 60, PAL.ink);
    if (hidden) return;
    let tl = d.types.join(' ').toUpperCase(), pt = '';
    if (d.types.includes('Creature')) pt = card.zone === 'battlefield' ? `${G.power(card)}/${G.toughness(card)}` : `${d.p}/${d.t}`.replace(/\*/g, 'X');
    drawMini(ctx, fitMini(tl, 72 - (pt ? miniWidth(pt) + 4 : 0)), 4, y0 + 67, '#6a6080');
    if (pt) drawMini(ctx, pt, 76 - miniWidth(pt), y0 + 67, PAL.ink);
    if (d.cost) { const cs = costString(d.cost); drawRich(ctx, fitCost(cs, 72), 4, y0 + 75); }
    ctx.fillStyle = '#d0c0a8'; ctx.fillRect(4, y0 + 85, 72, 1);
    wrapMini((d.oracle || '').replace(/[{}]/g, '').toUpperCase(), 72).slice(0, Math.floor((h - 92) / 7)).forEach((l, i) => drawMini(ctx, l, 4, y0 + 89 + i * 7, PAL.ink));
  }
  drawPhases() {
    const G = this.G, x = 80;
    ctx.fillStyle = '#28283c'; ctx.fillRect(x, 0, 14, BF.h);
    ctx.fillStyle = INK; ctx.fillRect(x, 0, 14, 12); const tt = 'T' + G.turn;
    drawMini(ctx, tt, x + 7 - miniWidth(tt) / 2, 3, '#f8e070');
    const cur = LAMP_OF[G.step] || G.step, lit = G.active === 0 ? '#58c8f8' : '#f87858';
    LAMPS.forEach(([k, lab], i) => {
      const y = 13 + i * 14, on = k === cur;
      ctx.fillStyle = INK; ctx.fillRect(x + 1, y, 12, 13);
      ctx.fillStyle = on ? lit : '#404060'; ctx.fillRect(x + 2, y + 1, 10, 11);
      if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 1, 10, 1); }
      const ic = PHASE_ICON[k]; ctx.fillStyle = on ? INK : '#9098c0';
      ic.forEach((r, yy) => { for (let k2 = 0; k2 < 7; k2++) if (r[k2] === '#') ctx.fillRect(x + 4 + k2, y + 3 + yy, 1, 1); });
      if (k === 'main1' || k === 'main2') { ctx.fillStyle = on ? '#ffffff' : '#c8d0f0'; drawMini(ctx, k === 'main1' ? '1' : '2', x + 10, y + 7, on ? '#ffffff' : '#c8d0f0'); }
    });
  }
  drawBoard(hl = {}, top = null) {
    const G = this.G;
    // battlefield wallpaper in each player's colour
    ctx.fillStyle = manaWallpaper(ctx, DECK_INFO[this.npc.deck].cols[0]); ctx.fillRect(BF.x, 0, BF.w, BF.mid - 1);
    ctx.fillStyle = manaWallpaper(ctx, DECK_INFO[SAVE.deck].cols[0]); ctx.fillRect(BF.x, BF.mid + 1, BF.w, BF.h - BF.mid - 1);
    ctx.fillStyle = INK; ctx.fillRect(BF.x, BF.mid - 1, BF.w, 2); ctx.fillStyle = '#f8d870'; ctx.fillRect(BF.x, BF.mid - 1, BF.w, 1);
    ctx.fillStyle = '#28283c'; ctx.fillRect(0, 0, 80, SH);
    this.drawSide(1, hl); this.drawSide(0, hl);
    this.drawLog();
    this.drawPreview(this.previewCard(top, hl));
    this.drawPhases();
    for (const pid of [1, 0]) for (const it of this.landItems(pid)) {
      const border = hl.marks && hl.marks.has(it.c) ? hl.marks.get(it.c) : null;
      this.drawLand(it, { border, cursor: hl.obj === it.c });
      if (hl.set && hl.set.has(it.c) && hl.obj !== it.c) { ctx.fillStyle = '#f8f8f8'; ctx.fillRect(it.x + it.w / 2 - 3, it.y - 3, 6, 2); }
    }
    // suspended cards (right end of the land row): icon + time counters
    for (const pid of [1, 0]) {
      const sus = G.suspended(pid), y = BF[pid].land;
      let x = this.othLeft(pid);
      for (const c of sus.slice().reverse()) {
        const s = String(c.ctr.time || 0); x -= 10 + miniWidth(s) + 4;
        ctx.fillStyle = '#5838a0'; ctx.fillRect(x - 1, y - 1, 12 + miniWidth(s), 10);
        ctx.drawImage(ArtStore.thumbOf(c), 0, 0, THUMB, THUMB, x, y, 8, 8);
        drawMini(ctx, s, x + 10, y + 1, '#f8f0ff');
        if (hl.obj === c && blinkOn()) { ctx.strokeStyle = PAL.ink; ctx.strokeRect(x - 1.5, y - 1.5, 13 + miniWidth(s), 11); }
      }
    }
    if (G.stack.length) {
      const s = 'STACK ' + G.stack.length, w = miniWidth(s) + 6;
      const R0 = BF.x + BF.w;
      ctx.fillStyle = INK; ctx.fillRect(R0 - w - 2, BF.mid - 5, w, 10); ctx.fillStyle = blinkOn() ? '#f8e070' : '#c8a830'; ctx.fillRect(R0 - w - 1, BF.mid - 4, w - 2, 8);
      drawMini(ctx, s, R0 - w + 2, BF.mid - 3, PAL.ink);
    }
    for (const pid of [1, 0]) for (const it of this.rowItems(pid)) {
      let border = null;
      if (G.combat) {
        if (G.combat.attackers.some(a => a.c === it.c)) border = PAL.red;
        if (G.combat.attackers.some(a => a.blockers.includes(it.c))) border = '#2860d0';
      }
      if (hl.marks && hl.marks.has(it.c)) border = hl.marks.get(it.c);
      this.drawPerm(it.c, it.x, it.y, { border, cursor: hl.obj === it.c });
      const bx = this.tileBox(it.c, it.x, it.y);
      if (hl.set && hl.set.has(it.c) && hl.obj !== it.c) { ctx.fillStyle = '#f8f8f8'; ctx.fillRect(bx.x + bx.w / 2 - 3, bx.y - 3, 6, 2); }
      // attachments: cursor / target markers on their name strips
      this.attachmentsOf(it.c).slice(0, 3).forEach((a, i) => {
        const r = this.tabRect(it.c, bx, i);
        const mark = (col) => { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3); };
        if (hl.obj === a && blinkOn()) mark('#f8f8f8');
        else if (hl.set && hl.set.has(a)) mark(blinkOn() ? '#f8f8f8' : '#f8e050');
        else if (hl.marks && hl.marks.has(a)) mark(hl.marks.get(a));
      });
    }
    // floating numbers
    for (const f of this.fxs) if (f.kind === 'float') {
      let x, y;
      if (f.card) { const p = this.posOf(f.card); if (!p) continue; x = p.x + TW / 2; y = p.y + 8; }
      else { x = 66; y = this.sideY(f.pid).head + 20; }
      y -= Math.round(f.t / 3);
      const w = richWidth(f.text);
      ctx.fillStyle = PAL.ink; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 9);
      drawText(ctx, f.text, x - w / 2, y, f.col === PAL.red ? '#ff8070' : '#80f090');
    }
  }
  // what the spell or ability on top of the stack (or in the pop-up) is aimed at
  currentTargets() {
    const G = this.G, a = this.anim, item = a && a.kind === 'cast' && a.item ? a.item : G.stack[G.stack.length - 1];
    const out = { cards: new Set(), players: new Set(), spells: new Set(), item };
    if (!item || !item.targets) return out;
    for (const t of item.targets) {
      const o = t && t.o; if (!o) continue;
      if (o.life !== undefined && o.id !== undefined && !o.def) out.players.add(o.id);
      else if (o.kind === 'spell' || o.kind === 'ability') out.spells.add(o);
      else if (o.zone === 'battlefield') out.cards.add(o);
    }
    return out;
  }
  drawTargetMarks() {
    const T = this.currentTargets(); if (!T.item) return;
    const on = (frame >> 3) & 1, col = on ? '#f8f040' : '#f84838', mine = T.item.controller === 0;
    const reticle = (x, y, w, h) => {
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x - 3.5, y - 3.5, w + 7, h + 7);
      ctx.strokeStyle = col; ctx.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
      ctx.fillStyle = col; for (const [cx, cy] of [[x - 4, y - 4], [x + w + 1, y - 4], [x - 4, y + h + 1], [x + w + 1, y + h + 1]]) ctx.fillRect(cx, cy, 3, 3);
    };
    for (const c of T.cards) { const p = this.posOf(c); if (!p) continue; const b = p.land || p.strip ? p : this.tileBox(c, p.x, p.y); reticle(b.x, b.y, b.w, b.h); }
    for (const pid of T.players) { const h = this.sideY(pid).head; reticle(3, h + 3, 74, 54); }
    if (T.spells.size) { const s = 'TARGETS A SPELL', w = miniWidth(s) + 6; ctx.fillStyle = INK; ctx.fillRect(LOG.x - w - 2, BF.mid + 6, w, 9); ctx.fillStyle = col; ctx.fillRect(LOG.x - w - 1, BF.mid + 7, w - 2, 7); drawMini(ctx, s, LOG.x - w + 2, BF.mid + 8, INK); }
    if (!mine && !this.anim) { const n = T.cards.size + T.players.size + T.spells.size; if (n) { const s = n === 1 ? 'TARGET' : `${n} TARGETS`; drawMini(ctx, s, BF.x + 4, BF.mid + 3, PAL.red); } }
  }
  previewCard(top, hl) {
    if (top && top.preview) { const c = top.preview(); if (c) return c; }
    if (top && top.picks && top.picks()) { const o = top.picked(), c = o && (o.def ? o : o.card || o.source); if (c && c.def) return c; }
    if (hl.obj && hl.obj.def) return hl.obj;
    const st = this.G.stack[this.G.stack.length - 1];
    if (st && (st.card || st.source)) return st.card || st.source;
    return this.lastCard || null;
  }
  // opening coin flip: you call HEADS; the coin is tossed, spins (slowing down) and lands on the winner's face.
  // Heads (gold) shows a Black Lotus, tails (copper) the five dots of the card back's pentagon.
  drawCoin(a) {
    const T = 84, t = Math.min(a.t, T), cx = BF.cx, cy0 = BF.mid - 4, R = 22;
    const up = t < T ? Math.sin(t / T * Math.PI) * 52 : 0, cy = Math.round(cy0 - up);
    // the spin angle eases out so the final face is the winner's (an even number of half turns for you)
    const turns = 9 + (a.winner === 0 ? 0 : 0.5), ang = turns * Math.PI * 2 * (1 - Math.pow(1 - t / T, 2.2));
    const cs = Math.cos(ang), w = Math.max(1, Math.round(R * Math.abs(cs))), mine = cs >= 0;
    ctx.fillStyle = 'rgba(16,16,32,0.35)'; ctx.fillRect(cx - Math.round(R * (1 - up / 80)), cy0 + R + 4, Math.round(2 * R * (1 - up / 80)), 3);
    const rim = mine ? '#8a6010' : '#5a2c14', face = mine ? '#f0c040' : '#b8703c', hi = mine ? '#f8e890' : '#e0a070';
    pxEll(ctx, cx, cy, w + 1, R + 1, INK); pxEll(ctx, cx, cy, w, R, rim); if (w > 2) pxEll(ctx, cx, cy, w - 2, R - 2, face);
    if (w >= R - 4) { // face-on enough to show the portrait
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, w - 4, R - 4, 0, 0, Math.PI * 2); ctx.clip();
      if (mine && ArtStore.coin) ctx.drawImage(ArtStore.coin, cx - 19, cy - 19); else ctx.drawImage(mine ? lotusSprite() : pentagonSprite(), cx - 17, cy - 18);
      ctx.restore();
      ctx.strokeStyle = hi; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, w - 3.5, R - 3.5, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (w > 3) { ctx.fillStyle = hi; ctx.fillRect(cx - Math.floor(w / 3), cy - R + 4, 2, 2 * R - 8); }
    const label = a.t < T ? 'YOU CALL HEADS...' : (a.winner === 0 ? 'HEADS! YOU WIN THE FLIP!' : `TAILS! ${this.G.P(1).name.toUpperCase()} WINS THE FLIP!`);
    const lw = richWidth(label) + 16, ly = cy0 + R + 12;
    box(ctx, cx - lw / 2, ly, lw, 18); drawText(ctx, label, cx - richWidth(label) / 2, ly + 5, a.t < T ? PAL.ink : a.winner === 0 ? PAL.green : PAL.red);
  }
  drawAnim() {
    const a = this.anim; if (!a) return;
    if (a.kind === 'draw') {
      const pp = this.pilePos(a.pid), from = pp.lib, to = pp.hand;
      for (let k = 0; k < a.n; k++) {
        const t = (a.t - k * 5) / 10; if (t <= 0 || t >= 1) continue;
        const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 14;
        ctx.drawImage(BACK_SMALL(), Math.round(x), Math.round(y));
      }
    }
    if (a.kind === 'coin') this.drawCoin(a);
    if (a.kind === 'spellfx') drawSpellFx(this, a);
    if (a.kind === 'shuffle') {
      const name = a.pid === 0 ? 'YOU' : this.G.P(1).name;
      const s = `${name} ${a.pid === 0 ? 'shuffle' : 'shuffles'} the deck...`;
      box(ctx, BF.cx - (richWidth(s) + 16) / 2, BF.mid - 10, richWidth(s) + 16, 20);
      drawText(ctx, s, BF.cx - richWidth(s) / 2, BF.mid - 4);
    }
    if (a.kind === 'step') {
      const t = a.t, k = Math.min(1, t / 5, (a.dur - t) / 5), mine = a.pid === 0;
      if (k > 0) {
        const w = richWidth(a.label) + 20, cx = BF.cx, y = BF.mid - 8 + Math.round((1 - k) * 6);
        ctx.fillStyle = INK; ctx.fillRect(cx - w / 2 - 1, y - 1, w + 2, 18); ctx.fillStyle = mine ? '#f8e8c0' : '#e8d0f0'; ctx.fillRect(cx - w / 2, y, w, 16);
        ctx.fillStyle = mine ? '#c84838' : '#6848a8'; ctx.fillRect(cx - w / 2, y, 4, 16); ctx.fillRect(cx + w / 2 - 4, y, 4, 16);
        drawText(ctx, a.label, cx - richWidth(a.label) / 2, y + 4, PAL.ink);
      }
    }
    if (a.kind === 'leave') {
      const t = a.t;
      for (const c of a.cards) {
        const p = this.posOf(c); if (!p) continue;
        const b = p.strip || p.land ? { x: p.x, y: p.y, w: p.w, h: p.h } : this.tileBox(c, p.x, p.y);
        if (t < 12) { if ((t >> 1) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(b.x, b.y, b.w, b.h); } }
        else {
          const k = Math.min(1, (t - 12) / 20);
          ctx.fillStyle = `rgba(40,8,16,${0.25 + 0.55 * k})`; ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = '#f8f0e0';
          for (let i = 0; i < 6; i++) { const sx = b.x + ((i * 7 + 3) % b.w), sy = b.y + Math.round(((i * 5) % b.h) + k * 10 * (1 + i % 3)); if (sy < b.y + b.h + 8) ctx.fillRect(sx, sy, 2, 2); }
          ctx.strokeStyle = '#f84838'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x + 3, b.y + 3); ctx.lineTo(b.x + b.w - 3, b.y + b.h - 3); ctx.moveTo(b.x + b.w - 3, b.y + 3); ctx.lineTo(b.x + 3, b.y + b.h - 3); ctx.stroke();
        }
        const lab = a.reason, lw = miniWidth(lab) + 6, lx = Math.round(b.x + b.w / 2 - lw / 2), ly = c.controller === 0 ? b.y - 9 : b.y + b.h + 1;
        ctx.fillStyle = INK; ctx.fillRect(lx, ly, lw, 8); ctx.fillStyle = '#c82828'; ctx.fillRect(lx + 1, ly + 1, lw - 2, 6); drawMini(ctx, lab, lx + 3, ly + 1, '#fff8e0');
      }
    }
    if (a.kind === 'turn') {
      const t = a.t, pop = Math.min(1, t / 6), out = Math.min(1, (a.dur - t) / 6), k = pop * out;
      const mine = a.pid === 0, txt = mine ? 'YOUR TURN' : `${this.G.P(1).name}'S TURN`;
      ctx.fillStyle = `rgba(16,12,24,${0.35 * k})`; ctx.fillRect(0, 0, SW, SH);
      if (k > 0.5) {
        const cy = BF.mid - 4 + Math.round((1 - pop) * 10), cx = BF.cx;
        plaque(ctx, cx, cy, txt, mine ? PLAQUE_MINE : PLAQUE_OPP, richWidth(txt) * 2 + 14 <= BF.w - 4 ? 2 : 1);
        const sub = `TURN ${this.G.turn}`, sw = miniWidth(sub) + 8;
        ctx.fillStyle = INK; ctx.fillRect(cx - sw / 2, cy + 14, sw, 9); ctx.fillStyle = PAL.paper; ctx.fillRect(cx - sw / 2 + 1, cy + 15, sw - 2, 7);
        drawMini(ctx, sub, cx - miniWidth(sub) / 2, cy + 16, PAL.ink);
      }
    }
    if (a.kind === 'cast' || a.kind === 'drew') {
      const card = a.kind === 'cast' ? a.card : a.cards[a.idx];
      const cap = a.kind === 'cast' ? `${this.G.P(1).name} PLAYS` : `YOU DREW${a.cards.length > 1 ? ` (${a.idx + 1}/${a.cards.length})` : ''}`;
      if (a.kind === 'cast' && a.winX === undefined) { // keep the window clear of the cards it targets
        const boxes = [...this.currentTargets().cards].map(c => this.posOf(c)).filter(Boolean).map(p => [p.x - 4, p.x + (p.w || TW) + 4]);
        const cover = (x) => boxes.reduce((n, [l, r]) => n + Math.max(0, Math.min(r, x + CW.w) - Math.max(l, x)), 0);
        a.winX = [CW.x, BF.x + 4, BF.x + BF.w - CW.w - 4].reduce((best, x) => cover(x) < cover(best) ? x : best);
      }
      drawCardWindow(a, card, cap, a.kind === 'drew' ? `You drew ${card.name}.` : null);
    }
  }
  // game log down the right edge: the newest lines at the bottom, older ones fading
  drawLog() {
    const x = LOG.x, w = LOG.w, h = LOG.h;
    box(ctx, x, 0, w, h);
    drawMini(ctx, 'GAME LOG', x + 6, 5, PAL.frame);
    ctx.fillStyle = '#d0c0a8'; ctx.fillRect(x + 4, 12, w - 8, 1);
    const lines = [];
    const plain = (m) => String(m).replace(/\{([^}]+)\}/g, '$1').toUpperCase();
    for (const m of this.msgs.slice(-40)) { const ws = wrapMini(plain(m), w - 14); ws.forEach((l, i) => lines.push({ l, first: i === 0 })); }
    const maxL = Math.floor((h - 20) / 7), show = lines.slice(-maxL);
    show.forEach((o, i) => {
      const age = show.length - 1 - i, col = age < 3 ? PAL.ink : age < 10 ? PAL.mid : '#a8a0b0';
      drawMini(ctx, (o.first ? '' : ' ') + o.l, x + 5, 16 + i * 7, col);
    });
  }
  drawMessages() {
    panel(L.panel);
    const lines = [];
    for (const m of this.msgs.slice(-9)) lines.push(...wrapRich(m, PTW));
    textLines(lines.slice(-8), 7, L.panel + 4);
    if (this.pendingSay && blinkOn()) drawText(ctx, '▼', PTR - 5, 151);
  }
  draw() {
    if (this.intro) return this.drawFaceOff('intro');
    if (this.result && this.resultT !== undefined && this.resultT > 40) return this.drawFaceOff('result');
    const top = this.views[this.views.length - 1];
    this.drawBoard(top && top.highlight && !top.full ? top.highlight() : {}, top);
    if (top && top.full) { ctx.fillStyle = 'rgba(8,8,24,0.6)'; ctx.fillRect(0, 0, SW, SH); ctx.save(); ctx.translate((SW - 320) >> 1, (SH - 200) >> 1); top.draw(); ctx.restore(); } // full views are 320x200 windows
    else {
      this.drawTargetMarks();
      if (top && (top.showStack || (top.picks && top.picks() && top.picks().some(o => o.kind === 'spell' || o.kind === 'ability')))) this.drawStackRow();
      if (top && top.picks) this.drawPicks(top);
      if (top && top.bigPreview) { const c = top.bigPreview(); if (c) this.drawBigPreview(c); }
      ctx.save(); ctx.translate(80, SH - 160); if (top) top.draw(); else this.drawMessages(); ctx.restore();
    }
    this.drawAnim();
    if (this.result) {
      const t = { win: 'YOU WIN!', lose: 'YOU LOSE...', draw: 'DRAW', error: 'ENGINE ERROR' }[this.result];
      plaque(ctx, BF.cx, BF.mid, t, this.result === 'win' ? PLAQUE_WIN : PLAQUE_LOSE, 2);
    }
  }
  // large card preview over the battlefield (used while browsing the hand): same art size as the card detail
  drawBigPreview(card) {
    const G = this.G, d = card.def, w = 240, x0 = BF.cx - w / 2, oy = 40;
    box(ctx, x0, oy + 2, w, 170);
    const ax = x0 + Math.round((w - ART_W - 2) / 2);
    drawArtPanel(card, ax, oy + 5);
    if (d.cost) { const cs = costString(d.cost), cw = richWidth(cs); ctx.fillStyle = PAL.paper; ctx.fillRect(ax + ART_W - cw - 2, oy + 6, cw + 3, 9); drawRich(ctx, cs, ax + ART_W - cw, oy + 7); }
    wrapRich(d.oracle || '', w - 14).slice(0, 4).forEach((l, i) => drawRich(ctx, l, x0 + 7, oy + 135 + i * 8));
    const tl = (d.super.length ? d.super.join(' ') + ' ' : '') + d.types.join(' ') + (d.sub.length ? ' - ' + d.sub.join(' ') : '');
    const pt = d.types.includes('Creature') ? `${d.p}/${d.t}`.replace(/\*/g, 'X') : (G.isPW(card) && d.loyalty ? `L${d.loyalty}` : '');
    drawRich(ctx, fit(tl, w - 16 - (pt ? richWidth(pt) + 6 : 0)), x0 + 6, oy + 124, '#585068');
    if (pt) drawText(ctx, pt, x0 + w - 6 - richWidth(pt), oy + 124);
  }
  drawFaceOff(mode) {
    const t = mode === 'intro' ? this.intro.t : this.resultT - 40, me = SAVE.deck, them = this.npc.deck;
    ctx.fillStyle = boardPattern(ctx, 'paper'); ctx.fillRect(0, 0, SW, SH);
    const ox0 = (SW - 320) >> 1, oy0 = (SH - 200) >> 1;
    ctx.save(); ctx.translate(ox0, oy0);
    // diagonal band, extended past the 320x200 area to the screen edges
    const band = (off, col) => { const k = 88 / 320, xl = -ox0, xr = 320 + ox0; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(xl, 132 + off - xl * k); ctx.lineTo(xl, 150 - off - xl * k); ctx.lineTo(xr, 150 - off - xr * k); ctx.lineTo(xr, 132 + off - xr * k); ctx.fill(); };
    band(-1, INK); band(0, '#c83820'); band(2, '#f08838'); band(5, '#f8c060');
    const slide = Math.max(0, 1 - t / 14), moodMe = mode === 'result' ? (this.result === 'win' ? 'happy' : this.result === 'lose' ? 'sad' : 'normal') : 'normal';
    const moodOpp = mode === 'result' ? (this.result === 'lose' ? 'happy' : this.result === 'win' ? 'sad' : 'normal') : 'normal';
    const ox = 200 + Math.round(slide * 130), px = 24 - Math.round(slide * 130);
    drawPortrait(ctx, this.npc.name, moodOpp, ox, 8, 2);
    drawPortrait(ctx, 'player', moodMe, px, 52, 2);
    // names & decks
    const nameBox = (x, y, name, deck) => {
      const info = DECK_INFO[deck], w = Math.max(richWidth(name), miniWidth(info.name)) + 12 + info.cols.length * 8;
      box(ctx, x, y, w, 24);
      drawText(ctx, name, x + 6, y + 5, PAL.frame);
      info.cols.forEach((c, i) => drawManaSym(ctx, c, x + 6 + i * 8, y + 14));
      drawMini(ctx, info.name, x + 7 + info.cols.length * 8, y + 15, PAL.ink);
    };
    if (slide === 0) { nameBox(8, 8, this.npc.name, them); nameBox(132, 124, 'YOU', me); }
    if (mode === 'intro') {
      if (t > 14) { const vs = Math.min(1, (t - 14) / 6); if (vs > 0.5) plaque(ctx, 160, 88, 'VS', PLAQUE_WIN, 2); }
      box(ctx, 0, 160, 320, 40);
      drawText(ctx, 'DUEL START!', 8, 167, PAL.red);
      drawRich(ctx, fit(`${DECK_INFO[me].kind === 'theme deck' ? 'Theme' : DECK_INFO[me].kind === 'custom deck' ? 'Custom' : DECK_INFO[me].kind === 'club deck' ? 'Club' : 'Starter'} deck duel vs ${this.npc.name}${this.npc.title ? ', ' + titleCase(this.npc.title) : ''}.`, 300), 8, 180);
      if (t > 24 && blinkOn()) drawText(ctx, '▼', 306, 190);
    } else {
      if (t > 14) {
        const won = this.result === 'win', lost = this.result === 'lose';
        if (won || lost) { plaque(ctx, px + 48, 150, won ? 'WIN' : 'LOSE', won ? PLAQUE_WIN : PLAQUE_LOSE, 1); plaque(ctx, ox + 48, 115, won ? 'LOSE' : 'WIN', won ? PLAQUE_LOSE : PLAQUE_WIN, 1); }
      }
      box(ctx, 0, 160, 320, 40);
      const title = { win: 'YOU WIN THE DUEL!', lose: 'YOU LOST THE DUEL...', draw: 'THE DUEL IS A DRAW', error: 'ENGINE ERROR' }[this.result];
      drawText(ctx, title, 8, 167, this.result === 'win' ? PAL.red : PAL.ink);
      if (this.unlocked) drawRich(ctx, fit(`New portrait: ${this.unlocked.toUpperCase()} WIZARD! (START > PORTRAIT)`, 296), 8, 180, PAL.red);
      else drawRich(ctx, `Life: YOU ${this.G.P(0).life} - ${this.npc.name} ${this.G.P(1).life}   Turn ${this.G.turn}`, 8, 180);
      if (blinkOn()) drawText(ctx, '▼', 306, 190);
    }
    ctx.restore();
  }
  // ---- manual mana: tap a land (or other mana source) and leave the mana floating in your pool ----
  manaOf(card) { return this.G.manaSources(0).filter(s => s.c === card && !s.storage && !s.pool && !s.extra); }
  canTapForMana(card) {
    return !!(this.req && this.req.type === 'priority' && card.controller === 0 && !card.tapped && (!card.im.manaFor || card.im.fxMana) && this.manaOf(card).length);
  }
  tapForMana(card) {
    const G = this.G, src = this.manaOf(card); if (!src.length) return;
    const col = src[0].col, n = src.length;
    const apply = src[0].alts ? (c) => { G.payPlan([{ ...src[0], use: c }]).then(() => { G.addPool(0, c, 1); Sound.sfx('land'); return G.flushMana(); }); } : (c) => { G.payPlan([{ ...src[0], use: c }]).then(() => { G.addPool(0, c, n); Sound.sfx('land'); return G.flushMana(); }); };
    const opts = col === 'any' ? ['W', 'U', 'B', 'R', 'G'] : (/^[WUBRGC]{2,}$/.test(col) ? col.split('') : null);
    if (!opts) { apply(col); return; }
    this.views.push(new ListView(this, `${card.name}: add which color?`, opts.map(c => ({ label: `{${c}} ${COLOR_NAME[c] ? COLOR_NAME[c].toUpperCase() : 'COLORLESS'}`, obj: c })),
      { cancelable: true, onPick: (o) => { this.views.pop(); apply(o.obj); }, onCancel: () => this.views.pop() }));
  }
  // casting or activating with mana floating: ask whether to spend it
  withPool(fn) {
    const pool = poolString(this.G.P(0).pool);
    if (!pool) { fn(); return; }
    this.views.push(new ListView(this, `Spend your floating mana ${pool}?`, [{ label: 'YES, SPEND IT FIRST', obj: true }, { label: 'NO, TAP OTHER SOURCES', obj: false }],
      { cancelable: true, onPick: (o) => { if (!o.obj) this.G.P(0).noPool = true; fn(); }, onCancel: () => this.views.pop() }));
  }
  actionsFor(card) {
    if (!this.req || this.req.type !== 'priority') return [];
    const G = this.G, out = [];
    if (this.canTapForMana(card)) out.push({ label: 'TAP FOR MANA', short: 'TAP', fn: () => this.tapForMana(card) });
    for (const a of this.req.actions) {
      if (a.card !== card) continue;
      if (a.kind === 'land') out.push({ label: 'PLAY LAND', short: 'PLAY', fn: () => this.answer(a) });
      if (a.kind === 'cast') {
        const v = a.v; let label;
        const cst = () => costString(G.spellCost(0, card, v)) || '{0}';
        const xc = () => { const l = G.fxCosts(card, v).flatMap(k => k.parts.map(q => q.label)); return cst() + (l.length ? ', ' + l.join(', ').toUpperCase() : ''); };
        if (v.may) label = (v.free ? 'CAST FOR FREE' : 'CAST FROM ' + v.from.toUpperCase() + ' ' + cst()) + (v.mode !== undefined ? ': ' + card.im.modes[v.mode].label.toUpperCase() : '') + (v.kicked ? ' KICKED' : '');
        else if (v.free) label = 'CAST FREE (OMNISCIENCE)';
        else if (v.suspend) label = 'SUSPEND';
        else if (v.morph) label = 'CAST FACE DOWN {3}';
        else if (v.buyback) label = 'BUYBACK ' + xc();
        else if (v.altCost) label = 'CAST ALT. COST ' + xc();
        else if (v.gyCast || v.muldrotha) label = 'CAST FROM GRAVE ' + cst();
        else if (v.from === 'exile' && v.mode === undefined) label = 'CAST FROM EXILE ' + cst();
        else if (v.flashed) label = 'CAST AS AN INSTANT ' + xc();
        else if (v.kicked) label = 'CAST KICKED ' + xc() + (v.mode !== undefined ? ': ' + card.im.modes[v.mode].label.toUpperCase() : '');
        else if (v.alt === 'sac') label = 'CAST (SAC A CREATURE)';
        else if (v.alt === 'pay') label = 'CAST (PAY ' + costString(G.spellCost(0, card, v)) + ')';
        else if (v.flashback) label = 'FLASHBACK ' + xc();
        else if (v.mode !== undefined) label = 'MODE: ' + card.im.modes[v.mode].label.toUpperCase();
        else if (v.from === 'library') label = 'CAST FROM LIBRARY';
        else label = 'CAST ' + (card.im.fxAdd ? xc() : costString(G.spellCost(0, card, v)));
        out.push({ label, short: richWidth(label) > 100 ? 'CAST' : label, fn: () => this.withPool(() => this.answer(a)) });
      }
      if (a.kind === 'discard') out.push({ label: 'DISCARD IT', short: 'DISCARD', fn: () => this.answer(a) });
      if (a.kind === 'ability') out.push({ label: a.ab.label, short: 'USE', fn: () => (a.ab.cost ? this.withPool.bind(this) : (f) => f())(() => { this.activating = true; this.answer(a); }) });
    }
    return out;
  }
}
function panel(y) { box(ctx, 0, y, PNL_W, 160 - y); }
function poolString(pool) { let s = ''; for (const c of ['W', 'U', 'B', 'R', 'G', 'C']) for (let i = 0; i < (pool[c] || 0); i++) s += `{${c}}`; return s; }

// ---------------- duel views ----------------
class MenuView {
  foeHand() { const G = this.d.G; return G.P(1).hand.length > 0 && (G.controls(0, c => c.name === 'Telepathy') || G.P(1).hand.some(c => G.hit('Look', c))); }
  constructor(d) { this.d = d; this.sel = 0; this.opts = null; }
  items() {
    const G = this.d.G, myTurn = G.active === 0;
    let pass = 'PASS';
    if (myTurn && !G.stack.length) pass = G.step === 'main1' ? 'COMBAT' : G.step === 'main2' ? 'END TURN' : 'PASS';
    if (G.stack.length) pass = 'RESOLVE';
    // FOE GRAVE: only while you may play cards from there (Shaman's Trance). With FOE HAND shown too it takes EXILE's place (SELECT in the graveyard shows exile)
    const fg = !!G.hit('Trance', 0), fh = this.foeHand();
    return ['HAND', 'FIELD', 'GRAVE', fg && fh ? 'FOE GRAVE' : 'EXILE', 'LOG', pass, 'STACK', 'OPTIONS', 'CONCEDE', ...(fh ? ['FOE HAND'] : fg ? ['FOE GRAVE'] : [])];
  }
  update() {
    const d = this.d, n = this.items().length; // two rows of five (the last slot shows the opponent's hand when you may see it)
    if (Input.p('left')) { this.sel = (this.sel + n - 1) % n; Sound.sfx('move'); }
    if (Input.p('right')) { this.sel = (this.sel + 1) % n; Sound.sfx('move'); }
    if (Input.p('up') || Input.p('down')) { this.sel = this.sel < 5 ? Math.min(n - 1, this.sel + 5) : this.sel - 5; Sound.sfx('move'); }
    if (Input.p('start')) { Sound.sfx('select'); d.answer({ kind: 'pass' }); return; }
    if (Input.p('select')) { d.views.push(new HandView(d)); return; }
    if (Input.p('l')) { Sound.sfx('select'); d.views.push(new FieldView(d)); return; }
    if (Input.p('r')) { Sound.sfx('select'); d.views.push(new LogView(d)); return; }
    if (pA()) {
      const it = this.items()[this.sel];
      if (it === 'HAND') d.views.push(new HandView(d));
      else if (it === 'FIELD') d.views.push(new FieldView(d));
      else if (it === 'GRAVE') d.views.push(new GraveView(d));
      else if (it === 'FOE GRAVE') d.views.push(new GraveView(d, 1));
      else if (it === 'EXILE') { const v = new GraveView(d); v.exile = true; d.views.push(v); }
      else if (it === 'LOG') d.views.push(new LogView(d));
      else if (it === 'FOE HAND') d.views.push(new ListView(d, `${d.G.P(1).name}'s hand`, d.G.P(1).hand.map(o => ({ label: o.name, right: '', obj: o })), { cancelable: true, onPick: (o) => d.views.push(new CardDetailView(d, o.obj, [])), onCancel: () => d.views.pop() }));
      else if (it === 'STACK') d.views.push(new StackView(d));
      else if (it === 'OPTIONS') { const ov = new OptionsView(() => d.views.pop()); d.views.push({ full: true, update: () => ov.update(), draw: () => ov.draw() }); }
      else if (it === 'CONCEDE') d.views.push(new ConfirmView(d, 'Concede this duel?', () => { d.conceded = true; d.G.P(0).lost = true; d.G.over = true; d.G.winner = 1; d.answer({ kind: 'pass' }); if (d.pendingSay) { d.pendingSay.res(); d.pendingSay = null; } if (d.anim) { const a = d.anim; d.anim = null; a.res(); } }));
      else d.answer({ kind: 'pass' });
    }
  }
  draw() {
    const G = this.d.G;
    panel(L.panel);
    let prompt;
    const top = G.stack[G.stack.length - 1];
    if (top && top.controller !== 0) prompt = top.kind === 'spell' ? `${G.P(1).name} casts ${top.name}. Respond?` : top.trigger ? `${top.name}'s ability triggers. Respond?` : `${G.P(1).name} activates ${top.name}. Respond?`;
    else if (G.active === 0) prompt = `Your ${PHASE_NAME[G.step]}. What will you do?`;
    else prompt = `${G.P(1).name}'s ${PHASE_NAME[G.step]}. Act?`;
    drawText(ctx, fit(prompt, PTW), 7, L.panel + 5, PAL.frame);
    this.items().forEach((s, i) => {
      const x = 16 + (i % 5) * 76, y = L.panel + 16 + Math.floor(i / 5) * 11;
      const empty = (s === 'STACK' && !G.stack.length) || (s === 'EXILE' && !G.P(0).exile.length && !G.P(1).exile.length);
      const live = s === 'FOE GRAVE' && (this.d.req.actions || []).some(a => a.card.zone === 'graveyard' && a.card.owner === 1); // something there can be played now
      drawText(ctx, s, x, y, empty ? PAL.mid : live ? PAL.green : PAL.ink);
      if (i === this.sel) drawText(ctx, '▶', x - 8, y);
    });
    drawMini(ctx, 'START: ' + this.items()[5] + '   SELECT: HAND   L: FIELD   R: LOG' + (G.stack.length ? '   STACK: READ WHAT WAS CAST' : ''), 7, 152, PAL.mid);
  }
}
// ---- hand order: SELECT in the hand cycles drawn -> card type -> mana cost (remembered between duels) ----
const HAND_SORTS = ['drawn', 'type', 'cost'], HAND_SORT_NAME = { drawn: 'ORDER DRAWN', type: 'CARD TYPE', cost: 'MANA COST' };
const HAND_TYPES = ['Creature', 'Planeswalker', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land'];
function sortHand(cards) { // the hand itself stays in the order the cards arrived; this only changes how it's shown
  const mode = SAVE.opts.handSort || 'drawn'; if (mode === 'drawn') return cards.slice();
  const ty = (c) => c.def.types.includes('Land') ? 6 : HAND_TYPES.findIndex(t => c.def.types.includes(t)), cost = (c) => ['g', 'W', 'U', 'B', 'R', 'G'].reduce((a, k) => a + ((c.def.cost || {})[k] || 0), 0); // X counts as 0
  const land = (c) => c.def.types.includes('Land') ? 1 : 0, name = (a, b) => a.name.localeCompare(b.name);
  return cards.slice().sort(mode === 'type' ? (a, b) => ty(a) - ty(b) || cost(a) - cost(b) || name(a, b) : (a, b) => land(a) - land(b) || cost(a) - cost(b) || ty(a) - ty(b) || name(a, b));
}
class HandView {
  bigPreview() { const h = this.list(); return h[this.sel] || null; }
  constructor(d) { this.d = d; this.sel = 0; this.scroll = 0; }
  list() { const G = this.d.G, p = G.P(0), l = sortHand(p.hand); if (G.controls(0, c => c.im.castFromTop) && p.library.length) l.push(p.library[0]); return l; }
  preview() { return this.list()[this.sel]; }
  update() {
    const d = this.d, hand = this.list();
    if (!hand.length) { if (pB() || pA()) d.views.pop(); return; }
    if (Input.p('select')) { // next order; the cursor stays on the same card
      const cur = hand[Math.min(this.sel, hand.length - 1)]; SAVE.opts.handSort = HAND_SORTS[(HAND_SORTS.indexOf(SAVE.opts.handSort || 'drawn') + 1) % 3]; SAVE.save(); Sound.sfx('move');
      this.sel = Math.max(0, this.list().indexOf(cur)); this.scroll = Math.max(0, Math.min(this.scroll, this.sel)); if (this.sel >= this.scroll + 6) this.scroll = this.sel - 5; return;
    }
    this.sel = navUD(this.sel, hand.length);
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 6) this.scroll = this.sel - 5;
    if (pA()) { const c = hand[this.sel]; d.views.push(new CardDetailView(d, c, d.actionsFor(c))); }
    else if (pB()) d.views.pop();
  }
  draw() {
    const d = this.d, G = d.G, hand = this.list(), y0 = L.tall;
    panel(y0);
    drawText(ctx, `YOUR HAND (${G.P(0).hand.length})`, 7, y0 + 4, PAL.frame);
    if (hand.length) {
      const pos = `${this.sel + 1}/${hand.length}`; drawMini(ctx, pos, PTR - miniWidth(pos), y0 + 5, PAL.mid);
      const s = `SELECT: SORT  (${HAND_SORT_NAME[SAVE.opts.handSort || 'drawn']})`; drawMini(ctx, s, PTR - 34 - miniWidth(s), y0 + 5, PAL.mid);
    }
    if (!hand.length) { drawText(ctx, 'No cards.', 15, y0 + 14); return; }
    hand.slice(this.scroll, this.scroll + 6).forEach((c, i) => {
      const y = y0 + 13 + i * 8, idx = this.scroll + i;
      const playable = d.actionsFor(c).length > 0;
      const cs = costString(c.def.cost), cw = c.def.cost ? richWidth(cs) : 0;
      const tcol = CARD_COL[cardKeyColor(c.def)][1];
      ctx.fillStyle = tcol; ctx.fillRect(15, y + 1, 3, 6);
      const tag = G.isCreature(c) ? `${c.def.p}/${c.def.t}`.replace(/\*/g, 'X') : c.def.types[c.def.types.length - 1].toUpperCase().slice(0, 5);
      drawText(ctx, fit((c.zone === 'library' ? '[TOP] ' : '') + c.name, PTR - 90 - cw), 21, y, playable ? PAL.ink : PAL.mid);
      drawMini(ctx, tag, PTR - 56 - miniWidth(tag), y + 1, PAL.mid);
      if (c.def.cost) drawRich(ctx, cs, PTR - cw, y);
      if (idx === this.sel) drawText(ctx, '▶', 7, y);
    });
    if (this.scroll > 0) drawText(ctx, '▲', PTR - 7, y0 + 13);
    if (this.scroll + 6 < hand.length) drawText(ctx, '▼', PTR - 7, y0 + 53);
  }
}
class CardDetailView {
  constructor(d, card, actions) { this.d = d; this.full = true; this.inner = new CardDetail(card, actions, d.G); }
  update() { this.inner.update(); if (this.inner.done && this.d.views[this.d.views.length - 1] === this) this.d.views.pop(); }
  draw() { this.inner.draw(); }
}
class FieldView {
  constructor(d) { this.d = d; this.d.fieldView = this; this.obj = null; this.quietPicks = true; }
  rows() {
    const d = this.d, by = (pid, y) => [].concat(...d.rowItems(pid).filter(x => x.y === y).map(x => [{ c: x.c }].concat(d.attachmentsOf(x.c).map(a => ({ c: a })))));
    const support = (pid) => d.landItems(pid).map(x => ({ c: x.c })).concat(d.G.suspended(pid).map(c => ({ c })), by(pid, BF[pid].land));
    return [support(1), by(1, BF[1].cre), by(0, BF[0].cre), support(0)];
  }
  picks() { return [].concat(...this.rows()).map(x => x.c); }
  picked() { const it = this.cur(); return it && it.c; }
  // the card you're on; if it left the board, your nearest creature, then anything else
  cur() { const r = this.rows(), all = [].concat(...r); return all.find(x => x.c === this.obj) || r[2][0] || r[3][0] || r[1][0] || r[0][0]; }
  update() {
    const d = this.d, all = this.picks(), it0 = this.cur();
    if (all.length) this.obj = all[d.pickNav(all, all.indexOf(it0.c))];
    if (pA()) {
      const it = this.cur(); if (!it) return;
      const card = it.c, actions = d.actionsFor(card);
      if (card.faceDown && card.controller === 1) { Sound.sfx('bump'); return; }
      d.views.push(new CardDetailView(d, card, actions));
    } else if (pB()) d.views.pop();
  }
  highlight() { const it = this.cur(); if (!it) return {}; return { obj: it.c }; }
  draw() {
    const d = this.d, G = d.G, y0 = L.panel;
    panel(y0);
    const it = this.cur();
    if (!it) { drawText(ctx, 'Nothing on the field.', 7, y0 + 5); return; }
    let c = it.c;
    if (G.isLand(c)) drawText(ctx, fit(`${c.name}  (${c.tapped ? 'tapped' : 'untapped'})${c.controller === 1 ? '  (OPP)' : ''}`, PTW), 7, y0 + 5);
    else if (c.faceDown && c.controller === 1) { drawText(ctx, 'Face-down creature  2/2  (OPP)', 7, y0 + 5); textLines(wrapRich('A morph: its controller can turn it face up for its morph cost.', PTW), 7, y0 + 14); drawMini(ctx, 'B: BACK', 7, 152, PAL.mid); return; }
    else drawText(ctx, fit((c.faceDown ? '(face down) ' : '') + c.name + (G.isCreature(c) ? `  ${G.power(c)}/${G.toughness(c)}` : '') + (c.controller === 1 ? '  (OPP)' : '') + (c.attachedTo ? '  on ' + c.attachedTo.name : ''), PTW), 7, y0 + 5);
    textLines(wrapRich(c.def.oracle || '', PTW).slice(0, 3), 7, y0 + 14);
    const pool = poolString(G.P(0).pool);
    drawMini(ctx, 'A: DETAILS / USE' + (d.canTapForMana(c) ? ' / TAP FOR MANA' : '') + '   B: BACK' + (pool ? '   FLOATING: ' : ''), 7, 152, PAL.mid);
    if (pool) drawRich(ctx, pool, 7 + miniWidth('A: DETAILS / USE' + (d.canTapForMana(c) ? ' / TAP FOR MANA' : '') + '   B: BACK   FLOATING: '), 151);
  }
}
class GraveView {
  constructor(d, pid = 0) { this.d = d; this.full = true; this.pid = pid; this.sel = 0; this.scroll = 0; this.exile = false; }
  list() { const p = this.d.G.P(this.pid); return this.exile ? p.exile : p.graveyard; }
  update() {
    const d = this.d, l = this.list();
    if (Input.p('left') || Input.p('right')) { this.pid ^= 1; this.sel = 0; this.scroll = 0; Sound.sfx('move'); }
    if (Input.p('select')) { this.exile = !this.exile; this.sel = 0; this.scroll = 0; Sound.sfx('move'); }
    if (l.length) {
      this.sel = navUD(this.sel, l.length);
      if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + 18) this.scroll = this.sel - 17;
      if (pA()) { const c = l[this.sel]; d.views.push(new CardDetailView(d, c, d.actionsFor(c))); return; }
    }
    if (pB()) d.views.pop();
  }
  draw() {
    const G = this.d.G, l = this.list();
    box(ctx, 0, 0, 320, 200);
    const P = G.P(this.pid);
    drawText(ctx, this.pid === 0 ? 'YOUR' : G.P(1).name + "'S", 7, 6, PAL.frame);
    const tabs = [['GRAVEYARD', P.graveyard.length, false], ['EXILE', P.exile.length, true]];
    let tx = 12 + richWidth(this.pid === 0 ? 'YOUR' : G.P(1).name + "'S");
    for (const [name, n, ex] of tabs) {
      const t = `${name} ${n}`, w = richWidth(t) + 8, on = this.exile === ex;
      ctx.fillStyle = on ? (ex ? '#5838a0' : PAL.frame) : '#d8d0c0'; ctx.fillRect(tx, 4, w, 11);
      drawText(ctx, t, tx + 4, 6, on ? '#ffffff' : PAL.mid); tx += w + 3;
    }
    l.slice(this.scroll, this.scroll + 18).forEach((c, i) => {
      const y = 18 + i * 9;
      drawText(ctx, fit(c.name, 132), 15, y, this.d.actionsFor(c).length ? PAL.green : (this.exile && this.d.heldBy(c)) ? '#6838b0' : PAL.ink);
      if (this.scroll + i === this.sel) drawText(ctx, '▶', 7, y);
    });
    if (l[this.sel]) {
      drawArtPanel(l[this.sel], 155, 18); textLines(wrapRich(l[this.sel].def.types.join(' '), 160).slice(0, 2), 156, 139, PAL.mid);
      const hb = this.exile && this.d.heldBy(l[this.sel]); if (hb) textLines(wrapRich(`Exiled under ${hb.name} (${hb.controller === 0 ? 'yours' : G.P(1).name + "'s"}). It returns when that leaves the battlefield.`, 160).slice(0, 3), 156, 152, '#6838b0');
    }
    if (!l.length) drawText(ctx, this.exile ? 'No exiled cards.' : 'The graveyard is empty.', 15, 20, PAL.mid);
    drawMini(ctx, '<>: OTHER PLAYER   SELECT: GRAVEYARD / EXILE   B: BACK', 7, 190, PAL.mid);
  }
}
class StackView {
  constructor(d) { this.d = d; this.sel = 0; this.showStack = true; }
  picks() { return this.d.G.stack.slice().reverse(); }
  picked() { return this.picks()[this.sel]; }
  preview() { const it = this.picked(); return it && (it.card || it.source); }
  update() {
    const l = this.picks(); if (!l.length) { if (pA() || pB()) this.d.views.pop(); return; }
    this.sel = this.d.pickNav(l, this.sel); const card = this.preview();
    if (pA() && card) this.d.views.push(new CardDetailView(this.d, card, [])); else if (pB()) this.d.views.pop();
  }
  // what the selected item is aimed at lights up on the board
  highlight() { const it = this.picked(), marks = new Map(); for (const t of (it && it.targets) || []) if (t && t.o && t.o.zone === 'battlefield') marks.set(t.o, '#f84838'); return { marks }; }
  draw() {
    const G = this.d.G, it = this.picked(), y0 = L.panel; panel(y0);
    if (!it) { drawText(ctx, 'The stack is empty.', 7, y0 + 5); drawMini(ctx, 'B: BACK', 7, 152, PAL.mid); return; }
    const tg = (it.targets || []).filter(Boolean).map(t => t.o.name).join(', '), who = it.controller === 0 ? 'You' : G.P(1).name, card = it.card || it.source;
    drawText(ctx, fit(`${it.kind === 'ability' ? 'Ability: ' : ''}${it.name}  (${who})`, PTW), 7, y0 + 5, it.controller === 0 ? PAL.ink : PAL.red);
    const txt = (it.text || (card && card.def && card.def.oracle) || '').replace(/\n/g, ' ');
    textLines(wrapRich(txt, PTW).slice(0, 4), 7, y0 + 15); if (tg) drawText(ctx, fit('Target: ' + tg, PTW), 7, y0 + 50, PAL.frame);
    drawMini(ctx, `${this.sel + 1}/${G.stack.length}   ARROWS: MOVE   A: READ CARD   B: BACK`, 7, 152, PAL.mid);
  }
}
class LogView {
  constructor(d) { this.d = d; this.full = true; this.lines = []; for (const m of d.G.logLines.slice(-150)) this.lines.push(...wrapRich(fixYou(m), 310)); this.scroll = Math.max(0, this.lines.length - 22); }
  update() {
    const max = Math.max(0, this.lines.length - 22);
    if (Input.p('up')) this.scroll = Math.max(0, this.scroll - 1);
    if (Input.p('down')) this.scroll = Math.min(max, this.scroll + 1);
    if (Input.p('left') || Input.p('l')) this.scroll = Math.max(0, this.scroll - 16);
    if (Input.p('right') || Input.p('r')) this.scroll = Math.min(max, this.scroll + 16);
    if (pB() || pA()) this.d.views.pop();
  }
  draw() {
    ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, 320, 200);
    this.lines.slice(this.scroll, this.scroll + 22).forEach((l, i) => drawRich(ctx, l, 5, 2 + i * 9, l.startsWith('--') ? PAL.frame : PAL.ink));
  }
}
class ListView {
  constructor(d, prompt, items, opts = {}) { this.d = d; this.prompt = prompt; this.items = items; this.opts = opts; this.sel = 0; this.scroll = 0; }
  // everything on offer is on the board or the stack: pick it there with the arrows instead of from a list
  onBoard() { return this.items.length > 0 && this.items.every(i => i.obj && typeof i.obj === 'object' && this.d.boxOf(i.obj)); }
  picks() { return this.onBoard() ? this.items.map(i => i.obj) : null; }
  picked() { return this.items[this.sel] && this.items[this.sel].obj; }
  nvis() { return wrapRich(this.prompt, PTW).length > 1 ? 4 : 5; }
  update() {
    this.sel = this.onBoard() ? this.d.pickNav(this.items.map(i => i.obj), this.sel) : navUD(this.sel, this.items.length);
    const nv = this.nvis();
    if (this.sel < this.scroll) this.scroll = this.sel; if (this.sel >= this.scroll + nv) this.scroll = this.sel - nv + 1;
    if (pA()) this.opts.onPick(this.items[this.sel]);
    else if (Input.p('b') && (this.opts.cancelable || this.opts.optional) && this.opts.onCancel) { Sound.sfx('back'); this.opts.onCancel(); }
    else if (Input.p('select')) {
      const o = this.items[this.sel].obj; const card = o && (o.def ? o : (o.card ? o.card : null));
      if (card) this.d.views.push(new CardDetailView(this.d, card, []));
    }
  }
  highlight() {
    const o = this.items[this.sel] && this.items[this.sel].obj;
    if (!o) return {};
    if (this.onBoard()) return o.life !== undefined && !o.def ? { player: o.id } : {}; // drawPicks marks them
    if (o.life !== undefined) return { player: o.id };
    return { obj: o, set: new Set(this.items.map(i => i.obj)) };
  }
  draw() {
    const y0 = L.tall; panel(y0);
    const pl = wrapRich(this.prompt, PTW).slice(0, 2);
    textLines(pl, 7, y0 + 4, PAL.frame);
    if (this.onBoard()) {
      const it = this.items[this.sel], o = it.obj, card = o.def ? o : o.card || o.source, y = y0 + 8 + pl.length * 8, hidden = card && card.faceDown && card.controller === 1;
      drawRich(ctx, fit(it.label, PTW - 80), 7, y); if (it.right) drawMini(ctx, it.right, PTR - miniWidth(it.right), y + 1, it.right.endsWith('OPP') ? PAL.red : PAL.mid);
      if (card && !hidden) textLines(wrapRich((card.def.oracle || card.def.types.join(' ')).replace(/\n/g, ' '), PTW).slice(0, 3), 7, y + 11, PAL.mid);
      drawMini(ctx, `ARROWS: MOVE   A: CHOOSE   ${this.opts.optional ? 'B: SKIP   ' : this.opts.cancelable ? 'B: CANCEL   ' : ''}SELECT: CARD INFO`, 7, 152, PAL.mid);
      return;
    }
    const yi = y0 + 5 + pl.length * 8;
    this.items.slice(this.scroll, this.scroll + this.nvis()).forEach((it, i) => {
      const y = yi + i * 8;
      const cw = it.cost ? richWidth(it.cost) : (it.right ? miniWidth(it.right) + 4 : 0);
      { let lb = it.label; if (this.scroll + i === this.sel && richWidth(lb) > PTW - 8 - cw) { const tk = lb.match(/\{[^}]*\}|./g), over = tk.length - Math.floor(tk.length * (PTW - 8 - cw) / richWidth(lb)) + 2, k = Math.max(0, Math.min(over, Math.floor((frame % ((over + 16) * 10)) / 10) - 6)); lb = tk.slice(k).join(''); } drawRich(ctx, fit(lb, PTW - 8 - cw), 15, y); } // a long line scrolls while it's selected
      if (it.cost) drawRich(ctx, it.cost, PTR - cw, y);
      else if (it.right) drawMini(ctx, it.right, PTR - miniWidth(it.right), y + 1, it.right.endsWith('OPP') ? PAL.red : PAL.mid);
      if (this.scroll + i === this.sel) drawText(ctx, '▶', 7, y);
    });
    const hint = (this.opts.optional ? 'B: SKIP   ' : (this.opts.cancelable ? 'B: CANCEL   ' : '')) + 'SELECT: CARD INFO';
    drawMini(ctx, hint, PTR - miniWidth(hint), 152, PAL.mid);
  }
}
class YesNoView {
  constructor(d, req) { this.d = d; this.req = req; this.sel = 0; }
  update() {
    if (Input.p('up') || Input.p('down') || Input.p('left') || Input.p('right')) { this.sel ^= 1; Sound.sfx('move'); }
    if (pA()) this.d.answer(this.sel === 0);
    else if (Input.p('select') && this.req.card) this.d.views.push(new CardDetailView(this.d, this.req.card, []));
  }
  draw() {
    panel(L.panel);
    textLines(wrapRich(this.req.prompt, PTW).slice(0, 3), 7, L.panel + 5);
    ['YES', 'NO'].forEach((s, i) => { drawText(ctx, s, 120 + i * 120, 142); if (i === this.sel) drawText(ctx, '▶', 112 + i * 120, 142); });
    if (this.req.card) drawMini(ctx, 'SELECT: CARD INFO', PTR - miniWidth('SELECT: CARD INFO'), 152, PAL.mid);
  }
}
class ConfirmView {
  constructor(d, prompt, onYes) { this.d = d; this.prompt = prompt; this.onYes = onYes; this.sel = 1; }
  update() {
    if (Input.p('left') || Input.p('right') || Input.p('up') || Input.p('down')) { this.sel ^= 1; Sound.sfx('move'); }
    if (pA()) { this.d.views.pop(); if (this.sel === 0) this.onYes(); }
    else if (pB()) this.d.views.pop();
  }
  draw() {
    panel(L.panel); textLines(wrapRich(this.prompt, PTW), 7, L.panel + 5);
    ['YES', 'NO'].forEach((s, i) => { drawText(ctx, s, 120 + i * 120, 142); if (i === this.sel) drawText(ctx, '▶', 112 + i * 120, 142); });
  }
}
class NumberView {
  constructor(d, req) { this.d = d; this.req = req; this.v = req.max; }
  update() {
    if (Input.p('up') || Input.p('right')) { this.v = Math.min(this.req.max, this.v + 1); Sound.sfx('move'); }
    if (Input.p('down') || Input.p('left')) { this.v = Math.max(this.req.min, this.v - 1); Sound.sfx('move'); }
    if (pA()) this.d.answer(this.v);
  }
  draw() {
    panel(L.panel);
    drawText(ctx, this.req.prompt + (this.req.card ? ' for ' + this.req.card.name : ''), 7, L.panel + 5);
    drawText(ctx, `< X = ${this.v} >`, PNL_W / 2 - 33, L.panel + 20);
    drawMini(ctx, `MAX ${this.req.max}   A: OK`, 7, 152, PAL.mid);
  }
}
class MulliganView {
  constructor(d, req) { this.d = d; this.req = req; this.sel = 0; this.full = true; this.cur = 0; }
  update() {
    const n = this.d.G.P(0).hand.length;
    if (Input.p('up')) { this.cur = (this.cur + n - 1) % n; Sound.sfx('move'); }
    if (Input.p('down')) { this.cur = (this.cur + 1) % n; Sound.sfx('move'); }
    if (Input.p('left') || Input.p('right')) { this.sel ^= 1; Sound.sfx('move'); }
    if (pA()) this.d.answer(this.sel === 0);
    else if (Input.p('select')) this.d.views.push(new CardDetailView(this.d, this.d.G.P(0).hand[this.cur], []));
  }
  draw() {
    const G = this.d.G, hand = G.P(0).hand;
    box(ctx, 0, 0, 320, 200);
    drawText(ctx, 'OPENING HAND', 7, 6, PAL.frame);
    if (this.req.mulls) drawMini(ctx, `MULLIGANS: ${this.req.mulls} (PUT ${this.req.mulls} ON THE BOTTOM IF YOU KEEP)`, 7, 15, PAL.mid);
    hand.forEach((c, i) => {
      const y = 24 + i * 12;
      ctx.drawImage(ArtStore.thumbOf(c), 0, 0, THUMB, THUMB, 14, y - 1, 9, 9);
      const cs = costString(c.def.cost), cw = c.def.cost ? richWidth(cs) : 0;
      drawText(ctx, fit(c.name, 118 - cw), 27, y, i === this.cur ? PAL.frame : PAL.ink);
      if (c.def.cost) drawRich(ctx, cs, 148 - cw, y);
      if (i === this.cur) drawText(ctx, '•', 6, y, PAL.mid);
    });
    const c = hand[this.cur];
    if (c) { drawArtPanel(c, 155, 24); textLines(wrapRich(c.def.types.join(' ') + (c.def.types.includes('Creature') ? `  ${c.def.p}/${c.def.t}` : ''), 160).slice(0, 2), 156, 145, PAL.mid); }
    ['KEEP', 'MULLIGAN'].forEach((s, i) => { drawText(ctx, s, 40 + i * 80, 172); if (i === this.sel) drawText(ctx, '▶', 32 + i * 80, 172); });
    drawMini(ctx, 'UP/DOWN: BROWSE  SELECT: CARD INFO  <>: CHOOSE  A: OK', 7, 190, PAL.mid);
  }
}
class AttackView {
  constructor(d, req) { this.d = d; this.req = req; this.sel = 0; this.chosen = new Map(); this.pws = (req.planeswalkers || []).slice(); }
  list() { return this.d.rowItems(0).map(x => x.c).filter(c => this.req.candidates.includes(c)); }
  picks() { return this.list(); }
  picked() { return this.list()[this.sel]; }
  targetName(t) { return t ? `${t.name} (L${t.ctr.loyalty || 0})` : this.d.npc.name; }
  update() {
    const l = this.list(), c = l[this.sel];
    this.sel = this.d.pickNav(l, this.sel); if (l[this.sel] !== c) return;
    if (pA() && c) {
      // A cycles: not attacking -> player -> each planeswalker -> not attacking
      const opts = [undefined, null].concat(this.pws), cur = this.chosen.has(c) ? this.chosen.get(c) : undefined;
      const nxt = opts[(opts.indexOf(cur) + 1) % opts.length];
      if (nxt === undefined) this.chosen.delete(c); else this.chosen.set(c, nxt);
    }
    if (Input.p('select') && c) this.d.views.push(new CardDetailView(this.d, c, []));
    if (Input.p('start')) { Sound.sfx('select'); this.d.attackTargets = null; this.d.answer([...this.chosen].map(([a, t]) => t ? [a, t] : a)); }
    if (pB()) { if (this.chosen.size) this.chosen.clear(); else { this.d.attackTargets = null; this.d.answer([]); } }
    this.d.attackTargets = new Set([...this.chosen.values()].filter(Boolean));
  }
  highlight() { const marks = new Map(); for (const c of this.chosen.keys()) marks.set(c, PAL.red); return { marks }; }
  draw() {
    const G = this.d.G, y0 = L.panel;
    panel(y0);
    drawText(ctx, 'DECLARE ATTACKERS', 7, y0 + 5, PAL.frame);
    const c = this.list()[this.sel];
    if (c) {
      drawText(ctx, fit(`${c.name} ${G.power(c)}/${G.toughness(c)}`, PTW), 7, y0 + 14);
      const on = this.chosen.has(c);
      drawText(ctx, fit(on ? '-> ATTACKING ' + this.targetName(this.chosen.get(c)) : '-> not attacking', PTW), 7, y0 + 23, on ? PAL.red : PAL.mid);
    }
    const pw = [...this.chosen.keys()].reduce((s, x) => s + G.power(x), 0);
    drawText(ctx, `${this.chosen.size} attacker(s), ${pw} power`, 7, y0 + 32);
    drawMini(ctx, this.pws.length ? 'A: CHOOSE TARGET  START: ATTACK  B: NONE' : 'A: TOGGLE  START: ATTACK  B: NONE  SELECT: INFO', 7, 152, PAL.mid);
  }
}
class BlockView {
  constructor(d, req) { this.d = d; this.req = req; this.sel = 0; this.blocks = new Map(); this.picking = null; this.warn = 0; }
  list() { return [0, 1].flatMap(p => this.d.rowItems(p)).map(x => x.c).filter(c => this.req.candidates.includes(c)); }
  picks() { return this.picking ? this.picking.opts : this.list(); }
  picked() { return this.picking ? this.picking.opts[this.picking.sel] : this.list()[this.sel]; }
  pairs() { const out = []; for (const [b, as] of this.blocks) for (const a of as) out.push([b, a]); return out; }
  menaceProblem() { const G = this.d.G; for (const a of this.req.attackers) { if (!G.hasKW(a, 'menace')) continue; const n = this.pairs().filter(p => p[1] === a).length; if (n === 1) return a; } return null; }
  update() {
    const G = this.d.G, l = this.list();
    if (this.warn > 0) this.warn--;
    if (this.picking) {
      const opts = this.picking.opts, b = this.picking.b, max = G.maxBlocks(b);
      this.picking.sel = this.d.pickNav(opts, this.picking.sel);
      if (pA()) {
        const o = opts[this.picking.sel];
        let cur = this.blocks.get(b) || [];
        if (cur.includes(o)) cur = cur.filter(x => x !== o);
        else if (max > 1) { cur = cur.concat([o]).slice(-max); }
        else cur = [o];
        if (cur.length) this.blocks.set(b, cur); else this.blocks.delete(b);
        if (max <= 1 || cur.length >= max) this.picking = null;
      } else if (pB()) this.picking = null;
      return;
    }
    this.sel = this.d.pickNav(l, this.sel);
    if (pA()) { const b = l[this.sel]; const opts = this.req.attackers.filter(a => G.canBlockThis(b, a)); if (opts.length) { const byX = opts.slice().sort((p, q) => this.d.boxOf(p).x - this.d.boxOf(q).x), cur = (this.blocks.get(b) || [])[0], bx = this.d.boxOf(b).x; this.picking = { b, opts: byX, sel: cur ? byX.indexOf(cur) : byX.reduce((m, a, i) => Math.abs(this.d.boxOf(a).x - bx) < Math.abs(this.d.boxOf(byX[m]).x - bx) ? i : m, 0) }; } }
    if (Input.p('select')) this.d.views.push(new CardDetailView(this.d, l[this.sel], []));
    if (Input.p('start')) {
      if (this.menaceProblem()) { Sound.sfx('bump'); this.warn = 90; return; }
      Sound.sfx('select'); this.d.answer(this.pairs());
    }
    if (pB()) this.blocks.clear();
  }
  highlight() {
    const marks = new Map(); for (const [b] of this.blocks) marks.set(b, '#2860d0');
    if (this.picking) { marks.set(this.picking.b, '#78b8f8'); for (const a of this.blocks.get(this.picking.b) || []) marks.set(a, '#2860d0'); }
    return { marks };
  }
  draw() {
    const G = this.d.G;
    if (this.picking) {
      const y0 = L.tall; panel(y0);
      const b = this.picking.b, max = G.maxBlocks(b), cur = this.blocks.get(b) || [];
      const a = this.picking.opts[this.picking.sel], on = cur.includes(a);
      drawText(ctx, fit(`${b.name} ${G.power(b)}/${G.toughness(b)}: block which attacker?${max > 1 ? ` (up to ${max})` : ''}`, PTW), 7, y0 + 5, PAL.frame);
      drawText(ctx, fit(`${a.name} ${G.power(a)}/${G.toughness(a)}${G.hasKW(a, 'menace') ? ' (MENACE)' : ''}${on ? '  - blocking it now' : ''}`, PTW), 7, y0 + 16, on ? '#2860d0' : PAL.ink);
      textLines(wrapRich((a.def.oracle || '').replace(/\n/g, ' '), PTW).slice(0, 3), 7, y0 + 27, PAL.mid);
      drawMini(ctx, on ? 'ARROWS: MOVE   A: STOP BLOCKING IT   B: BACK' : 'ARROWS: MOVE   A: BLOCK IT   B: BACK', 7, 152, PAL.mid);
      return;
    }
    const y0 = L.panel; panel(y0);
    const inc = this.req.attackers.reduce((s2, a) => s2 + G.power(a), 0);
    drawText(ctx, `DECLARE BLOCKERS  (${inc} damage incoming)`, 7, y0 + 5, PAL.frame);
    const b = this.list()[this.sel];
    if (b) { drawText(ctx, fit(`${b.name} ${G.power(b)}/${G.toughness(b)}`, PTW), 7, y0 + 14); const t = this.blocks.get(b); drawText(ctx, fit(t ? `-> blocks ${t.map(x => x.name).join(' + ')}` : '-> not blocking', PTW), 7, y0 + 23, t ? '#2860d0' : PAL.mid); }
    if (this.warn) drawText(ctx, fit(`MENACE: ${this.menaceProblem() ? this.menaceProblem().name : ''} needs 2+ blockers!`, PTW), 7, y0 + 34, PAL.red);
    else { drawText(ctx, `${this.blocks.size} blocker(s)`, 7, y0 + 31); drawMini(ctx, 'A: ASSIGN   START: DONE   B: CLEAR   SELECT: INFO', 7, 152, PAL.mid); }
  }
}

// ---------------- boot ----------------
function boot() {
  DATA = window.CARD_DATA;
  SAVE.load();
  registerAllCustom();
  if (SAVE.deck && !DATA.decks[SAVE.deck]) SAVE.deck = null;
  if (SAVE.deck && grantPrecon(SAVE.deck)) SAVE.save();
  Sound.sfxOn = SAVE.opts.sfx; Sound.musicOn = SAVE.opts.music;
  ArtStore.init(DATA); Flavor.init();
  PortraitPNG.init();
  Input.init();
  const fitScreen = window.fitScreen = () => {
    const touch = window.matchMedia('(pointer:coarse)').matches;
    const m = Platform.native ? 0 : 16; // the exe's window is all game; the browser test page keeps a frame
    const W = innerWidth - m, H = innerHeight - (touch ? 180 : m);
    if ((SAVE.opts.scale || 0) === 1) { // FILL: as big as the window, pixels may be uneven
      const s = Math.max(0.5, Math.min(W / SW, H / SH));
      canvas.style.width = Math.floor(SW * s) + 'px'; canvas.style.height = Math.floor(SH * s) + 'px';
    } else { // SHARP: a whole number of real screen pixels per game pixel, counted in device pixels so Windows
      // display scaling (125%, 150%) doesn't round the game down to a much smaller size
      const dpr = window.devicePixelRatio || 1;
      const s = Math.max(1, Math.floor(Math.min(W * dpr / SW, H * dpr / SH)));
      canvas.style.width = SW * s / dpr + 'px'; canvas.style.height = SH * s / dpr + 'px';
    }
  };
  addEventListener('resize', fitScreen); fitScreen();
  setScene(Platform.native && ArtStore.missing().length ? ArtPrep : Title);
  const loop = () => {
    frame++;
    ctx.imageSmoothingEnabled = false;
    try {
      scene.update();
      ctx = screenCtx; scene.draw();
    } catch (e) { ctx = screenCtx; console.error(e); }
    Input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
window.addEventListener('load', boot);
