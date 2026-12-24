// ===================== MTG mini rules engine v2 =====================
// Async engine: every decision goes through agent.choose(G, pid, request).
'use strict';

const COLORS = ['W', 'U', 'B', 'R', 'G'];
const COLOR_NAME = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
const LAND_TYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Cave', 'Desert', 'Gate', 'Lair', 'Locus', 'Mine', 'Power-Plant', 'Sphere', 'Tower', 'Urza\'s'];
const BASIC_COLOR = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

function costText(k) { if (!k) return ''; let s = ''; if (k.g) s += `{${k.g}}`; for (const x of ['W', 'U', 'B', 'R', 'G', 'C']) for (let i = 0; i < (k[x] || 0); i++) s += `{${x}}`; return s || '{0}'; }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

class Game {
  constructor(data, impl, decks, agents, opts = {}) {
    this.landTypes = LAND_TYPES;
    this.data = data; this.impl = impl; this.agents = agents;
    this.rng = mulberry32(opts.seed ?? (Math.random() * 1e9) | 0);
    this.nextId = 1;
    this.battlefield = [];
    this.stack = [];
    this.pending = [];
    this.over = false; this.winner = null;
    this.turn = 0; this.active = 0; this.step = '';
    this.combat = null;
    this.spellsThisTurn = 0;
    this.emblems = []; this.delayed = []; this.watchers = []; this.phased = []; this.diedThisTurn = 0; this.endTurn = false;
    this.say = opts.say || (async () => {});
    this.anim = opts.anim || {};          // async visual hooks: cast(pid,card), shuffle(pid), draw(pid,cards), step(step), turn(pid)
    this.fx = opts.fx || (() => {});      // fire-and-forget visual events
    this.onUpdate = opts.onUpdate || (() => {});
    this.logLines = [];
    this.players = [0, 1].map(i => ({
      id: i, name: opts.names ? opts.names[i] : 'P' + i,
      life: 20, library: [], hand: [], graveyard: [], exile: [],
      landsPlayed: 0, lostLifeThisTurn: 0, attackedThisTurn: false,
      drewFromEmpty: false, lost: false, deckColor: decks[i].color, deckColors: decks[i].colors || [decks[i].color],
      pool: {}, prevent: 0, drawnThisTurn: 0, gainedThisTurn: 0, lifeGainEvents: 0, isCastThisTurn: 0, muldrotha: {},
    }));
    decks.forEach((d, i) => {
      for (const [q, name] of d.list) for (let k = 0; k < q; k++) {
        const c = this.makeCard(name, i); c.zone = 'library';
        this.players[i].library.push(c);
      }
      this.shuffle(this.players[i].library);
    });
  }

  makeCard(name, owner, def) {
    def = def || this.data.cards[name];
    if (!def) throw new Error('Unknown card ' + name);
    return {
      id: this.nextId++, name, def, im: this.impl[name] || {}, owner, controller: owner,
      zone: null, ver: 0, tapped: false, sick: false, damage: 0, dt: false,
      counters: 0, ctr: {}, mods: [], attachedTo: null, flags: {}, regen: 0, prevent: 0, redirect: [],
    };
  }
  makeToken(pid, spec) {
    const def = { name: spec.name, cost: null, super: [], types: spec.types || ['Creature'], sub: spec.sub || [spec.name], oracle: spec.oracle || '', p: spec.p, t: spec.t, colors: spec.colors || [], token: true, num: null };
    const c = this.makeCard(spec.name, pid, def);
    c.isToken = true;
    return c;
  }
  tokenMult(pid) { let m = 1; for (const s of this.perms(pid)) if (s.im.doubling) m *= 2; return m; }
  async createTokens(pid, spec, n = 1, opts = {}) {
    n *= this.tokenMult(pid);
    if (n <= 0) return [];
    const evs = [], made = [];
    for (let i = 0; i < n; i++) {
      const t = this.makeToken(pid, spec);
      if (spec.kw) t.flags.addKW = spec.kw.slice();
      evs.push(this.rawMove(t, 'battlefield', { controller: pid, tapped: !!opts.tapped })); made.push(t);
      if (opts.haste) t.flags.addKW = (t.flags.addKW || []).concat(['haste']);
    }
    await this.afterMoves(evs);
    const what = spec.p !== undefined ? `${spec.p}/${spec.t} ${spec.name}` : spec.name;
    if (!opts.quiet) await this.msg(`${this.P(pid).name} creates ${n > 1 ? n + ' ' : 'a '}${what} token${n > 1 ? 's' : ''}.`);
    return made;
  }
  // token copies of a permanent (keeps its rules via the card name)
  async createCopies(pid, src, n = 1, opts = {}) {
    n *= this.tokenMult(pid);
    const evs = [], made = [];
    for (let i = 0; i < n; i++) {
      const def = { ...src.def, token: true, sub: src.def.sub.concat(opts.addSub || []) };
      const t = this.makeCard(src.name, pid, def); t.isToken = true;
      t.flags.addKW = (opts.kw || []).slice();
      evs.push(this.rawMove(t, 'battlefield', { controller: pid })); made.push(t);
      if (opts.sacEnd) this.delayed.push({ when: 'end', text: `Sacrifice the ${t.name} token.`, source: t, controller: pid, fn: async (G) => { if (t.zone === 'battlefield') { await G.sacrifice(t); await G.msg(`${t.name} (token) is sacrificed.`); } } });
    }
    await this.afterMoves(evs);
    if (n > 0) await this.msg(`${this.P(pid).name} creates ${n > 1 ? n + ' token copies' : 'a token copy'} of ${src.name}.`);
    return made;
  }
  treasure(pid, n = 1) { return this.createTokens(pid, { name: 'Treasure', types: ['Artifact'], sub: ['Treasure'], oracle: '{T}, Sacrifice this token: Add one mana of any color.' }, n); }
  food(pid, n = 1) { return this.createTokens(pid, { name: 'Food', types: ['Artifact'], sub: ['Food'], oracle: '{2}, {T}, Sacrifice this token: You gain 3 life.' }, n); }
  addEmblem(pid, name, im) { this.emblems.push({ id: this.nextId++, name, controller: pid, owner: pid, im, zone: 'command', def: { name, types: [], sub: [], super: [], oracle: '' }, flags: {}, mods: [], ctr: {} }); }

  // ---------------- utilities ----------------
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  opp(pid) { return 1 - pid; }
  P(pid) { return this.players[pid]; }
  log(s) { this.logLines.push(s); if (this.logLines.length > 500) this.logLines.shift(); }
  async msg(s) { this.log(s); this.onUpdate(); await this.say(s); }
  ask(pid, req) { return this.agents[pid].choose(this, pid, req); }

  // auras like Imprisoned in the Moon / Witness Protection rewrite what a permanent is
  override(c) { if (c.zone !== 'battlefield') return null; if (c.faceDown) return 'facedown'; if (c.flags.turn_blank) return 'blank'; if (c.flags.turn_landType) return 'landtype'; for (const a of this.battlefield) if (a.attachedTo === c && a.im.overrideTo) return a.im.overrideTo; return null; }
  blanked(c) { return !!this.override(c); }
  isType(c, t) {
    const ov = this.override(c);
    if (ov === 'land') return t === 'Land';
    if (ov === 'citizen' || ov === 'facedown') return t === 'Creature';
    if (c.flags.animated && c.flags.animated.replace) return t === 'Creature' || (c.flags.animated.types || []).includes(t);
    return c.def.types.includes(t) || (t === 'Creature' && !!c.flags.animated);
  }
  isCreature(c) { return this.isType(c, 'Creature'); }
  isLand(c) { return this.isType(c, 'Land'); }
  isPW(c) { return this.isType(c, 'Planeswalker'); }
  hasSub(c, s) {
    const ov = this.override(c);
    if (c.flags && c.flags.turn_landType && c.zone === 'battlefield' && LAND_TYPES.includes(s)) return s === c.flags.turn_landType; // CR 305.7
    if (ov === 'citizen') return s === 'Citizen';
    if (ov === 'land' || ov === 'facedown') return false;
    if (c.def.sub.includes(s) || (c.flags.animated && c.flags.animated.sub && (c.flags.animated.sub.includes(s) || c.flags.animated.sub.includes('*')))) return true;
    if (c.flags.addSub && c.flags.addSub.includes(s)) return true;
    if (c.im.allTypes && this.isCreature(c)) return true;
    if (c.im.subIf) { const r = c.im.subIf(this, c); if (r && r.includes(s)) return true; }
    return false;
  }
  // tap a permanent: every "becomes tapped" goes through here (permanents that ENTER tapped don't become tapped)
  tap(c) { if (!c || c.tapped || c.zone !== 'battlefield') return false; c.tapped = true; this.emit({ type: 'tapped', card: c }); return true; }
  threshold(pid) { return this.P(pid).graveyard.length >= 7; }
  cmc(c) { const k = c.def.cost; if (!k) return 0; let n = k.g; for (const x of COLORS) n += k[x] || 0; return n; }
  colorsOf(c) {
    const ov = this.override(c);
    if (ov === 'land') return [];
    if (ov === 'citizen') return ['G', 'W'];
    if (ov === 'facedown') return [];
    for (let i = c.mods.length - 1; i >= 0; i--) if (c.mods[i].color) return [c.mods[i].color];
    if (c.flags.animated && c.flags.animated.colors) return c.flags.animated.colors;
    if (c.def.colors) return c.def.colors;
    const k = c.def.cost; if (!k) return []; return COLORS.filter(x => k[x]);
  }
  isColor(c, col) { return this.colorsOf(c).includes(col); }
  perms(pid) { return this.battlefield.filter(c => c.controller === pid); }
  creatures(pid) { return this.battlefield.filter(c => this.isCreature(c) && (pid === undefined || c.controller === pid)); }
  lands(pid) { return this.perms(pid).filter(c => this.isLand(c)); }
  controls(pid, pred) { return this.perms(pid).some(pred); }
  stackOf(c) { return this.stack.find(s => s.card === c); }
  splitSecondActive() { return this.stack.some(s => s.kind === 'spell' && !s.copy && s.card.im.splitSecond); }
  suspended(pid) { return this.P(pid).exile.filter(c => c.suspended); }

  // ---------------- characteristics ----------------
  staticMods(c) {
    let p = 0, t = 0; const kw = new Set(), kwN = {}, abilities = [], triggers = [];
    const srcs = this.emblems.length ? this.battlefield.concat(this.emblems) : this.battlefield;
    this._sm = this._sm || new Set();
    for (const s of srcs) if (s.im.static && !(s.zone === 'battlefield' && this.blanked(s))) {
      if (!c.def || !c.def.types) continue;
      const key = s.id + ':' + c.id;
      if (this._sm.has(key)) continue; // a static that asks about its own effect (e.g. "creatures with flying get +1/+1")
      this._sm.add(key);
      let r; try { r = s.im.static(this, s, c); } finally { this._sm.delete(key); }
      if (!r) continue;
      p += r.p || 0; t += r.t || 0;
      for (const k of (r.kw || [])) { kw.add(k); kwN[k] = (kwN[k] || 0) + 1; }
      if (r.abilities) abilities.push(...r.abilities);
      if (r.triggers) triggers.push(...r.triggers);
      if (r.mana) abilities.push({ mana: r.mana });
    }
    return { p, t, kw, kwN, abilities, triggers };
  }
  basePT(c) {
    if (this.override(c) === 'citizen') return { p: 1, t: 1 };
    if (this.override(c) === 'facedown') return { p: 2, t: 2 };
    let p = c.def.p, t = c.def.t;
    if (c.flags.animated) { p = c.flags.animated.p; t = c.flags.animated.t; }
    if (c.im.cda && !this.blanked(c)) { const r = c.im.cda(this, c); p = r.p; t = r.t; }
    for (const m of c.mods) if (m.base) { p = m.base.p; t = m.base.t; }
    return { p: typeof p === 'number' ? p : 0, t: typeof t === 'number' ? t : 0 };
  }
  rawPT(c) { const b = this.basePT(c), s = this.staticMods(c); let p = b.p + c.counters - (c.ctr.m1 || 0) + s.p, t = b.t + c.counters - (c.ctr.m1 || 0) + s.t; for (const m of c.mods) { p += m.p || 0; t += m.t || 0; } return c.mods.filter(m => m.switchPT).length % 2 ? { p: t, t: p } : { p, t }; }
  power(c) { return this.rawPT(c).p; }
  toughness(c) { return this.rawPT(c).t; }
  hasKW(c, k) {
    if (k === 'flying' && c.flags && c.flags.turn_noFly) return false;
    if (k === 'first strike' && c.flags && c.flags.turn_noFS) return false;
    if (k === 'trample' && c.flags && c.flags.turn_noTrample) return false;
    if (this.blanked(c)) { if (c.flags.turn_landType && c.flags.animated && (c.flags.animated.kw || []).includes(k)) return true; for (const m of c.mods) if (m.kw && m.kw.includes(k)) return true; return this.staticMods(c).kw.has(k); }
    if ((c.im.kw || []).includes(k)) return true;
    if (c.flags.addKW && c.flags.addKW.includes(k)) return true;
    if (c.im.kwIf && c.zone === 'battlefield') { const r = c.im.kwIf(this, c); if (r && r.includes(k)) return true; }
    if (c.flags.animated && (c.flags.animated.kw || []).includes(k)) return true;
    if (k === 'haste' && c.flags.suspendHaste) return true;
    for (const m of c.mods) if (m.kw && m.kw.includes(k)) return true;
    return this.staticMods(c).kw.has(k);
  }
  kwCount(c, k) {
    let n = (c.im.kw || []).filter(x => x === k).length;
    for (const m of c.mods) if (m.kw) n += m.kw.filter(x => x === k).length;
    return n + (this.staticMods(c).kwN[k] || 0);
  }
  abilitiesOf(c) {
    if (c.zone === 'battlefield' && this.blanked(c)) return this.staticMods(c).abilities.filter(a => !a.mana);
    const out = [...(c.im.abilities || [])];
    if (c.im.loyalty) for (const la of c.im.loyalty) out.push({ ...la, pw: la.n, sorcery: true, label: `[${la.n > 0 ? '+' : ''}${la.n}]: ${la.label}` });
    if (c.im.equip && this.hasSub(c, 'Equipment')) out.push({ label: `Equip ${costText(c.im.equip)}`, cost: c.im.equip, sorcery: true, equip: true, ai: 'equip',
      targets: [{ prompt: 'Equip which creature?', kind: 'creature', filter: (G, x, pid) => x.controller === pid && x !== c.attachedTo }],
      effect: async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield' && t.controller === self.controller) { self.attachedTo = t; await G.msg(`${self.name} is attached to ${t.name}.`); G.onUpdate(); } } });
    return out.concat(this.staticMods(c).abilities.filter(a => !a.mana));
  }
  triggersOf(c) {
    const own = (c.zone === 'battlefield' && this.blanked(c)) ? [] : (c.im.triggers || []);
    return [...own, ...(c.zone === 'battlefield' || c.zone === 'graveyard' || c.zone === 'exile' || c.zone === 'library' || c.zone === 'hand' ? this.staticMods(c).triggers : [])];
  }
  // protection from colors: keywords 'pro:W' .. 'pro:G' (and 'pro:artifact'/'pro:creature')
  proFrom(c, src) {
    if (!c || !src || src.life !== undefined || c.zone !== 'battlefield') return false;
    const cols = src.kind === 'spell' ? this.colorsOf(src.card) : (src.def ? this.colorsOf(src) : []);
    for (const col of cols) if (this.hasKW(c, 'pro:' + col)) return true;
    if (src.def && this.isType(src, 'Artifact') && this.hasKW(c, 'pro:artifact')) return true;
    return false;
  }
  hexproofFrom(c, pid, ctx) {
    if (c.zone !== 'battlefield') return false;
    if (this.hasKW(c, 'shroud')) return true;
    if (c.im.untargetableBy && !this.blanked(c)) { const src = ctx && (ctx.card || ctx.source || ctx.self); if (src && src !== c && c.im.untargetableBy(this, src.card || src)) return true; }
    { const src = ctx && (ctx.card || ctx.source || ctx.self); if (src && src !== c && this.proFrom(c, src)) return true; }
    if (this.hasKW(c, 'protall')) return true;
    if (c.controller === pid) return false;
    if (this.hasKW(c, 'hexproof')) return true;
    if (c.im.hexInstants && !this.blanked(c)) { const sp = ctx && (ctx.card || ctx.self); if (sp && this.isType(sp, 'Instant') && (ctx.kind === 'spell' || ctx.v)) return true; }
    return false;
  }
  playerHexproof(p, pid) { return p.id !== pid && this.controls(p.id, s => s.im.playerHexproof); }
  canBlockAtAll(c) {
    if (!this.isCreature(c) || c.tapped) return false;
    if (this.hasKW(c, 'cantblock') || this.hasKW(c, 'pacified')) return false;
    return true;
  }
  canBlockThis(b, a) {
    if (!this.canBlockAtAll(b)) return false;
    if (this.hasKW(a, 'unblockable') || this.hasKW(a, 'protall')) return false;
    if (this.hasKW(a, 'nowalls') && this.hasSub(b, 'Wall')) return false;
    if (a.im.unblockableIf && a.im.unblockableIf(this, a)) return false;
    if (this.hasKW(a, 'flying') && !this.hasKW(b, 'flying') && !this.hasKW(b, 'reach')) return false;
    if (this.hasKW(a, 'forestwalk') && this.controls(b.controller, l => this.isLand(l) && this.hasSub(l, 'Forest'))) return false;
    if (this.hasKW(a, 'swampwalk') && this.controls(b.controller, l => this.isLand(l) && this.hasSub(l, 'Swamp'))) return false;
    for (const [kw, sub] of [['islandwalk', 'Island'], ['mountainwalk', 'Mountain'], ['plainswalk', 'Plains']]) if (this.hasKW(a, kw) && this.controls(b.controller, l => this.isLand(l) && this.hasSub(l, sub))) return false;
    if (this.hasKW(a, 'shadow') !== this.hasKW(b, 'shadow')) return false;
    if (this.hasKW(a, 'fear') && !this.isType(b, 'Artifact') && !this.isColor(b, 'B')) return false;
    if (this.proFrom(a, b)) return false;
    if (a.im.blockableIf && !a.im.blockableIf(this, a, b)) return false;
    if (b.im.cantBlockIf && !this.blanked(b) && b.im.cantBlockIf(this, b, a)) return false;
    return true;
  }
  maxBlocks(b) { return 1 + (b.im.extraBlock || 0); }
  canAttack(c) {
    if (!this.isCreature(c) || c.tapped) return false;
    if (c.sick && !this.hasKW(c, 'haste')) return false;
    if ((this.hasKW(c, 'defender') && !c.flags.turn_canAttack) || this.hasKW(c, 'pacified')) return false;
    if (c.im.attackIf && !this.blanked(c) && !c.im.attackIf(this, c)) return false;
    return true;
  }
  isAttacking(c) { return !!(this.combat && this.combat.attackers.some(a => a.c === c)); }
  isBlocking(c) { return !!(this.combat && this.combat.attackers.some(a => a.blockers.includes(c))); }
  ctrOf(c, type) { return type === 'p1' ? c.counters : (c.ctr[type] || 0); }

  // ---------------- counters ----------------
  counterMult(c) { let m = 1; for (const s of this.perms(c.controller)) if (s.im.doubling) m *= 2; return m; }
  async addCounters(c, n) {
    if (!c || c.zone !== 'battlefield' || n <= 0) return;
    n *= this.counterMult(c);
    c.counters += n;
    this.emit({ type: 'counters', card: c, n });
    this.onUpdate();
  }
  addCtr(c, type, n = 1) {
    if (!c || n <= 0) return;
    if (type === 'p1') { this.addCounters(c, n); return; }
    if (c.zone === 'battlefield') n *= this.counterMult(c);
    c.ctr[type] = (c.ctr[type] || 0) + n;
    this.onUpdate();
  }
  removeCtr(c, type, n = 1) {
    if (type === 'p1') { const k = Math.min(n, c.counters); c.counters -= k; return k; }
    const k = Math.min(n, c.ctr[type] || 0); c.ctr[type] = (c.ctr[type] || 0) - k; this.onUpdate(); return k;
  }

  // ---------------- mana ----------------
  manaSources(pid, excludeId, forCard) {
    const out = [];
    const pool = this.P(pid).pool;
    if (!this.P(pid).noPool) for (const col in pool) for (let i = 0; i < pool[col]; i++) out.push({ pool: col, col, pri: -1, pid }); // noPool: the player chose not to spend floating mana
    for (const c of this.perms(pid)) {
      if (c.id === excludeId) continue;
      const ov = this.override(c), lt = ov === 'landtype' ? c.flags.turn_landType : null; // a land turned into a basic type only taps for that
      // storage (Dreadship Reef): remove all storage counters for {U}/{B} (net of the {1} activation)
      if (!lt && c.im.storage && (c.ctr.storage || 0) >= 2) for (let i = 0; i < c.ctr.storage - 1; i++) out.push({ c, col: 'UB', pri: 5, storage: true });
      if (c.tapped && (lt || !c.im.manaNoTap)) continue;
      let col = null, pri = 0;
      if (ov === 'land') { out.push({ c, col: 'C', pri: 0 }); continue; }
      if (ov === 'citizen' || ov === 'facedown') continue;
      if (c.im.manaFor && !lt) { // restricted or context-dependent mana (Giada, Secluded Courtyard, Heraldic Banner, Elvish Archdruid)
        if (!c.im.manaNoTap && this.isCreature(c) && c.sick && !this.hasKW(c, 'haste')) continue;
        const r = c.im.manaFor(this, c, forCard);
        if (r) for (let i = 0; i < (r.n || 1); i++) out.push({ c, col: r.col, pri: r.pri ?? 2, group: r.n > 1 });
        continue;
      }
      if (this.isLand(c)) {
        col = lt ? BASIC_COLOR[lt] : c.im.mana; pri = col === 'C' ? 0 : (col && col.length === 2 ? 2 : 1);
        if (!lt && c.im.mining && !(c.ctr.mining > 0)) col = null;
        if (col === 'any') pri = 4;
      } else if (c.im.mana && !(this.isCreature(c) && c.sick && !this.hasKW(c, 'haste'))) {
        col = c.im.mana; pri = c.im.sacOnMana ? 7 : (this.isCreature(c) ? 3 : 2);
      }
      if (!col && this.isCreature(c) && !(c.sick && !this.hasKW(c, 'haste'))) {
        const g = this.staticMods(c).abilities.find(a => a.mana);
        if (g) { col = g.mana; pri = 6; }
      }
      if (col) out.push({ c, col, pri });
    }
    return out;
  }
  matches(srcCol, col, anyColor) { return srcCol === col || srcCol === 'any' || (srcCol.length === 2 && srcCol.includes(col)) || (anyColor && srcCol !== 'C'); }
  planPayment(pid, cost, opts = {}) {
    if (this.P(pid).noPool) { const plan = this.planPayment1(pid, cost, opts); if (plan) return plan; this.P(pid).noPool = false; } // can't pay without it: spend it after all
    return this.planPayment1(pid, cost, opts);
  }
  planPayment1(pid, cost, opts = {}) {
    const src = this.manaSources(pid, opts.exclude, opts.card).sort((a, b) => a.pri - b.pri);
    if (opts.preferOrb) src.sort((a, b) => ((b.c && b.c.name === 'Carnelian Orb of Dragonkind') - (a.c && a.c.name === 'Carnelian Orb of Dragonkind')));
    const used = new Set(); const plan = [];
    for (const col of COLORS) {
      let need = cost[col] || 0;
      // exact first, then flexible
      for (const pass of [0, 1]) for (const s of src) {
        if (!need) break;
        if (used.has(s)) continue;
        const ok = pass === 0 ? s.col === col : this.matches(s.col, col, opts.anyColor);
        if (ok) { used.add(s); plan.push(s); need--; }
      }
      if (need) return null;
    }
    let g = cost.g || 0;
    const rest = src.filter(s => !used.has(s)).sort((a, b) => a.pri - b.pri);
    for (const s of rest) { if (!g) break; used.add(s); plan.push(s); g--; }
    if (g) return null;
    return plan;
  }
  availableMana(pid, excludeId) { return this.manaSources(pid, excludeId).length; }
  async payPlan(plan) {
    const storageDone = new Set();
    for (const s of plan) {
      if (s.pool) { const pl = this.P(s.pid).pool; pl[s.pool] = Math.max(0, (pl[s.pool] || 0) - 1); continue; }
      const c = s.c;
      if (s.storage) { if (!storageDone.has(c)) { storageDone.add(c); c.ctr.storage = 0; } continue; }
      if (c.im.onMana && !c.flags.turn_landType) { await c.im.onMana(this, c); continue; }
      this.tap(c);
      if (c.im.sacOnMana && !c.flags.turn_landType && c.zone === 'battlefield') { await this.sacrifice(c); continue; }
      if (c.im.mining && !c.flags.turn_landType) { c.ctr.mining = Math.max(0, (c.ctr.mining || 0) - 1); if (!c.ctr.mining) { await this.sacrifice(c); await this.msg(`${c.name} is sacrificed (no mining counters).`); } }
    }
    for (const p of this.players) p.noPool = false;
    this.onUpdate();
  }
  addPool(pid, col, n) { const p = this.P(pid).pool; p[col] = (p[col] || 0) + n; this.onUpdate(); }
  clearPools() { for (const p of this.players) { p.pool = {}; p.noPool = false; } }

  addCost(a, b) {
    const r = { g: (a.g || 0) + (b.g || 0) };
    for (const x of COLORS) { const n = (a[x] || 0) + (b[x] || 0); if (n) r[x] = n; }
    return r;
  }
  // extra mana for targeting a spell that taxes it (Kaervek's Torch on the stack)
  targetTax(targets) { return (targets || []).reduce((n, t) => n + (t && t.o && t.o.kind === 'spell' && this.stack.includes(t.o) && t.o.card.im.targetTax || 0), 0); }
  spellCost(pid, card, v) { const c = this.spellCost0(pid, card, v), tax = v._targets ? this.targetTax(v._targets) : 0; if (tax) c.g = (c.g || 0) + tax; return c; }
  spellCost0(pid, card, v) {
    if (v.free) return { g: 0 };
    if (v.suspend) return { ...card.im.suspend.cost };
    if (v.morph) return { g: 3 };
    if (v.madness) return { ...card.im.madness };
    let cost;
    if (v.flashback) cost = card.im.flashback ? { ...card.im.flashback } : { g: 0 };
    else if (v.mode !== undefined && card.im.modes && card.im.modes[v.mode].cost) cost = { ...card.im.modes[v.mode].cost };
    else cost = { ...(card.def.cost || { g: 0 }) };
    delete cost.X;
    if (v.kicked) cost = this.addCost(cost, card.im.kicker);
    if (v.buyback) cost = this.addCost(cost, card.im.buyback);
    if (v.alt === 'pay') cost = this.addCost(cost, card.im.altPay);
    if (v.altCost) cost = { ...card.im.altCost.cost };
    if (v.tempFb) cost = { ...(card.def.cost || { g: 0 }) }, delete cost.X;
    if (v.x && !card.im.chooseX) { if (card.im.xColor) cost[card.im.xColor] = (cost[card.im.xColor] || 0) + v.x; else cost.g += v.x; }
    let red = 0;
    for (const s of this.perms(pid)) if (s.im.reduce && !this.blanked(s)) red += s.im.reduce(this, s, card);
    if (card.im.selfReduce) red += card.im.selfReduce(this, pid, card, v);
    cost.g = Math.max(0, cost.g - red);
    return cost;
  }

  // ---------------- targeting ----------------
  targetCandidates(slot, pid, chosen, ctx) {
    const res = [];
    const ok = (o) => !slot.filter || slot.filter(this, o, pid, chosen, ctx);
    const taken = (o) => slot.distinct !== false && chosen.some(t => t && t.o === o);
    if (slot.kind === 'creature' || slot.kind === 'any' || slot.kind === 'perm' || slot.kind === 'crpw') {
      for (const c of this.battlefield) {
        if (slot.kind !== 'perm' && !this.isCreature(c) && !((slot.kind === 'any' || slot.kind === 'crpw') && this.isPW(c))) continue;
        if (this.hexproofFrom(c, pid, ctx)) continue;
        if (ok(c) && !taken(c)) res.push(c);
      }
    }
    if (slot.kind === 'any' || slot.kind === 'player') for (const p of this.players) if (!this.playerHexproof(p, pid) && ok(p) && !taken(p)) res.push(p);
    if (slot.kind === 'gyAny') for (const p of this.players) for (const c of p.graveyard) if (ok(c) && !taken(c)) res.push(c);
    if (slot.kind === 'gy') for (const p of this.players) for (const c of p.graveyard) if (ok(c) && !taken(c)) res.push(c);
    if (slot.kind === 'suspended' || slot.kind === 'permOrSuspended') {
      if (slot.kind === 'permOrSuspended') for (const c of this.battlefield) if (!this.hexproofFrom(c, pid) && ok(c) && !taken(c)) res.push(c);
      for (const p of this.players) for (const c of p.exile) if (c.suspended && ok(c) && !taken(c)) res.push(c);
    }
    if (slot.kind === 'spell') for (const s of this.stack) if (s.kind === 'spell' && s.card !== (ctx && ctx.self) && s !== ctx && ok(s) && !taken(s)) {
      const cd = s.card.im.targetTax && ctx && ctx.v && (ctx.card || ctx.self); // a spell you can't pay the tax for can't be cast at it
      if (cd && !this.planPayment(pid, this.spellCost(pid, cd, { ...ctx.v, x: ctx.x || ctx.v.x || 0, _targets: [{ o: s }] }), { card: cd })) continue;
      res.push(s);
    }
    return res;
  }
  ref(o) { return { o, ver: o.ver, zone: o.zone }; }
  stillValid(slot, t, pid, ctx) {
    if (!t) return false;
    const o = t.o;
    if (o.life !== undefined) return slot.filter ? !!slot.filter(this, o, pid, [], ctx) : true;
    if (slot.kind === 'spell') return this.stack.includes(o) && (!slot.filter || !!slot.filter(this, o, pid, [], ctx));
    if (o.ver !== t.ver || o.zone !== t.zone) return false;
    if (o.zone === 'battlefield') {
      if (slot.kind === 'creature' && !this.isCreature(o)) return false;
      if ((slot.kind === 'any' || slot.kind === 'crpw') && !this.isCreature(o) && !this.isPW(o)) return false;
      if (this.hexproofFrom(o, pid, ctx)) return false;
    }
    return slot.filter ? !!slot.filter(this, o, pid, [], ctx) : true;
  }
  canChooseTargets(slots, pid, ctx) {
    const chosen = [];
    for (const s of slots) {
      const c = this.targetCandidates(s, pid, chosen, ctx);
      if (!c.length) { if (s.optional) { chosen.push(null); continue; } return false; }
      chosen.push({ o: c[0] });
    }
    return true;
  }
  async chooseTargets(slots, pid, ctx) {
    const chosen = [];
    for (const s of slots) {
      const cands = this.targetCandidates(s, pid, chosen, ctx);
      if (!cands.length) { if (s.optional) { chosen.push(null); continue; } return null; }
      const pick = await this.ask(pid, { type: 'target', prompt: s.prompt, options: cands, optional: !!s.optional, slot: s, ctx, chosen });
      if (pick == null) { if (s.optional) { chosen.push(null); continue; } return null; }
      chosen.push(this.ref(pick));
    }
    return chosen;
  }
  tv(item, i) {
    const t = item.targets && item.targets[i];
    if (!t) return null;
    return this.stillValid(item.slots[i], t, item.controller, item) ? t.o : null;
  }

  // ---------------- zones ----------------
  zoneArr(c, zone) {
    const p = this.P(c.owner);
    return { library: p.library, hand: p.hand, graveyard: p.graveyard, exile: p.exile, battlefield: this.battlefield }[zone];
  }
  removeFromZone(c) {
    if (c.zone === 'phased') { const i = this.phased.indexOf(c); if (i >= 0) this.phased.splice(i, 1); return; }
    if (c.zone === 'stack') { const i = this.stack.findIndex(s => s.card === c); if (i >= 0) this.stack.splice(i, 1); }
    else if (c.zone) { const a = this.zoneArr(c, c.zone); const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }
  }
  rawMove(c, zone, opts = {}) {
    const from = c.zone;
    const lki = from === 'battlefield' ? { controller: c.controller, power: this.power(c), creature: this.isCreature(c), sub: c.def.sub.slice().concat(c.flags.addSub || []), colors: this.colorsOf(c), token: !!c.isToken, aura: this.hasSub(c, 'Aura'), ctr: { ...c.ctr }, counters: c.counters, flags: { ...c.flags }, ver: c.ver, cmc: this.cmc(c) } : null;
    this.removeFromZone(c);
    if (from === 'battlefield') {
      c.tapped = false; c.damage = 0; c.dt = false; c.counters = 0; c.ctr = {}; c.mods = []; c.attachedTo = null; c.flags = {}; c.faceDown = false; c.regen = 0; c.prevent = 0; c.redirect = [];
      if (this.combat) { for (const a of this.combat.attackers) a.blockers = a.blockers.filter(b => b !== c); this.combat.attackers = this.combat.attackers.filter(a => a.c !== c); }
    }
    if (from === 'exile') { c.suspended = false; c.playUntil = 0; c.stash = false; }
    if (zone === 'graveyard' && c.im.shuffleInsteadOfGy) { zone = 'library'; opts = { ...opts, shuffleIn: true }; }
    if (zone === 'graveyard' && from === 'battlefield' && c.im.topInsteadOfDying && !c.isToken) { zone = 'library'; opts = { ...opts, bottom: false }; }
    c.ver++;
    c.zone = zone;
    if (zone === 'graveyard') c.gyTurn = this.turn;
    if (zone !== 'battlefield') c.controller = c.owner;
    if (zone === 'library') { if (opts.bottom) this.P(c.owner).library.push(c); else this.P(c.owner).library.unshift(c); if (opts.shuffleIn) this.shuffle(this.P(c.owner).library); }
    else if (zone === 'battlefield') {
      c.controller = opts.controller ?? c.controller; this.battlefield.push(c); c.sick = true;
      c.tapped = !!opts.tapped || !!c.im.entersTapped || (this.isCreature(c) && this.battlefield.some(s => s.im.oppCreaturesTapped && s.controller !== c.controller && !this.blanked(s)));
    }
    else if (zone !== 'stack') this.zoneArr(c, zone).push(c);
    return { c, from, to: zone, lki };
  }
  async move(c, zone, opts = {}) { const ev = this.rawMove(c, zone, opts); await this.afterMoves([ev]); return ev; }
  async afterMoves(evs) {
    const snapshot = this.battlefield.slice();
    const extra = evs.filter(e => e.from === 'battlefield').map(e => e.c);
    for (const ev of evs) {
      if (ev.from === 'battlefield') {
        this.emit({ type: 'leaves', card: ev.c, lki: ev.lki, to: ev.to }, extra, snapshot);
        if (ev.to === 'graveyard' && ev.lki.creature) this.emit({ type: 'dies', card: ev.c, lki: ev.lki }, extra, snapshot);
      }
      if (ev.to === 'graveyard' && ev.lki && ev.lki.creature && ev.from === 'battlefield') this.diedThisTurn++;
      if (ev.to === 'battlefield' && ev.c.im.asEnters && !ev.c.faceDown) await ev.c.im.asEnters(this, ev.c);
      if (ev.to === 'battlefield' && !ev.c.faceDown && ev.c.im.echo) ev.c.flags.echoDue = true;
      if (ev.to === 'battlefield' && !ev.c.faceDown && ev.c.im.vanishing > 0) this.addCtr(ev.c, 'time', ev.c.im.vanishing);
      if (ev.to === 'battlefield' && ev.c.im.entersWith && !ev.c.faceDown) for (const [k, n] of Object.entries(ev.c.im.entersWith)) this.addCtr(ev.c, k, n);
      if (ev.to === 'battlefield' && this.isPW(ev.c) && typeof ev.c.def.loyalty === 'number') this.addCtr(ev.c, 'loyalty', ev.c.def.loyalty);
    }
    for (const ev of evs) if (ev.to === 'battlefield') this.emit({ type: 'etb', card: ev.c });
    // tokens cease to exist outside the battlefield
    for (const ev of evs) if (ev.c.isToken && ev.to !== 'battlefield' && ev.c.zone !== 'battlefield') this.removeFromZone(ev.c);
  }
  // where would a permanent go instead of the graveyard?
  async graveDest(c) {
    if (c.flags.exileIfDies && this.isCreature(c)) return 'exile';
    if (c.im.shuffleInsteadOfGy) return 'shuffle';
    if (this.hasSub(c, 'Sliver') && this.battlefield.some(s => s.im.pulmonic)) {
      const yes = await this.ask(c.controller, { type: 'yesno', prompt: `Pulmonic Sliver: put ${c.name} on top of its owner's library instead of the graveyard?`, kind: 'pulmonic', card: c });
      if (yes) return 'librarytop';
    }
    return 'graveyard';
  }
  async putIntoGraveyard(list, opts = {}) {
    const evs = [];
    const dests = [];
    for (const c of list) { if (c.zone !== 'battlefield') continue; dests.push([c, await this.graveDest(c)]); }
    if (this.anim.leave && dests.length) await this.anim.leave(dests.map(d => d[0]), opts.reason || 'DIES');
    for (const [c, d] of dests) {
      if (c.zone !== 'battlefield') continue;
      if (d === 'librarytop') { evs.push(this.rawMove(c, 'library')); }
      else if (d === 'shuffle') { evs.push(this.rawMove(c, 'library', { shuffleIn: true })); }
      else evs.push(this.rawMove(c, d));
    }
    await this.afterMoves(evs);
    for (const e of evs) if (e.to === 'library') await this.msg(`${e.c.name} goes to the top of its owner's library.`);
    return evs;
  }
  canRegen(c) { return !c.flags.noRegenTurn && (c.regen > 0 || !!c.im.alwaysRegen); }
  // ---- phasing: a phased-out permanent is set aside (it keeps its counters, auras, tapped state and so on) ----
  async phaseOut(c, quiet) {
    if (c.zone !== 'battlefield') return;
    const group = [c]; for (let i = 0; i < group.length; i++) for (const a of this.battlefield) if (a.attachedTo === group[i] && !group.includes(a)) group.push(a);
    for (const x of group) {
      const i = this.battlefield.indexOf(x); if (i >= 0) this.battlefield.splice(i, 1);
      if (this.combat) { for (const a of this.combat.attackers) a.blockers = a.blockers.filter(b => b !== x); this.combat.attackers = this.combat.attackers.filter(a => a.c !== x); }
      x.zone = 'phased'; x.phasedIndirect = x !== c; this.phased.push(x);
    }
    if (!quiet) await this.msg(`${c.name} phases out.`);
    this.onUpdate();
  }
  phaseIn(c) {
    const group = [c].concat(this.phased.filter(x => x.phasedIndirect && x.attachedTo === c));
    for (const x of group) { const i = this.phased.indexOf(x); if (i >= 0) this.phased.splice(i, 1); x.zone = 'battlefield'; x.phasedIndirect = false; x.damage = 0; x.dt = false; x.mods = []; this.battlefield.push(x); }
  }
  async phasingStep(ap) {
    const goingIn = this.phased.filter(x => x.controller === ap && !x.phasedIndirect);
    const goingOut = this.perms(ap).filter(x => this.hasKW(x, 'phasing'));
    for (const x of goingIn) this.phaseIn(x);
    for (const x of goingOut) await this.phaseOut(x, true);
    const names = (l) => l.map(x => x.name).join(', ');
    if (goingIn.length) await this.msg(`Phasing in: ${names(goingIn)}.`);
    if (goingOut.length) await this.msg(`Phasing out: ${names(goingOut)}.`);
  }
  emitTargeted(item) {
    for (const t of item.targets || []) {
      if (t && t.o && t.o.def && t.o.zone === 'battlefield') this.emit({ type: 'targeted', card: t.o, item });
      else if (t && t.o && t.o.life !== undefined) this.emit({ type: 'targetedPlayer', pid: t.o.id, item });
    }
  }
  // ---- banding (CR 702.22) ----
  bandsOf() { // the attacking bands, as lists of combat entries
    const out = new Map();
    for (const e of (this.combat ? this.combat.attackers : [])) if (e.band !== undefined) { if (!out.has(e.band)) out.set(e.band, []); out.get(e.band).push(e); }
    return [...out.values()].filter(b => b.length > 1);
  }
  bandMates(c) { const e = this.combat && this.combat.attackers.find(x => x.c === c); if (!e || e.band === undefined) return [c]; return this.combat.attackers.filter(x => x.band === e.band).map(x => x.c); }
  // 702.22c: one or more attackers with banding plus up to one without, all attacking the same player or planeswalker
  async formBands(ap) {
    const att = this.combat.attackers;
    if (att.length < 2 || !att.some(e => this.hasKW(e.c, 'banding'))) return;
    let id = 0;
    for (;;) {
      const leaders = att.filter(e => e.band === undefined && this.hasKW(e.c, 'banding')).map(e => e.c);
      if (!leaders.length) break;
      const lead = await this.ask(ap, { type: 'card', prompt: 'Form an attacking band? Choose a creature with banding (or skip)', options: leaders, optional: true, kind: 'bandLead' });
      if (!lead || !leaders.includes(lead)) break;
      const le = att.find(e => e.c === lead), band = [le];
      for (;;) {
        const nonBanders = band.filter(e => !this.hasKW(e.c, 'banding')).length;
        const opts = att.filter(e => e.band === undefined && !band.includes(e) && e.target === le.target && (this.hasKW(e.c, 'banding') || nonBanders === 0)).map(e => e.c);
        if (!opts.length) break;
        const m = await this.ask(ap, { type: 'card', prompt: `Add a creature to ${lead.name}'s band (or done)`, options: opts, optional: true, kind: 'bandMember', band: band.map(e => e.c) });
        if (!m || !opts.includes(m)) break;
        band.push(att.find(e => e.c === m));
      }
      if (band.length > 1) { for (const e of band) e.band = id; id++; await this.msg(`${band.map(e => e.c.name).join(' and ')} attack as a band.`); }
      else break;
    }
  }
  // 702.22j/k: the chooser divides a creature's combat damage as they like among the given creatures (no lethal order, no trample)
  async divideCombatDamage(chooser, source, total, cands) {
    const live = cands.filter(c => c.zone === 'battlefield'), out = [];
    if (!live.length || total <= 0) return out;
    if (live.length === 1) return [[live[0], total]];
    let left = total;
    for (let i = 0; i < live.length - 1 && left > 0; i++) {
      let n = await this.ask(chooser, { type: 'number', kind: 'bandDamage', prompt: `Banding: ${source.name}'s damage to ${live[i].name}? (${left} left)`, min: 0, max: left, source, target: live[i], options: live.slice(i), remaining: left });
      n = Math.max(0, Math.min(left, n | 0));
      out.push([live[i], n]); left -= n;
    }
    if (left > 0) out.push([live[live.length - 1], left]);
    await this.msg(`Banding: ${this.P(chooser).name} assigns ${source.name}'s damage (${out.filter(x => x[1]).map(([c, n]) => `${n} to ${c.name}`).join(', ') || 'none'}).`);
    return out;
  }
  async flipCoin(pid) {
    const win = Math.random() < 0.5;
    await this.msg(`${this.P(pid).name} flips a coin... ${win ? 'and wins!' : 'and loses.'}`);
    return win;
  }
  async regenerate(c) {
    if (c.regen > 0) c.regen--;
    this.tap(c); c.damage = 0; c.dt = false;
    if (this.combat) { for (const a of this.combat.attackers) a.blockers = a.blockers.filter(b => b !== c); this.combat.attackers = this.combat.attackers.filter(a => a.c !== c); }
    await this.msg(`${c.name} regenerates.`);
    if (c.flags.turn_debtTo !== undefined && c.controller !== c.flags.turn_debtTo) { await this.gainControl(c, c.flags.turn_debtTo); await this.msg(`${c.name} now serves ${this.P(c.controller).name} (Debt of Loyalty).`); }
  }
  async destroy(c, opts = {}) {
    if (c.zone !== 'battlefield') return;
    if (this.hasKW(c, 'indestructible')) { await this.msg(`${c.name} is indestructible.`); return; }
    if (!opts.noRegen && this.canRegen(c)) { await this.regenerate(c); return; }
    await this.putIntoGraveyard([c], { reason: 'DESTROYED' });
  }
  async dieOrExile(list) { await this.putIntoGraveyard(list); }
  async exile(c) { if (c.zone === 'battlefield' || c.zone === 'graveyard') await this.move(c, 'exile'); }
  async bounce(c) { if (c.zone === 'battlefield') await this.move(c, 'hand'); }

  // ---------------- player actions ----------------
  async draw(pid, n = 1) {
    const p = this.P(pid), drawn = [];
    for (let i = 0; i < n; i++) {
      if (!p.library.length) { p.drewFromEmpty = true; continue; }
      const c = p.library[0];
      this.rawMove(c, 'hand');
      drawn.push(c);
    }
    this.onUpdate();
    if (drawn.length && this.anim.draw) await this.anim.draw(pid, drawn);
    for (const c of drawn) { p.drawnThisTurn++; this.emit({ type: 'draw', pid, card: c, nth: p.drawnThisTurn }); }
  }
  async mill(pid, n) {
    const p = this.P(pid), cs = p.library.slice(0, n);
    const evs = cs.map(c => this.rawMove(c, 'graveyard')); await this.afterMoves(evs);
    if (cs.length) await this.msg(`${p.name} mills ${cs.length} card${cs.length > 1 ? 's' : ''}.`);
    return cs;
  }
  // look at the top n, optionally take one matching card (to hand / battlefield), rest to the bottom in random order
  async lookPick(pid, n, filter, prompt, opts = {}) {
    const p = this.P(pid), top = p.library.slice(0, n);
    if (!top.length) return null;
    const ok = top.filter(c => filter(c));
    let pick = null;
    if (ok.length) { pick = await this.ask(pid, { type: 'card', prompt: prompt + (opts.optional === false ? '' : ' (B: none)'), options: ok, optional: opts.optional !== false, kind: opts.kind || 'lookpick' }); if (pick && !ok.includes(pick)) pick = ok[0]; }
    const rest = top.filter(c => c !== pick); this.shuffle(rest);
    for (const c of top) this.removeFromZone(c);
    for (const c of rest) p.library.push(c);
    if (pick) {
      p.library.unshift(pick); pick.zone = 'library';
      if (opts.toBattlefield) await this.move(pick, 'battlefield', { controller: pid });
      else this.rawMove(pick, 'hand');
      await this.msg(`${p.name} ${opts.toBattlefield ? 'puts' : 'takes'} ${pick.name}${opts.toBattlefield ? ' onto the battlefield' : ''}.`);
    } else await this.msg(`${p.name} takes nothing.`);
    this.onUpdate();
    return pick;
  }
  async tutor(pid, filter, prompt = 'Search your library', dest = 'hand', opts = {}) {
    const p = this.P(pid), ok = p.library.filter(c => filter(c));
    let pick = null;
    if (ok.length) { pick = await this.ask(pid, { type: 'card', prompt, options: ok, optional: true, kind: opts.kind || 'tutor' }); if (pick && !ok.includes(pick)) pick = null; }
    if (pick) {
      if (dest === 'battlefield') await this.move(pick, 'battlefield', { controller: pid, tapped: !!opts.tapped });
      else if (dest === 'top') { this.removeFromZone(pick); }
      else this.rawMove(pick, 'hand');
      await this.msg(`${p.name} searches and finds ${opts.hidden ? 'a card' : pick.name}.`);
    }
    await this.shuffleLib(pid);
    if (pick && dest === 'top') { p.library.unshift(pick); pick.zone = 'library'; }
    return pick;
  }
  async divideDamage(pid, source, total, targets) {
    const live = targets.filter(Boolean);
    let left = total;
    for (let i = 0; i < live.length && left > 0; i++) {
      const t = live[i], last = i === live.length - 1;
      let n = left;
      if (!last) { n = await this.ask(pid, { type: 'number', prompt: `Damage to ${t.name} (${left} left)`, min: 1, max: left - (live.length - 1 - i), card: source, kind: 'divide', target: t }); n = Math.max(1, Math.min(left, n | 0)); }
      await this.damage(source, t, n); left -= n;
    }
  }
  async gainControl(c, pid, untilEOT) {
    if (!c || c.zone !== 'battlefield' || c.controller === pid) return;
    if (untilEOT && c.flags.turn_controlFrom === undefined) c.flags.turn_controlFrom = c.controller;
    c.controller = pid; c.sick = true; this.onUpdate();
  }
  async shuffleLib(pid) { this.shuffle(this.P(pid).library); if (this.anim.shuffle) await this.anim.shuffle(pid); }
  async discard(pid, n = 1, prompt) {
    const p = this.P(pid);
    for (let i = 0; i < n && p.hand.length; i++) {
      const c = await this.ask(pid, { type: 'card', prompt: prompt || 'Discard a card', options: p.hand.slice() });
      const pick = p.hand.includes(c) ? c : p.hand[0];
      await this.discardCard(pid, pick);
    }
  }
  // every discard funnels through here so madness works
  async discardCard(pid, card, opts = {}) {
    const p = this.P(pid);
    if (card.im.madness && card.zone === 'hand') {
      this.rawMove(card, 'exile'); card.madnessPending = true;
      await this.msg(`${p.name} discards ${card.name} (madness).`);
      this.emit({ type: 'discard', pid, card });
      const cost = { ...card.im.madness };
      const canCast = !!this.planPayment(pid, cost, { card }) && this.canChooseTargets(this.spellSlots(card, { madness: true }), pid, { self: card, v: { madness: true } });
      let cast = false;
      if (canCast && await this.ask(pid, { type: 'yesno', prompt: `Madness: cast ${card.name} for ${costText(cost)}?`, kind: 'madness', card })) cast = await this.cast(pid, card, { from: 'exile', madness: true });
      card.madnessPending = false;
      if (!cast && card.zone === 'exile') { await this.move(card, 'graveyard'); }
      return;
    }
    await this.move(card, 'graveyard');
    await this.msg(`${p.name} discards ${card.name}.`);
    this.emit({ type: 'discard', pid, card });
  }
  async loot(pid) { await this.draw(pid, 1); await this.discard(pid, 1); }
  async surveil(pid, n = 1) {
    const p = this.P(pid);
    for (let i = 0; i < n; i++) {
      const top = p.library[0]; if (!top) return;
      const toGy = await this.ask(pid, { type: 'yesno', prompt: `Surveil: put ${top.name} into your graveyard?`, card: top, kind: 'surveil' });
      if (toGy) { await this.move(top, 'graveyard'); await this.msg(`${p.name} surveils ${top.name} into the graveyard.`); }
      else await this.msg(`${p.name} surveils and keeps the card on top.`);
    }
  }
  async gainLife(pid, n) {
    if (n <= 0) return;
    const p = this.P(pid);
    p.life += n; p.lifeGainEvents++; p.gainedThisTurn += n;
    this.fx('life', { pid, delta: n });
    this.emit({ type: 'lifegain', pid, amount: n, first: p.lifeGainEvents === 1 });
    this.onUpdate();
  }
  async loseLife(pid, n) {
    if (n <= 0) return;
    const p = this.P(pid); p.life -= n; p.lostLifeThisTurn += n; this.fx('life', { pid, delta: -n });
    this.emit({ type: 'lifeloss', pid, amount: n });
    this.onUpdate();
  }
  async drain(pid, n, src) {
    const o = this.opp(pid);
    await this.loseLife(o, n); await this.gainLife(pid, n);
    await this.msg(`${src ? src + ': ' : ''}${this.P(o).name} loses ${n} and ${this.P(pid).name} gains ${n}.`);
  }
  async damage(source, target, n, opts = {}) {
    if (n <= 0 || !target) return 0;
    // Treacherous Link: damage to the enchanted creature goes to its controller instead
    if (target.def && target.zone === 'battlefield' && this.battlefield.some(a => a.attachedTo === target && a.im.linkDamage)) target = this.P(target.controller);
    if (opts.combat && this.fogTurn === this.turn) return 0;
    if (source.def && (this.isType(source, 'Instant') || this.isType(source, 'Sorcery'))) { const k = this.battlefield.filter(u => u.im.spellDamageMinus1 && !this.blanked(u)).length; if (k) { n -= k; if (n <= 0) { this.log(`Benevolent Unicorn prevents the damage from ${source.name}.`); return 0; } } }
    if (source.flags && source.flags.turn_shadowbane !== undefined) {
      const pid = source.flags.turn_shadowbane, hit = target.life !== undefined ? target.id === pid : target.controller === pid;
      if (hit) { delete source.flags.turn_shadowbane; await this.msg(`Shadowbane prevents ${n} damage from ${source.name}.`); if (this.isColor(source, 'B')) await this.gainLife(pid, n); return 0; }
    }
    if (source.flags && source.flags.turn_preventNext) { delete source.flags.turn_preventNext; await this.msg(`Damage from ${source.name} is prevented.`); return 0; }
    if (opts.combat && source.flags && (source.flags.turn_noCombatDealt || (source.im && source.im.noCombatDealt && !this.blanked(source)))) return 0;
    if (target.life !== undefined) {
      const par = this.battlefield.find(a => a.im.pariah && a.controller === target.id && a.attachedTo && a.attachedTo.zone === 'battlefield' && !this.blanked(a));
      if (par) { await this.msg(`Pariah: the damage is dealt to ${par.attachedTo.name} instead.`); target = par.attachedTo; }
    }
    if (target.life !== undefined) {
      const cols = source.def ? this.colorsOf(source) : [];
      if (source.def && this.isType(source, 'Artifact') && (target.runes || {}).A > 0) { target.runes.A--; await this.msg(`Rune of Protection prevents the damage from ${source.name}.`); return 0; }
      for (const col of cols) if ((target.runes || {})[col] > 0) { target.runes[col]--; await this.msg(`Rune of Protection prevents the damage from ${source.name}.`); return 0; }
      for (const s of this.perms(target.id)) if (s.im.armor && !this.blanked(s)) n -= s.im.armor;
      if (n <= 0) return 0;
      if (this.controls(target.id, s => s.im.worship && !this.blanked(s)) && this.creatures(target.id).length && target.life - n < 1) n = Math.max(0, target.life - 1);
      if (n <= 0) { this.log('Worship keeps the player at 1 life.'); return 0; }
    }
    if (target.life === undefined && target.zone === 'battlefield' && target.flags.turn_redirect) { const r = target.flags.turn_redirect; if (r.from === source && r.to.zone === 'battlefield' && this.isCreature(r.to)) { await this.msg(`Damage from ${source.name} is redirected to ${r.to.name}.`); target = r.to; } }
    // redirection shields (Outrider en-Kor)
    if (target.life === undefined && target.redirect && target.redirect.length && target.zone === 'battlefield') {
      let moved = 0;
      while (target.redirect.length && n > 0) {
        const r = target.redirect.shift();
        if (r && ((r.zone === 'battlefield' && this.isCreature(r)) || r.life !== undefined)) { moved++; n--; await this.damage(source, r, 1, opts); }
      }
    }
    // prevention shields
    const shieldHolder = target.life !== undefined ? target : (target.zone === 'battlefield' ? target : null);
    if (shieldHolder && shieldHolder.prevent > 0) { const k = Math.min(n, shieldHolder.prevent); shieldHolder.prevent -= k; n -= k; if (k) this.log(`${k} damage to ${target.name} is prevented.`); }
    if (n <= 0) return 0;
    const srcCtl = source.controller;
    const isCreatureSrc = source.zone === 'battlefield' && this.isCreature(source);
    if (target.life === undefined) {
      if (target.zone !== 'battlefield') return 0;
      if (this.hasKW(target, 'protall')) return 0;
      if (this.proFrom(target, source)) { this.log(`Protection: damage to ${target.name} is prevented.`); return 0; }
      if (target.im.noCombatDmgTaken && opts.combat) return 0;
      if (opts.combat && target.flags.turn_noCombatDmg) return 0;
      if (!opts.combat && this.isCreature(target) && this.battlefield.some(s => s.im.preventNoncombatOthers && s.controller === target.controller && s !== target && !this.blanked(s))) return 0;
    }
    // Twinflame Tyrant: double damage to opponents and their permanents
    const tgtCtl = target.life !== undefined ? target.id : target.controller;
    if (srcCtl !== undefined && tgtCtl !== srcCtl) for (const s of this.perms(srcCtl)) if (s.im.doubleDamage && !this.blanked(s)) n *= 2;
    if (target.life !== undefined) await this.loseLife(target.id, n);
    else if (this.isPW(target) && !this.isCreature(target)) {
      this.removeCtr(target, 'loyalty', n); this.fx('damage', { card: target, n });
    } else {
      target.damage += n; target.dmgBy = target.dmgBy || {}; target.dmgBy[source.id] = (target.dmgBy[source.id] || 0) + n;
      this.fx('damage', { card: target, n });
      if (isCreatureSrc && this.hasKW(source, 'deathtouch')) target.dt = true;
      if (this.isPW(target)) this.removeCtr(target, 'loyalty', n);
    }
    if (isCreatureSrc && this.hasKW(source, 'lifelink')) await this.gainLife(srcCtl, n);
    this.emit({ type: 'damage', source, target, n, combat: !!opts.combat });
    this.onUpdate();
    return n;
  }
  async fight(a, b) {
    if (!a || !b || a.zone !== 'battlefield' || b.zone !== 'battlefield' || !this.isCreature(a) || !this.isCreature(b)) return;
    const pa = this.power(a), pb = this.power(b);
    await this.damage(a, b, pa); await this.damage(b, a, pb);
    await this.msg(`${a.name} fights ${b.name}.`);
  }
  pump(c, p, t, kw) { if (c && c.zone === 'battlefield') { c.mods.push({ p, t, kw: kw || [] }); if (kw && kw.includes('flying')) delete c.flags.turn_noFly; } this.onUpdate(); } // a later "gains flying" beats an earlier "loses flying"
  async sacrifice(c) { if (c.zone === 'battlefield') await this.putIntoGraveyard([c], { reason: 'SACRIFICED' }); }
  async searchBasic(pid, toBattlefield, count = 1, untapped = false) {
    const p = this.P(pid);
    for (let i = 0; i < count; i++) {
      const basics = p.library.filter(c => c.def.super.includes('Basic'));
      if (!basics.length) break;
      const uniq = basics.filter((b, k) => basics.findIndex(o => o.name === b.name) === k); // one entry per land name
      const c = await this.ask(pid, { type: 'card', prompt: 'Choose a basic land', options: uniq, optional: true, kind: 'basic' });
      if (!c || !basics.includes(c)) break;
      if (toBattlefield) await this.move(c, 'battlefield', { tapped: !untapped, controller: pid });
      else this.rawMove(c, 'hand');
      await this.msg(`${p.name} finds ${c.name}.`);
    }
    await this.shuffleLib(pid);
  }
  async chooseN(pid, options, n, prompt, kind) {
    const picks = [];
    const left = options.slice();
    for (let i = 0; i < n && left.length; i++) {
      const c = await this.ask(pid, { type: 'card', prompt: `${prompt} (${n - i} left)`, options: left.slice(), kind });
      const pick = left.includes(c) ? c : left[0];
      picks.push(pick); left.splice(left.indexOf(pick), 1);
    }
    return picks;
  }

  // ---------------- events & triggers ----------------
  emit(ev, extra = [], snapshot) {
    const pool = (snapshot || this.battlefield).slice();
    for (const e of extra) if (!pool.includes(e)) pool.push(e);
    if (ev.card && !pool.includes(ev.card)) pool.push(ev.card);
    if (ev.type === 'cast') for (const p of this.players) for (const c of p.exile) if (c.suspended && !pool.includes(c)) pool.push(c);
    for (const p of this.players) for (const c of p.graveyard) if (c.im.gyTriggers && !pool.includes(c)) pool.push(c);
    for (const w of this.watchers) { const t = w.fn(this, ev); if (t) this.pending.push({ source: w.source, controller: w.controller, ...t }); }
    for (const e of this.emblems) for (const tr of (e.im.triggers || [])) { const t = tr(this, e, ev, e.controller); if (t) this.pending.push({ source: e, controller: e.controller, ...t }); }
    for (const s of pool) {
      const trs = this.triggersOf(s);
      if (!trs.length) continue;
      const ctl = s.zone === 'battlefield' ? s.controller : (ev.lki && ev.card === s ? ev.lki.controller : s.controller);
      for (const tr of trs) {
        const t = tr(this, s, ev, ctl);
        if (t) this.pending.push({ source: s, controller: t.controller ?? ctl, ...t });
      }
    }
  }
  async flushTriggers() {
    while (this.pending.length) {
      const order = [this.active, this.opp(this.active)];
      const list = this.pending; this.pending = [];
      list.sort((a, b) => order.indexOf(a.controller) - order.indexOf(b.controller));
      for (const t of list) {
        const item = { kind: 'ability', trigger: true, id: this.nextId++, source: t.source, controller: t.controller, name: t.source.name, text: t.text, slots: t.targets || [], resolve: t.resolve, data: t.data || {}, aiName: t.aiName };
        if (item.slots.length) { const tg = await this.chooseTargets(item.slots, t.controller, item); if (!tg) continue; item.targets = tg; this.emitTargeted(item); }
        if (t.immediate) { await t.resolve(this, item, t.source); continue; }
        this.stack.push(item);
        if (!t.quiet) await this.msg(`${t.source.name}: ${t.text}`);
      }
    }
  }

  // ---------------- state-based actions ----------------
  async checkSBA() {
    let again = true, guard = 0;
    while (again && guard++ < 50) {
      again = false;
      for (const p of this.players) if ((p.life <= 0 || p.drewFromEmpty) && !this.controls(p.id, s => s.im.cantLose)) p.lost = true;
      if (this.players.some(p => p.lost)) {
        this.over = true;
        const alive = this.players.filter(p => !p.lost);
        this.winner = alive.length === 1 ? alive[0].id : null;
        return;
      }
      // +1/+1 and -1/-1 counters annihilate
      for (const c of this.battlefield) if (c.counters > 0 && (c.ctr.m1 || 0) > 0) { const k = Math.min(c.counters, c.ctr.m1); c.counters -= k; c.ctr.m1 -= k; }
      const toGy = new Set(), toDestroy = new Set();
      for (const c of this.battlefield) {
        if (this.isCreature(c)) {
          const t = this.toughness(c);
          if (t <= 0) { toGy.add(c); continue; }
          const lethalHit = c.im.singleSourceLethal && !this.blanked(c) ? Object.values(c.dmgBy || {}).some(d => d >= t) : c.damage >= t;
          if ((lethalHit || (c.dt && c.damage > 0)) && !this.hasKW(c, 'indestructible')) toDestroy.add(c);
        }
        if (this.isPW(c) && !this.isCreature(c) && (c.ctr.loyalty || 0) <= 0) toGy.add(c);
        if (this.hasSub(c, 'Equipment') && c.attachedTo && (c.attachedTo.zone !== 'battlefield' || !this.isCreature(c.attachedTo) || c.attachedTo.controller !== c.controller)) c.attachedTo = null;
        if (this.hasSub(c, 'Aura')) {
          const a = c.attachedTo;
          if (!a || a.zone !== 'battlefield' || (!this.isCreature(a) && !c.im.enchantPerm && !(c.im.enchantAny && (this.isLand(a) || this.isPW(a)))) || (c.im.enchantOwn && a.controller !== c.controller) || this.hasKW(a, 'protall') || (a.controller !== undefined && this.proFrom(a, c) )) toGy.add(c);
        }
      }
      for (const c of this.battlefield) if (c.im.sacIfNo && !this.blanked(c) && !this.controls(c.controller, l => this.hasSub(l, c.im.sacIfNo))) { toGy.add(c); this.log(`${c.name}: no ${c.im.sacIfNo} — sacrificed.`); }
      const seen = {};
      for (const c of this.battlefield) if (c.def.super.includes('Legendary')) { const k = c.controller + c.name; if (seen[k]) toGy.add(seen[k]); seen[k] = c; }
      for (const c of toDestroy) { if (toGy.has(c)) continue; if (this.canRegen(c)) { await this.regenerate(c); again = true; } else toGy.add(c); }
      if (toGy.size) {
        again = true;
        const evs = await this.putIntoGraveyard([...toGy]);
        for (const e of evs) if (e.lki && e.lki.creature && e.to !== 'library') await this.msg(`${e.c.name} ${e.to === 'exile' ? 'is exiled' : 'dies'}.`);
      }
    }
    this.onUpdate();
  }

  // ---------------- legal actions ----------------
  canSorcery(pid) { return this.active === pid && (this.step === 'main1' || this.step === 'main2') && !this.stack.length; }
  // permission to cast a card from a zone other than the hand
  gyPermission(pid, card) {
    if (card.owner !== pid) return null;
    if (card.flags.fbTurn === this.turn) return 'tempFb';
    if (card.flags.mayCastTurn === this.turn) return 'normal';
    if (card.im.gyCast) return 'gyCast';
    if (this.active === pid && this.controls(pid, s => s.im.muldrotha)) {
      const types = ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Land'].filter(t => card.def.types.includes(t) && !this.P(pid).muldrotha[t]);
      if (types.length) return 'muldrotha';
    }
    return null;
  }
  exilePermission(pid, card) {
    if (card.playUntil >= this.turn && card.playBy === pid) return 'normal';
    if (card.stash && this.active === pid && card.owner !== pid && this.controls(pid, s => s.im.tinybones)) return 'stash';
    return null;
  }
  castVariants(pid, card, from) {
    const im = card.im, out = [];
    if (this.isLand(card)) return out;
    if (im.castIf && !im.castIf(this, pid, card)) return out;
    const sorcerySpeed = !(this.isType(card, 'Instant') || im.flash) && !this.controls(pid, s => s.im.flashAll && !this.blanked(s));
    if (sorcerySpeed && !this.canSorcery(pid)) return out;
    const base = { from };
    const vs = [];
    if (from === 'graveyard') {
      if (im.flashback || im.flashbackSac) vs.push({ ...base, flashback: true });
      const perm = this.gyPermission(pid, card);
      if (perm === 'tempFb') vs.push({ ...base, flashback: true, tempFb: true });
      else if (perm === 'normal') vs.push({ ...base });
      else if (perm === 'gyCast') vs.push({ ...base, gyCast: true });
      else if (perm === 'muldrotha') vs.push({ ...base, muldrotha: true });
      if (im.modes) for (const v of vs.splice(0)) im.modes.forEach((m, i) => vs.push({ ...v, mode: i }));
    } else if (from === 'exile') {
      const perm = this.exilePermission(pid, card);
      if (perm) { if (im.modes) im.modes.forEach((m, i) => vs.push({ ...base, mode: i, stash: perm === 'stash' })); else vs.push({ ...base, stash: perm === 'stash' }); }
    } else {
      if (im.modes) im.modes.forEach((m, i) => vs.push({ ...base, mode: i }));
      else if (im.altPay) { vs.push({ ...base, alt: 'sac' }); vs.push({ ...base, alt: 'pay' }); }
      else vs.push({ ...base });
      if (im.kicker) vs.push({ ...base, kicked: true });
      if (im.buyback) vs.push({ ...base, buyback: true });
      if (im.suspend && from === 'hand') vs.push({ ...base, suspend: true });
      if (im.morph && from === 'hand') vs.push({ ...base, morph: true });
      if (im.altCost && im.altCost.cond(this, pid)) vs.push({ ...base, altCost: true });
      if (from === 'hand' && this.controls(pid, s => s.im.omniscience && !this.blanked(s)) && card.def.cost) { const m = vs.length; for (let i = 0; i < m; i++) if (!vs[i].suspend) vs.push({ ...vs[i], free: true }); }
    }
    for (const v of vs) {
      if (v.alt === 'sac' && !this.creatures(pid).length) continue;
      if (v.flashback && im.flashbackSac && this.creatures(pid).length < im.flashbackSac) continue;
      if (v.gyCast && im.gyCast && this.creatures(pid).reduce((n, c) => n + c.counters, 0) < im.gyCast.removeCounters) continue;
      if (!v.suspend && this.addlOf(card, v) && this.addlOf(card, v).sac && this.creatures(pid).length < 1) continue;
      if (!v.suspend && this.addlOf(card, v) && this.addlOf(card, v).discard && this.P(pid).hand.filter(x => x !== card).length < this.addlOf(card, v).discard) continue;
      if (!v.suspend && this.addlOf(card, v) && this.addlOf(card, v).tapWhite && this.creatures(pid).filter(c => !c.tapped && this.isColor(c, 'W')).length < this.addlOf(card, v).tapWhite) continue;
      if (v.mode !== undefined && im.modes[v.mode].sorcery && !this.canSorcery(pid)) continue;
      if (!v.suspend && !v.morph) { const slots = this.spellSlots(card, v); if (!this.canChooseTargets(slots, pid, { self: card, v })) continue; }
      const cost = this.spellCost(pid, card, v);
      const anyColor = (this.isCreature(card) && !v.suspend && this.controls(pid, c => c.im.anyColorCreatures)) || v.stash;
      if (!this.planPayment(pid, cost, { anyColor, card })) continue;
      out.push(v);
    }
    return out;
  }
  spellSlots(card, v) {
    const im = card.im;
    if (v.morph) return [];
    if (v.mode !== undefined && im.modes) return im.modes[v.mode].targets || [];
    if (im.slotsFor) return im.slotsFor(this, v);
    if (this.hasSub(card, 'Aura')) return [im.auraTarget || { prompt: 'Enchant which creature?', kind: 'creature' }];
    return im.targets || [];
  }
  legalActions(pid) {
    const p = this.P(pid), acts = [];
    const landLimit = 1 + this.perms(pid).filter(s => s.im.extraLand && !this.blanked(s)).length;
    if (this.canSorcery(pid) && p.landsPlayed < landLimit) {
      for (const c of p.hand) if (this.isLand(c)) acts.push({ kind: 'land', card: c });
      for (const p2 of this.players) for (const c of p2.exile) if (this.isLand(c) && this.exilePermission(pid, c)) acts.push({ kind: 'land', card: c });
      if (this.controls(pid, s => s.im.muldrotha) && !p.muldrotha.Land) for (const c of p.graveyard) if (this.isLand(c)) acts.push({ kind: 'land', card: c, muldrotha: true });
    }
    if (this.splitSecondActive()) return acts;
    for (const c of p.hand) for (const v of this.castVariants(pid, c, 'hand')) acts.push({ kind: 'cast', card: c, v });
    for (const c of p.hand) if (c.im.discardAnytime) acts.push({ kind: 'discard', card: c }); // doesn't use the stack
    for (const c of p.graveyard) if (c.im.flashback || c.im.flashbackSac || this.gyPermission(pid, c)) for (const v of this.castVariants(pid, c, 'graveyard')) acts.push({ kind: 'cast', card: c, v });
    for (const p2 of this.players) for (const c of p2.exile) if (!this.isLand(c) && this.exilePermission(pid, c)) for (const v of this.castVariants(pid, c, 'exile')) acts.push({ kind: 'cast', card: c, v });
    for (const c of p.hand) if (c.im.cycling) { const ab = this.cycleAbility(c); if (this.planPayment(pid, ab.cost)) acts.push({ kind: 'ability', card: c, ab, idx: -1 }); }
    for (const c of this.perms(pid)) if (c.faceDown && c.im.morph && (c.im.morphAlt ? c.im.morphAlt.can(this, c) : this.planPayment(pid, c.im.morph))) acts.push({ kind: 'ability', card: c, ab: { label: `TURN FACE UP ${c.im.morphAlt ? c.im.morphAlt.label : costText(c.im.morph)}`, cost: c.im.morph, unmorph: true, ai: 'unmorph' }, idx: -2 });
    for (const c of p.graveyard) if (c.im.gyAbilities) c.im.gyAbilities.forEach((ab, i) => { if (this.canActivate(pid, c, ab)) acts.push({ kind: 'ability', card: c, ab, idx: i }); });
    if (this.controls(pid, c => c.im.castFromTop) && p.library.length) {
      const top = p.library[0];
      if (this.isCreature(top)) for (const v of this.castVariants(pid, top, 'library')) acts.push({ kind: 'cast', card: top, v });
    }
    for (const c of this.battlefield) {
      const mine = c.controller === pid;
      this.abilitiesOf(c).forEach((ab, i) => {
        if (ab.oppOnly ? mine : !mine) return;
        if (this.canActivate(pid, c, ab)) acts.push({ kind: 'ability', card: c, ab, idx: i });
      });
    }
    return acts;
  }
  canActivate(pid, c, ab) {
    if (ab.sorcery && !this.canSorcery(pid)) return false;
    if (ab.pw !== undefined) { if (c.flags.turn_pw) return false; if (ab.pw < 0 && (c.ctr.loyalty || 0) < -ab.pw) return false; }
    if (ab.once && c.flags['once' + ab.label]) return false;
    if (ab.tap && (c.tapped || (this.isCreature(c) && c.sick && !this.hasKW(c, 'haste')))) return false;
    if (ab.untapCost && !c.tapped) return false;
    if (ab.cond && !ab.cond(this, c, pid)) return false;
    if (ab.payLife && this.P(pid).life < ab.payLife) return false;
    const k = ab.costs || {};
    if (k.removeCtr && this.ctrOf(c, k.removeCtr.type) < k.removeCtr.n) return false;
    if (k.sac && !this.sacOptions(pid, c, k.sac).length) return false;
    if (k.discard && this.P(pid).hand.length < k.discard) return false;
    if (k.exileGy && !this.players.some(p => p.graveyard.some(x => k.exileGy.filter(this, x)))) return false;
    if (ab.targets && !this.canChooseTargets(ab.targets, pid, { self: c })) return false;
    if (ab.cost && !this.planPayment(pid, ab.cost, { exclude: ab.tap ? c.id : null })) return false;
    if (k.tapOthers && this.creatures(pid).filter(x => x !== c && !x.tapped && (!k.tapOthers.filter || k.tapOthers.filter(this, x))).length < k.tapOthers.n) return false;
    if (k.removeAnyCounters && this.creatures(pid).reduce((n, x) => n + x.counters, 0) < k.removeAnyCounters) return false;
    return true;
  }
  addlOf(card, v) { return (v && v.mode !== undefined && card.im.modes && card.im.modes[v.mode] && card.im.modes[v.mode].addl) || card.im.addl || null; }
  cycleAbility(c) { return { label: `${c.im.typeCycle ? c.im.typeCycle.toUpperCase() : ''}CYCLING ${costText(c.im.cycling)}`, cost: c.im.cycling, cycle: true, ai: 'cycle' }; }
  async turnFaceUp(c, free) {
    if (!c.faceDown || c.zone !== 'battlefield') return false;
    if (!free && c.im.morphAlt) { if (!c.im.morphAlt.can(this, c)) return false; await c.im.morphAlt.pay(this, c); }
    else if (!free) { const plan = this.planPayment(c.controller, c.im.morph); if (!plan) return false; await this.payPlan(plan); }
    c.faceDown = false;
    await this.msg(`${this.P(c.controller).name} turns ${c.name} face up!`);
    if (c.im.asEnters && c.im.asFaceUp) await c.im.asEnters(this, c);
    if (this.anim.faceUp) await this.anim.faceUp(c);
    this.emit({ type: 'turnedup', card: c });
    this.onUpdate();
    return true;
  }
  sacOptions(pid, self, spec) { return this.perms(pid).filter(x => (!spec.notSelf || x !== self) && (!spec.filter || spec.filter(this, x, self))); }

  // ---------------- performing actions ----------------
  async perform(pid, a) {
    if (a.kind === 'land') {
      this.P(pid).landsPlayed++;
      if (a.muldrotha) this.P(pid).muldrotha.Land = true;
      await this.msg(`${this.P(pid).name} plays ${a.card.name}.`);
      await this.move(a.card, 'battlefield', { controller: pid });
      return;
    }
    if (a.kind === 'cast') return this.cast(pid, a.card, a.v);
    if (a.kind === 'discard') return this.discardCard(pid, a.card);
    if (a.kind === 'ability') return this.activate(pid, a.card, a.ab);
  }
  async suspendCard(pid, card) {
    let cost = this.spellCost(pid, card, { suspend: true }), n = card.im.suspend.n;
    if (n === 'X') { let max = 0; while (this.planPayment(pid, this.addCost(cost, { g: max + 1 }))) max++; if (max < 1) return false; n = Math.max(1, Math.min(max, (await this.ask(pid, { type: 'number', prompt: 'Suspend with X time counters (X)', min: 1, max, card })) | 0)); cost = this.addCost(cost, { g: n }); }
    const plan = this.planPayment(pid, cost); if (!plan) return false;
    await this.payPlan(plan);
    this.rawMove(card, 'exile');
    card.suspended = true; card.ctr = { time: n };
    await this.msg(`${this.P(pid).name} suspends ${card.name} with ${n} time counter${n > 1 ? 's' : ''}.`);
    if (this.anim.suspend) await this.anim.suspend(pid, card);
    return true;
  }
  async cast(pid, card, v) {
    const p = this.P(pid);
    v = { ...v };
    if (v.suspend) return this.suspendCard(pid, card);
    card.flags.castAsSorcery = this.canSorcery(pid);
    if (card.def.cost && card.def.cost.X && !v.free) {
      const base = this.spellCost(pid, card, { ...v, x: 0 });
      let max = 0;
      while (this.planPayment(pid, this.addCost(base, { [card.im.xColor || 'g']: max + 1 }))) max++;
      v.x = await this.ask(pid, { type: 'number', prompt: 'Choose X', min: 0, max, card });
      v.x = Math.max(0, Math.min(max, v.x | 0));
    }
    if (card.im.chooseX && !v.free) { // X that isn't mana (Firestorm: the number of cards discarded)
      const max = Math.max(0, card.im.chooseX(this, pid, card) | 0);
      v.x = Math.max(0, Math.min(max, (await this.ask(pid, { type: 'number', prompt: card.im.chooseXPrompt || 'Choose X', min: 0, max, card })) | 0));
    }
    const slots = this.spellSlots(card, v);
    const item = { kind: 'spell', id: this.nextId++, card, controller: pid, name: card.name, slots, v, x: v.x || 0, kicked: !!v.kicked, buyback: !!v.buyback, fromHand: v.from === 'hand', inMain: this.active === pid && (this.step === 'main1' || this.step === 'main2') };
    const targets = await this.chooseTargets(slots, pid, item);
    if (!targets) return false;
    item.targets = targets; this.emitTargeted(item);
    // additional / alternative costs
    if (v.alt === 'sac') {
      const cs = this.creatures(pid);
      const s = await this.ask(pid, { type: 'card', prompt: 'Sacrifice a creature', options: cs, kind: 'sacCost' });
      const pick = cs.includes(s) ? s : cs[0];
      await this.sacrifice(pick); await this.msg(`${p.name} sacrifices ${pick.name}.`);
    }
    if (v.altCost && card.im.altCost.pay) await card.im.altCost.pay(this, pid, card);
    if (card.im.discardX && v.x) { for (let i = 0; i < v.x; i++) { const o = p.hand.filter(x => x !== card); if (!o.length) break; const d = await this.ask(pid, { type: 'card', prompt: `Discard a card (${i + 1} of ${v.x})`, options: o, kind: 'discardCost' }); await this.discardCard(pid, o.includes(d) ? d : o[0]); } }
    if (v.flashback && card.im.flashbackSac) {
      const picks = await this.chooseN(pid, this.creatures(pid), card.im.flashbackSac, 'Sacrifice a creature', 'sacCost');
      await this.putIntoGraveyard(picks); await this.msg(`${p.name} sacrifices ${picks.map(c => c.name).join(', ')}.`);
    }
    if (this.addlOf(card, v) && this.addlOf(card, v).sac && !v.suspend && !v.morph) {
      const cs = this.creatures(pid).filter(x => !this.addlOf(card, v).sacFilter || this.addlOf(card, v).sacFilter(this, x));
      const s2 = await this.ask(pid, { type: 'card', prompt: 'Sacrifice a creature (additional cost)', options: cs, kind: 'sacCost' });
      const pick = cs.includes(s2) ? s2 : cs[0];
      if (pick) { await this.sacrifice(pick); await this.msg(`${p.name} sacrifices ${pick.name}.`); }
    }
    if (this.addlOf(card, v) && this.addlOf(card, v).discard && !v.suspend && !v.morph) {
      for (let i = 0; i < this.addlOf(card, v).discard; i++) {
        const opts2 = p.hand.filter(x => x !== card); if (!opts2.length) break;
        const d = await this.ask(pid, { type: 'card', prompt: 'Discard a card (additional cost)', options: opts2 });
        const pick = opts2.includes(d) ? d : opts2[0];
        await this.discardCard(pid, pick);
      }
    }
    if (this.addlOf(card, v) && this.addlOf(card, v).payLife && !v.suspend && !v.morph) { await this.loseLife(pid, this.addlOf(card, v).payLife); await this.msg(`${p.name} pays ${this.addlOf(card, v).payLife} life.`); }
    if (v.gyCast && card.im.gyCast) { let left = card.im.gyCast.removeCounters; for (const x of this.creatures(pid).sort((a, b) => b.counters - a.counters)) { const t = Math.min(left, x.counters); x.counters -= t; left -= t; if (!left) break; } }
    if (v.muldrotha) { const t = ['Creature', 'Artifact', 'Enchantment', 'Planeswalker'].find(t2 => card.def.types.includes(t2) && !p.muldrotha[t2]); if (t) p.muldrotha[t] = true; }
    if (this.addlOf(card, v) && this.addlOf(card, v).tapWhite && !v.morph) {
      const opts = this.creatures(pid).filter(c => !c.tapped && this.isColor(c, 'W'));
      const picks = await this.chooseN(pid, opts, this.addlOf(card, v).tapWhite, 'Tap an untapped white creature', 'tapCost');
      for (const c of picks) this.tap(c);
    }
    v._targets = targets;
    const cost = this.spellCost(pid, card, v);
    const isDragonCreature = this.isCreature(card) && this.hasSub(card, 'Dragon');
    const anyColor = (this.isCreature(card) && this.controls(pid, c => c.im.anyColorCreatures)) || v.stash;
    const plan = this.planPayment(pid, cost, { anyColor, preferOrb: isDragonCreature, card });
    if (!plan) return false;
    await this.payPlan(plan);
    if (isDragonCreature && plan.some(s => s.c && s.c.name === 'Carnelian Orb of Dragonkind')) item.orbHaste = true;
    this.removeFromZone(card); card.zone = 'stack'; card.ver++;
    item.uncounterable = !!card.im.uncounterable || ((this.isType(card, 'Instant') || this.isType(card, 'Sorcery')) && this.controls(pid, c => c.im.protectsSpells));
    this.stack.push(item);
    const tnames = targets.filter(Boolean).map(t => t.o.name);
    if (v.morph) item.name = 'Face-down creature';
    if (this.anim.cast) await this.anim.cast(pid, card, item);
    if (v.morph) { await this.msg(`${p.name} casts a face-down creature (morph).`); await this.afterCast(pid, card, item); return true; }
    await this.msg(`${p.name} casts ${card.name}${v.kicked ? ' (kicked)' : ''}${v.buyback ? ' (buyback)' : ''}${v.flashback ? ' (flashback)' : ''}${v.free ? ' for free' : ''}${v.x ? ' X=' + v.x : ''}${tnames.length ? ' -> ' + tnames.join(', ') : ''}.`);
    await this.afterCast(pid, card, item);
    await this.wardCheck(pid, item);
    return true;
  }
  // ward: counter the spell/ability unless its controller pays
  async wardCheck(pid, item) {
    if (!item.targets) return;
    for (const t of item.targets) {
      const o = t && t.o;
      if (!o || o.life !== undefined || o.zone !== 'battlefield' || o.controller === pid || this.blanked(o)) continue;
      const w = o.im.ward; if (!w) continue;
      if (!this.stack.includes(item)) return;
      let paid = false;
      if (w.life) { if (this.P(pid).life > w.life && await this.ask(pid, { type: 'yesno', prompt: `Ward: pay ${w.life} life or ${item.name} is countered?`, kind: 'paylife', card: o })) { await this.loseLife(pid, w.life); paid = true; } }
      else { const plan = this.planPayment(pid, w); if (plan && await this.ask(pid, { type: 'yesno', prompt: `Ward: pay ${costText(w)} or ${item.name} is countered?`, kind: 'paymana', card: o })) { await this.payPlan(plan); paid = true; } }
      if (!paid) {
        const i = this.stack.indexOf(item); if (i >= 0) this.stack.splice(i, 1);
        if (item.kind === 'spell' && !item.copy) { item.card.zone = null; this.rawMove(item.card, item.v.flashback ? 'exile' : 'graveyard'); }
        await this.msg(`Ward: ${item.name} is countered.`);
        return;
      }
    }
  }
  async afterCast(pid, card, item) {
    const before = this.spellsThisTurn;
    this.spellsThisTurn++;
    const p = this.P(pid);
    const isIS = this.isType(card, 'Instant') || this.isType(card, 'Sorcery');
    item.isBefore = p.isCastThisTurn;
    if (isIS) p.isCastThisTurn++;
    this.emit({ type: 'cast', card, controller: pid, colors: this.colorsOf(card), item, isIS, noncreature: !this.isCreature(card) });
    // prowess
    if (!this.isCreature(card)) for (const c of this.creatures(pid)) if (this.hasKW(c, 'prowess')) this.pending.push({ source: c, controller: pid, text: 'Prowess: +1/+1 until end of turn.', quiet: true, resolve: async (G) => { G.pump(c, 1, 1); } });
    if (card.im.storm && before > 0) await this.stormCopies(pid, item, before);
  }
  async stormCopies(pid, orig, n) {
    await this.msg(`Storm! ${orig.name} is copied ${n} time${n > 1 ? 's' : ''}.`);
    for (let i = 0; i < n; i++) {
      const copy = { ...orig, id: this.nextId++, copy: true, targets: null, name: orig.name + ' (copy)' };
      if (copy.slots.length) {
        const t = await this.chooseTargets(copy.slots, pid, copy);
        if (!t) continue;
        copy.targets = t; this.emitTargeted(copy);
      }
      this.stack.push(copy);
    }
  }
  async activate(pid, c, ab) {
    if (ab.unmorph) return this.turnFaceUp(c);
    if (ab.cycle) {
      const plan = this.planPayment(pid, ab.cost); if (!plan) return false;
      await this.payPlan(plan);
      await this.msg(`${this.P(pid).name} cycles ${c.name}.`);
      await this.discardCard(pid, c);
      this.emit({ type: 'cycle', pid, card: c });
      const tc = c.im.typeCycle;
      this.stack.push({ kind: 'ability', id: this.nextId++, source: c, controller: pid, name: c.name, text: tc ? `Search for a ${tc} card (${tc.toLowerCase()}cycling).` : 'Draw a card (cycling).', slots: [], data: {}, resolve: async (G) => {
        if (!tc) { await G.draw(pid, 1); return; }
        const opts = G.P(pid).library.filter(x => G.hasSub(x, tc)); const pick = opts.length ? await G.ask(pid, { type: 'card', prompt: `Choose a ${tc} card`, options: opts, kind: 'basic' }) : null;
        if (pick && opts.includes(pick)) { G.rawMove(pick, 'hand'); await G.msg(`${G.P(pid).name} finds ${pick.name}.`); } await G.shuffleLib(pid); } });
      return true;
    }
    const item = { kind: 'ability', id: this.nextId++, source: c, controller: pid, name: c.name, text: ab.label, slots: ab.targets || [], resolve: ab.effect, data: {}, aiName: ab.aiName };
    if (ab.targets) { const t = await this.chooseTargets(ab.targets, pid, item); if (!t) return false; item.targets = t; this.emitTargeted(item); }
    const k = ab.costs || {};
    if (ab.xColor) {
      let max = 0; const base = ab.cost || { g: 0 };
      while (this.planPayment(pid, this.addCost(base, { [ab.xColor]: max + 1 }), { exclude: ab.tap ? c.id : null })) max++;
      const x = Math.max(0, Math.min(max, (await this.ask(pid, { type: 'number', prompt: 'Choose X', min: 0, max, card: c, kind: 'abilityX', ab })) | 0));
      item.data.x = x; const plan = this.planPayment(pid, this.addCost(base, { [ab.xColor]: x }), { exclude: ab.tap ? c.id : null }); if (!plan) return false; await this.payPlan(plan);
    } else if (ab.cost) { const plan = this.planPayment(pid, ab.cost, { exclude: ab.tap ? c.id : null }); if (!plan) return false; await this.payPlan(plan); }
    if (ab.tap) this.tap(c);
    if (ab.payLife) await this.loseLife(pid, ab.payLife);
    if (ab.once) c.flags['once' + ab.label] = true;
    if (ab.pw !== undefined) { c.flags.turn_pw = true; if (ab.pw > 0) this.addCtr(c, 'loyalty', ab.pw); else this.removeCtr(c, 'loyalty', -ab.pw); }
    if (k.tapOthers) { const opts2 = this.creatures(pid).filter(x => x !== c && !x.tapped && (!k.tapOthers.filter || k.tapOthers.filter(this, x))); const picks = opts2.length <= k.tapOthers.n ? opts2 : await this.chooseN(pid, opts2, k.tapOthers.n, k.tapOthers.prompt || 'Tap a creature', 'tapCost'); for (const x of picks) this.tap(x); item.data.tapped = picks; }
    if (k.removeAnyCounters) { let left = k.removeAnyCounters; for (const x of this.creatures(pid).sort((a, b) => b.counters - a.counters)) { const t = Math.min(left, x.counters); x.counters -= t; left -= t; if (!left) break; } }
    if (k.removeCtr) { item.data.removed = this.removeCtr(c, k.removeCtr.type, k.removeCtr.n); }
    if (k.sac) {
      const opts = this.sacOptions(pid, c, k.sac);
      const s = await this.ask(pid, { type: 'card', prompt: k.sac.prompt || 'Sacrifice a permanent', options: opts, kind: 'sacCost' });
      const pick = opts.includes(s) ? s : opts[0];
      item.data.sacrificed = pick;
      await this.sacrifice(pick);
    }
    if (k.discard) { await this.discard(pid, k.discard, 'Discard a card (cost)'); }
    if (k.exileGy) {
      const opts = []; for (const p of this.players) for (const x of p.graveyard) if (k.exileGy.filter(this, x)) opts.push(x);
      const s = await this.ask(pid, { type: 'card', prompt: k.exileGy.prompt || 'Exile a card from a graveyard', options: opts, kind: 'exileCost' });
      const pick = opts.includes(s) ? s : opts[0];
      await this.move(pick, 'exile');
    }
    if (ab.capture) Object.assign(item.data, ab.capture(this, c));
    item.lkiPower = c.zone === 'battlefield' ? this.power(c) : 0;
    await this.msg(`${this.P(pid).name} activates ${c.name}: ${ab.label}`);
    if (ab.sac) await this.sacrifice(c);
    if (ab.isManaAbility) { await item.resolve(this, item, c); return true; }
    this.stack.push(item);
    await this.wardCheck(pid, item);
    return true;
  }
  async resolveTop() {
    const item = this.stack[this.stack.length - 1];
    const toZone = () => item.buyback ? 'hand' : (item.v && item.v.flashback ? 'exile' : 'graveyard');
    if (item.slots && item.slots.length && item.targets) {
      const any = item.targets.some(t => t);
      const valid = item.targets.some((t, i) => t && this.stillValid(item.slots[i], t, item.controller, item));
      if (any && !valid) {
        this.stack.pop();
        await this.msg(`${item.name} fizzles (no legal targets).`);
        if (item.kind === 'spell' && !item.copy) { item.card.zone = null; this.rawMove(item.card, item.v.flashback ? 'exile' : 'graveyard'); }
        return;
      }
    }
    this.stack.pop();
    if (this.anim.resolve) await this.anim.resolve(item); // spell effects, drawn before anything happens
    if (item.kind === 'ability') { if (item.resolve) await item.resolve(this, item, item.source); return; }
    const card = item.card;
    if (item.copy) {
      await this.msg(`${item.name} resolves.`);
      const fn = item.v.mode !== undefined ? card.im.modes[item.v.mode].resolve : card.im.resolve;
      if (fn) await fn(this, item, card);
      return;
    }
    card.zone = null;
    if (this.isType(card, 'Instant') || this.isType(card, 'Sorcery')) {
      await this.msg(`${card.name} resolves.`);
      const fn = item.v.mode !== undefined ? card.im.modes[item.v.mode].resolve : card.im.resolve;
      if (fn) await fn(this, item, card);
      if (card.zone === null) { this.rawMove(card, toZone()); if (item.buyback) await this.msg(`${card.name} returns to its owner's hand (buyback).`); }
      return;
    }
    if (this.hasSub(card, 'Aura')) {
      const t = this.tv(item, 0);
      if (!t) { this.rawMove(card, 'graveyard'); await this.msg(`${card.name} fizzles.`); return; }
    }
    await this.msg(item.v.morph ? 'A face-down 2/2 creature enters the battlefield.' : `${card.name} enters the battlefield.`);
    const target = this.hasSub(card, 'Aura') ? this.tv(item, 0) : null;
    const ev = this.rawMove(card, 'battlefield', { controller: item.controller });
    if (item.v.morph) card.faceDown = true;
    if (target) card.attachedTo = target;
    card.flags.kicked = item.kicked;
    card.flags.castFromHand = item.fromHand;
    card.flags.wasCast = true; card.flags.x = item.x;
    if (item.suspendCast && this.isCreature(card)) card.flags.suspendHaste = true;
    if (item.orbHaste) card.mods.push({ kw: ['haste'] });
    await this.afterMoves([ev]);
  }
  async counter(item) {
    const i = this.stack.indexOf(item);
    if (i < 0 || item.uncounterable) return false;
    this.stack.splice(i, 1);
    if (item.kind === 'spell' && !item.copy) { item.card.zone = null; this.rawMove(item.card, item.v.flashback ? 'exile' : 'graveyard'); }
    if (this.anim.countered) await this.anim.countered(item);
    await this.msg(`${item.name} is countered.`);
    return true;
  }
  async castFree(pid, card, opts = {}) {
    const v = { free: true, from: card.zone };
    if (card.im.modes) v.mode = 0;
    const slots = this.spellSlots(card, v);
    if (!this.canChooseTargets(slots, pid, { self: card, v })) return false;
    const item = { kind: 'spell', id: this.nextId++, card, controller: pid, name: card.name, slots, v, x: 0, suspendCast: !!opts.suspend, inMain: this.active === pid && (this.step === 'main1' || this.step === 'main2') };
    const t = await this.chooseTargets(slots, pid, item); if (!t) return false;
    item.targets = t;
    const tax = this.targetTax(t); // "costs {2} more" applies even when the mana cost isn't paid
    if (tax) { const plan = this.planPayment(pid, { g: tax }, { card }); if (!plan) return false; await this.payPlan(plan); }
    this.emitTargeted(item);
    this.removeFromZone(card); card.zone = 'stack'; card.ver++; card.suspended = false;
    item.uncounterable = !!card.im.uncounterable;
    this.stack.push(item);
    if (this.anim.cast) await this.anim.cast(pid, card, item);
    await this.msg(`${this.P(pid).name} casts ${card.name} for free${opts.suspend ? ' (suspend)' : ''}.`);
    await this.afterCast(pid, card, item);
    return true;
  }
  // suspend: remove a time counter; when the last is removed, cast it
  async removeTimeCounter(card, quietly) {
    if (!card.suspended || !(card.ctr.time > 0)) return;
    card.ctr.time--;
    this.onUpdate();
    if (!quietly) await this.msg(`${card.name}: ${card.ctr.time} time counter${card.ctr.time === 1 ? '' : 's'} left.`);
    if (card.im.onTimeRemoved) await card.im.onTimeRemoved(this, card);
    if (card.ctr.time === 0 && card.im.onLastTime) await card.im.onLastTime(this, card);
    if (card.ctr.time === 0) {
      const ok = await this.castFree(card.owner, card, { suspend: true });
      if (!ok) await this.msg(`${card.name} can't be cast and stays in exile.`);
    }
  }

  // ---------------- priority ----------------
  async settle() {
    for (let i = 0; i < 100; i++) {
      await this.checkSBA(); if (this.over) return;
      if (!this.pending.length) return;
      await this.flushTriggers();
    }
  }
  async priority() {
    let p = this.active, passes = 0, guard = 0, fails = 0;
    while (!this.over) {
      if (guard++ > 3000) throw new Error('priority loop guard');
      if (this.endTurn) { this.stack.length = 0; return; }
      await this.settle(); if (this.over) return;
      const acts = this.legalActions(p);
      let a = { kind: 'pass' };
      if (acts.length) a = await this.ask(p, { type: 'priority', actions: acts, step: this.step }) || { kind: 'pass' };
      if (a.kind === 'pass') {
        passes++;
        if (passes >= 2) {
          if (this.stack.length) { await this.resolveTop(); this.onUpdate(); passes = 0; p = this.active; continue; }
          return;
        }
        p = this.opp(p);
      } else {
        const ok = await this.perform(p, a);
        this.onUpdate();
        if (ok === false) { fails++; if (fails >= 3) { fails = 0; passes++; if (passes >= 2 && !this.stack.length) return; p = this.opp(p); } continue; }
        fails = 0; passes = 0;
      }
    }
  }
  async setStep(s) { this.step = s; this.clearPools(); if (this.anim.step) await this.anim.step(s); }

  // ---------------- turn structure ----------------
  async start() {
    // a coin flip decides who chooses: the winner picks to play first or draw first (before opening hands)
    const winner = this.rng() < 0.5 ? 0 : 1;
    if (this.anim.coin) await this.anim.coin(winner);
    await this.msg(`${this.P(winner).name} ${winner === 0 ? 'win' : 'wins'} the coin flip.`);
    const pick = await this.ask(winner, { type: 'choice', prompt: winner === 0 ? 'You won the coin flip! Do you want to play first or draw first?' : 'Play first or draw first?', options: ['PLAY FIRST', 'DRAW FIRST'], kind: 'playDraw' });
    this.active = pick === 'DRAW FIRST' ? 1 - winner : winner;
    if (winner !== 0) await this.msg(`${this.P(winner).name} chooses to ${pick === 'DRAW FIRST' ? 'draw' : 'play'} first.`);
    for (const pid of [0, 1]) {
      if (this.anim.shuffle) await this.anim.shuffle(pid);
      await this.draw(pid, 7);
      await this.mulligan(pid);
    }
    await this.msg(`${this.P(this.active).name} ${this.active === 0 ? 'go' : 'goes'} first.`);
    for (const pid of [0, 1]) for (const c of this.P(pid).hand.slice()) if (c.im.openingHand && await this.ask(pid, { type: 'yesno', prompt: `Begin the game with ${c.name} on the battlefield?`, kind: 'openinghand', card: c })) { await this.move(c, 'battlefield', { controller: pid }); await this.msg(`${this.P(pid).name} begins with ${c.name} on the battlefield.`); }
    let first = true;
    while (!this.over) {
      await this.takeTurn(first);
      first = false;
      if (this.turn > 200) { this.over = true; this.winner = null; break; }
      this.active = this.opp(this.active);
    }
    this.onUpdate();
    return this.winner;
  }
  async mulligan(pid) {
    const p = this.P(pid);
    for (let m = 1; m <= 3; m++) {
      const keep = await this.ask(pid, { type: 'yesno', prompt: `Keep this hand of 7?`, kind: 'mulligan', mulls: m - 1 });
      if (keep) {
        for (let i = 0; i < m - 1; i++) {
          const c = await this.ask(pid, { type: 'card', prompt: `Put a card on the bottom (${m - 1 - i} left)`, options: p.hand.slice() });
          const pick = p.hand.includes(c) ? c : p.hand[0];
          this.rawMove(pick, 'library', { bottom: true });
        }
        return;
      }
      for (const c of p.hand.slice()) this.rawMove(c, 'library');
      await this.msg(`${p.name} mulligans.`);
      await this.shuffleLib(pid);
      await this.draw(pid, 7);
    }
    for (let i = 0; i < 3; i++) this.rawMove(p.hand[p.hand.length - 1], 'library', { bottom: true });
  }
  async takeTurn(first) {
    this.turn++;
    const ap = this.active, P = this.P(ap);
    for (const p of this.players) { p.lostLifeThisTurn = 0; p.attackedThisTurn = false; p.drawnThisTurn = 0; p.gainedThisTurn = 0; p.lifeGainEvents = 0; p.isCastThisTurn = 0; p.muldrotha = {}; }
    this.diedThisTurn = 0; this.endTurn = false;
    P.landsPlayed = 0; P.turnsTaken = (P.turnsTaken || 0) + 1;
    this.spellsThisTurn = 0;
    if (this.anim.turn) await this.anim.turn(ap);
    await this.setStep('untap');
    await this.phasingStep(ap);
    const skipUntap = P.skipUntap > 0; if (skipUntap) { P.skipUntap--; await this.msg(`${P.name} skips the untap step.`); }
    for (const c of (skipUntap ? [] : this.perms(ap))) {
      c.sick = false;
      if (c.im.noUntap || c.flags.noUntap) continue;
      if (c.flags.noUntapNext) { delete c.flags.noUntapNext; continue; }
      if (this.battlefield.some(a => a.attachedTo === c && a.im.lockUntap)) continue;
      if (c.flags.lockedBy && c.flags.lockedBy.zone === 'battlefield' && c.flags.lockedBy.tapped) continue;
      if (c.flags.heldBy && c.flags.heldBy.zone === 'battlefield') continue;
      if (c.im.mayStayTapped && c.flags.locking && c.flags.locking.zone === 'battlefield') continue;
      if (c.tapped && (c.ctr.stun || 0) > 0) { c.ctr.stun--; continue; }
      if (c.tapped) this.emit({ type: 'untaps', card: c });
      c.tapped = false;
    }
    for (const c of this.battlefield) for (const k in c.flags) if (k.startsWith('once') && c.im.onceEachTurn) delete c.flags[k];
    await this.msg(`-- Turn ${this.turn}: ${P.name} --`);
    await this.setStep('upkeep');
    this.emit({ type: 'step', step: 'upkeep', active: ap });
    { const due = this.delayed.filter(d => d.when === 'upkeep' && d.turn < this.turn); this.delayed = this.delayed.filter(d => !due.includes(d));
      for (const d of due) this.pending.push({ source: d.source, controller: d.controller, text: d.text, resolve: d.fn }); }
    for (const c of this.perms(ap)) {
      if (c.im.echo && c.flags.echoDue && !c.faceDown) this.pending.push({ source: c, controller: ap, text: `Echo ${costText(c.im.echo)}: pay or sacrifice it.`, resolve: async (G) => {
        if (c.zone !== 'battlefield') return; c.flags.echoDue = false;
        const plan = G.planPayment(ap, c.im.echo);
        if (plan && await G.ask(ap, { type: 'yesno', prompt: `Pay echo ${costText(c.im.echo)} for ${c.name}? (otherwise sacrifice it)`, kind: 'echo', card: c })) { await G.payPlan(plan); await G.msg(`${G.P(ap).name} pays echo for ${c.name}.`); }
        else { await G.sacrifice(c); await G.msg(`${c.name} is sacrificed (echo not paid).`); }
      } });
      if (c.im.vanishing !== undefined && !c.faceDown) this.pending.push({ source: c, controller: ap, text: 'Vanishing: remove a time counter.', resolve: async (G) => {
        if (c.zone !== 'battlefield') return;
        if ((c.ctr.time || 0) > 0) { G.removeCtr(c, 'time', 1); G.log(`${c.name}: ${c.ctr.time} time counter(s) left.`); }
        if (!(c.ctr.time > 0)) { await G.sacrifice(c); await G.msg(`${c.name} vanishes (last time counter removed).`); }
      } });
    }
    for (const c of this.suspended(ap)) this.pending.push({ source: c, controller: ap, text: 'Remove a time counter.', resolve: async (G) => { await G.removeTimeCounter(c); } });
    await this.priority(); if (this.over) return;
    if (!this.endTurn) {
      await this.setStep('draw');
      this.emit({ type: 'step', step: 'draw', active: ap });
      if (!first) { if (P.skipDraw > 0) { P.skipDraw--; await this.msg(`${P.name} skips the draw.`); } else await this.draw(ap, 1); }
      await this.priority(); if (this.over) return;
    }
    if (!this.endTurn) { await this.setStep('main1'); await this.priority(); if (this.over) return; }
    if (!this.endTurn) { await this.combatPhase(); if (this.over) return; }
    if (!this.endTurn) { await this.setStep('main2'); await this.priority(); if (this.over) return; }
    if (!this.endTurn) {
      await this.setStep('end'); this.emit({ type: 'step', step: 'end', active: ap });
      const due = this.delayed.filter(d => d.when === 'end'); this.delayed = this.delayed.filter(d => d.when !== 'end');
      for (const d of this.delayed) if (d.when === 'endNext' && d.turn < this.turn) d.when = 'end';
      for (const d of due) this.pending.push({ source: d.source, controller: d.controller, text: d.text, resolve: d.fn });
      await this.priority(); if (this.over) return;
    }
    this.combat = null;
    this.step = 'cleanup'; this.clearPools();
    if (!this.controls(ap, s => s.im.noMaxHand)) while (P.hand.length > 7) await this.discard(ap, 1, 'Discard down to 7');
    for (const c of this.battlefield) if (c.flags.turn_controlFrom !== undefined) { c.controller = c.flags.turn_controlFrom; }
    for (const c of this.battlefield) {
      c.damage = 0; c.dmgBy = {}; c.dt = false; c.mods = []; c.regen = 0; c.prevent = 0; c.redirect = [];
      delete c.flags.exileIfDies; delete c.flags.noRegenTurn; if (!(c.flags.animated && c.flags.animated.permanent)) delete c.flags.animated;
      for (const k in c.flags) if (k.startsWith('turn_')) delete c.flags[k];
      if (c.flags.animated && c.flags.animated.eot) delete c.flags.animated;
    }
    for (const c of this.phased) { c.mods = []; for (const k in c.flags) if (k.startsWith('turn_')) delete c.flags[k]; }
    for (const c of this.battlefield.filter(x => x.flags.cleanupExile)) await this.move(c, 'exile');
    for (const c of this.battlefield.filter(x => x.flags.cleanupSac)) { await this.sacrifice(c); await this.msg(`${c.name} is sacrificed.`); }
    for (const p of this.players) { p.prevent = 0; p.runes = {}; }
    this.watchers = this.watchers.filter(w => !w.untilEOT);
    this.endTurn = false;
    await this.settle();
  }
  async combatPhase() {
    const ap = this.active, dp = this.opp(ap);
    await this.setStep('begincombat');
    this.combat = { attackers: [] };
    this.emit({ type: 'step', step: 'begincombat', active: ap });
    await this.priority(); if (this.over) return; if (this.endTurn || !this.combat) { this.combat = null; return; }
    const cands = this.creatures(ap).filter(c => this.canAttack(c));
    if (!cands.length) { this.combat = null; return; }
    await this.setStep('attackers');
    const pws = this.perms(dp).filter(c => this.isPW(c));
    let answer = await this.ask(ap, { type: 'attackers', candidates: cands, planeswalkers: pws }) || [];
    // answers may be cards or [card, target] pairs (target: a planeswalker the defender controls)
    const targetOf = new Map();
    let chosen = answer.map(x => { if (Array.isArray(x)) { targetOf.set(x[0], x[1]); return x[0]; } return x; });
    chosen = chosen.filter(c => cands.includes(c) && this.canAttack(c));
    for (const c of cands) if ((c.im.mustAttack || this.hasKW(c, 'mustattack') || (c.im.mustAttackIf && c.im.mustAttackIf(this, c))) && !chosen.includes(c)) chosen.push(c);
    if (chosen.length) for (const c of cands) if (c.im.attacksIfAnyAttacks && !this.blanked(c) && !chosen.includes(c)) chosen.push(c);
    if (!chosen.length) { this.combat = null; return; }
    this.P(ap).attackedThisTurn = true;
    for (const c of chosen) { if (!this.hasKW(c, 'vigilance')) this.tap(c); const tg = targetOf.get(c); this.combat.attackers.push({ c, blockers: [], target: tg && pws.includes(tg) ? tg : null }); }
    this.fx('attack', { cards: chosen });
    await this.formBands(ap);
    const atPW = this.combat.attackers.filter(e => e.target).map(e => `${e.c.name} -> ${e.target.name}`);
    await this.msg(`${this.P(ap).name} attacks with ${chosen.map(c => c.name).join(', ')}.${atPW.length ? ' (' + atPW.join(', ') + ')' : ''}`);
    this.emit({ type: 'attack', pid: ap, attackers: chosen.slice() });
    for (const c of chosen) this.emit({ type: 'attacks', card: c });
    await this.priority(); if (this.over) return; if (this.endTurn || !this.combat) { this.combat = null; return; }
    if (this.endTurn) { this.combat = null; return; }
    if (!this.combat.attackers.length) { this.combat = null; return; }
    await this.setStep('blockers');
    const bc = this.creatures(dp).filter(c => this.canBlockAtAll(c));
    if (bc.length) {
      const blocks = await this.ask(dp, { type: 'blockers', attackers: this.combat.attackers.map(a => a.c), candidates: bc }) || [];
      const used = new Map();
      for (const [b, a] of blocks) {
        const entry = this.combat.attackers.find(x => x.c === a);
        if (!entry || !bc.includes(b) || !this.canBlockThis(b, a) || entry.blockers.includes(b)) continue;
        if ((used.get(b) || 0) >= this.maxBlocks(b)) continue;
        used.set(b, (used.get(b) || 0) + 1); entry.blockers.push(b);
      }
      // menace: an attacker with menace can't be blocked by just one creature
      for (const e of this.combat.attackers) if (e.blockers.length === 1 && this.hasKW(e.c, 'menace')) e.blockers = [];
      // Talruum Piper: every creature with flying able to block it does so
      for (const e of this.combat.attackers) if (e.c.im.lureFlyers && !this.blanked(e.c)) for (const b of bc) {
        if (!this.hasKW(b, 'flying') || e.blockers.includes(b) || !this.canBlockThis(b, e.c) || (used.get(b) || 0) >= this.maxBlocks(b)) continue;
        if ((used.get(b) || 0) > 0) { for (const x of this.combat.attackers) x.blockers = x.blockers.filter(y => y !== b); used.set(b, 0); }
        used.set(b, 1); e.blockers.push(b);
      }
      // banding: a creature blocking one member of an attacking band blocks every member of it
      for (const band of this.bandsOf()) {
        const all = []; for (const e of band) for (const b of e.blockers) if (!all.includes(b)) all.push(b);
        if (all.length) for (const e of band) e.blockers = all.slice();
      }
      const desc = this.combat.attackers.filter(e => e.blockers.length).map(e => `${e.blockers.map(b => b.name).join('+')} blocks ${e.c.name}`);
      await this.msg(desc.length ? desc.join('. ') + '.' : 'No blocks.');
    } else await this.msg('No blocks.');
    for (const e of this.combat.attackers) e.blocked = e.blockers.length > 0;
    // flanking
    for (const e of this.combat.attackers) {
      const k = this.kwCount(e.c, 'flanking');
      if (!k) continue;
      for (const b of e.blockers) if (!this.hasKW(b, 'flanking')) { this.pump(b, -k, -k); await this.msg(`Flanking: ${b.name} gets -${k}/-${k}.`); }
    }
    for (const e of this.combat.attackers) { if (e.blocked) this.emit({ type: 'blocked', card: e.c, blockers: e.blockers.slice() }); else this.emit({ type: 'unblocked', card: e.c }); for (const b of e.blockers) this.emit({ type: 'blocks', card: b, attacker: e.c }); }
    await this.priority(); if (this.over) return; if (this.endTurn || !this.combat) { this.combat = null; return; }
    const anyFS = () => this.combat.attackers.some(e => this.hasKW(e.c, 'first strike') || this.hasKW(e.c, 'double strike') || e.blockers.some(b => this.hasKW(b, 'first strike') || this.hasKW(b, 'double strike')));
    if (anyFS()) { await this.setStep('fsdamage'); await this.combatDamage(true); await this.priority(); if (this.over) return; if (this.endTurn || !this.combat) { this.combat = null; return; } }
    await this.setStep('damage');
    await this.combatDamage(false);
    await this.priority(); if (this.over) return; if (this.endTurn || !this.combat) { this.combat = null; return; }
    this.step = 'endcombat';
    if (this.endCombatFns && this.endCombatFns.length) { const fns = this.endCombatFns; this.endCombatFns = []; for (const f of fns) await f(this); await this.settle(); }
    for (const c of this.battlefield) delete c.flags.dealtFS;
    this.combat = null;
  }
  dealsInStep(c, fs, hadFS) {
    const f = this.hasKW(c, 'first strike'), d = this.hasKW(c, 'double strike');
    if (fs) return f || d;
    if (!hadFS) return true;
    return d || !(f || c.flags.dealtFS);
  }
  async combatDamage(fs) {
    const dp = this.opp(this.active);
    if (fs) this.combat.hadFS = true;
    const hadFS = !fs && this.combat.hadFS;
    const assigns = [];
    for (const e of this.combat.attackers) {
      const a = e.c;
      if (a.zone !== 'battlefield' || !this.dealsInStep(a, fs, hadFS)) continue;
      let dmg = this.power(a);
      const defender = e.target ? (e.target.zone === 'battlefield' ? e.target : null) : this.P(dp);
      if (!e.blocked) { if (dmg > 0 && defender) assigns.push([a, defender, dmg]); continue; }
      const bl = e.blockers.filter(b => b.zone === 'battlefield');
      if (a.im.asUnblocked && defender && dmg > 0 && await this.ask(a.controller, { type: 'yesno', prompt: `${a.name}: assign its combat damage as though it weren't blocked?`, kind: 'asUnblocked', card: a })) { assigns.push([a, defender, dmg]); continue; }
      // 702.22j: blocked by a creature with banding -> the defending player divides this attacker's damage among its blockers
      if (bl.some(b => this.hasKW(b, 'banding'))) { for (const [t, n] of await this.divideCombatDamage(dp, a, dmg, bl)) if (n > 0) assigns.push([a, t, n]); continue; }
      const dt = this.hasKW(a, 'deathtouch');
      for (let i = 0; i < bl.length && dmg > 0; i++) {
        const b = bl[i];
        const lethal = dt ? 1 : Math.max(0, this.toughness(b) - b.damage);
        const last = i === bl.length - 1;
        const amt = last && !this.hasKW(a, 'trample') ? dmg : Math.min(dmg, Math.max(lethal, 0));
        if (amt > 0) assigns.push([a, b, amt]);
        dmg -= amt;
      }
      if (dmg > 0 && this.hasKW(a, 'trample') && defender) assigns.push([a, defender, dmg]);
    }
    // blockers (a blocker of several attackers splits its damage in order)
    const blockerMap = new Map();
    for (const e of this.combat.attackers) for (const b of e.blockers) { if (!blockerMap.has(b)) blockerMap.set(b, []); blockerMap.get(b).push(e.c); }
    for (const [b, atts] of blockerMap) {
      if (b.zone !== 'battlefield' || !this.dealsInStep(b, fs, hadFS)) continue;
      let d = this.power(b);
      const live = atts.filter(a => a.zone === 'battlefield');
      // 702.22k: blocking a creature with banding -> the active player divides this blocker's damage among the creatures it blocks
      if (live.some(a => this.hasKW(a, 'banding'))) { for (const [t, n] of await this.divideCombatDamage(this.active, b, d, live)) if (n > 0) assigns.push([b, t, n]); continue; }
      for (let i = 0; i < live.length && d > 0; i++) {
        const a = live[i], last = i === live.length - 1;
        const lethal = this.hasKW(b, 'deathtouch') ? 1 : Math.max(0, this.toughness(a) - a.damage);
        const amt = last ? d : Math.min(d, lethal);
        if (amt > 0) assigns.push([b, a, amt]);
        d -= amt;
      }
    }
    if (fs) for (const [s] of assigns) s.flags.dealtFS = true;
    if (assigns.length && this.anim.strike) await this.anim.strike([...new Set(assigns.map(x => x[0]))]); // creatures lunge at each other
    const lines = [];
    for (const [s, t, n] of assigns) { const dealt = await this.damage(s, t, n, { combat: true }); lines.push(`${s.name} deals ${dealt} to ${t.name}`); }
    if (lines.length) await this.msg(lines.join('. ') + '.');
    this.onUpdate();
  }
}

if (typeof module !== 'undefined') module.exports = { Game, COLORS, COLOR_NAME, BASIC_COLOR, mulberry32, costText };
