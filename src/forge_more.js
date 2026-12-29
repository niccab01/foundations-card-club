// ===================== Forge script translator, part 5: rarer cards =====================
// Fills the tables that the other files look up when they meet something they don't know (FX.X...), adds effects,
// triggers and static rules used by a few cards each, and holds scripts rewritten in terms of the common effects.
'use strict';
const X = FX.X;
const lastOf = (l) => l[l.length - 1];
for (const k of 'InstantSpeed GameActivationLimit TargetRestriction Mana XMax XPer'.split(' ')) COMMON.add(k);

// ---- filters ----
const topColors = (G) => { const n = {}; for (const c of G.battlefield) for (const k of G.colorsOf(c)) n[k] = (n[k] || 0) + 1; const m = Math.max(0, ...Object.values(n)); return Object.keys(n).filter(k => n[k] === m); };
const least = (f) => (G, o) => G.isCreature(o) && G.creatures().every(x => f(G, x) >= f(G, o));
Object.assign(X.prop, {
  Active: (G, o) => o.id === G.active, leastPower: least((G, c) => G.power(c)), leastToughness: least((G, c) => G.toughness(c)),
  TopGraveyard: (G, o) => lastOf(G.P(o.owner).graveyard) === o, BottomGraveyard: (G, o) => G.P(o.owner).graveyard[0] === o,
  TopGraveyardCreature: (G, o) => lastOf(G.P(o.owner).graveyard.filter(c => c.def.types.includes('Creature'))) === o, TopGraveyard2: (G, o) => G.P(o.owner).graveyard.slice(-2).includes(o),
  TriggeredDefendingPlayer: (G, o) => o.id === G.opp(G.active), wasCastFromGraveyard: (G, o) => isS(o) && !!o.v && (o.v.from === 'graveyard' || !!o.v.flashback), isCastFaceDown: (G, o) => !!o.faceDown,
  withMostPermanentInPlay: (G, o) => G.perms(o.id).length > G.perms(G.opp(o.id)).length, attackedYouThisTurn: (G, o, cx) => !!o.flags.turn_attacked && o.controller !== cx.pid,
  DefendingPlayerCtrl: (G, o) => FX.ctl(o) === G.opp(G.active), 'SharesColorWith MostProminentColor': (G, o) => { const t = topColors(G); return FX.cols(G, cardOf(o)).some(c => t.includes(c)); },
  TappedLandForManaThisTurn: (G, o) => o.landMana === G.turn, enchantedBy: null, blockingEnchanted: (G, o, cx) => { const h = FX.host(cx); return !!h && !!G.combat && G.combat.attackers.some(e => e.c === h && e.blockers.includes(o)); },
  hasMoreLife: (G, o, cx) => o.life > G.P(cx.pid).life, withMoreCreaturesThanYou: (G, o, cx) => G.creatures(o.id).length > G.creatures(cx.pid).length, Attached: (G, o, cx) => o.attachedTo === cx.self,
  ControllerControlsLand_LE3: (G, o) => G.lands(o.controller).length <= 3, IsNotChosenType: (G, o, cx) => !FX.mem(cx.self).type || !G.hasSub(o, FX.mem(cx.self).type), attackedBefore: (G, o) => o.flags.atkTurn !== undefined && o.flags.atkTurn >= G.turn - 2 && o.flags.atkTurn < G.turn,
  ThisTurnCast: (G, o) => !!o.sick, wasCastByYou: (G, o, cx) => isS(o) ? o.controller === cx.pid : !!o.flags.wasCast && o.owner === cx.pid, hasNonManaActivatedAbility: (G, o) => (o.im.abilities || []).some(a => !a.isManaAbility && !a.mana),
  gotBlockedThisTurn: (G, o) => ((o.zone === 'battlefield' ? o.flags.turn_blockedL : null) || []).length > 0 || !!((o.lk || {}).flags || o.flags || {}).turn_wasBlocked, acted: (G, o) => o.flags.acted !== undefined && o.flags.acted >= G.turn - 2 && !!o.flags.fought,
  blockedThisTurn: (G, o) => !!o.flags.turn_blkIn, blockedByThisTurn: (G, o) => !!o.flags.turn_wasBlocked, notToken: (G, o) => !o.isToken, faceUpCreature: (G, o) => !o.faceDown,
  hasPhasing: (G, o) => G.hasKW(o, 'phasing'), greatestCMC: (G, o) => G.creatures(o.controller).every(x => G.cmc(x) <= G.cmc(o)),
});
X.propRx.push(
  [/^numTargets EQ1$/, () => (G, o) => (o.targets || []).filter(Boolean).length === 1],
  [/^IsTargeting (.+)$/, (m, ab) => { const d = FX.defined(m[1], ab); return (G, o, cx) => (o.targets || []).some(t => t && d(cx).includes(t.o)); }],
  [/^sharesControllerWith (.+)$/, (m, ab) => { const d = FX.defined(m[1], ab); return (G, o, cx) => d(cx).some(x => FX.ctl(x) === FX.ctl(o)); }],
  [/^hasSubtypeOf (\w+)$/, (m) => { const d = FX.defined(m[1]); return (G, o, cx) => d(cx).some(x => shareType(G, o, x)); }],
  [/^sharesCardType (\w+)$/, (m, ab) => { const d = FX.defined(m[1], ab); return (G, o, cx) => d(cx).some(x => FXTYPES.some(t => cardOf(x).def.types.includes(t) && cardOf(o).def.types.includes(t))); }],
  [/^CMCEQ (\w+)$/, (m, ab) => { const n = FX.count(m[1], ab); return (G, o, cx) => G.cmc(o) === n(cx); }],
  [/^PTsumEQ(\w+)$/, (m, ab) => { const n = FX.count(m[1], ab); return (G, o, cx) => FX.pow(G, o) + FX.tou(G, o) === n(cx); }],
);
X.def.NonTriggeredPlayer = (cx) => cx.t && cx.t.player ? [cx.G.P(cx.G.opp(cx.t.player.id))] : [];
X.def.ActivePlayer = (cx) => [cx.G.P(cx.G.active)]; X.def.CardOwner = (cx) => [cx.G.P((cx.self.host || cx.self).owner)];

// "target opponent who..." checked again as the ability resolves
Object.assign(X.vas, { 'Ability.IsTargeting Player.hasMoreLife': () => (G, o, cx) => o.life > G.P(cx.pid).life, 'Ability.IsTargeting Player.withMoreCreaturesThanYou': () => (G, o, cx) => G.creatures(o.id).length > G.creatures(cx.pid).length, 'Ability.IsTargeting Player.HasCardsInGraveyard_Creature_LEY': () => (G, o, cx) => { const n = (p) => p.graveyard.filter(c => c.def.types.includes('Creature')).length; return n(o) <= n(G.P(cx.pid)) - 2; } });

// ---- numbers and costs ----
const gyCount = (v) => (cx) => (cx.G.gyList || []).filter(c => v(cx.G, c, cx)).length;
X.countRx.push(
  [/^ThisTurnEntered_Graveyard_from_Battlefield_(.+)$/, (m, ab) => gyCount(FX.valid(m[1], ab))],
  [/^MostProminentCreatureType (.+)$/, (m, ab) => { const v = FX.valid(m[1], ab); return (cx) => { const n = {}; for (const c of cx.G.battlefield) if (v(cx.G, c, cx)) for (const t of new Set(CRTYPE(cx.G, c))) n[t] = (n[t] || 0) + 1; return Math.max(0, ...Object.values(n)); }; }],
);
Object.assign(X.count, { NumInAllHands: (cx) => cx.G.players.reduce((n, p) => n + p.hand.length, 0), RegeneratedThisTurn: (cx) => (cx.self.flags.turn_regens || 0), ColoredPaid: (cx) => (cx.G.lastPaid || []).filter(k => /B|R|any/.test(k)).length, LeastHand: (cx) => Math.min(...cx.G.players.map(p => p.hand.length)), TopLife: (cx) => Math.max(...cx.G.players.map(p => p.life)), Attacked: (cx) => cx.G.players.some(p => p.attackedThisTurn) ? 1 : 0, MilledSame: (cx) => { const l = FX.mem(cx.self).rem; return l.length === 2 && shareColor(cx.G, l[0], l[1]) ? 1 : 0; } });
X.val['TriggeredPlayer$DamageToOppsThisTurn'] = (cx) => cx.G.P(cx.G.opp(cx.t.player.id)).damageThisTurn || 0;
X.val['Targeted$TotalDamageReceivedThisTurn'] = (cx) => cardsOnly(cx.targeted || []).reduce((n, c) => n + Object.values(c.dmgBy || {}).reduce((a, b) => a + b, 0), 0);
X.val['TriggeredCard$CardSumPT'] = (cx) => FX.pow(cx.G, cx.t.card) + FX.tou(cx.G, cx.t.card);
const costOf = (c, less = 0) => { if (!c) return {}; const k = { ...(cardOf(c).def.cost || {}) }; delete k.X; k.g = Math.max(0, (k.g || 0) - less); return k; };
Object.assign(X.dynMana, { DefinedCost_Self: (cx) => costOf(cx.self.host || cx.self), DefinedCost_Remembered_Minus2: (cx) => costOf(FX.mem(cx.self).rem[0], 2), DefinedCost_ChosenCard: (cx) => costOf(FX.mem(cx.self).chosen[0]), DefinedSACost_TriggeredSpellAbility: (cx) => costOf(cx.t.spell) });
Object.assign(X.cost, {
  Draw: (a, ab, u) => ({ k: 'Draw', n: u.n, label: `draw ${a[0]}`, can: () => true, max: () => 99, pay: async (cx, pid) => { await cx.G.draw(pid, u.n(cx)); } }),
  AddMana: (a, ab, u) => ({ k: 'AddMana', n: u.n, label: `add {${a[1]}}`, can: () => true, max: () => 99, pay: async (cx, pid) => { cx.G.addPool(pid, a[1], u.n(cx)); } }),
  FlipCoin: (a, ab, u) => ({ k: 'FlipCoin', n: u.n, label: 'flip a coin', can: () => true, max: () => 99, pay: async (cx, pid) => { for (let i = 0; i < u.n(cx); i++) await cx.G.flipCoin(pid); } }),
  GainControl: (a, ab, u) => { const v = u.valid(a[1]); return u.mk((cx, pid) => cx.G.battlefield.filter(c => v(cx, c, pid)), async (cx, pid, num) => { for (let i = 0; i < num; i++) { const l = cx.G.battlefield.filter(x => v(cx, x, pid)); if (!l.length) break; const q = await cx.G.ask(pid, { type: 'card', prompt: 'Gain control of which land?', options: l, kind: 'fxpick', fxScore: (o) => 1 + couldMake(cx.G, o).length }), c = l.includes(q) ? q : l[0]; await FX.takeControl(cx.G, c, pid, null); await cx.G.msg(`${cx.G.P(pid).name} gains control of ${c.name}.`); } }, 'gain control of a land'); },
});
FX.proV = [];
// protection from anything a filter can describe
const proV = (src, relTo) => { const v = FX.valid(src, { sv: {} }); FX.proV.push((G, o, c) => { const s = o.kind === 'spell' ? o.card : o; return !!s && !!s.def && v(G, src.startsWith('Spell') ? (o.kind === 'spell' ? o : s) : s, { G, self: c, pid: c.controller, x: 0 }); }); return 'pro:v' + (FX.proV.length - 1); };
X.kw = (k) => {
  let m; if (k === 'Protection:Artifact') return 'pro:artifact'; if (k === 'Protection:Snow:snow') return proV('Card.Snow'); if (k === 'Protection:Creature.Legendary:legendary creatures') return proV('Creature.Legendary');
  if (/^Protection:Enchantment:/.test(k)) return proV('Enchantment'); if (/^Protection:Spell\.Instant,Spell\.Sorcery/.test(k)) return proV('Instant,Sorcery'); if ((m = /^Protection:Card\.cmcGE(\d)/.exec(k))) return proV('Card.cmcGE' + m[1]);
  if (k === 'OnlyAlone') return 'onlyalone'; if (k === 'Protection from cardColors') { FX.proV.push((G, o, c, cols) => { const mine = G.colorsOf(c); return cols.some(x => mine.includes(x)); }); return 'pro:v' + (FX.proV.length - 1); }
  if (/^Protection:Card\.ColorsYouCtrl/.test(k)) return (self) => { const G = FX.G; if (!G) return null; const s = new Set(); for (const c of G.perms(self.controller)) for (const x of G.colorsOf(c)) s.add(x); return [...s].map(x => 'pro:' + x); };
  return null;
};
FX.kwName = ((f) => (z) => /^pro:v/.test(z) ? 'protection' : f(z))(FX.kwName);

// ---- keyword lines ----
X.line.MayFlashSac = (r, ab, im) => { im.flashFor = { g: 0 }; im.flashSac = true; return true; };
X.line.Suspend = (r, ab, im) => { if (r[0] !== 'X') return false; const c = FX.cost(r[1].replace(/XMin1|\bX\b/g, '').trim(), ab); if (c.parts.length) return false; im.suspend = { n: 'X', cost: c.mana }; return true; };
X.line.Echo = (r, ab, im) => { if (/^[0-9WUBRG ]+$/.test(r[0])) return false; const c = FX.cost(r[0], ab); (im.triggers ||= []).push((G, s, ev) => ev.type === 'step' && ev.step === 'upkeep' && ev.active === s.controller && s.zone === 'battlefield' && s.flags.echoPaid !== true ? { text: `Echo ${FX.costText(c)}.`, resolve: async (G2) => { if (s.zone !== 'battlefield') return; s.flags.echoPaid = true; const cx = cxOf(G2, s, s.controller, { paid: FX.paid() }); if (FX.canPay(c, cx, s.controller) && await G2.ask(s.controller, { type: 'yesno', prompt: `Pay echo for ${s.name}: ${FX.costText({ ...c, mana: FX.manaOf(c, cx), dyn: null })}? (otherwise sacrifice it)`, kind: 'fxunless', card: s, worth: FXV(G2, s), price: FX.price(c, cx, s.controller) }) && await FX.pay(c, cx, s.controller)) await G2.msg(`${G2.P(s.controller).name} pays echo for ${s.name}.`); else { await G2.sacrifice(s); await G2.msg(`${s.name} is sacrificed (echo not paid).`); } } } : null); return true; };
X.line["CARDNAME can't attack unless a creature with greater power also attacks."] = (r, ab, im) => { im.needAtk = (G, c, l) => l.some(o => G.power(o) > G.power(c)); return true; };
X.line["CARDNAME can't block unless a creature with greater power also blocks."] = (r, ab, im) => { im.needBlk = (G, c, l) => l.some(o => G.power(o) > G.power(c)); return true; };
X.line["CARDNAME can't attack unless a black or green creature also attacks."] = (r, ab, im) => { im.needAtk = (G, c, l) => l.some(o => o !== c && (G.isColor(o, 'B') || G.isColor(o, 'G'))); return true; };

// ---- mana rules: "produces {B} instead", white mana as any colour, extra mana for upkeeps, restricted mana ----
API.ReplaceMana = { keys: new Set(['ReplaceType', 'ReplaceMana', 'ReplaceColor']), make: () => ({ quiet: true, run: async () => {}, gv: () => 0 }) };
X.repl.ProduceMana = (p, ab, im, { cond }) => {
  const q = FX.parse(ab.sv[p.ReplaceWith]), k = q.ReplaceType || q.ReplaceMana || q.ReplaceColor, v = p.ValidCard ? FX.valid(p.ValidCard, ab) : null, who = p.ValidActivator ? FX.valid(p.ValidActivator, ab) : null;
  const col = k === 'Any' ? () => 'any' : k === 'Chosen' ? (s) => FX.mem(s).color : /^[WUBRGC]$/.test(k) ? () => k : FXCOL[k.toLowerCase()] ? () => FXCOL[k.toLowerCase()] : uns('replace mana ' + k);
  (im.rules ||= []).push({ mode: 'ManaIs', col, colorsOnly: !!q.ReplaceColor, test: (G, s, c, pid) => { const cx = cxOf(G, s); return (!v || v(G, c, cx)) && (!who || who(G, G.P(pid), cx)) && (!cond || cond(cx)); } }); return true;
};
FX.landMana = (G, c, u, pid) => { if (c && c.zone === 'battlefield') for (const [s, r] of FX.rules(G, 'ManaIs')) if (r.test(G, s, c, pid) && !(r.colorsOnly && u === 'C')) { const k = r.col(s); if (k) u = k === 'any' ? (u === 'any' ? G.P(pid).deckColors[0] || u : u) : k; } return u; };
FX.manaRules = (G, pid, out, forCard, why, ex) => {
  const conv = G.converts(pid), R = FX.rules(G, 'ManaIs'), cum = why === 'cum' ? FX.rules(G, 'CumMana') : []; if (!conv && !R.length && !cum.length) return out;
  const one = (e, u) => { if (e.c) for (const [s, r] of R) if (r.test(G, s, e.c, pid) && !(r.colorsOnly && u === 'C')) u = r.col(s) || u; return conv ? (/W|any/.test(u) ? 'any' : 'C') : u; };
  const l = out.map(e => e.convoke || e.delve || e.rpool ? e : { ...e, col: one(e, e.col), ...(e.alts ? { alts: e.alts.map(a => ({ ...a, units: a.units.map(u => one(e, u)) })) } : {}) });
  for (const [, r] of cum) for (const c of G.lands(pid)) if (!c.tapped && c.id !== ex && G.hasSub(c, 'Island')) for (let i = 0; i < (G.isSnow(c) ? 2 : 1); i++) l.push({ c, col: 'U', pri: 0.5, bonus: true });
  return l;
};
X.stat.ManaConvert = (p, ab, im) => { (im.rules ||= []).push({ mode: 'ManaConvert', test: (G, s, q) => q.id === s.controller }); return true; };
X.stat.UnspentMana = (p, ab, im) => { (im.rules ||= []).push({ mode: 'KeepMana', test: () => true }); return true; };
// extra mana from "whenever a land is tapped for mana" (Wild Growth, Vernal Bloom...): listed next to the land's own mana so that payments can use it
FX.spentAlready = (cx, node, i) => !!(cx.t && cx.t.spent && cx.t.spent.some(e => e.src === cx.t.src && e.idx === cx.t.idx && e.node === node && e.i === i));
FX.manaExtras = (G, pid, out) => {
  const l = []; for (const e of G.emblems) for (const t of e.im.triggers || []) if (t.adds) l.push([e, t, e.controller]); for (const s of G.battlefield) if (s.im.fxTrigs) for (const t of G.triggersOf(s)) if (t.adds) l.push([s, t, s.controller]); if (!l.length) return out;
  const seen = new Set(), add = [], conv = G.converts(pid);
  for (const m of out) {
    const c = m.c; if (!c || seen.has(c) || m.storage || m.bonus || m.convoke || m.delve || !G.isLand(c)) continue; seen.add(c); const own = out.filter(x => x.c === c && !x.storage && !x.bonus), many = own.length > 1;
    for (const [s, t, ctl] of l) for (const x of t.adds(G, s, c, pid, m.col, ctl)) add.push({ c, extra: x.tag, pri: m.pri, ...(x.col === 'same' ? { col: many ? [...new Set(own.map(y => y.col))].join('') : m.col, same: !many } : { col: conv ? (/W|any/.test(x.col) ? 'any' : 'C') : x.col }) });
  }
  return add.length ? out.concat(add) : out;
};
FX.manaOnly = (r, ab) => {
  if (r === 'CumulativeUpkeep') return (G, c, why) => why === 'cum'; if (r === 'Activated.Artifact+inZoneBattlefield') return (G, c, why) => !!(why && why.ability && why.ability.zone === 'battlefield' && G.isType(why.ability, 'Artifact'));
  if (r === 'Spell.Creature') return (G, c) => !!(c && c.def && (c.faceDown || c.def.types.includes('Creature'))); return uns('restricted mana ' + r);
};
FX.addRestricted = (G, pid, col, test) => { (G.P(pid).rpool ||= []).push({ col, test }); };

// ---- static rules ----
const rule = (im, r) => { (im.rules ||= []).push(r); return true; };
X.stat.CantGainLife = (p, ab, im) => { const v = FX.valid(p.ValidPlayer || 'Player', ab); return rule(im, { mode: 'CantGainLife', test: (G, s, q, cx) => v(G, q, cx) }); };
X.stat.UntapOtherPlayer = (p, ab, im) => { const v = FX.valid(p.ValidCard, ab); return rule(im, { mode: 'UntapOther', test: (G, s, c, cx) => v(G, c, cx) }); };
X.stat.MustTarget = (p, ab, im) => rule(im, { mode: 'MustTarget', test: (G, s, o, pid) => s.controller !== pid && G.hasSub(o, 'Flagbearer') });
X.stat.CanBlockIfShadow = (p, ab, im) => rule(im, { mode: 'CanBlockShadow', test: (G, s, a, b) => b === s });
X.stat.CantPhaseOut = (p, ab, im) => { const v = FX.valid(p.ValidCard, ab); return rule(im, { mode: 'CantPhaseOut', test: (G, s, c, cx) => v(G, c, cx) }); };
X.stat.AttackRestrict = (p, ab, im) => rule(im, { mode: 'AttackMax', n: +p.MaxAttackers, test: (G, s, dp) => !p.ValidDefender || dp === s.controller });
X.stat.BlockRestrict = (p, ab, im) => rule(im, { mode: 'BlockMax', n: +p.MaxBlockers, test: () => true });
X.stat.AttackRequirement = (p, ab, im) => { const v = FX.valid(p.ValidCard, ab), a = FX.valid(p.ValidAttacker, ab); return rule(im, { mode: 'AttackWith', test: (G, s, c, l, cx) => v(G, c, cx) && l.some(o => o !== c && a(G, o, cx)) }); };
X.stat.CycleCost = (p, ab, im) => rule(im, { mode: 'CycleCost', n: +p.Amount, test: () => true });
X.stat.MorphCost = (p, ab, im) => rule(im, { mode: 'MorphCost', n: +p.Amount, test: () => true });
X.stat.NoLifeLoss = (p, ab, im) => rule(im, { mode: 'NoLifeLoss', test: (G, s, q) => q.id === s.controller });
X.stat.CumMana = (p, ab, im) => rule(im, { mode: 'CumMana', test: () => true });
X.stat.PlayLands = (p, ab, im) => { const v = FX.valid(p.Affected, ab); return rule(im, { mode: 'LandPlays', n: +p.Amount, test: (G, s, q) => v(G, q, cxOf(G, s)) }); };
X.stat.SpellLess = (p, ab, im) => { const v = FX.valid(p.ValidCard, ab); return rule(im, { mode: 'SpellLess', cols: p.Cols.split(' '), test: (G, s, c, pid) => s.controller === pid && v(G, c, cxOf(G, s)) }); };
X.stat.ColorAll = (p, ab, im) => rule(im, { mode: 'ColorAll', colors: [p.Color], test: (G, s, c) => (c.zone === 'stack' ? c.controller : c.owner) === s.controller && !c.def.types.includes('Land') });
X.stat.SubAll = (p, ab, im) => { const r = { mode: 'SubAll', type: null, sub: () => r.type, test: (G, s, c) => { r.type = FX.mem(s).type; return !!r.type && c.owner === s.controller && c.def.types.includes('Creature'); } }; return rule(im, r); };
X.stat.AttackersBlockChooser = (p, ab, im) => rule(im, { mode: 'BlockChooser', on: null, test: (G, s) => true, by: (G, s) => p.By === 'You' ? s.controller : G.active });
// "can't block / attack ... unless they pay" that names the attacker; "you can't X (hand, phases)"
{
  const cbu = RU.CantBlockUnless; RU.CantBlockUnless = [cbu[0] + ' Attacker', (p, ab) => { const r = cbu[1](p, ab), a = p.Attacker ? FX.valid(p.Attacker, ab) : null; if (!a) return r; return { ...r, attacker: a, test: (G, s, c, cx) => { const e = G.combat && G.combat.attackers.find(x => x.blockers.includes(c)); return r.test(G, s, c, cx) && !!e && a(G, e.c, cx); } }; }];
  const cbc = RU.CantBeCast; RU.CantBeCast = [cbc[0] + ' Phases', (p, ab) => { const q = { ...p }, ph = p.Phases ? phaseTest(p.Phases) : null; delete q.Phases; const r = cbc[1](q, ab); return ph ? { ...r, test: (G, ...a) => ph(G) && r.test(G, ...a) } : r; }];
}
FX.attackRules = (G, ap, chosen) => {
  const dp = G.opp(ap);
  for (let again = true; again;) { again = false; for (const c of G.creatures(ap)) if (!chosen.includes(c) && G.canAttack(c)) for (const [s, r] of FX.rules(G, 'AttackWith')) if (r.test(G, s, c, chosen, cxOf(G, s))) { chosen = chosen.concat(c); again = true; break; } }
  if (chosen.length > 1) chosen = chosen.filter(c => !G.hasKW(c, 'onlyalone') || G.blanked(c)); for (const [s, r] of FX.rules(G, 'AttackMax')) if (r.test(G, s, dp)) chosen = chosen.slice(0, r.n);
  for (let n = -1; n !== chosen.length;) { n = chosen.length; chosen = chosen.filter(c => !c.im.needAtk || G.blanked(c) || c.im.needAtk(G, c, chosen)); }
  for (const c of chosen) c.flags.atkTurn = G.turn; if (chosen.length) G.P(ap).atkNow = true; return chosen;
};
FX.blockChooser = (G, dp) => { const l = FX.rules(G, 'BlockChooser'); if (!l.length) return dp; const [s, r] = l[l.length - 1]; return r.by(G, s); };
FX.fixBlocks = ((f) => async (G, dp, bc, used) => {
  await f(G, dp, bc, used); const at = G.combat.attackers, all = () => [...new Set(at.flatMap(e => e.blockers))], drop = (b) => { for (const e of at) e.blockers = e.blockers.filter(x => x !== b); };
  for (const b of all()) if (b.im.needBlk && !G.blanked(b) && !b.im.needBlk(G, b, all())) drop(b); for (const [, r] of FX.rules(G, 'BlockMax')) for (const b of all().slice(r.n)) drop(b);
  for (const e of at) if (e.blockers.length) { e.c.flags.turn_wasBlocked = true; e.c.flags.fought = true; for (const b of e.blockers) b.flags.fought = true; }
})(FX.fixBlocks);
FX.untapStep = async (G, c) => {
  const P = G.P(c.controller); if (P.noUntap && P.noUntap.some(t => G.isType(c, t))) return true;
  if ((c.ctr.wind || 0) > 0 && G.hit('WindUntap', c)) { G.removeCtr(c, 'wind', 99); return true; } return false;
};
FX.afterUntap = async (G, ap, skipped) => {
  G.P(ap).noUntap = null; for (const c of G.perms(ap)) if (c.flags.returnUntap && !skipped) { await G.bounce(c); await G.msg(`${c.name} returns to its owner's hand.`); }
  for (const [s, r] of FX.rules(G, 'UntapOther')) if (s.controller !== ap) for (const c of G.perms(s.controller)) if (c.tapped && r.test(G, s, c, cxOf(G, s))) FX.untap(G, c);
};
X.stat.WindUntap = (p, ab, im) => rule(im, { mode: 'WindUntap', test: () => true });

// ---- triggers ----
TM.PhaseOut = ['ValidCard', () => (G, s, ev) => ev.type === 'phasedOut' && ev.card === s ? { card: s } : null];
TM.Countered = ['ValidCard ValidSA', (p, ab) => (G, s, ev, cx) => ev.type === 'countered' && ev.item.kind === 'spell' && ev.item.controller === cx.pid ? { card: ev.card, spell: ev.item } : null];
TM.FlippedCoin = ['ValidPlayer ValidResult', (p, ab) => { const v = vOpt(p, 'ValidPlayer', ab), w = p.ValidResult; return (G, s, ev, cx) => ev.type === 'flip' && okV(v, G, G.P(ev.pid), cx) && (!w || (w === 'Win') === ev.win) ? { player: G.P(ev.pid) } : null; }];
TM.CounterRemoved = ['ValidCard CounterType', (p) => { const k = FX.ctrKey(p.CounterType); return (G, s, ev) => ev.type === 'ctrRemoved' && ev.card === s && ev.key === k ? { card: s } : null; }];
{ const [k, f] = TM.ChangesController; TM.ChangesController = [k, (p, ab) => { const q = { ...p }; delete q.ValidOriginalController; return f(q, ab); }]; }
{ const [k, f] = TM.Drawn; TM.Drawn = [k + ' ForReveal', f]; }

// ---- effects ----
const extend = (api, keys, wrap) => { const A = API[api]; for (const k of keys.split(' ').filter(Boolean)) A.keys.add(k); if (wrap) A.make = wrap(A.make); };
extend('ChangeZoneAll', 'UseAllOriginZones DefinedPlayer'); extend('SacrificeAll', 'Controller', (mk) => (p, ab, node) => { const r = mk(p, ab, node); if (p.Controller !== 'You') return r; const run = r.run; return { ...r, run: async (cx) => { const h = p.Defined ? cardsOnly(FX.defined(p.Defined, ab)(cx)) : []; if (h.length && !h.some(c => onBF(c) && c.controller === cx.pid)) return; await run(cx); } }; });
extend('Dig', 'ExileFaceDown WithMayLook RandomChange', (mk) => (p, ab, node) => { if (!p.RandomChange) return mk(p, ab, node); const n = FX.count(p.DigNum, ab), k = FX.count(p.ChangeNum, ab); return { time: 'draw', run: async (cx) => { const G = cx.G, q = G.P(cx.pid), top = q.library.slice(0, n(cx)), l = top.slice(); G.shuffle(l); const out = l.slice(0, k(cx)); for (const c of out) await G.move(c, 'exile'); await G.msg(`${names(out)} exiled at random.`); for (const c of (await orderTop(cx, cx.pid, top.filter(c => !out.includes(c)), cx.pid, 'Put back on top.')).reverse()) putLib(G, c, '0'); }, gv: () => 1 }; });
X.fix.Dig = (p) => { if (p.Choser) { p.Chooser = p.Choser; delete p.Choser; } }; extend('ChangeZone', 'WithMayLook ChooseFromDefined AnnounceType');
extend('RemoveCounterAll', '', (mk) => (p, ab, node) => mk(p.AllCounters ? { ...p, AllCounters: undefined, CounterNum: 'All' } : p, ab, node));
extend('SkipPhase', 'Duration', (mk) => (p, ab, node) => { const r = mk(p, ab, node); if (!p.Duration) return r; const k = { Draw: 'skipDraw', BeginCombat: 'skipCombat' }[p.Step || p.Phase], who = objsOf(p, ab, node, 'You'), run = r.run; return { ...r, time: 'save', run: async (cx) => { await run(cx); for (const q of toPlayers(cx, who(cx))) (q.skipEOT ||= []).push(k); }, tv: (cx, o) => k === 'skipCombat' ? (isP(o) && o.id !== cx.pid && cx.G.active === o.id && cx.G.step === 'upkeep' && cx.G.creatures(o.id).length ? 3 : 0) : side(cx, o) * 1.5 }; });
extend('ChooseColor', 'OrColors InstantSpeed');
extend('Attach', 'Move Chooser', (mk) => (p, ab, node) => { const r = mk(p, ab, node); if (!p.Chooser) return r; const ch = FX.defined(p.Chooser, ab), run = r.run; return { ...r, run: async (cx) => { const q = toPlayers(cx, ch(cx))[0]; await run(q ? { ...cx, pid: q.id } : cx); } }; });
extend('AddTurn', 'ExtraTurnDelayedTriggerExecute', (mk) => (p, ab, node) => mk(p.ExtraTurnDelayedTriggerExecute ? { ...p, ExtraTurnDelayedTriggerExcute: p.ExtraTurnDelayedTriggerExecute } : p, ab, node));
extend('GainControl', 'TargetsForEachPlayer'); extend('TargetOnly', 'RememberObjects ImprintCards ActivationFirstCombat'); extend('Counter', 'Optional RememberTargets', (mk) => (p, ab, node) => { const r = mk(p, ab, node); if (!p.RememberTargets) return r; const who = objsOf(p, ab, node, 'TriggeredSpellAbility'), run = r.run; return { ...r, run: async (cx) => { FX.mem(cx.self).rem = who(cx).filter(isS).map(s => cx.G.P(s.controller)); await run(cx); } }; });
extend('DealDamage', 'OptionalDecider XColor'); extend('ExchangeControl', 'CantFizzle'); extend('Tap', 'Tapper'); extend('Pump', 'LeaveBattlefield');
extend('Discard', 'RevealNumber', (mk) => (p, ab, node) => { if (!p.RevealNumber) return mk(p, ab, node); const n = FX.count(p.RevealNumber, ab), who = objsOf(p, ab, node, 'You'); return { time: 'discard', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) { let l = q.hand.slice(); const k = n(cx); if (k <= 0) continue; if (l.length > k) l = await G.chooseN(q.id, l, k, 'Reveal a card', 'fxDiscard'); await G.msg(`${q.name} reveals: ${names(l) || 'nothing'}.`); if (!l.length) continue; const c = await G.ask(cx.pid, { type: 'card', prompt: `Choose a card for ${q.name} to discard`, options: l, kind: 'coercion' }); await G.discardCard(q.id, l.includes(c) ? c : l[0]); } }, tv: (cx, o) => { const q = toPlayers(cx, [o])[0]; return side(cx, q) * Math.min(1, q.hand.length) * 2.2; } }; });
extend('Sacrifice', 'ConditionPlayerDefined'); extend('CopyPermanent', 'TargetingPlayerControls PumpDuration'); extend('PutCounter', 'Placer AnnounceType'); extend('MustBlock', 'Choices Chooser', (mk) => (p, ab, node) => { if (!p.Choices) return mk(p, ab, node); const v = FX.valid(p.Choices, ab), ch = FX.defined(p.Chooser, ab); return { run: async (cx) => { const G = cx.G, l = G.creatures().filter(c => v(G, c, cx)), q = toPlayers(cx, ch(cx))[0], a = cx.self.host || cx.self; if (!l.length) return; const c = await G.ask(q.id, { type: 'card', prompt: `Which creature blocks ${a.name}?`, options: l, kind: 'fxpick', fxScore: (o) => (G.canBlockThis(o, a) ? 0 : 5) + (G.toughness(o) > G.power(a) ? 3 : 0) - V(cx, o) * 0.1 + 10 }), z = l.includes(c) ? c : l[0]; z.flags.turn_mustBlock = a; await G.msg(`${z.name} must block ${a.name} if able.`); }, gv: () => 0.2 }; });
// change the target(s) of something on the stack
FX.retarget = async (G, s, pid, opts = {}) => {
  let moved = false;
  for (let i = 0; i < (s.targets || []).length; i++) {
    const t = s.targets[i], slot = s.slots[i]; if (!t || !slot) continue; const others = s.targets.filter((x, j) => x && j !== i);
    const l = G.targetCandidates(slot, s.controller, others, s).filter(o => o !== t.o && (!opts.ok || opts.ok(o))); if (!l.length) continue;
    const c = opts.random ? l[Math.floor(G.rng() * l.length)] : await G.ask(pid, { type: 'target', prompt: `New target for ${s.name}`, options: l, optional: !!opts.optional, slot, ctx: s, chosen: others }); const n = l.includes(c) ? c : opts.optional ? null : l[0]; if (!n) continue;
    s.targets[i] = G.ref(n); moved = true; await G.msg(`${s.name} now targets ${n.name}.`);
  }
  if (!moved) await G.msg(`${s.name} keeps its target.`); else G.emitTargeted(s); return moved;
};
def('ChangeTargets', 'RandomTarget Optional TargetValidTargeting', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'Targeted'), res = p.TargetRestriction ? FX.valid(p.TargetRestriction, ab) : null; if (p.TargetValidTargeting) { const tv = FX.valid(p.TargetValidTargeting, ab), ex = node.tgt.extra; node.tgt.extra = (G, o, cx, ch) => ex(G, o, cx, ch) && (o.targets || []).some(t => t && tv(G, t.o, cx)); }
  return { time: 'counter', run: async (cx) => { for (const s of who(cx).filter(isS)) await FX.retarget(cx.G, s, cx.pid, { random: !!p.RandomTarget, optional: !!p.Optional, ok: res ? (o) => res(cx.G, o, cx) : null }); },
    tv: (cx, o) => { if (!isS(o) || o.controller === cx.pid) return 0; const hit = (o.targets || []).map(t => t && t.o).filter(Boolean); if (!hit.some(t => isP(t) ? t.id === cx.pid : !isS(t) && t.controller === cx.pid)) return 0; const d = o.fxDmg ? o.fxDmg() : 0; return 3 + (d ? 1 : 0); }, gv: () => 0.5 };
});
// move counters between permanents
def('MoveCounter', 'Source ValidSource ValidDefined CounterType CounterNum', (p, ab, node) => {
  const key = FX.ctrKey(p.CounterType), vs = p.ValidSource ? FX.valid(p.ValidSource, ab) : null, vd = p.ValidDefined ? FX.valid(p.ValidDefined, ab) : null, src = FX.defined(p.Source || 'Self', ab), who = objsOf(p, ab, node, 'Self'), n = /^(All|Any)$/.test(p.CounterNum) ? null : FX.count(p.CounterNum || '1', ab);
  return { run: async (cx) => { const G = cx.G;
    if (vs) { const h = cardsOnly(who(cx))[0]; let k = 0; for (const c of G.battlefield) if (c !== h && vs(G, c, cx)) k += G.removeCtr(c, key, 99); if (k && onBF(h)) { await FX.putCtr(G, h, key, k); await G.msg(`${h.name} takes ${k} counter${k > 1 ? 's' : ''}.`); } return; }
    const s = cardsOnly(src(cx))[0]; if (!onBF(s)) return; if (!vd) { for (const d of cardsOnly(who(cx))) if (onBF(d) && G.removeCtr(s, key, n(cx)) > 0) { await FX.putCtr(G, d, key, n(cx)); await G.msg(`A counter moves from ${s.name} to ${d.name}.`); } return; }
    while (G.ctrOf(s, key) > 0) { const l = G.battlefield.filter(c => vd(G, c, cx)), c = l.length ? await G.ask(cx.pid, { type: 'card', prompt: `Move a counter from ${s.name} to which creature? (B: done)`, options: l, optional: true, kind: 'fxpick', fxScore: (o) => o.controller === cx.pid && G.canAttack(o) && !o.sick && G.ctrOf(s, key) > 2 ? 1 + V(cx, o) * 0.1 : -1 }) : null; if (!c || !l.includes(c)) break; G.removeCtr(s, key, 1); await FX.putCtr(G, c, key, 1); }
  }, tv: (cx, o) => -side(cx, o) * 1.2, gv: () => 1 };
});
// cards from outside the game: the human's collection, or 15 cards of the AI deck's sets and colours
FX.outside = (G, pid) => {
  const P = G.P(pid); if (P.outside) return P.outside; let l = P.outsideNames;
  if (!l) { const own = [...P.library, ...P.hand, ...P.graveyard, ...P.exile, ...G.battlefield.filter(c => c.owner === pid)], sets = new Set(own.map(c => c.def.set)), dc = P.deckColors || [], pool = Object.entries(G.data.cards).filter(([n, d]) => sets.has(d.set) && G.impl[n] && !G.impl[n]._auto && !d.super.includes('Basic') && COLORS_FX.every(k => !(d.cost && d.cost[k]) || dc.includes(k))).map(([n]) => n); G.shuffle(pool); l = pool.slice(0, 15); }
  return P.outside = l.filter(n => G.data.cards[n] && G.impl[n] && !G.impl[n]._auto).map(n => { const c = G.makeCard(n, pid); c.zone = null; return c; });
};
extend('ChangeZone', '', (mk) => (p, ab, node) => {
  if (p.Origin !== 'Sideboard') return mk(p, ab, node); const v = FX.valid(p.ChangeType, ab);
  return { time: 'draw', run: async (cx) => { const G = cx.G, all = FX.outside(G, cx.pid), l = all.filter(c => v(G, c, cx)); if (!l.length) { await G.msg('No such card outside the game.'); return; } const uniq = l.filter((c, i) => l.findIndex(o => o.name === c.name) === i).sort((a, b) => a.name < b.name ? -1 : 1); const c = await G.ask(cx.pid, { type: 'card', prompt: `Wish for ${p.ChangeTypeDesc || 'a card'} from your collection`, options: uniq, optional: true, kind: 'fxpick', fxScore: (o) => FXV(G, o) + 1 + (G.cmc(o) <= G.lands(cx.pid).length + 1 ? 2 : 0) }); if (!c || !uniq.includes(c)) return; all.splice(all.indexOf(c), 1); G.rawMove(c, 'hand'); await G.msg(`${G.P(cx.pid).name} wishes for ${c.name}.`); }, gv: () => 3 };
});
// bidding life
def('BidLife', 'BidSubAbility OtherBidder StartBidding', (p, ab, node) => {
  const sub = FX.chain(ab.sv[p.BidSubAbility], ab); node.kids = [sub];
  return { time: node.tgt && node.tgt.zones[0] === 'stack' ? 'counter' : 'main', run: async (cx) => { const G = cx.G, o = (cx.own || [])[0]; if (!o) return; let hi = p.StartBidding ? +p.StartBidding : 0, who = cx.pid, turn = G.opp(cx.pid); const worth = isS(o) ? 3 : V(cx, o);
    for (;;) { const q = G.P(turn); if (!await G.ask(turn, { type: 'yesno', prompt: `${cx.self.name}: ${G.P(who).name} bid ${hi} life. Bid ${hi + 1}?`, kind: 'fxunless', card: cx.self, worth: worth * 0.8, price: (hi + 1) * (q.life > 12 ? 0.6 : 1.2) + (hi + 1 >= q.life ? 99 : 0) })) break; hi++; who = turn; turn = G.opp(turn); }
    const m = FX.mem(cx.self); m.num = hi; m.rem = [G.P(who)]; await G.msg(`${G.P(who).name} wins the bid with ${hi} life.`); await FX.run(sub, cx); m.rem = []; }, tv: (cx, o) => side(cx, o) > 0 ? (isS(o) ? 1.5 + cx.G.cmc(o.card) * 0.3 : V(cx, o) * 0.6) : 0 };
});
// an opponent chooses between modes that may have targets (Fatal Lore)
def('OppCharm', 'Choices', (p, ab, node) => {
  const opts = p.Choices.split(',').map(s => FX.chain(ab.sv[s.trim()], ab)); node.kids = opts; if (opts.some(FX.hasTgt)) uns('modal with targets');
  return { run: async (cx) => { const o = cx.G.opp(cx.pid), labels = opts.map(x => FX.clean(x.p.SpellDescription || x.api, cx.self).slice(0, 80)), s = opts.map(x => -FX.evalChain(x, cx)), k = await cx.G.ask(o, { type: 'choice', prompt: cx.self.name, options: labels, kind: 'fxchoice', best: labels[s.indexOf(Math.max(...s))] }), i = Math.max(0, labels.indexOf(k)); await cx.G.msg(`${cx.G.P(o).name} chooses: ${labels[i]}`); await FX.run(opts[i], cx); }, gv: (cx) => Math.min(...opts.map(x => FX.evalChain(x, cx))) };
});
def('ExchangeLife', '', (p, ab, node) => ({ run: async (cx) => { const G = cx.G, q = (cx.own || []).find(isP), me = G.P(cx.pid); if (!q || q === me) return; const a = me.life, b = q.life; if (b > a) { await G.gainLife(cx.pid, b - a); await G.loseLife(q.id, b - a); } else { await G.loseLife(cx.pid, a - b); await G.gainLife(q.id, a - b); } await G.msg('Life totals are exchanged.'); }, tv: (cx, o) => isP(o) && o.id !== cx.pid ? (o.life - cx.G.P(cx.pid).life) * 0.6 : 0 }));
def('ScriptJS', 'Do Worth When', (p) => { const f = X.js[p.Do] || uns('js ' + p.Do); return { time: p.When, run: f, tv: (cx, o) => +(p.Worth || 1) * (isP(o) || o ? side(cx, o) : 1), gv: () => +(p.Worth || 1) }; });

