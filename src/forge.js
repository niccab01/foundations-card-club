// ===================== Forge script translator, part 1: values, filters, costs =====================
// Cards added by tools/forge_block.py carry their Forge script (`fs` ability lines, `fk` keyword lines). FX turns
// those lines into the same kind of implementation objects the hand-written cards use.
// It is strict: any parameter, filter or value it doesn't know makes the card "unsupported" (FX.report says why)
// and the card stays out of the game. Nothing is ever guessed.
'use strict';
const FX = { report: {}, subs: new Set(), names: null };
// tables the last file (forge_more.js) fills with rarer filters, values, costs and keywords
FX.X = { script: {}, post: {}, js: {}, fix: {}, vas: {}, dynMana: {}, base: {}, prop: {}, propRx: [], def: {}, val: {}, valRx: [], count: {}, countRx: [], cost: {}, line: {}, stat: {}, repl: {}, harm: new Set(), giveAway: new Set(), kw: () => null };
const xRx = (l, s, ab, z) => { for (const [rx, f] of l) { const m = rx.exec(s); if (m) { const r = f(m, ab, z); if (r) return r; } } return null; };
FX.xProp = (r, ab, kind) => FX.X.prop[r] || xRx(FX.X.propRx, r, ab, kind); FX.xVal = (h, ab) => xRx(FX.X.valRx, h, ab); FX.xCount = (w, ab) => FX.X.count[w] || xRx(FX.X.countRx, w, ab);
class Unsup extends Error {}
const uns = (r) => { throw new Unsup(r); };
FX.Unsup = Unsup; FX.uns = uns;

FX.parse = (s) => {
  const p = {};
  for (const part of String(s).split('|')) {
    const i = part.indexOf('$'); if (i < 0) { if (part.trim()) uns('syntax: ' + part.trim()); continue; }
    p[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return p;
};
// memory of a card's effects: what Forge calls remembered, imprinted, chosen...
FX.mem = (c) => c.fx || (c.fx = { rem: [], imp: [], chosen: [], exiled: [], color: null, type: null, type2: null, num: 0, player: null, name: null, sv: {} });
FX.fresh = (c) => { c.fx = null; };

const FXCOL = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
const FXTYPES = ['Creature', 'Land', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
FX.ctrKey = (t) => t === 'P1P1' ? 'p1' : t === 'M1M1' ? 'm1' : t.toLowerCase();
const isP = (o) => !!o && o.life !== undefined;
const isS = (o) => !!o && (o.kind === 'spell' || o.kind === 'ability');
FX.isP = isP; FX.isS = isS;
const cmp = (op, a, b) => op === 'LE' ? a <= b : op === 'GE' ? a >= b : op === 'EQ' ? a === b : op === 'LT' ? a < b : op === 'GT' ? a > b : op === 'NE' ? a !== b : uns('compare ' + op);
// last known values, for cards that already left the battlefield
FX.pow = (G, c) => c.zone === 'battlefield' ? G.power(c) : c.lk ? c.lk.power : (typeof c.def.p === 'number' ? c.def.p : 0);
FX.tou = (G, c) => c.zone === 'battlefield' ? G.toughness(c) : c.lk ? c.lk.toughness : (typeof c.def.t === 'number' ? c.def.t : 0);
FX.ctl = (c) => c.zone === 'battlefield' || c.zone === 'stack' || c.zone === 'command' || c.zone === null ? c.controller : c.lk ? c.lk.controller : c.owner;
FX.ctrs = (G, c, k) => c.zone === 'battlefield' || c.suspended ? G.ctrOf(c, k) : c.lk ? (k === 'p1' ? c.lk.counters : (c.lk.ctr[k] || 0)) : 0;
FX.cols = (G, c) => c.zone !== 'battlefield' && c.lk && c.zone !== 'stack' && c.lk.colors ? c.lk.colors : G.colorsOf(c);

// ---- keywords ----
const FXKW = { ...{ 'Flying': 'flying', 'Trample': 'trample', 'Haste': 'haste', 'First Strike': 'first strike', 'Double Strike': 'double strike', 'Defender': 'defender', 'Vigilance': 'vigilance', 'Reach': 'reach', 'Shroud': 'shroud', 'Fear': 'fear', 'Shadow': 'shadow', 'Menace': 'menace', 'Flanking': 'flanking', 'Banding': 'banding', 'Deathtouch': 'deathtouch', 'Lifelink': 'lifelink', 'Hexproof': 'hexproof', 'Indestructible': 'indestructible' },
  "HIDDEN CARDNAME can't block.": 'cantblock', "CARDNAME can't block.": 'cantblock', "HIDDEN CARDNAME can't attack.": 'cantattack', "HIDDEN CARDNAME can't attack or block.": 'pacified',
  'Prevent all damage that would be dealt to CARDNAME.': 'nodmgto', 'Prevent all damage that would be dealt by CARDNAME.': 'nodmgby', 'Unblockable': 'unblockable',
  'Prevent all combat damage that would be dealt to and dealt by CARDNAME.': 'nocombatdmg', 'Prevent all combat damage that would be dealt by CARDNAME.': 'nocombatby', 'Phasing': 'phasing', 'All creatures able to block CARDNAME do so.': 'lure', 'Landwalk:Land.Snow:snow Land': 'snowwalk', 'Landwalk:Swamp.Snow:snow Swamp': 'snowwalk:Swamp', 'Landwalk:Forest.Snow:snow Forest': 'snowwalk:Forest' };
// a keyword line -> engine keyword; may be a function of the source card (chosen color or land type)
FX.kw = (k) => {
  if (FXKW[k]) return FXKW[k];
  let m;
  if ((m = /^Protection from (white|blue|black|red|green)$/.exec(k))) return 'pro:' + FXCOL[m[1]];
  if (k === 'Protection from artifacts') return 'pro:artifact';
  if (k === 'Protection:Creature' || k === 'Protection from creatures') return 'pro:creature';
  if (k === 'Protection from each color') return ['pro:W', 'pro:U', 'pro:B', 'pro:R', 'pro:G'];
  if ((m = /^Landwalk:(Plains|Island|Swamp|Mountain|Forest)$/.exec(k))) return m[1].toLowerCase() + 'walk';
  if ((m = /^Protection:([A-Z][a-z]+)$/.exec(k)) && FX.subs.has(m[1])) return 'pro:sub:' + m[1];
  if (k === 'Landwalk:YourBasic') return (self) => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].filter(t => FX.G && FX.G.lands(self.controller).some(l => l.def.sub.includes(t))).map(t => t.toLowerCase() + 'walk');
  if (k === 'Landwalk:ChosenType') return (self) => { const t = FX.mem(self).type; return t ? t.toLowerCase() + 'walk' : null; };
  if (/^Protection:Card\.ChosenColor:/.test(k)) return (self) => { const t = FX.mem(self).color; return t ? 'pro:' + t : null; };
  { const x = FX.X.kw(k); if (x) return x; }
  return uns('keyword ' + k.slice(0, 60));
};
FX.kws = (list, self) => { const out = []; for (const k of list) { const v = typeof k === 'function' ? k(self) : k; if (Array.isArray(v)) out.push(...v); else if (v) out.push(v); } return out; };
const kwList = (s) => s.split(' & ').map(FX.kw);

// ---- filters ----
// valid('Creature.nonBlack+YouCtrl,Player', card) -> (G, object, cx) => bool, with .kinds telling what it can match
FX.valid = (str, ab) => {
  const alts = str.replace(/;/g, ',').split(',').map(s => s.trim()).filter(Boolean).map(s => validOne(s, ab));
  const f = (G, o, cx) => alts.some(a => a(G, o, cx));
  f.kinds = new Set(alts.map(a => a.kind)); f.src = str; f.need = alts.map(a => a.need);
  return f;
};
function baseOf(b) {
  if (b === 'Any') return ['any', (G, o) => isP(o) || (o.zone === 'battlefield' && (G.isCreature(o) || G.isPW(o)))];
  if (b === 'Player') return ['player', (G, o) => isP(o)];
  if (b === 'You') return ['player', (G, o, cx) => isP(o) && o.id === cx.pid];
  if (b === 'Opponent') return ['player', (G, o, cx) => isP(o) && o.id !== cx.pid];
  if (b === 'Card') return ['card', (G, o) => !!o && !isP(o)];
  if (['Remembered', 'Imprinted', 'Targeted'].includes(b)) { const d = FX.defined(b); return ['card', (G, o, cx) => !isP(o) && d(cx).some(x => x.name === cardOf(o).name)]; }
  if (b === 'Emblem') return ['none', () => false];
  if (b === 'Permanent') return ['perm', (G, o) => !!o.def && !isS(o) && !G.isType(o, 'Instant') && !G.isType(o, 'Sorcery')];
  if (b === 'Spell') return ['spell', (G, o) => o.kind === 'spell'];
  if (b === 'Activated') return ['spell', (G, o) => o.kind === 'ability' && !o.trigger];
  if (b === 'Triggered') return ['spell', (G, o) => o.kind === 'ability' && !!o.trigger];
  if (b === 'SpellAbility') return ['spell', (G, o) => isS(o)];
  if (FXTYPES.includes(b)) return [b === 'Creature' ? 'creature' : 'perm', (G, o) => !!o && !isP(o) && G.isType(isS(o) ? o.card || o.source : o, b)];
  if (b === 'Snow') return ['perm', (G, o) => !!o.def && (o.zone === 'battlefield' ? G.isSnow(o) : o.def.super.includes('Snow'))];
  if (['Legendary', 'World'].includes(b)) return ['perm', (G, o) => !!o.def && o.def.super.includes(b)];
  if (b === 'Basic') return ['perm', (G, o) => !!o.def && o.def.super.includes('Basic')];
  if (FX.subs.has(b)) return ['perm', (G, o) => !!o && !isP(o) && G.hasSub(isS(o) ? o.card || o.source : o, b)];
  { const x = FX.X.base[b]; if (x) return x; }
  return uns('filter type ' + b);
}
function validOne(s, ab) {
  const i = s.indexOf('.'), base = i < 0 ? s : s.slice(0, i), rest = i < 0 ? '' : s.slice(i + 1);
  const [kind, f0] = baseOf(base);
  const props = rest ? (/^!?controls/.test(rest) ? [rest] : rest.split('+')).map(r => prop(r.trim(), ab, kind)) : [];
  const f = (G, o, cx) => { if (!o || !f0(G, o, cx)) return false; for (const p of props) if (!p(G, o, cx)) return false; return true; };
  f.kind = kind; f.need = rest;
  return f;
}
const cardOf = (o) => isS(o) ? (o.card || o.source) : o;
const kwHas = (G, o, k) => o.zone === 'battlefield' ? G.hasKW(o, k) : (o.im && (o.im.kw || []).includes(k));
const shareColor = (G, a, b) => { const x = FX.cols(G, a); return FX.cols(G, b).some(c => x.includes(c)); };
const CRTYPE = (G, c) => c.def.types.includes('Creature') ? c.def.sub.concat(c.flags.addSub || []) : (c.flags.animated && c.flags.animated.sub) || [];
const shareType = (G, a, b) => (a.im.allTypes || b.im.allTypes) || CRTYPE(G, a).some(t => CRTYPE(G, b).includes(t));
FX.shareType = shareType; FX.crTypes = CRTYPE;
function prop(r, ab, kind) {
  if (r[0] === '!') { const f = prop(r.slice(1), ab, kind); return (G, o, cx) => !f(G, o, cx); }
  let m;
  if ((m = /^non(\S.*)$/.exec(r)) && r !== 'nonChosenCard') { const f = prop(m[1] === 'Token' ? 'token' : m[1], ab, kind); return (G, o, cx) => !f(G, o, cx); }
  const mem = (cx) => FX.mem(cx.self);
  const P = {
    YouCtrl: (G, o, cx) => isP(o) ? o.id === cx.pid : FX.ctl(o) === cx.pid, OppCtrl: (G, o, cx) => (isP(o) ? o.id : FX.ctl(o)) !== cx.pid, YouDontCtrl: (G, o, cx) => FX.ctl(o) !== cx.pid,
    YouOwn: (G, o, cx) => cardOf(o).owner === cx.pid, OppOwn: (G, o, cx) => cardOf(o).owner !== cx.pid, YouDontOwn: (G, o, cx) => cardOf(o).owner !== cx.pid,
    Self: (G, o, cx) => cardOf(o) === (cx.self.host || cx.self), StrictlySelf: (G, o, cx) => cardOf(o) === (cx.self.host || cx.self), EffectSource: (G, o, cx) => cardOf(o) === (cx.self.host || cx.self),
    Other: (G, o, cx) => isP(o) ? o.id !== cx.pid : cardOf(o) !== (cx.self.host || cx.self), StrictlyOther: (G, o, cx) => o !== (cx.self.host || cx.self),
    Opponent: (G, o, cx) => o.id !== cx.pid, You: (G, o, cx) => o.id === cx.pid, Allies: (G, o, cx) => o.id === cx.pid,
    tapped: (G, o) => !!o.tapped, untapped: (G, o) => !o.tapped, attacking: (G, o) => G.isAttacking(o), blocking: (G, o) => G.isBlocking(o),
    attackingYou: (G, o, cx) => G.isAttacking(o) && o.controller !== cx.pid,
    blocked: (G, o) => !!G.combat && G.combat.attackers.some(e => e.c === o && e.blocked), unblocked: (G, o) => !!G.combat && G.combat.attackers.some(e => e.c === o && !e.blocked) && ['blockers', 'fsdamage', 'damage'].includes(G.step),
    blockedBySource: (G, o, cx) => !!G.combat && G.combat.attackers.some(e => e.c === o && e.blockers.includes(cx.self)), blockingSource: (G, o, cx) => !!G.combat && G.combat.attackers.some(e => e.c === cx.self && e.blockers.includes(o)),
    blockingTriggeredAttacker: (G, o, cx) => !!G.combat && G.combat.attackers.some(e => e.c === cx.t.attacker && e.blockers.includes(o)),
    attackedThisTurn: (G, o) => !!o.flags.turn_attacked, wasDealtDamageThisTurn: (G, o) => !!o.dmgBy && Object.keys(o.dmgBy).length > 0,
    DamagedBy: (G, o, cx) => !!(o.lk && o.zone !== 'battlefield' ? o.lk.dmgBy : o.dmgBy || {})[(cx.self.host || cx.self).id],
    token: (G, o) => !!o.isToken, faceDown: (G, o) => !!o.faceDown, enchanted: (G, o) => G.battlefield.some(a => a.attachedTo === o && G.hasSub(a, 'Aura')),
    kicked: (G, o) => !!(isS(o) ? o.kicked : o.flags.kicked || (G.stackOf(o) || {}).kicked), wasCast: (G, o) => !!(isS(o) || o.flags.wasCast), suspended: (G, o) => !!o.suspended,
    firstTurnControlled: (G, o) => !!o.sick, ThisTurnEntered: (G, o) => !!o.sick,
    IsRemembered: (G, o, cx) => mem(cx).rem.includes(cardOf(o)), IsNotRemembered: (G, o, cx) => !mem(cx).rem.includes(cardOf(o)), IsImprinted: (G, o, cx) => mem(cx).imp.includes(cardOf(o)),
    IsTriggerRemembered: (G, o, cx) => (cx.delRem || []).includes(cardOf(o)), ExiledWithSource: (G, o, cx) => o.zone === 'exile' && mem(cx).exiled.includes(o),
    ChosenCard: (G, o, cx) => mem(cx).chosen.includes(cardOf(o)), ChosenCardStrict: (G, o, cx) => mem(cx).chosen.includes(cardOf(o)), nonChosenCard: (G, o, cx) => !mem(cx).chosen.includes(o), nonChosenCardStrict: (G, o, cx) => !mem(cx).chosen.includes(o),
    ChosenColor: (G, o, cx) => FX.cols(G, cardOf(o)).includes(mem(cx).color), ChosenColorSource: (G, o, cx) => G.sourceColors(cardOf(o)).includes(mem(cx).color), ChosenType: (G, o, cx) => !!mem(cx).type && (FXTYPES.includes(mem(cx).type) ? G.isType(cardOf(o), mem(cx).type) : G.hasSub(cardOf(o), mem(cx).type)),
    NamedCard: (G, o, cx) => cardOf(o).name === mem(cx).name, Chosen: (G, o, cx) => o.id === mem(cx).player, ChosenCtrl: (G, o, cx) => FX.ctl(o) === mem(cx).player,
    EnchantedBy: (G, o, cx) => (cx.self.host || cx.self).attachedTo === o || (cx.self.zone !== 'battlefield' && cx.self.lk && cx.self.lk.attachedTo === o), AttachedBy: (G, o, cx) => (cx.self.host || cx.self).attachedTo === o || ((cx.self.host || cx.self).zone !== 'battlefield' && !!(cx.self.host || cx.self).lk && (cx.self.host || cx.self).lk.attachedTo === o),
    EnchantedController: (G, o, cx) => !!FX.host(cx) && o.id === FX.ctl(FX.host(cx)), AttachedTo: (G, o, cx) => o.attachedTo === cx.self,
    RememberedPlayerCtrl: (G, o, cx) => mem(cx).rem.some(p => isP(p) && p.id === FX.ctl(o)), ActivePlayerCtrl: (G, o) => FX.ctl(o) === G.active, TargetedPlayerCtrl: (G, o, cx) => FX.defined('Targeted')(cx).some(p => isP(p) && (o.zone === 'battlefield' ? FX.ctl(o) : o.owner) === p.id),
    TargetedPlayerOwn: (G, o, cx) => FX.defined('Targeted')(cx).some(p => isP(p) && o.owner === p.id), DefenderCtrl: (G, o, cx) => FX.ctl(o) === G.opp(cx.self.zone === 'battlefield' ? cx.self.controller : cx.pid), EnchantedPlayerCtrl: () => uns('x'),
    MultiColor: (G, o) => FX.cols(G, cardOf(o)).length > 1, MonoColor: (G, o) => FX.cols(G, cardOf(o)).length === 1, Colorless: (G, o) => !FX.cols(G, cardOf(o)).length,
    canProduceMana: (G, o) => !!(o.im.mana || o.im.manaFor), inZoneBattlefield: (G, o) => o.zone === 'battlefield', inZoneStack: (G, o) => isS(o) || o.zone === 'stack', inZoneExile: (G, o) => o.zone === 'exile',
    TopLibrary: (G, o) => G.P(o.owner).library[0] === o, sameName: () => true, inZoneHand: (G, o) => o.zone === 'hand', inZoneGraveyard: (G, o) => o.zone === 'graveyard', inRealZoneBattlefield: (G, o) => o.zone === 'battlefield',
    Above: (G, o, cx) => { const g = G.P(cx.self.owner).graveyard; return g.includes(o) && g.indexOf(o) > g.indexOf(cx.self); }, DirectlyAbove: (G, o, cx) => { const g = G.P(cx.self.owner).graveyard; return g.includes(o) && g.indexOf(o) === g.indexOf(cx.self) + 1; },
    attackedThisCombat: (G, o) => !!G.combat && o.flags.turn_atkIn === G.combat, blockedThisCombat: (G, o) => !!G.combat && o.flags.turn_blkIn === G.combat, blockedBySourceLKI: (G, o, cx) => P.blockedBySource(G, o, cx) || !!(cx.self.lk && cx.self.lk.blockedL && cx.self.lk.blockedL.includes(o)),
    blockedBySourceThisTurn: (G, o, cx) => ((cx.self.host || cx.self).zone === 'battlefield' ? (cx.self.host || cx.self).flags.turn_blockedL || [] : ((cx.self.host || cx.self).lk || {}).blockedL || []).includes(o), attackedOrBlockedSinceYourLastUpkeep: (G, o) => o.flags.acted !== undefined && o.flags.acted >= G.turn - 2,
    greatestPower: (G, o) => G.isCreature(o) && G.creatures().every(x => G.power(x) <= G.power(o)), hasFewerLandsInPlayThanYou: (G, o, cx) => G.lands(o.id).length < G.lands(cx.pid).length, 'sharesCreatureTypeWithAll Tapped': (G, o, cx) => ((cx.paid && cx.paid.tapped) || []).every(x => shareType(G, o, x)),
    hasFewerCreaturesInPlayThanYou: (G, o, cx) => G.creatures(o.id).length < G.creatures(cx.pid).length, withMoreCreaturesThanTriggeredPlayer: (G, o, cx) => G.creatures(o.id).length > G.creatures(cx.t.player.id).length, withMoreLandsThanTriggeredPlayer: (G, o, cx) => G.lands(o.id).length > G.lands(cx.t.player.id).length, hasMoreLifeThanTriggeredPlayer: (G, o, cx) => o.life > cx.t.player.life,
    hasMoreCardsInHandThanTriggeredPlayer: (G, o, cx) => o.hand.length > cx.t.player.hand.length, hasNoAbilities: null,
    singleTarget: (G, o) => (o.targets || []).filter(Boolean).length === 1, ManaAbility: () => false,
    SharesColorWith: (G, o, cx) => shareColor(G, o, cx.self), sharesCreatureTypeWith: (G, o, cx) => shareType(G, o, cx.self), sharesNameWith: (G, o, cx) => o.name === cx.self.name,
    wasCastFromYourHandByYou: (G, o, cx) => !!o.flags.castFromHand && !!o.flags.wasCast, IsUnearthed: null,
    BlackSource: (G, o) => G.sourceColors(cardOf(o)).includes('B'), RedSource: (G, o) => G.sourceColors(cardOf(o)).includes('R'), BlueSource: (G, o) => G.sourceColors(cardOf(o)).includes('U'), GreenSource: (G, o) => G.sourceColors(cardOf(o)).includes('G'), WhiteSource: (G, o) => G.sourceColors(cardOf(o)).includes('W'),
    attackedLastTurn: null, CanBeEnchantedBy: null, Activator: (G, o, cx) => o.id === cx.pid,
  };
  if (P[r]) return P[r];
  { const x = FX.xProp(r, ab, kind); if (x) return x; }
  if ((m = /^controls(\S.*)$/.exec(r))) { const v = FX.valid(m[1], ab); return (G, o, cx) => G.battlefield.some(c => c.controller === o.id && v(G, c, cx)); }
  if ((m = /^hasKeywordCARDNAME count as (.+)\.$/.exec(r))) { const n = m[1]; return (G, o) => cardOf(o).im.countsAs === n; }
  if ((m = /^MostProminentColor (\w+)$/.exec(r))) { const col = FXCOL[m[1]]; return (G) => { const n = {}; for (const c of G.battlefield) for (const k of G.colorsOf(c)) n[k] = (n[k] || 0) + 1; return (n[col] || 0) > 0 && Object.values(n).every(x => x <= n[col]); }; }
  if (FXTYPES.includes(r)) return (G, o) => G.isType(cardOf(o), r);
  if (FXCOL[r.toLowerCase()] && r === cap(r)) { const c = FXCOL[r.toLowerCase()]; return (G, o) => FX.cols(G, cardOf(o)).includes(c); }
  if (r === 'Snow') return (G, o) => o.zone === 'battlefield' ? G.isSnow(o) : cardOf(o).def.super.includes(r);
  if (['Basic', 'Legendary', 'World'].includes(r)) return (G, o) => cardOf(o).def.super.includes(r);
  if (r === 'Token') return P.token;
  if (r === 'Permanent') return (G, o) => !G.isType(cardOf(o), 'Instant') && !G.isType(cardOf(o), 'Sorcery');
  if ((m = /^(cmc|power|toughness)(LE|GE|EQ|LT|GT|NE)(\w+)$/.exec(r))) {
    const v = FX.count(m[3], ab), op = m[2], w = m[1];
    return (G, o, cx) => { o = cardOf(o); return cmp(op, w === 'cmc' ? G.cmc(o) : w === 'power' ? FX.pow(G, o) : FX.tou(G, o), v(cx)); };
  }
  if ((m = /^counters_(GE|EQ|LE|GT|LT)(\w+?)_(\w+)$/.exec(r))) { const k = FX.ctrKey(m[3]), v = FX.count(m[2], ab), op = m[1]; return (G, o, cx) => cmp(op, FX.ctrs(G, o, k), v(cx)); }
  if ((m = /^life(LE|GE|EQ|LT|GT)(\w+)$/.exec(r))) { const v = FX.count(m[2], ab), op = m[1]; return (G, o, cx) => cmp(op, o.life, v(cx)); }
  if ((m = /^kicked (\d)$/.exec(r))) { const k = +m[1] - 1; return (G, o) => { const kk = isS(o) ? o.v && o.v.k : o.flags.k; return !!kk && !!kk[k]; }; }
  if ((m = /^with(out)?(.+)$/.exec(r))) {
    const no = !!m[1], k = m[2], im = { Morph: 'morph', Megamorph: 'megamorph', Flashback: 'flashback', Suspend: 'suspend', Fading: 'fading', 'Cumulative upkeep': 'cumUpkeep' }[k];
    if (im) return (G, o) => !!o.im[im] !== no;
    const e = FX.kw(k); if (typeof e !== 'string') uns('filter ' + r);
    return (G, o) => !!kwHas(G, cardOf(o), e) !== no;
  }
  if ((m = /^named(.+)$/.exec(r))) { const n = m[1].replace(/_/g, ' '); return (G, o) => cardOf(o).name === n; }
  if ((m = /^(ControlledBy|OwnedBy|OpponentOf) (.+)$/.exec(r))) { const d = FX.defined(m[2], ab), w = m[1]; return (G, o, cx) => { const ps = d(cx).map(x => isP(x) ? x.id : FX.ctl(x)); return w === 'OpponentOf' ? ps.some(i => o.id === G.opp(i)) : ps.includes(isP(o) ? o.id : w === 'OwnedBy' ? o.owner : FX.ctl(o)); }; }
  if ((m = /^(SharesColorWith|sharesCreatureTypeWith|sharesNameWith) (.+)$/.exec(r))) { const d = FX.defined(m[2], ab), w = m[1]; return (G, o, cx) => d(cx).some(x => x.def && (w === 'SharesColorWith' ? shareColor(G, o, x) : w === 'sharesNameWith' ? o.name === x.name : shareType(G, o, x))); }
  if ((m = /^AttachedTo (.+)$/.exec(r))) { const v = FX.valid(m[1], ab); return (G, o, cx) => !!o.attachedTo && v(G, o.attachedTo, cx); }
  if (FX.subs.has(r)) return (G, o) => G.hasSub(cardOf(o), r);
  return uns('filter ' + r);
}
FX.host = (cx) => { const s = cx.self.host || cx.self; return s.attachedTo || (s.zone !== 'battlefield' && s.lk && s.lk.attachedTo) || null; };

// ---- who or what an effect talks about ----
FX.defined = (str, ab) => {
  if (str.includes(' & ')) { const l = str.split(' & ').map(s => FX.defined(s, ab)); return (cx) => l.flatMap(f => f(cx)).filter((x, i, a) => a.indexOf(x) === i); }
  const G = (cx) => cx.G, ctlP = (f) => (cx) => f(cx).map(o => cx.G.P(isP(o) ? o.id : isS(o) ? o.controller : FX.ctl(o))).filter((x, i, a) => a.indexOf(x) === i), one = (x) => x ? [x] : [];
  const tg = (cx) => cx.targeted || [], t = (cx) => cx.t || {};
  const D = {
    Self: (cx) => [cx.self.host || cx.self], EffectSource: (cx) => [cx.self.host || cx.self], CorrectedSelf: (cx) => [cx.self.host || cx.self], You: (cx) => [cx.G.P(cx.pid)], Opponent: (cx) => [cx.G.P(cx.G.opp(cx.pid))], Player: (cx) => [cx.G.P(cx.G.active), cx.G.P(cx.G.opp(cx.G.active))],
    Targeted: tg, AllTargets: (cx) => cx.allT || [], TargetedPlayer: (cx) => tg(cx).filter(isP), ThisTargetedCard: (cx) => (cx.own || []).filter(o => !isP(o)), ThisTargetedPlayer: (cx) => (cx.own || []).filter(isP), ParentTarget: (cx) => cx.parentTarget || [], TargetedController: ctlP(tg), TargetedOwner: (cx) => tg(cx).filter(o => !isP(o)).map(o => cx.G.P(cardOf(o).owner)), TargetedOrController: ctlP(tg), TargetedAndYou: (cx) => [cx.G.P(cx.pid)].concat(tg(cx)), TargetedSource: (cx) => tg(cx).map(cardOf),
    Remembered: (cx) => FX.mem(cx.self).rem.slice(), RememberedLKI: (cx) => FX.mem(cx.self).rem.slice(), DirectRemembered: (cx) => FX.mem(cx.self).rem.slice(), RememberedCard: (cx) => FX.mem(cx.self).rem.filter(o => !isP(o)), RememberedController: ctlP((cx) => FX.mem(cx.self).rem), RememberedFirst: (cx) => FX.mem(cx.self).rem.slice(0, 1), RememberedOwner: (cx) => FX.mem(cx.self).rem.map(o => cx.G.P(o.owner)),
    Imprinted: (cx) => FX.mem(cx.self).imp.slice(), ImprintedLKI: (cx) => FX.mem(cx.self).imp.slice(), ImprintedController: ctlP((cx) => FX.mem(cx.self).imp), ImprintedOwner: (cx) => FX.mem(cx.self).imp.map(o => cx.G.P(o.owner)),
    ChosenCard: (cx) => FX.mem(cx.self).chosen.slice(), ChosenPlayer: (cx) => FX.mem(cx.self).player === null ? [] : [cx.G.P(FX.mem(cx.self).player)], ExiledWith: (cx) => FX.mem(cx.self).exiled.filter(c => c.zone === 'exile'), ExiledCards: (cx) => FX.mem(cx.self).exiled.filter(c => c.zone === 'exile'),
    Enchanted: (cx) => one(FX.host(cx)), Equipped: (cx) => one(FX.host(cx)), 'AttachedBy Self': (cx) => one(FX.host(cx)), EnchantedController: ctlP((cx) => one(FX.host(cx))), 'AttachedBy TriggeredCardLKICopy': (cx) => one(FX.host(cx)),
    TriggeredCard: (cx) => one(t(cx).card), TriggeredCardLKICopy: (cx) => one(t(cx).card), TriggeredNewCard: (cx) => one(t(cx).card), TriggeredNewCardLKICopy: (cx) => one(t(cx).card), TriggeredCardController: ctlP((cx) => one(t(cx).card)), TriggeredCardOwner: (cx) => one(t(cx).card).map(c => cx.G.P(c.owner)), TriggeredCardOpponent: (cx) => one(t(cx).card).map(c => cx.G.P(cx.G.opp(FX.ctl(c)))),
    NonTriggeredCardController: (cx) => one(t(cx).card).map(c => cx.G.P(cx.G.opp(FX.ctl(c)))),
    TriggeredPlayer: (cx) => one(t(cx).player), TriggeredActivator: (cx) => one(t(cx).player), TriggeredTarget: (cx) => one(t(cx).target), TriggeredTargetLKICopy: (cx) => one(t(cx).target), TriggeredTargetController: ctlP((cx) => one(t(cx).target)),
    TriggeredSource: (cx) => one(t(cx).source), TriggeredSourceLKICopy: (cx) => one(t(cx).source), TriggeredSourceController: ctlP((cx) => one(t(cx).source)), TriggeredAttacker: (cx) => one(t(cx).attacker), TriggeredAttackerLKICopy: (cx) => one(t(cx).attacker), TriggeredBlocker: (cx) => one(t(cx).blocker), TriggeredBlockerLKICopy: (cx) => t(cx).blockers ? t(cx).blockers.slice() : one(t(cx).blocker), TriggeredBlockerController: ctlP((cx) => one(t(cx).blocker)),
    TriggeredAttackerController: ctlP((cx) => one(t(cx).attacker)), TriggeredDefendingPlayer: (cx) => [cx.G.P(cx.G.opp(cx.G.active))], DefendingPlayer: (cx) => [cx.G.P(cx.G.opp(cx.G.active))], TriggeredSpellAbility: (cx) => one(t(cx).spell), TriggeredSourceSA: (cx) => one(t(cx).spell),
    DelayTriggerRemembered: (cx) => (cx.delRem || []).slice(), DelayTriggerRememberedLKI: (cx) => (cx.delRem || []).slice(), ReplacedCard: (cx) => one(cx.replaced), ReplacedTarget: (cx) => one(cx.repTarget), ReplacedSource: (cx) => one(cx.repSource), ReplacedSourceController: ctlP((cx) => one(cx.repSource)), ReplacedTargetController: ctlP((cx) => one(cx.repTarget)), ReplacedPlayer: (cx) => one(cx.repPlayer),
    TopOfLibrary: (cx) => cx.G.P(cx.pid).library.slice(0, 1), Sacrificed: (cx) => (cx.paid && cx.paid.sac) || [], Discarded: (cx) => (cx.paid && cx.paid.disc) || [], Exiled: (cx) => (cx.paid && cx.paid.exiled) || [], 'AttachedBy Sacrificed': (cx) => ((cx.paid && cx.paid.sac) || []).map(c => c.lk && c.lk.attachedTo).filter(Boolean), Tapped: (cx) => (cx.paid && cx.paid.tapped) || [], ShieldEffectTarget: (cx) => one(cx.shieldTarget), Parent: (cx) => one(cx.item), ChoosingPlayer: (cx) => cx.chooser === undefined ? [] : [cx.G.P(cx.chooser)],
  };
  if (/^Spawner>/.test(str)) str = str.slice(8);
  if (D[str]) return D[str];
  let m;
  if ((m = /^Valid(Hand|Graveyard|Exile|All) (.+)$/.exec(str))) { const v = FX.valid(m[2], ab), z = m[1].toLowerCase(); return (cx) => (z === 'all' ? [...cx.G.battlefield, ...cx.G.players.flatMap(p => [...p.hand, ...p.graveyard, ...p.library.slice(0, 1)])] : cx.G.players.flatMap(p => p[z])).filter(c => v(cx.G, c, cx)); }
  if ((m = /^Valid (.+)$/.exec(str))) { const v = FX.valid(m[1], ab); return (cx) => cx.G.battlefield.filter(c => v(cx.G, c, cx)); }
  if (/^(Player|Opponent|You)\./.test(str)) { const v = FX.valid(str, ab); return (cx) => D.Player(cx).filter(p => v(cx.G, p, cx)); }
  if ((m = /^(Remembered|Targeted|ExiledCards)\.(.+)$/.exec(str))) { const v = FX.valid('Card.' + m[2], ab); return (cx) => D[m[1]](cx).filter(o => v(cx.G, o, cx)); }
  if (FX.X.def[str]) return FX.X.def[str];
  return uns('defined ' + str);
};

// ---- numbers ----
FX.count = (str, ab) => {
  str = String(str).trim();
  let m;
  if (/^[+-]?\d+$/.test(str)) { const n = +str; return () => n; }
  if (str[0] === '-') { const f = FX.count(str.slice(1), ab); return (cx) => -f(cx); }
  if (str[0] === '+') return FX.count(str.slice(1), ab);
  if (ab && ab.sv && ab.sv[str] !== undefined) {
    if (ab.depth > 8) uns('svar loop ' + str);
    const raw = ab.sv[str], f = /\$/.test(raw) ? expr(raw, { ...ab, depth: (ab.depth || 0) + 1 }) : FX.count(raw, { ...ab, depth: (ab.depth || 0) + 1 });
    return (cx) => { const mm = cx.self && cx.self.fx && cx.self.fx.sv; return mm && mm[str] !== undefined ? mm[str] : f(cx); };
  }
  if (/\$/.test(str)) return expr(str, ab);
  if (str === 'CostCountersRemoved') return (cx) => (cx.paid && cx.paid.ctr) || 0;
  if (str === 'PreventedDamage') return (cx) => cx.prevented !== undefined ? cx.prevented : FX.mem(cx.self).sv.PreventedDamage || 0;
  return uns('value ' + str);
};
const sum = (l) => l.reduce((a, b) => a + b, 0);
function expr(raw, ab) {
  let [head, ...ops] = raw.split('/');
  const opf = ops.map(o => {
    const [k, v] = [o.split('.')[0], o.split('.').slice(1).join('.')], n = v ? FX.count(v, ab) : null;
    const T = { Plus: (x, y) => x + y, Minus: (x, y) => x - y, NMinus: (x, y) => y - x, Times: (x, y) => x * y, LimitMax: (x, y) => Math.min(x, y), LimitMin: (x, y) => Math.max(x, y), Mod: (x, y) => x % y, HalfUp: (x) => Math.ceil(x / 2), HalfDown: (x) => Math.floor(x / 2), Twice: (x) => x * 2, Thrice: (x) => x * 3, Negative: (x) => -x, ThirdUp: (x) => Math.ceil(x / 3), Abs: (x) => Math.abs(x), DivideEvenlyDown: (x, y) => Math.floor(x / y) };
    if (!T[k]) uns('math ' + k); return (x, cx) => T[k](x, n ? n(cx) : 0);
  });
  const f = head0(head.trim(), ab);
  return (cx) => opf.reduce((x, o) => o(x, cx), f(cx));
}
const cardNum = (what, ab) => {
  let m;
  if (what === 'CardPower') return (G, c) => FX.pow(G, c);
  if (what === 'CardToughness') return (G, c) => FX.tou(G, c);
  if (what === 'CardManaCost' || what === 'CardManaCostLKI') return (G, c) => G.cmc(cardOf(c));
  if (what === 'CardNumColors') return (G, c) => FX.cols(G, c).length;
  if ((m = /^CardCounters\.(\w+)$/.exec(what))) { const k = FX.ctrKey(m[1]); return (G, c) => FX.ctrs(G, c, k); }
  return null;
};
const playerNum = (what, ab) => {
  const T = { CardsInHand: (G, p) => p.hand.length, CardsInLibrary: (G, p) => p.library.length, CardsInGraveyard: (G, p) => p.graveyard.length, LifeTotal: (G, p) => p.life, DomainPlayer: (G, p) => domain(G, p.id), DamageThisTurn: (G, p) => p.damageThisTurn || 0, LandsPlayed: (G, p) => p.landsPlayed };
  return T[what] || null;
};
const domain = (G, pid) => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].filter(t => G.lands(pid).some(l => G.hasSub(l, t))).length;
FX.domain = domain;
function head0(h, ab) {
  if (/^Tapped\$CardPower$/.test(h)) return (cx) => ((cx.paid && cx.paid.tapped) || []).reduce((n, c) => n + FX.pow(cx.G, c), 0);
  if (FX.X.val[h]) return FX.X.val[h];
  let m;
  const i = h.indexOf('$'), src = h.slice(0, i), what = h.slice(i + 1).trim();
  if (src === 'Number') return FX.count(what, ab);
  if (src === 'SVar') return FX.count(what, ab);
  if (src === 'Count') return countOf(what, ab);
  if (src === 'TriggerCount') { if (what === 'DamageAmount' || what === 'LifeAmount' || what === 'Amount') return (cx) => (cx.t && cx.t.amount) || 0; return uns('trigger count ' + what); }
  if (src === 'ReplaceCount') { if (what === 'DamageAmount' || what === 'LifeGained' || what === 'Number') return (cx) => cx.repAmount || 0; return uns('replace count ' + what); }
  if (/^PlayerCount/.test(src)) {
    const who = src.slice(11), ps = who === 'Players' || who === '' ? FX.defined('Player') : who === 'Opponents' ? FX.defined('Opponent') : who === 'Remembered' ? FX.defined('Remembered') : who === 'PropertyYou' ? FX.defined('You') : who === 'Other' ? FX.defined('Opponent') : uns('player count ' + who);
    if (what === 'Amount') return (cx) => ps(cx).length;
    if ((m = /^(Highest|Lowest)?(?:Valid (.+)|(\w+))$/.exec(what))) {
      const v = m[2] ? FX.valid(m[2], ab) : null, pn = m[3] ? playerNum(m[3], ab) : null; if (!v && !pn) uns('player count ' + what);
      const each = (cx, p) => v ? cx.G.battlefield.filter(c => v(cx.G, c, { ...cx, pid: p.id })).length : pn(cx.G, p);
      return (cx) => { const l = ps(cx).map(p => each(cx, p)); return !l.length ? 0 : m[1] === 'Highest' ? Math.max(...l) : m[1] === 'Lowest' ? Math.min(...l) : sum(l); };
    }
    return uns('player count ' + what);
  }
  const map = { Remembered: 'Remembered', RememberedLKI: 'Remembered', Targeted: 'Targeted', ParentTargeted: 'ParentTarget', TargetedPlayer: 'Targeted', TargetedObjects: 'Targeted', Sacrificed: 'Sacrificed', Discarded: 'Discarded', Exiled: 'Exiled', Imprinted: 'Imprinted', Enchanted: 'Enchanted', TriggeredCard: 'TriggeredCard', TriggeredAttacker: 'TriggeredAttacker', TriggeredBlocker: 'TriggeredBlocker', TriggeredSource: 'TriggeredSource', TriggeredTarget: 'TriggeredTarget', TriggeredPlayer: 'TriggeredPlayer', TriggeredCardController: 'TriggeredCardController', ReplacedCard: 'ReplacedCard', Chosen: 'ChosenCard', ChosenCard: 'ChosenCard', TriggeredSpellAbility: 'TriggeredSpellAbility', TargetedController: 'TargetedController', RememberedController: 'RememberedController', DelayTriggerRemembered: 'DelayTriggerRemembered' };
  if (map[src]) {
    const d = FX.defined(map[src], ab);
    if (what === 'Amount') return (cx) => d(cx).length;
    if (what === 'DifferentCardNames') return (cx) => new Set(d(cx).map(c => c.name)).size;
    if ((m = /^Valid (.+)$/.exec(what))) { const v = FX.valid(m[1], ab); return (cx) => d(cx).filter(o => v(cx.G, o, cx)).length; }
    const cn = cardNum(what, ab); if (cn) return (cx) => sum(d(cx).filter(o => !isP(o)).map(c => cn(cx.G, c)));
    const pn = playerNum(what, ab); if (pn) return (cx) => sum(d(cx).filter(isP).map(p => pn(cx.G, p)));
  }
  { const x = FX.xVal(h, ab); if (x) return x; }
  return uns('value ' + h);
}
const zoneCards = (G, z) => z === 'Battlefield' ? G.battlefield : [].concat(...G.players.map(p => p[z.toLowerCase()]));
function countOf(w, ab) {
  let m;
  const T = {
    xPaid: (cx) => cx.x || 0, CardPower: (cx) => FX.pow(cx.G, cx.self.host || cx.self), CardToughness: (cx) => FX.tou(cx.G, cx.self.host || cx.self), CardManaCost: (cx) => cx.G.cmc(cx.self.host || cx.self), Domain: (cx) => domain(cx.G, cx.pid),
    YourLifeTotal: (cx) => cx.G.P(cx.pid).life, OppLifeTotal: (cx) => cx.G.P(cx.G.opp(cx.pid)).life, InYourHand: (cx) => cx.G.P(cx.pid).hand.length, CardsInYourHand: (cx) => cx.G.P(cx.pid).hand.length, InYourLibrary: (cx) => cx.G.P(cx.pid).library.length, InYourGraveyard: (cx) => cx.G.P(cx.pid).graveyard.length,
    InOppHand: (cx) => cx.G.P(cx.G.opp(cx.pid)).hand.length, ChosenNumber: (cx) => FX.mem(cx.self).num || 0, RememberedSize: (cx) => FX.mem(cx.self).rem.length, ThisTurnCast: null, TopOfLibraryCMC: (cx) => { const c = cx.G.P(cx.pid).library[0]; return c ? cx.G.cmc(c) : 0; }, StormCount: null, LifeYouGainedThisTurn: (cx) => cx.G.P(cx.pid).gainedThisTurn, LifeYouLostThisTurn: (cx) => cx.G.P(cx.pid).lostLifeThisTurn,
    YourTurns: null, ManaCostPaid: null, AttackersDeclared: null, YourStartingLife: () => 20, CastTotalManaSpent: null,
  };
  if (T[w]) return T[w];
  { const x = FX.xCount(w, ab); if (x) return x; }
  if ((m = /^LastStateGraveyardWithFallback (.+)$/.exec(w))) w = 'ValidGraveyard ' + m[1];
  if ((m = /^LastStateBattlefieldWithFallback (.+)$/.exec(w))) w = 'Valid ' + m[1];
  if ((m = /^ValidBattlefield,Graveyard (.+)$/.exec(w))) { const v = FX.valid(m[1], ab); return (cx) => [...cx.G.battlefield, ...zoneCards(cx.G, 'Graveyard')].filter(c => v(cx.G, c, cx)).length; }
  if ((m = /^ThisTurnCast_(.+)$/.exec(w))) { const v = FX.valid(m[1], ab); return (cx) => (cx.G.castList || []).filter(c => v(cx.G, c, cx)).length; }
  if ((m = /^CardCounters\.(\w+)$/.exec(w))) { const k = FX.ctrKey(m[1]); return (cx) => FX.ctrs(cx.G, cx.self.host || cx.self, k); }
  if ((m = /^(Kicked|Threshold|Hellbent|OptionalKeywordAmount)\.(-?\w+)\.(-?\w+)$/.exec(w))) {
    const a = FX.count(m[2], ab), b = FX.count(m[3], ab), k = m[1];
    return (cx) => (k === 'Kicked' ? FX.kicked(cx) : k === 'Threshold' ? cx.G.threshold(cx.pid) : k === 'Hellbent' ? !cx.G.P(cx.pid).hand.length : uns('count ' + w)) ? a(cx) : b(cx);
  }
  if ((m = /^Compare (\w+) (LE|GE|EQ|LT|GT|NE)(\w+)\.(-?\w+)\.(-?\w+)$/.exec(w))) { const a = FX.count(m[1], ab), b = FX.count(m[3], ab), y = FX.count(m[4], ab), n = FX.count(m[5], ab), op = m[2]; return (cx) => cmp(op, a(cx), b(cx)) ? y(cx) : n(cx); }
  if ((m = /^Valid(Hand|Graveyard|Library|Exile|Stack|All)? (.+?)(?:\$(\w+(?:\.\w+)?))?$/.exec(w))) {
    const z = m[1] || 'Battlefield', v = FX.valid(m[2], ab), q = m[3];
    if (z === 'All') uns('count ' + w);
    const list = (cx) => (z === 'Stack' ? cx.G.stack : zoneCards(cx.G, z)).filter(c => v(cx.G, c, cx));
    if (!q) return (cx) => list(cx).length;
    if (q === 'Colors') return (cx) => new Set(list(cx).flatMap(c => cx.G.colorsOf(c))).size;
    const g = /^(Greatest|Least)(Card.+)$/.exec(q), cn = cardNum(g ? g[2] : q, ab); if (!cn) uns('count ' + w);
    return (cx) => { const l = list(cx).map(c => cn(cx.G, c)); return !g ? sum(l) : !l.length ? 0 : g[1] === 'Greatest' ? Math.max(...l) : Math.min(...l); };
  }
  return uns('count ' + w.slice(0, 50));
}
FX.kicked = (cx) => !!(cx.item && cx.item.kind === 'spell' ? cx.item.kicked : cx.self.flags.kicked || (cx.G.stackOf(cx.self) || {}).kicked);
FX.compare = (s, ab) => { const m = /^(LE|GE|EQ|LT|GT|NE)(\w+)$/.exec(s); if (!m) uns('compare ' + s); const v = FX.count(m[2], ab), op = m[1]; return (n, cx) => cmp(op, n, v(cx)); };

// ---- costs ----
// "2 R T Sac<1/Creature.Other/another creature>" -> { mana, tap, untap, parts[] }. Each part knows can / max / pay.
FX.cost = (str, ab) => {
  const out = { mana: { g: 0 }, x: false, tap: false, untap: false, sacSelf: false, parts: [], manaX: false, xmin: 0 };
  for (const tok of str.match(/[A-Za-z]+<[^>]*>|\S+/g) || []) {
    let m;
    if (/^\d+$/.test(tok)) out.mana.g += +tok;
    else if (tok === 'T') out.tap = true;
    else if (tok === 'Q') out.untap = true;
    else if (tok === 'S') out.mana.S = (out.mana.S || 0) + 1;
    else if (/^[WUBRG]{2}$/.test(tok) && tok[0] !== tok[1]) (out.mana.hy ||= []).push(tok);
    else if ((m = /^Mana<1\\(\w+)>$/.exec(tok))) out.dyn = (out.dyn || []).concat(FX.count(m[1], ab));
    else if (/^[WUBRG]$/.test(tok)) out.mana[tok] = (out.mana[tok] || 0) + 1;
    else if (tok === 'C') out.mana.g += 1;
    else if ((m = /^XMin(\d+)$/.exec(tok))) out.xmin = +m[1];
    else if (tok === 'Mandatory') out.mandatory = true;
    else if ((m = /^([A-Za-z]+)<([^>]*)>$/.exec(tok))) out.parts.push(costPart(m[1], m[2].split('/'), ab, out));
    else if (tok === 'X' && ab && /^Count\$xPaid/.test(ab.sv.X || '')) { out.x = out.manaX = true; out.xn = (out.xn || 0) + 1; } // {X}{X} costs X twice
    else if (FX.X.dynMana[tok]) (out.dynM ||= []).push(FX.X.dynMana[tok]);
    else out.dyn = (out.dyn || []).concat(FX.count(tok, ab)); // mana equal to a counted number
  }
  if (out.parts.some(p => p.isX)) out.x = true;
  out.free = !out.parts.length && !out.x && !out.dyn && !out.dynM;
  return out;
};
const xOf = (n, ab) => n === 'X' && ab && /^Count\$xPaid/.test(ab.sv.X || '');
function costPart(k, a, ab, out) {
  const isX = xOf(a[0], ab), n = isX ? (cx) => cx.x || 0 : a[0] === 'All' ? null : FX.count(a[0], ab), what = a[1] || '';
  const pick = async (cx, pid, list, num, prompt, kind = 'sacCost') => list.length <= num ? list.slice(0, num) : cx.G.chooseN(pid, list, num, prompt, kind);
  const P = (cx, pid) => cx.G.P(pid);
  const mk = (list, pay, label, extra = {}) => ({ k, isX, n: n || ((cx) => list(cx, cx.pid).length), label, list,
    can: (cx, pid) => list(cx, pid).length >= (isX || !n ? 0 : n(cx)), max: (cx, pid) => list(cx, pid).length, pay: async (cx, pid) => pay(cx, pid, isX ? cx.x || 0 : n ? n(cx) : list(cx, pid).length), ...extra });
  const valid = (w) => { const v = FX.valid(w, ab); return (cx, c, pid) => v(cx.G, c, { ...cx, pid }); };
  const desc = a[2] || what.replace(/\./g, ' ').toLowerCase();
  switch (k) {
    case 'Sac': {
      if (what === 'CARDNAME') return { k: 'SacSelf', self: true, label: 'sacrifice it', n, can: (cx) => cx.self.zone === 'battlefield', max: () => 1, pay: async (cx) => { cx.paid.sac.push(cx.self); await cx.G.sacrifice(cx.self); } };
      const v = valid(what); return mk((cx, pid) => cx.G.perms(pid).filter(c => v(cx, c, pid)), async (cx, pid, num) => { const l = await pick(cx, pid, cx.G.perms(pid).filter(c => v(cx, c, pid)), num, `Sacrifice: ${desc}`); for (const c of l) cx.paid.sac.push(c); if (l.length) { await cx.G.putIntoGraveyard(l, { reason: 'SACRIFICED' }); await cx.G.msg(`${P(cx, pid).name} sacrifices ${l.map(c => c.name).join(', ')}.`); } }, `sacrifice ${desc}`, { value: true });
    }
    case 'Discard': {
      if (what === 'CARDNAME') return { k: 'DiscSelf', self: true, label: 'discard it', n, can: (cx) => cx.self.zone === 'hand', max: () => 1, pay: async (cx, pid) => { cx.paid.disc.push(cx.self); await cx.G.discardCard(pid, cx.self); } };
      if (what === 'Hand') return { k, label: 'discard your hand', n, can: () => true, max: () => 1, pay: async (cx, pid) => { for (const c of P(cx, pid).hand.slice()) if (c !== cx.self) { cx.paid.disc.push(c); await cx.G.discardCard(pid, c); } } };
      const rnd = what === 'Random', v = valid(rnd || /^card/i.test(what) && !what.includes('.') ? 'Card' : what), list = (cx, pid) => P(cx, pid).hand.filter(c => c !== cx.self && v(cx, c, pid));
      return mk(list, async (cx, pid, num) => { for (let i = 0; i < num; i++) { const l = list(cx, pid); if (!l.length) break; const c = rnd ? l[Math.floor(cx.G.rng() * l.length)] : (await cx.G.chooseN(pid, l, 1, 'Discard a card (cost)', 'fxDiscard'))[0]; cx.paid.disc.push(c); await cx.G.discardCard(pid, c); } }, rnd ? 'discard at random' : 'discard');
    }
    case 'SubCounter': {
      const key = FX.ctrKey(what), all = a[0] === 'All', self = !a[2] || a[2] === 'CARDNAME';
      if (self) return { k, isX, n, label: `remove ${all ? 'all' : isX ? 'X' : a[0]} ${what === 'P1P1' ? '+1/+1' : what.toLowerCase()} counter${a[0] === '1' ? '' : 's'}`, ctr: key, can: (cx) => all || cx.G.ctrOf(cx.self, key) >= (isX ? 0 : n(cx)), max: (cx) => cx.G.ctrOf(cx.self, key), pay: async (cx) => { const h = all ? cx.G.ctrOf(cx.self, key) : isX ? cx.x || 0 : n(cx); cx.paid.ctr = cx.G.removeCtr(cx.self, key, h); if (all && isX) cx.x = cx.paid.ctr; } };
      const v = valid(a[2]); return mk((cx, pid) => cx.G.battlefield.filter(c => v(cx, c, pid) && cx.G.ctrOf(c, key) > 0), async (cx, pid, num) => { for (let i = 0; i < num; i++) { const l = cx.G.battlefield.filter(c => v(cx, c, pid) && cx.G.ctrOf(c, key) > 0); const c = (await pick(cx, pid, l, 1, 'Remove a counter from'))[0]; if (c) cx.G.removeCtr(c, key, 1); } }, 'remove a counter');
    }
    case 'AddCounter': { const key = FX.ctrKey(what); if (!a[2] || a[2] === 'CARDNAME') return { k, n, label: 'put a counter', can: () => true, max: () => 99, pay: async (cx) => cx.G.addCtr(cx.self, key, n(cx)) }; const v = valid(a[2]); return mk((cx, pid) => cx.G.battlefield.filter(c => v(cx, c, pid)), async (cx, pid, num) => { const c = (await pick(cx, pid, cx.G.battlefield.filter(x => v(cx, x, pid)), 1, 'Put the counter on which creature?'))[0]; if (c) cx.G.addCtr(c, key, num); }, 'put a counter'); }
    case 'PayLife': return { k, isX, n, life: true, label: `pay ${isX ? 'X' : a[0]} life`, can: (cx, pid) => P(cx, pid).life >= (isX ? 0 : n(cx)), max: (cx, pid) => Math.max(0, P(cx, pid).life), pay: async (cx, pid) => { const q = isX ? cx.x || 0 : n(cx); cx.paid.life = q; await cx.G.loseLife(pid, q); await cx.G.msg(`${P(cx, pid).name} pays ${q} life.`); } };
    case 'DamageYou': return { k, n, life: true, label: `take ${a[0]} damage`, can: () => true, max: () => 99, pay: async (cx, pid) => { await cx.G.damage(cx.self, P(cx, pid), n(cx)); } };
    case 'GainLife': return { k, n, label: `opponent gains ${a[0]} life`, can: () => true, max: () => 99, pay: async (cx, pid) => { await cx.G.gainLife(cx.G.opp(pid), n(cx)); } };
    case 'Mill': return { k, n, label: `mill ${a[0]}`, can: (cx, pid) => P(cx, pid).library.length >= n(cx), max: (cx, pid) => P(cx, pid).library.length, pay: async (cx, pid) => { cx.paid.milled = await cx.G.mill(pid, n(cx)); } };
    case 'tapXType': { const v = valid(what), list = (cx, pid) => cx.G.battlefield.filter(c => (what.includes('EnchantedBy') || c.controller === pid) && !c.tapped && (c !== cx.self || !out.tap) && v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, `Tap: ${desc}`, 'tapCost')) { cx.G.tap(c); cx.paid.tapped.push(c); } }, `tap ${desc}`); }
    case 'Return': { if (what === 'CARDNAME') return { k, self: true, n, label: 'return it to hand', can: (cx) => cx.self.zone === 'battlefield', max: () => 1, pay: async (cx) => { await cx.G.bounce(cx.self); } }; const v = valid(what), list = (cx, pid) => cx.G.perms(pid).filter(c => v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, `Return to hand: ${desc}`, 'returnLand')) await cx.G.bounce(c); }, `return ${desc}`); }
    case 'Exile': { if (what === 'CARDNAME') return { k, self: true, n, label: 'exile it', can: (cx) => cx.self.zone === 'battlefield', max: () => 1, pay: async (cx) => { await cx.G.exile(cx.self); } }; const v = valid(what), list = (cx, pid) => cx.G.perms(pid).filter(c => v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, `Exile: ${desc}`)) { cx.paid.exiled.push(c); await cx.G.exile(c); } }, `exile ${desc}`, { value: true }); }
    case 'ExileFromGrave': {
      if (what === 'CARDNAME') return { k, self: true, n, label: 'exile it from your graveyard', can: (cx) => cx.self.zone === 'graveyard', max: () => 1, pay: async (cx) => { await cx.G.move(cx.self, 'exile'); } };
      if (what === 'All') return { k, n, label: 'exile your graveyard', can: () => true, max: () => 1, pay: async (cx, pid) => { for (const c of P(cx, pid).graveyard.slice()) { cx.paid.exiled.push(c); await cx.G.move(c, 'exile'); } } };
      const v = valid(cap(what)), list = (cx, pid) => P(cx, pid).graveyard.filter(c => c !== cx.self && v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, 'Exile from your graveyard', 'exileCost')) { cx.paid.exiled.push(c); await cx.G.move(c, 'exile'); } }, 'exile from your graveyard');
    }
    case 'ExileFromHand': { if (what === 'CARDNAME') return { k, self: true, n, label: 'exile it from hand', can: (cx) => cx.self.zone === 'hand', max: () => 1, pay: async (cx) => { await cx.G.move(cx.self, 'exile'); } }; const v = valid(what), list = (cx, pid) => P(cx, pid).hand.filter(c => c !== cx.self && v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, 'Exile a card from your hand', 'fxDiscard')) { cx.paid.exiled.push(c); await cx.G.move(c, 'exile'); } }, `exile a ${desc} from hand`, { card: true }); }
    case 'ExileFromTop': return { k, n, label: `exile the top ${a[0]} of your library`, can: (cx, pid) => P(cx, pid).library.length >= n(cx), max: (cx, pid) => P(cx, pid).library.length, pay: async (cx, pid) => { for (const c of P(cx, pid).library.slice(0, n(cx))) { cx.paid.exiled.push(c); await cx.G.move(c, 'exile'); } } };
    case 'PutCardToLibFromGrave': { const v = valid(a[2] || 'Card'), bot = a[1] === '-1', list = (cx, pid) => P(cx, pid).graveyard.filter(c => v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, 'Put a card from your graveyard on the bottom', 'exileCost')) await cx.G.move(c, 'library', { bottom: bot }); }, 'put cards from your graveyard on the bottom'); }
    case 'PutCardToLibFromHand': { const v = valid(a[2] || 'Card'), bot = a[1] === '-1', list = (cx, pid) => P(cx, pid).hand.filter(c => c !== cx.self && v(cx, c, pid)); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx, pid), num, 'Put a card from your hand on your library', 'fxDiscard')) await cx.G.move(c, 'library', { bottom: bot }); }, 'put cards from hand on your library'); }
    case 'ExileAnyGrave': { if (what !== 'Card.TriggeredNewCard') uns('cost ' + k); return { k, self: true, n, label: 'exile it from the graveyard', can: (cx) => cx.self.zone === 'graveyard', max: () => 1, pay: async (cx) => { await cx.G.move(cx.self, 'exile'); } }; }
    case 'ExiledMoveToGrave': { const list = (cx) => FX.mem(cx.self).exiled.filter(c => c.zone === 'exile'); return mk(list, async (cx, pid, num) => { for (const c of await pick(cx, pid, list(cx), num, 'Put an exiled card into its graveyard', 'exileCost')) { cx.paid.exiled.push(c); await cx.G.move(c, 'graveyard'); } }, 'put a card exiled with it into the graveyard'); }
    case 'PutCardToLibFromSameGrave': { const gy = (cx) => cx.G.players.filter(p => p.graveyard.length >= n(cx)); return { k, n, label: `put ${a[0]} cards from one graveyard on the bottom of the library`, can: (cx) => gy(cx).length > 0, max: () => 99, pay: async (cx, pid) => { const l = gy(cx).flatMap(p => p.graveyard); if (!l.length) return; const f = await cx.G.ask(pid, { type: 'card', prompt: 'Put on the bottom of the library (all from one graveyard)', options: l, kind: 'exileCost' }), c0 = l.includes(f) ? f : l[0], own = c0.owner; await cx.G.move(c0, 'library', { bottom: true }); for (const c of await cx.G.chooseN(pid, cx.G.P(own).graveyard, n(cx) - 1, 'Put on the bottom', 'exileCost')) await cx.G.move(c, 'library', { bottom: true }); } }; }
    case 'Reveal': { if (what === 'Hand') return { k, n, label: 'reveal your hand', can: () => true, max: () => 1, pay: async (cx, pid) => { await cx.G.msg(`${P(cx, pid).name} reveals: ${P(cx, pid).hand.filter(c => c !== cx.self).map(c => c.name).join(', ') || 'an empty hand'}.`); } }; const v = valid(what), list = (cx, pid) => P(cx, pid).hand.filter(c => c !== cx.self && v(cx, c, pid)); return mk(list, async (cx, pid, num) => { const l = await pick(cx, pid, list(cx, pid), num, 'Reveal a card', 'revealCost'); cx.paid.revealed = l; if (l.length) await cx.G.msg(`${P(cx, pid).name} reveals ${l.map(c => c.name).join(', ')}.`); }, `reveal ${desc}`); }
  }
  if (FX.X.cost[k]) return FX.X.cost[k](a, ab, { isX, n, valid, mk, pick, desc, P });
  return uns('cost ' + k);
}
FX.paid = () => ({ sac: [], disc: [], exiled: [], tapped: [], revealed: [], life: 0, ctr: 0 });
FX.manaOf = (cost, cx) => { const m = { ...cost.mana }; for (const d of cost.dyn || []) m.g += Math.max(0, d(cx)); for (const d of cost.dynM || []) { const k = d(cx) || {}; for (const q in k) if (q === 'g' || /^[WUBRG]$/.test(q)) m[q] = (m[q] || 0) + k[q]; } return m; };
FX.canPay = (cost, cx, pid, opts = {}) => cost.parts.every(p => p.can(cx, pid)) && !!cx.G.planPayment(pid, opts.mana || FX.manaOf(cost, cx), { exclude: cost.tap ? cx.self.id : null, card: opts.card, why: opts.why || (cx.self && { ability: cx.self }) });
FX.pay = async (cost, cx, pid, opts = {}) => {
  cx.paid = cx.paid || FX.paid();
  const plan = cx.G.planPayment(pid, opts.mana || FX.manaOf(cost, cx), { exclude: cost.tap ? cx.self.id : null, why: opts.why || (cx.self && { ability: cx.self }) }); if (!plan) return false;
  await cx.G.payPlan(plan); cx.paid.cols = (cx.G.lastPaid || []).slice();
  if (cost.tap) cx.G.tap(cx.self);
  if (cost.untap) cx.self.tapped = false;
  for (const p of cost.parts) await p.pay(cx, pid);
  return true;
};
FX.costText = (cost) => { const l = []; const t = costTextFX(cost.mana); if (t !== '{0}' || (!cost.tap && !cost.parts.length)) l.push((cost.manaX ? '{X}'.repeat(cost.xn || 1) : '') + (t === '{0}' && cost.manaX ? '' : t)); if (cost.tap) l.push('{T}'); if (cost.untap) l.push('{Q}'); for (const p of cost.parts) l.push(p.label); return l.join(', '); };
const costTextFX = (k) => { let s = ''; if (k.g) s += `{${k.g}}`; for (const x of ['S', 'W', 'U', 'B', 'R', 'G', 'C']) for (let i = 0; i < (k[x] || 0); i++) s += `{${x}}`; for (const h of k.hy || []) s += `{${h[0]}/${h[1]}}`; return s || '{0}'; };
if (typeof module !== 'undefined') { module.exports = { FX }; global.FX = FX; }
