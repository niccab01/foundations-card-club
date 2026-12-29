// ===================== Forge script translator, part 2: effects =====================
// One entry per Forge effect ("API"). `keys` are the parameters it understands (any other makes the card unsupported);
// make() returns run(cx) and, for the AI, tv(cx, object) = how good it is to apply the effect to that object,
// or gv(cx) = how good the whole effect is.
'use strict';
const FXV = (G, o) => (typeof value === 'function' ? value : require('./ai.js').value)(G, o);
const API = {};
FX.API = API;
const names = (l) => l.map(o => o.name).join(', ');
const onBF = (o) => o && o.zone === 'battlefield';
const side = (cx, o) => (isP(o) ? o.id : isS(o) ? o.controller : o.zone === 'battlefield' ? o.controller : o.owner) === cx.pid ? -1 : 1; // +1 for the opponent's things
const V = (cx, o) => FXV(cx.G, o);
const need = (G, c) => Math.max(0, G.toughness(c) - c.damage);
const COLOR_NAME_FX = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
FX.COLN = COLOR_NAME_FX;
// which objects an effect applies to: its own targets, else Defined, else the fallback
const DEFFIRST = new Set(['GainLife', 'LoseLife', 'Draw', 'Regenerate', 'PeekAndReveal', 'Mill']);
// the AI's guess for a number that is only known later ("the revealed card's mana value")
const later = (expr, ab) => { const m = /^([-+]?)(\w+)$/.exec(expr || ''); return m && ab.sv && /^Remembered\$/.test(ab.sv[m[2]] || '') ? (m[1] === '-' ? -2 : 2) : 0; };
// the same for damage that depends on what will be sacrificed as a cost: the AI gives up its cheapest creature
const costGuess = (p, ab, cx) => { if (!ab.sv || !/^Sacrificed\$CardPower/.test(ab.sv[p.NumDmg] || '')) return 0; const G = cx.G, c = /Sac<1\/CARDNAME/.test(p.Cost || '') ? cx.self : G.creatures(cx.pid).slice().sort((a, b) => FXV(G, a) - FXV(G, b))[0]; return c ? Math.max(0, G.power(c)) : 0; };
const objsOf = (p, ab, node, fallback) => {
  if (node.tgt && p.Defined && DEFFIRST.has(node.api)) { node.defFirst = true; return FX.defined(p.Defined, ab); } // "you gain 2 life for each creature target opponent controls"
  if (node.tgt) return (cx) => cx.own || [];
  if (p.Defined) return FX.defined(p.Defined, ab);
  return fallback ? FX.defined(fallback, ab) : () => [];
};
const cardsOnly = (l) => l.filter(o => o && !isP(o));
// "that player" when cards are named instead of players
const toPlayers = (cx, l) => l.map(o => isP(o) ? o : cx.G.P(isS(o) ? o.controller : FX.ctl(o))).filter((x, i, a) => a.indexOf(x) === i);
FX.toPlayers = toPlayers;
const pushRem = (cx, l) => { const r = FX.mem(cx.self).rem; for (const o of l) if (!r.includes(o)) r.push(o); };
const remember = (p, key, cx, l) => { if (p[key] === 'True') pushRem(cx, l); };
const yes = (cx, pid, prompt, kind = 'fxmay', card) => cx.G.ask(pid, { type: 'yesno', prompt, kind, card: card || cx.self });
const def = (nm, keys, make) => { for (const n of nm.split(' ')) API[n] = { keys: new Set(keys.split(' ')), make }; };

// ---- how long something lasts ----
const DURS = new Set([undefined, 'UntilHostLeavesPlayOrEOT', 'EndOfTurn', 'Permanent', 'AsLongAsInPlay', 'UntilUntaps', 'UntilHostLeavesPlay', 'AsLongAsControl', 'UntilTheEndOfYourNextUntap', 'UntilYourNextUpkeep', 'UntilYourNextTurn', 'UntilTheEndOfYourNextTurn', 'UntilEndOfCombat', 'ThisTurnAndNextTurn']);
const chkDur = (p) => { if (!DURS.has(p.Duration)) uns('duration ' + p.Duration); };
FX.dur = (p, cx) => {
  const d = p.Duration, h = cx.self.host || cx.self, v = h.ver, t = cx.G.turn, pid = cx.pid;
  if (!d || d === 'UntilHostLeavesPlayOrEOT' || d === 'EndOfTurn') return { eot: true };
  if (d === 'Permanent' || d === 'AsLongAsInPlay') return { perm: true };
  if (d === 'UntilUntaps') h.flags.holding = true;
  if (d === 'UntilUntaps') return { perm: true, until: () => h.zone === 'battlefield' && h.ver === v && h.tapped };
  if (d === 'ThisTurnAndNextTurn') return { perm: true, until: (G) => G.turn <= t || (G.turn === t + 1 && G.step !== 'cleanup') };
  if (d === 'UntilHostLeavesPlay' || d === 'AsLongAsControl') return { perm: true, until: () => h.zone === 'battlefield' && h.ver === v };
  if (d === 'UntilTheEndOfYourNextTurn') return { perm: true, until: (G) => !(G.turn > t && (G.active === pid ? G.step === 'cleanup' : G.turn > t + 1)) };
  if (d === 'UntilEndOfCombat') { const c = cx.G.combat; return { perm: true, until: (G) => !!G.combat && G.combat === c }; }
  return { perm: true, until: (G) => !(G.turn > t && G.active === pid && G.step !== 'untap') };
};
FX.addMod = (G, c, mod, dur) => {
  if (mod.rules || mod.repl) G.modRules = true;
  if (!onBF(c)) return;
  c.mods.push({ p: 0, t: 0, kw: [], ...mod, ...(dur.perm ? { perm: true, until: dur.until } : {}) });
  if (mod.kw && mod.kw.includes('flying')) delete c.flags.turn_noFly;
  G.onUpdate();
};

// ---- judging combat for the AI ----
const pumpWorth = (cx, c, p, t, kw) => {
  const G = cx.G, mine = side(cx, c) < 0;
  if (!G.isCreature(c)) return 0;
  if (t < 0 && need(G, c) + t <= 0) return (mine ? -1 : 1) * V(cx, c);
  if (p < 0 || t < 0) return (mine ? -1 : 1) * Math.min(3, -(p + t) * 0.5) * (G.combat && (G.isAttacking(c) || G.isBlocking(c)) ? 1 : 0.3);
  if (!mine) return -(p + t) * 0.5 - kw.length * 0.5;
  const e = G.combat && G.combat.attackers.find(x => x.c === c || x.blockers.includes(c));
  if (!e) return G.active === cx.pid && G.step === 'main1' && G.canAttack(c) && kw.some(k => ['flying', 'unblockable', 'trample', 'fear', 'shadow'].includes(k) && !G.hasKW(c, k)) ? 0.6 + G.power(c) * 0.3
    : kw.includes('haste') && c.sick && G.active === cx.pid && G.step === 'main1' ? 1 + G.power(c) * 0.4 : 0.05;
  const foes = e.c === c ? e.blockers : [e.c], inc = foes.reduce((n, f) => n + Math.max(0, G.power(f)), 0);
  if (!foes.length) return e.blocked ? 0.1 : (G.P(G.opp(cx.pid)).life <= G.power(c) + p ? 50 : p * 0.7);
  if (G.step !== 'blockers') return 0.05;
  const dies = inc >= need(G, c), lives = inc < need(G, c) + t || (kw.includes('first strike') && foes.every(f => G.power(c) + p >= need(G, f)));
  const kills = foes.filter(f => G.power(c) < need(G, f) && G.power(c) + p >= need(G, f));
  return (dies && lives ? V(cx, c) : 0) + kills.reduce((n, f) => n + V(cx, f), 0) + 0.05;
};
// how much a prevention / regeneration / toughness boost on this object saves right now
FX.saveWorth = (cx, o, n) => {
  const G = cx.G; if (side(cx, o) > 0) return -1;
  const top = G.stack[G.stack.length - 1];
  if (top && top.controller !== cx.pid && !isP(o) && (top.targets || []).some(t => t && t.o === o) && top.fxDmg) { const d = top.fxDmg(); if (d >= need(G, o) + (o.prevent || 0) && d < need(G, o) + (o.prevent || 0) + n) return V(cx, o); }
  if (!G.combat || G.step !== 'blockers') return 0;
  if (isP(o)) { const inc = G.active !== cx.pid ? G.combat.attackers.filter(e => !e.blocked).reduce((t, e) => t + Math.max(0, G.power(e.c)), 0) - (o.prevent || 0) : 0; return inc >= o.life && inc - n < o.life ? 60 : Math.max(0, Math.min(inc, n)) * 0.3; }
  const e = G.combat.attackers.find(x => x.c === o || x.blockers.includes(o)); if (!e) return 0;
  const inc = (e.c === o ? e.blockers : [e.c]).reduce((t, f) => t + Math.max(0, G.power(f)), 0), safe = need(G, o) + (o.prevent || 0);
  return inc >= safe && inc < safe + n ? V(cx, o) : 0;
};
FX.fogWorth = (cx) => { const G = cx.G; if (G.active === cx.pid || !G.combat || G.step !== 'blockers' || G.fogTurn === G.turn) return 0; const inc = G.combat.attackers.filter(e => !e.blocked).reduce((t, e) => t + Math.max(0, G.power(e.c)), 0); return inc >= Math.min(6, G.P(cx.pid).life) ? 20 : 0; };
FX.tapWorth = (cx, o) => {
  const G = cx.G; if (isP(o) || !onBF(o) || o.tapped) return 0; const s = side(cx, o);
  if (!G.isCreature(o)) return s * 0.3;
  const now = G.active === cx.pid ? ['main1', 'begincombat'].includes(G.step) && G.creatures(cx.pid).some(x => G.canAttack(x)) : ['upkeep', 'draw', 'main1', 'begincombat'].includes(G.step) && G.canAttack(o);
  return s * (now ? 1 + V(cx, o) * 0.25 : 0.05);
};
// damage a source is about to do to me or my creatures
FX.threat = (cx, o) => {
  const G = cx.G; if (o.controller === cx.pid) return 0; const it = G.stack.find(s => (s.card || s.source) === o);
  if (it && it.fxDmg) { const d = it.fxDmg(), t = (it.targets || []).map(x => x && x.o).filter(Boolean); if (t.some(x => isP(x) && x.id === cx.pid)) return d * 0.6 + (d >= G.P(cx.pid).life ? 50 : 0); const k = t.find(x => !isP(x) && x.controller === cx.pid && x.zone === 'battlefield' && G.isCreature(x) && d >= need(G, x)); if (k) return V(cx, k); }
  if (G.combat && G.step === 'blockers' && G.isAttacking(o)) { const e = G.combat.attackers.find(x => x.c === o), w = G.power(o), life = G.P(cx.pid).life; if (!e.blocked) return w >= life ? 50 : w >= 3 ? w * 0.7 : 0.5; const b = e.blockers.find(x => w >= need(G, x)); return b ? V(cx, b) : 0; }
  return 0;
};

// ---- life ----
def('GainLife', 'LifeAmount', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.LifeAmount, ab);
  return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { const k = n(cx); if (k > 0) { await cx.G.gainLife(q.id, k); await cx.G.msg(`${q.name} gains ${k} life.`); } } },
    tv: (cx, o) => -side(cx, o) * Math.min(8, Math.max(0, n(cx))) * (cx.G.P(cx.pid).life < 8 ? 0.8 : 0.35) };
});
def('LoseLife', 'LifeAmount RememberTargets ForgetOtherTargets', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.LifeAmount, ab);
  return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { const k = n(cx); if (k > 0) { await cx.G.loseLife(q.id, k); await cx.G.msg(`${q.name} loses ${k} life.`); } if (p.ForgetOtherTargets) FX.mem(cx.self).rem = []; if (p.RememberTargets) pushRem(cx, [q]); } },
    tv: (cx, o) => { const q = toPlayers(cx, [o])[0], k = n(cx); return side(cx, q) > 0 ? (q.life <= k ? 500 : k * 0.6) : (q.life <= k ? -500 : -k * 0.5); } };
});
def('SetLife', 'LifeAmount', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.LifeAmount, ab);
  return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { const d = n(cx) - q.life; if (d > 0) await cx.G.gainLife(q.id, d); else await cx.G.loseLife(q.id, -d); await cx.G.msg(`${q.name}'s life total becomes ${q.life}.`); } },
    tv: (cx, o) => { const q = toPlayers(cx, [o])[0]; return -side(cx, q) * (n(cx) - q.life) * 0.5; } };
});
def('LosesGame', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { q.lost = true; await cx.G.msg(`${q.name} loses the game.`); } }, tv: (cx, o) => side(cx, o) * 500 }; });
def('WinsGame', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { cx.G.P(cx.G.opp(q.id)).lost = true; await cx.G.msg(`${q.name} wins the game!`); } }, gv: () => 500 }; });

// ---- damage ----
const dmgSrc = (p, ab) => { const d = p.DamageSource ? FX.defined(p.DamageSource, ab) : null; return (cx) => { const s = (d ? d(cx)[0] : null) || cx.self.host || cx.self; return isS(s) ? s.card || s.source : s; }; };
const dmgTV = (cx, o, k) => {
  const G = cx.G, s = side(cx, o); if (k <= 0) return 0;
  if (isP(o)) return s > 0 ? (o.life <= k ? 500 : k * (o.life <= 10 ? 0.75 : 0.45)) : (o.life <= k ? -500 : -k * 0.7);
  if (!onBF(o)) return 0; if (!G.isCreature(o)) return s * Math.min(k, 3);
  return s * (k >= need(G, o) ? V(cx, o) + 0.5 : 0.25);
};
def('DamageResolve', '', () => ({ quiet: true, run: async () => {}, gv: () => 0 }));
def('DealDamage', 'DamageMap CombatDamage ReplaceDyingDefined ReplaceDyingCondition NumDmg DamageSource DividedAsYouChoose RememberDamaged NoPrevention', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'Targeted'), n = FX.count(p.NumDmg, ab), src = dmgSrc(p, ab), div = p.DividedAsYouChoose, rd = p.ReplaceDyingDefined ? FX.valid(p.ReplaceDyingDefined.replace(/^ThisTargetedCard/, 'Card'), ab) : null; if (rd && !/^ThisTargetedCard/.test(p.ReplaceDyingDefined) || (p.ReplaceDyingCondition && p.ReplaceDyingCondition !== 'Kicked')) uns('replace dying');
  return { time: 'removal', dmg: n, run: async (cx) => {
    const G = cx.G, s = src(cx), l = who(cx).filter(o => isP(o) || onBF(o)), k = n(cx); if (!l.length || k <= 0) return;
    let out = l.map(o => [o, k]);
    if (div) { let left = k; out = []; for (let i = 0; i < l.length; i++) { let q = left; if (i < l.length - 1) { q = await G.ask(cx.pid, { type: 'number', prompt: `Damage to ${l[i].name} (${left} left)`, min: 1, max: Math.max(1, left - (l.length - 1 - i)), card: s, kind: 'divide', target: l[i] }); q = Math.max(1, Math.min(left, q | 0)); } out.push([l[i], q]); left -= q; } }
    if (rd && (!p.ReplaceDyingCondition || FX.kicked(cx))) for (const o of l) if (!isP(o) && rd(G, o, cx)) o.flags.exileIfDies = true;
    const hit = []; for (const [o, q] of out) { const dealt = await G.damage(s, o, q, { unpreventable: p.NoPrevention === 'True' }); hit.push(`${dealt} to ${o.name}`); if (dealt && p.RememberDamaged === 'True') pushRem(cx, [o]); }
    await G.msg(`${s.name} deals ${hit.join(' and ')}.`);
  }, tv: (cx, o) => dmgTV(cx, o, !n(cx) && later(p.NumDmg, ab) ? 3 : !n(cx) && costGuess(p, ab, cx) ? costGuess(p, ab, cx) : div && cx.mates ? Math.max(0, n(cx) - cx.mates.reduce((t, m) => t + (isP(m) ? 99 : need(cx.G, m)), 0)) : div ? Math.max(1, Math.floor(n(cx) / Math.max(1, (cx.own || [1]).length))) : n(cx)) };
});
def('DamageAll', 'NumDmg ValidCards ValidPlayers ValidDescription DamageSource RememberDamaged NoPrevention', (p, ab, node) => {
  const n = FX.count(p.NumDmg, ab), vc = p.ValidCards ? FX.valid(p.ValidCards, ab) : null, vp = p.ValidPlayers ? FX.defined(p.ValidPlayers, ab) : null, src = dmgSrc(p, ab);
  const list = (cx) => (vc ? cx.G.battlefield.filter(c => vc(cx.G, c, cx) && (!node.tgt || !(cx.own || []).some(isP) || cx.own.some(q => q.id === c.controller))) : []).concat(vp ? vp(cx) : []);
  return { time: 'sweep', run: async (cx) => {
    const k = n(cx), l = list(cx), s = src(cx); if (k <= 0) return;
    await cx.G.msg(`${s.name} deals ${k} damage to ${p.ValidDescription ? p.ValidDescription.replace(/\.$/, '') : 'each of them'}.`);
    for (const o of l) { const d = await cx.G.damage(s, o, k, { unpreventable: p.NoPrevention === 'True' }); if (d && p.RememberDamaged === 'True') pushRem(cx, [o]); }
  }, gv: (cx) => list(cx).reduce((t, o) => t + dmgTV(cx, o, n(cx)), 0) };
});
def('Fight', '', (p, ab, node) => { const own = objsOf(p, ab, node), d = p.Defined && node.tgt ? FX.defined(p.Defined, ab) : null, who = (cx) => (d ? d(cx) : []).concat(own(cx)); return { run: async (cx) => { const l = cardsOnly(who(cx)).filter(onBF); if (l.length > 1) await cx.G.fight(l[0], l[1]); }, tv: (cx, o) => { const a = d ? cardsOnly(d(cx))[0] : cx.self.host || cx.self, G = cx.G; if (!a || isP(o) || !G.isCreature(o)) return 0; return side(cx, o) * (G.power(a) >= need(G, o) ? V(cx, o) : 0) + side(cx, a) * (G.power(o) >= need(G, a) ? V(cx, a) : 0); } }; });
def('PreventDamage', 'Amount DividedAsYouChoose PreventionSubAbility ShieldEffectTarget', (p, ab, node) => {
  const psub = p.PreventionSubAbility ? FX.chain(ab.sv[p.PreventionSubAbility], ab) : null, divp = p.DividedAsYouChoose;
  const shares = async (cx, l, k) => { if (!divp || l.length < 2) return l.map(() => k); const out = []; let left = k; for (let i = 0; i < l.length; i++) { let q = left; if (i < l.length - 1) { q = await cx.G.ask(cx.pid, { type: 'number', prompt: `Prevent how much for ${l[i].name}? (${left} left)`, min: 1, max: Math.max(1, left - (l.length - 1 - i)), card: cx.self, kind: 'fxshare', share: Math.ceil(k / l.length) }); q = Math.max(1, Math.min(left, q | 0)); } out.push(q); left -= q; } return out; };
  const who = objsOf(p, ab, node, 'Self'), n = FX.count(p.Amount, ab);
  return { time: 'save', run: async (cx) => { const l = who(cx).filter(o => isP(o) || onBF(o)), qs = await shares(cx, l, n(cx)); for (let i = 0; i < l.length; i++) { const o = l[i], q = qs[i]; o.prevent = (o.prevent || 0) + q; if (psub) (o.shields = o.shields || []).push({ left: q, run: (k) => FX.run(psub, { ...cx, prevented: k, shieldTarget: o }) }); await cx.G.msg(`The next ${q} damage to ${o.name} will be prevented.`); } }, tv: (cx, o) => FX.saveWorth(cx, o, n(cx)) };
});
def('Fog', '', () => ({ time: 'save', run: async (cx) => { cx.G.fogTurn = cx.G.turn; await cx.G.msg('All combat damage is prevented this turn.'); }, gv: (cx) => FX.fogWorth(cx) }));
def('Regenerate', 'RegenerationAbility', (p, ab, node) => {
  const ra = p.RegenerationAbility ? FX.chain(ab.sv[p.RegenerationAbility], ab) : null;
  const who = objsOf(p, ab, node, 'Self');
  return { time: 'save', run: async (cx) => { for (const c of cardsOnly(who(cx))) if (onBF(c)) { c.regen++; if (ra) (c.regenFx = c.regenFx || []).push(() => FX.run(ra, { ...cx })); await cx.G.msg(`${c.name} will regenerate.`); } }, tv: (cx, o) => o.regen > 0 ? 0 : FX.saveWorth(cx, o, 999) };
});

// ---- cards ----
def('Draw', 'NumCards Upto OptionalDecider RememberDrawn Reveal', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumCards || '1', ab);
  return { time: 'draw', run: async (cx) => {
    const G = cx.G;
    for (const q of toPlayers(cx, who(cx))) {
      let k = n(cx); if (k <= 0) continue;
      if (p.Upto) { k = await G.ask(q.id, { type: 'number', prompt: 'Draw how many cards?', min: 0, max: k, card: cx.self, kind: 'fxmax' }); k = Math.max(0, Math.min(n(cx), k | 0)); if (!k) continue; }
      if (p.OptionalDecider && !await yes(cx, q.id, `Draw ${k} card${k > 1 ? 's' : ''}?`, 'maydraw')) continue;
      const had = q.hand.slice(); await G.draw(q.id, k); const got = q.hand.filter(c => !had.includes(c));
      if (p.RememberDrawn) pushRem(cx, got); await G.msg(p.Reveal ? `${q.name} draws and reveals ${names(got)}.` : `${q.name} draws ${k === 1 ? 'a card' : k + ' cards'}.`);
    }
  }, tv: (cx, o) => { const q = toPlayers(cx, [o])[0], k = n(cx); return -side(cx, q) * (q.library.length <= k ? -100 : 2.6 * k); } };
});
def('Discard', 'AnyNumber NumCards Mode DiscardValid DiscardValidDesc Optional RememberDiscarded RememberDiscardingPlayers UnlessType DefinedCards', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumCards || '1', ab), v = p.DiscardValid ? FX.valid(p.DiscardValid, ab) : null, mode = p.Mode || 'TgtChoose', dc = p.DefinedCards ? FX.defined(p.DefinedCards, ab) : null, ut = p.UnlessType ? FX.valid(p.UnlessType, ab) : null;
  if (!['TgtChoose', 'Random', 'Hand', 'RevealYouChoose', 'LookYouChoose', 'RevealDiscardAll', 'NotRemembered', 'Defined'].includes(mode)) uns('discard ' + mode);
  return { time: 'discard', run: async (cx) => {
    const G = cx.G;
    for (const q of toPlayers(cx, who(cx))) {
      const ok = () => q.hand.filter(c => !v || v(G, c, cx)), gone = [], drop = async (c) => { gone.push(c); await G.discardCard(q.id, c); };
      if (p.AnyNumber) { if (mode !== 'TgtChoose') uns('discard any'); for (;;) { const l = ok(); if (!l.length) break; const c = await G.ask(q.id, { type: 'card', prompt: 'Discard a card? (B: done)', options: l, optional: true, kind: 'fxpick', fxScore: (o) => G.isCreature(o) ? 1.5 - FXV(G, o) : G.isLand(o) && G.lands(q.id).length > 5 ? 1 : -1 }); if (!c || !l.includes(c)) break; await drop(c); } remember(p, 'RememberDiscarded', cx, gone); continue; }
      if (p.Optional && !await yes(cx, q.id, 'Discard?')) continue;
      if (mode === 'Hand') { for (const c of ok()) await drop(c); }
      else if (mode === 'NotRemembered') { for (const c of q.hand.slice()) if (!FX.mem(cx.self).rem.includes(c)) await drop(c); }
      else if (mode === 'Defined') { for (const c of dc ? dc(cx) : []) if (c.zone === 'hand') await drop(c); }
      else if (mode === 'RevealDiscardAll') { await G.msg(`${q.name} reveals: ${names(q.hand) || 'an empty hand'}.`); for (const c of ok()) await drop(c); }
      else if (mode === 'Random') { for (let i = 0, k = n(cx); i < k; i++) { const l = ok(); if (l.length) await drop(l[Math.floor(G.rng() * l.length)]); } }
      else if (mode === 'TgtChoose') { const k = n(cx); for (let i = 0; i < k && ok().length; i++) { const l = ok(), c = await G.ask(q.id, { type: 'card', prompt: `Discard a card (${k - i} left)`, options: l, kind: 'fxDiscard' }), pick = l.includes(c) ? c : l[0]; await drop(pick); if (ut && ut(G, pick, cx)) break; } }
      else { if (mode === 'RevealYouChoose') await G.msg(`${q.name} reveals: ${names(q.hand) || 'an empty hand'}.`); for (let i = 0, k = n(cx); i < k; i++) { const l = ok(); if (!l.length) break; const c = await G.ask(cx.pid, { type: 'card', prompt: `Choose a card from ${q.name}'s hand`, options: l, kind: 'coercion' }); await drop(l.includes(c) ? c : l[0]); } }
      remember(p, 'RememberDiscarded', cx, gone); if (p.RememberDiscardingPlayers && gone.length) pushRem(cx, [q]);
    }
  }, tv: (cx, o) => { const q = toPlayers(cx, [o])[0], k = Math.min(q.hand.length, mode === 'Hand' ? 9 : n(cx)); return side(cx, q) * k * (mode.endsWith('YouChoose') ? 2.8 : 2.1); } };
});
def('Mill', 'NumCards RememberMilled Destination', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumCards || '1', ab), ex = p.Destination === 'Exile'; if (p.Destination && !ex) uns('mill to ' + p.Destination);
  return { time: 'draw', run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { let l; if (ex) { l = q.library.slice(0, n(cx)); for (const c of l) await cx.G.move(c, 'exile'); FX.mem(cx.self).exiled.push(...l); if (l.length) await cx.G.msg(`${q.name} exiles ${names(l)} from the top of the library.`); } else l = await cx.G.mill(q.id, n(cx)); remember(p, 'RememberMilled', cx, l); } },
    tv: (cx, o) => { const q = toPlayers(cx, [o])[0], k = n(cx); return side(cx, q) * (q.library.length <= k ? 40 : k * 0.12); } };
});
def('Shuffle', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) await cx.G.shuffleLib(q.id); }, gv: () => 0 }; });
FX.scry = async (cx, q, n) => { const G = cx.G; for (const c of q.library.slice(0, n)) { if (await yes(cx, q.id, `Scry: put ${c.name} on the bottom?`, 'surveil', c)) { G.removeFromZone(c); q.library.push(c); } } await G.msg(`${q.name} scries ${n}.`); };
def('Scry', 'ScryNum', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = FX.count(p.ScryNum || '1', ab); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) await FX.scry(cx, q, n(cx)); }, gv: (cx) => 0.4 * n(cx) }; });
def('Surveil', 'Amount', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = FX.count(p.Amount || '1', ab); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) await cx.G.surveil(q.id, n(cx)); }, gv: () => 0.5 }; });
const orderTop = async (cx, cp, cards, owner, prompt) => { const out = [], left = cards.slice(); while (left.length) { const c = left.length === 1 ? left[0] : await cx.G.ask(cp, { type: 'card', prompt: `${prompt} ${out.length ? 'Next?' : 'Which goes on top?'}`, options: left.slice(), kind: 'arrange', owner }); const k = left.includes(c) ? c : left[0]; out.push(k); left.splice(left.indexOf(k), 1); } return out; };
def('RearrangeTopOfLibrary', 'NumCards MayShuffle', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumCards, ab);
  return { time: 'draw', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) { const top = q.library.splice(0, n(cx)); q.library.unshift(...await orderTop(cx, cx.pid, top, q.id, 'Rearrange.')); await G.msg(`${G.P(cx.pid).name} rearranges the top of ${q.id === cx.pid ? 'the' : q.name + "'s"} library.`); if (p.MayShuffle && await yes(cx, cx.pid, 'Shuffle that library instead?', 'fxno')) await G.shuffleLib(q.id); } }, tv: () => 0.9 };
});
def('RevealHand LookAt Reveal', 'Look NumCards Random RememberRevealed RevealValid RevealAllValid AnyNumber RememberRevealedPlayer RevealDefined Optional', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumCards || '1', ab), v = p.RevealValid || p.RevealAllValid ? FX.valid(p.RevealValid || p.RevealAllValid, ab) : null, rd = p.RevealDefined ? FX.defined(p.RevealDefined, ab) : null, one = node.api === 'Reveal';
  return { run: async (cx) => {
    const G = cx.G; if (rd || (node.api === 'LookAt')) { const l = cardsOnly((rd || who)(cx)); if (l.length) await G.msg(`Revealed: ${names(l)}.`); remember(p, 'RememberRevealed', cx, l); return; }
    for (const q of toPlayers(cx, who(cx))) {
      let l = q.hand.filter(c => !v || v(G, c, cx));
      if (one) { if (p.Random) { G.shuffle(l); l = l.slice(0, n(cx)); } else if (!p.RevealAllValid && !p.AnyNumber && l.length > n(cx)) l = await G.chooseN(q.id, l, n(cx), 'Reveal a card', 'revealCost'); }
      if (p.Optional && l.length && !await yes(cx, q.id, `Reveal ${names(l)}?`)) l = [];
      await G.msg(`${q.name} reveals: ${names(l) || 'nothing'}.`); remember(p, 'RememberRevealed', cx, l); if (p.RememberRevealedPlayer && l.length) pushRem(cx, [q]);
    }
  }, tv: (cx, o) => side(cx, o) * 0.6 };
});
def('PeekAndReveal', 'PeekAmount RevealValid RevealOptional RememberRevealed ImprintRevealed NoPeek NoReveal RememberPeeked', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), n = FX.count(p.PeekAmount || '1', ab), v = FX.valid(p.RevealValid || 'Card', ab);
  return { run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) {
    const l = q.library.slice(0, n(cx)); let r = p.NoReveal ? [] : l.filter(c => v(G, c, cx));
    if (r.length && p.RevealOptional && !await yes(cx, cx.pid, `Reveal ${names(r)}?`, 'fxmay', r[0])) r = [];
    if (r.length) await G.msg(`${q.name} reveals ${names(r)}.`); else if (cx.pid === 0 && l.length && !p.NoPeek) await G.msg(`You see ${names(l)}.`);
    remember(p, 'RememberRevealed', cx, r); if (p.RememberPeeked) pushRem(cx, l); if (p.ImprintRevealed) FX.mem(cx.self).imp.push(...r);
  } }, gv: () => 0.3 };
});
def('NameCard', 'ValidDescription ValidCards ValidDesc SelectPrompt', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), v = p.ValidCards ? FX.valid(p.ValidCards, ab) : null;
  return { run: async (cx) => {
    const G = cx.G, q = toPlayers(cx, who(cx))[0]; if (!q) return; const set = new Map();
    for (const x of G.players) for (const c of [...x.library, ...x.hand, ...x.graveyard, ...x.exile]) if (!v || v(G, c, cx)) set.set(c.name, c);
    for (const c of G.battlefield) if (!c.isToken && (!v || v(G, c, cx))) set.set(c.name, c);
    const opts = [...set.keys()].sort(); if (!opts.length) return;
    const cnt = {}; for (const c of [...G.P(G.opp(q.id)).library, ...G.perms(G.opp(q.id))]) if (set.has(c.name) && !c.def.super.includes('Basic')) cnt[c.name] = (cnt[c.name] || 0) + 1;
    const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || opts[0], k = await G.ask(q.id, { type: 'choice', prompt: 'Name a card', options: opts, kind: 'fxchoice', best });
    FX.mem(cx.self).name = opts.includes(k) ? k : best; await G.msg(`${q.name} names ${FX.mem(cx.self).name}.`);
  }, gv: () => 0.5 };
});
const putLib = (G, c, pos) => { G.removeFromZone(c); c.zone = 'library'; const L = G.P(c.owner).library; if (pos === '0') L.unshift(c); else L.push(c); };
def('Dig', 'DigNum ChangeNum ChangeValid ChangeValidDesc DestinationZone DestinationZone2 LibraryPosition LibraryPosition2 Optional Reveal RestRandomOrder NoMove DefinedPlayer RememberChanged SkipReorder ForceRevealToController ForceReveal NoReveal PrimaryPrompt AnyNumber Tapped ImprintRest RememberRevealed GainControl NoLooking PromptToSkipOptionalAbility OptionalAbilityPrompt Chooser Imprint', (p, ab, node) => {
  const who = p.DefinedPlayer && !node.tgt ? FX.defined(p.DefinedPlayer, ab) : objsOf(p, ab, node, 'You'), n = FX.count(p.DigNum, ab), all = p.ChangeNum === 'All', any = p.ChangeNum === 'Any' || !!p.AnyNumber, k = all || any ? null : FX.count(p.ChangeNum || '1', ab), v = p.ChangeValid ? FX.valid(p.ChangeValid, ab) : null;
  const d1 = p.DestinationZone || 'Hand', d2 = p.DestinationZone2 || 'Library', p1 = p.LibraryPosition || '-1', p2 = p.LibraryPosition2 || '-1', chooser = p.Chooser ? FX.defined(p.Chooser, ab) : null, opt = !!p.Optional || any;
  const put = async (cx, c, d, pos) => { if (d === 'Library') putLib(cx.G, c, pos); else if (d === 'Battlefield') await cx.G.move(c, 'battlefield', { controller: p.GainControl ? cx.pid : c.owner, tapped: !!p.Tapped }); else await cx.G.move(c, d.toLowerCase()); };
  return { time: 'draw', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) {
    const top = q.library.slice(0, n(cx)); if (!top.length) continue; const cp = chooser ? (toPlayers(cx, chooser(cx))[0] || G.P(cx.pid)).id : cx.pid, m = FX.mem(cx.self);
    if (p.Reveal) await G.msg(`Revealed: ${names(top)}.`); else if (cp === 0 && (p.NoMove || all)) await G.msg(`You look at ${names(top)}.`);
    if (p.RememberRevealed) pushRem(cx, top); if (p.NoMove) continue;
    const ok = top.filter(c => !v || v(G, c, cx)); let pick = [];
    if (all) pick = p.Optional && ok.length && !await yes(cx, cp, `Move ${names(ok)}?`) ? [] : ok;
    else {
      const max = any ? ok.length : Math.min(ok.length, k(cx)), left = ok.slice(), bad = d1 === 'Graveyard' || d1 === 'Exile' || (d1 === 'Library' && p1 === '-1');
      for (let i = 0; i < max && left.length; i++) {
        const c = await G.ask(cp, { type: 'card', prompt: `${d1 === 'Hand' ? 'Put a card into hand' : d1 === 'Library' ? (p1 === '0' ? 'Put a card on top' : 'Put a card on the bottom') : d1 === 'Battlefield' ? 'Put onto the battlefield' : 'Put into the ' + d1.toLowerCase()} (${max - i} left)`, options: left.slice(), optional: opt, kind: bad ? 'fxDiscard' : 'impulse', owner: q.id });
        const z = left.includes(c) ? c : opt ? null : left[0]; if (!z) break; pick.push(z); left.splice(left.indexOf(z), 1);
      }
    }
    const rest = top.filter(c => !pick.includes(c)); if (p.ImprintRest) m.imp.push(...rest);
    for (const c of pick) await put(cx, c, d1, p1); if (p.Imprint) m.imp.push(...pick); if (d1 === 'Exile') m.exiled.push(...pick); remember(p, 'RememberChanged', cx, pick);
    if (pick.length) await G.msg(`${G.P(cp).name} puts ${d1 === 'Hand' && !p.Reveal && !v && cp !== 0 ? pick.length + ' card(s)' : d1 === 'Library' && cp !== 0 ? pick.length + ' card(s)' : names(pick)} ${d1 === 'Hand' ? 'into hand' : d1 === 'Library' ? 'on the ' + (p1 === '0' ? 'top' : 'bottom') + ' of the library' : d1 === 'Battlefield' ? 'onto the battlefield' : 'into ' + d1.toLowerCase()}.`);
    if (d2 === 'Library' && p2 === '0' && rest.length > 1 && !p.SkipReorder) { for (const c of (await orderTop(cx, cp, rest, q.id, 'Put back on top.')).reverse()) putLib(G, c, '0'); }
    else { if (d2 === 'Library' && p2 !== '0') G.shuffle(rest); for (const c of rest) await put(cx, c, d2, p2); if (rest.length && d2 !== 'Library') await G.msg(`${names(rest)}: ${d2.toLowerCase()}.`); }
  } }, tv: (cx, o) => d1 === 'Hand' || d1 === 'Battlefield' ? 2.6 : d1 === 'Graveyard' && node.api === 'Dig' && isP(o) ? side(cx, o) * 0.8 : 0.8 };
});
def('DigUntil', 'Optional Valid ValidDescription FoundDestination RevealedDestination Amount FoundLibraryPosition RevealedLibraryPosition Shuffle RememberFound RememberRevealed NoMoveFound NoMoveRevealed RevealRandomOrder GainControl ImprintFound DefinedPlayer', (p, ab, node) => {
  const who = p.DefinedPlayer && !node.tgt ? FX.defined(p.DefinedPlayer, ab) : objsOf(p, ab, node, 'You'), v = FX.valid(p.Valid, ab), n = FX.count(p.Amount || '1', ab);
  const go = async (cx, c, d, pos) => { if (d === 'Library') putLib(cx.G, c, pos); else if (d === 'Battlefield') await cx.G.move(c, 'battlefield', { controller: p.GainControl ? cx.pid : c.owner }); else await cx.G.move(c, d.toLowerCase()); };
  return { time: 'draw', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) {
    if (p.Optional && !await yes(cx, cx.pid, `${cx.self.name}: use its effect?`)) continue;
    const found = [], seen = []; for (const c of q.library.slice()) { if (v(G, c, cx)) { found.push(c); if (found.length >= n(cx)) break; } else seen.push(c); }
    await G.msg(`${q.name} reveals ${seen.length > 6 ? seen.length + ' cards, then ' + (names(found) || 'nothing') : names(seen.concat(found)) || 'nothing'}.`);
    if (p.RememberFound) pushRem(cx, found); if (p.ImprintFound) FX.mem(cx.self).imp.push(...found); if (p.RememberRevealed) pushRem(cx, seen);
    if (!p.NoMoveFound) { if (!p.FoundDestination && p.RevealedDestination) seen.push(...found); else for (const c of found) await go(cx, c, p.FoundDestination || 'Hand', p.FoundLibraryPosition || '0'); } // "put the revealed cards on the bottom" includes the one that was found
    if (!p.NoMoveRevealed) { if (p.RevealRandomOrder || (p.RevealedDestination || 'Library') === 'Library') G.shuffle(seen); for (const c of seen) await go(cx, c, p.RevealedDestination || 'Library', p.RevealedLibraryPosition || '-1'); }
    if (p.Shuffle === 'True') await G.shuffleLib(q.id);
  } }, tv: () => 3 };
});

// ---- moving cards between zones ----
const EOTS = new Set([undefined, 'Exile', 'Destroy', 'Sacrifice', 'SacrificeCtrl', 'Hand']);
const atEOT = (p, cx, l) => {
  const k = p.AtEOT; if (!k || !l.length) return; const ver = new Map(l.map(c => [c, c.ver]));
  cx.G.delayed.push({ when: 'end', text: `${names(l)}: ${k === 'Hand' ? 'return to hand' : k.replace('Ctrl', '').toLowerCase()}.`, source: cx.self.host || cx.self, controller: cx.pid, fn: async (G) => {
    for (const c of l) { if (!onBF(c) || c.ver !== ver.get(c)) continue; if (k === 'Exile') await G.exile(c); else if (k === 'Destroy') await G.destroy(c); else if (k === 'Hand') await G.bounce(c); else await G.sacrifice(c); await G.msg(`${c.name} ${k === 'Hand' ? 'returns to hand' : k === 'Exile' ? 'is exiled' : 'goes to the graveyard'}.`); } } });
};
FX.moveTo = async (cx, c, dest, p = {}, opts = {}) => {
  const G = cx.G;
  if (isS(c)) { const i = G.stack.indexOf(c); if (i < 0) return false; G.stack.splice(i, 1); if (c.kind !== 'spell' || c.copy) return true; c = c.card; c.zone = null; }
  const from = c.zone; if (from === 'phased') return false;
  if (dest === 'battlefield') {
    const ctl = opts.controller !== undefined ? opts.controller : c.owner;
    if (c.isToken && from !== 'battlefield') return false;
    if (G.hasSub(c, 'Aura')) {
      const slot = c.im.auraTarget || { kind: 'creature' }; let host = opts.host;
      if (!host) { const l = G.battlefield.filter(o => o !== c && (slot.kind !== 'creature' || G.isCreature(o)) && (!slot.filter || slot.filter(G, o, ctl, [], { self: c })) && !G.proFrom(o, c)); if (!l.length) return false; const bad = c.im.ai && c.im.ai.fxBad; host = await G.ask(ctl, { type: 'card', prompt: `Attach ${c.name} to what?`, options: l, kind: 'fxpick', fxScore: (o) => (o.controller === ctl ? (bad ? -1 : 1) : (bad ? 1 : -1)) * FXV(G, o) }); if (!l.includes(host)) host = l[0]; }
      const ev = G.rawMove(c, 'battlefield', { controller: ctl }); c.attachedTo = host; if (p.Tapped) c.tapped = true; await G.afterMoves([ev]); return true;
    }
    await G.move(c, 'battlefield', { controller: ctl, tapped: p.Tapped === 'True' }); if (opts.host) c.attachedTo = opts.host;
    if (p.WithCountersType) await FX.putCtr(G, c, FX.ctrKey(p.WithCountersType), opts.nctr || 1);
    return c.zone === 'battlefield';
  }
  if (dest === 'library') {
    const pos = p.LibraryPosition !== undefined ? +p.LibraryPosition : 0;
    if (opts.shuffle) await G.move(c, 'library', { shuffleIn: true }); else if (pos === -1) await G.move(c, 'library', { bottom: true });
    else { await G.move(c, 'library'); if (pos > 0 && c.zone === 'library' && !c.isToken) { const L = G.P(c.owner).library; L.splice(L.indexOf(c), 1); L.splice(Math.min(pos, L.length), 0, c); } }
    return true;
  }
  if (dest === 'graveyard' && from === 'battlefield') { await G.putIntoGraveyard([c], { reason: 'DIES' }); return true; }
  await G.move(c, dest); if (dest === 'exile' && !FX.mem(cx.self).exiled.includes(c)) FX.mem(cx.self).exiled.push(c);
  return true;
};
const WHERE = { hand: "goes to its owner's hand", battlefield: 'enters the battlefield', exile: 'is exiled', graveyard: 'goes to the graveyard', library: "goes into its owner's library" };
const WHERES = { hand: "go to their owner's hand", battlefield: 'enter the battlefield', exile: 'are exiled', graveyard: 'go to the graveyard', library: "go into their owner's library" };
const PLAYERISH = /^(You|Player|Opponent|ChosenPlayer|TriggeredPlayer|TriggeredActivator|TriggeredDefendingPlayer|ReplacedPlayer|TargetedPlayer|\w+(Controller|Owner|Opponent))$|^(Player|Opponent|You)\./;
const ZONES = ['hand', 'battlefield', 'exile', 'graveyard', 'library'];
// how good it is (for me) that object o goes to `dest`
const moveTV = (cx, o, dest, steal) => {
  if (isS(o)) return side(cx, o) * V(cx, o) * 0.8; const s = side(cx, o), G = cx.G, v = o.zone === 'battlefield' ? (G.isLand(o) && !G.isCreature(o) ? 2 : V(cx, o)) : G.isCreature(o) ? FXV(G, o) : 2.2;
  if (o.zone === 'graveyard') return dest === 'library' ? (G.isLand(o) ? 0 : -s * 0.3) : dest === 'exile' ? s * (0.8 + v * 0.1) : dest === 'battlefield' ? (s < 0 || steal ? v : -v) : -s * Math.min(4, 1.5 + v * 0.2);
  if (o.zone === 'battlefield') { if (dest === 'battlefield') return 0.2; if (dest === 'hand') return s > 0 ? (o.isToken ? v : v * 0.5) : (o.attachedTo ? 0 : -v * 0.45); return s * v; }
  return 1;
};
def('ChangeZone', 'Reorder ForgetOtherRemembered ThisDefinedAndTgts StaticEffect ShuffleChangedPile AlreadyRevealed Origin Destination ChangeType ChangeNum ChangeTypeDesc Chooser DefinedPlayer Mandatory Optional Shuffle ShuffleNonMandatory LibraryPosition Tapped GainControl AttachedTo RememberChanged ForgetChanged RememberTargets Imprint Reveal NoReveal MustPick SelectPrompt AtEOT WithCountersType WithCountersAmount RememberLKI NoShuffle AtRandom NoLooking Duration SkipCancelPrompt ExileFaceDown ImprintLast ForgetOtherTargets Unimprint', (p, ab, node) => {
  const dest = (p.Destination || '').toLowerCase(), origin = (p.Origin || 'Battlefield').split(',').map(s => s.trim().toLowerCase()).filter(z => z !== 'sideboard');
  if (!ZONES.includes(dest) || !origin.length) uns('zone ' + p.Origin + '>' + p.Destination); if (!EOTS.has(p.AtEOT)) uns('at eot ' + p.AtEOT);
  if (p.Duration && !['UntilHostLeavesPlay', 'Permanent'].includes(p.Duration)) uns('changezone duration');
  if (origin[0] === 'command') return { quiet: true, run: async (cx) => { cx.G.emblems = cx.G.emblems.filter(e => e !== cx.self); }, gv: () => 0 };
  const cty = p.WithCountersAmount ? FX.count(p.WithCountersAmount, ab) : null, att = p.AttachedTo ? FX.defined(p.AttachedTo, ab) : null, gc = p.GainControl && !['True', 'You'].includes(p.GainControl) ? FX.defined(p.GainControl, ab) : null;
  let sfx = null; if (p.StaticEffect) { const q = FX.parse(ab.sv[p.StaticEffect] || uns('svar')); for (const k in q) if (!['Mode', 'Affected', 'AddType', 'SetColor', 'Description'].includes(k)) uns('static effect ' + k); const col = q.SetColor ? [FXCOL[q.SetColor.toLowerCase()] || uns('color')] : null; if (!FX.subs.has(q.AddType)) uns('type ' + q.AddType); sfx = (cx, c) => FX.addMod(cx.G, c, { addSub: [q.AddType], ...(col ? { colors: col } : {}) }, { perm: true }); }
  const also = p.ThisDefinedAndTgts ? FX.defined(p.ThisDefinedAndTgts, ab) : null;
  const after = (cx, l) => {
    const m = FX.mem(cx.self); if (p.ForgetOtherRemembered) m.rem = []; if (p.ShuffleChangedPile) cx.G.shuffle(l); if (sfx) for (const c of l) sfx(cx, c); remember(p, 'RememberChanged', cx, l); if (p.RememberTargets || p.RememberLKI) pushRem(cx, l); if (p.ForgetChanged) m.rem = m.rem.filter(c => !l.includes(c)); if (p.Imprint || p.ImprintLast) m.imp.push(...l); if (p.Unimprint) m.imp = m.imp.filter(c => !l.includes(c)); atEOT(p, cx, l);
    if (p.Duration === 'UntilHostLeavesPlay' && l.length) { const h = cx.self.host || cx.self, back = origin[0], vs = new Map(l.map(c => [c, c.ver])); cx.G.watchers.push({ source: h, controller: cx.pid, fn: (G, ev) => { if (ev.type !== 'leaves' || ev.card !== h) return null; const l2 = l.filter(c => c.zone === dest && c.ver === vs.get(c)); return l2.length ? { text: `${names(l2)}: ${WHERE[back]}.`, immediate: true, resolve: async (G2) => { for (const c of l2) if (c.zone === dest) await FX.moveTo({ ...cx, G: G2 }, c, back); } } : null; } }); }
  };
  const cardTgt = node.tgt && !node.tgt.playerOnly, definedCards = p.Defined && !p.ChangeType && !PLAYERISH.test(p.Defined);
  if (!node.tgt ? (definedCards || (!p.ChangeType && p.Hidden !== 'True' && !p.DefinedPlayer && !origin.includes('library') && !origin.includes('hand'))) : cardTgt) { // named or targeted cards
    const who = node.tgt || !p.Defined ? objsOf(p, ab, node, 'Self') : FX.defined(p.Defined, ab);
    return { time: dest === 'battlefield' ? 'main' : dest === 'hand' && (node.tgt || p.Defined) && !origin.includes('battlefield') && !origin.includes('stack') ? 'draw' : 'removal', bounce: dest === 'hand', run: async (cx) => {
      const G = cx.G, done = [];
      for (const c of (also ? who(cx).concat(also(cx)) : who(cx)).filter(o => !isP(o))) {
        if (c === cx.replaced && dest === 'battlefield') continue; const z = isS(c) ? 'stack' : c.zone || 'stack', real = isS(c) ? c.card || c.source : c; if (!origin.includes('any') && !origin.includes('all') && !origin.includes(z)) continue; if (z === dest && dest !== 'library' && dest !== 'battlefield') continue;
        if (p.Optional && !await yes(cx, cx.pid, `${c.name}: ${dest === 'battlefield' ? 'put it onto the battlefield' : dest === 'hand' ? 'return it to hand' : 'move it to the ' + dest}?`, 'fxmay', real)) continue;
        const ctl = gc ? (toPlayers(cx, gc(cx))[0] || G.P(real.owner)).id : p.GainControl ? cx.pid : real.owner;
        if (await FX.moveTo(cx, c, dest, p, { controller: ctl, host: att ? att(cx)[0] : undefined, nctr: cty ? cty(cx) : 1, shuffle: p.Shuffle === 'True' && dest === 'library' })) { done.push(real); await G.msg(`${real.name} ${dest === 'library' ? (p.Shuffle === 'True' ? "is shuffled into its owner's library" : p.LibraryPosition === '-1' ? "goes to the bottom of its owner's library" : "goes on top of its owner's library") : WHERE[dest]}.`); }
      }
      if (p.Shuffle === 'True') for (const q of new Set(done.map(c => c.owner))) await G.shuffleLib(q); after(cx, done);
    }, tv: (cx, o) => isP(o) ? 0 : moveTV(cx, o, dest, !!p.GainControl) };
  }
  // a player picks cards from hidden zones, or from the battlefield / graveyard without targeting
  const who = node.tgt ? (cx) => cx.own || [] : FX.defined(p.DefinedPlayer || p.Defined || 'You', ab), each = /^EACH /.test(p.ChangeType || '') ? p.ChangeType.slice(5).split(' & ').map(x => FX.valid(x.trim(), ab)) : null, v = each ? (G, o, cx) => each.some(f => f(G, o, cx)) : FX.valid(p.ChangeType || 'Card', ab), all = p.ChangeNum === 'All', anyN = p.ChangeNum === 'Any', n = all || anyN ? null : FX.count(p.ChangeNum || '1', ab), chooser = p.Chooser ? FX.defined(p.Chooser, ab) : null, lib = origin.includes('library'), open_ = !node.tgt && !p.DefinedPlayer && !p.Defined && !origin.some(z => ['library', 'hand', 'any', 'all'].includes(z)), scoped = /Ctrl|ControlledBy/.test(p.ChangeType || '');
  const desc = p.ChangeTypeDesc || (p.ChangeType || 'card').split(',').map(s => s.split('.')[0].toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(' or ');
  const verb = { hand: 'Take', battlefield: 'Put onto the battlefield', exile: 'Exile', library: 'Put on the library', graveyard: 'Put into the graveyard' }[dest];
  return { time: dest === 'battlefield' ? 'main' : 'draw', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) {
    const cp = chooser ? (toPlayers(cx, chooser(cx))[0] || q).id : node.tgt ? cx.pid : q.id, pool = [];
    for (const z of origin) { const src = open_ ? (z === 'battlefield' ? G.battlefield : [].concat(...G.players.map(o => o[z]))) : z === 'battlefield' ? G.battlefield.filter(c => scoped || c.controller === q.id) : z === 'any' || z === 'all' ? [...q.hand, ...q.graveyard, ...q.library] : q[z]; for (const c of src || []) if (v(G, c, cx) && !pool.includes(c)) pool.push(c); }
    if (p.Optional && !await yes(cx, q.id, `${lib ? 'Search your library for' : 'Choose'} ${desc}?`)) continue;
    if (lib && cp === q.id) await G.whileSearching(q.id);
    let picks = []; const max = all || anyN ? pool.length : Math.min(pool.length, n(cx)), must = p.Mandatory === 'True' && !anyN && (!lib || !p.ChangeType || p.ChangeType === 'Card') || p.MustPick === 'True' || (p.Mandatory === 'True' && p.Chooser === 'Opponent') || (!lib && !p.Mandatory && !p.Optional && !anyN && p.Hidden === 'True' && origin[0] === 'battlefield');
    const score = (o) => { const mine = (o.zone === 'battlefield' ? o.controller : o.owner) === cp, inP = o.zone === 'battlefield'; const val = G.isLand(o) && !G.isCreature(o) ? (inP ? 2 : (G.lands(cp).length < 5 ? 4 : 1) + ((G.P(cp).deckColors || []).includes(typeof o.im.mana === 'string' ? o.im.mana : '') && !G.lands(cp).some(x => x.name === o.name) ? 1 : 0)) : FXV(G, o) - (dest === 'hand' && !inP && G.cmc(o) > G.lands(cp).length + 3 ? 3 : 0); if (dest === 'battlefield') return mine || p.GainControl ? val : -val; if (dest === 'hand') return inP ? (mine ? -val : val) : mine ? val : -val; if (dest === 'graveyard' && lib) return val; if (dest === 'library' && lib) return anyN && picks.length > 1 ? -1 : mine ? val : -val; if (dest === 'exile' && !inP) return mine ? -val : 0.5 + Math.max(0, val); return mine ? -val : val; };
    if (all) picks = pool.slice(); else if (p.AtRandom) { const l = pool.slice(); G.shuffle(l); picks = l.slice(0, max); }
    else { const left = pool.slice(); for (let i = 0; i < (each ? each.length : max) && left.length; i++) { const uniq = each ? left.filter((c, j) => each[i](G, c, cx) && left.findIndex(o => o.name === c.name) === j) : lib ? left.filter((c, j) => left.findIndex(o => o.name === c.name) === j) : left.slice(); if (!uniq.length) continue; const c = await G.ask(cp, { type: 'card', prompt: `${verb}: ${desc}${max > 1 ? ` (${max - i} left)` : ''}`, options: uniq, optional: !must, kind: 'fxpick', fxScore: score }); const z = left.includes(c) ? c : must ? left[0] : null; if (!z) { if (each) continue; break; } picks.push(z); left.splice(left.indexOf(z), 1); } }
    const show = p.Reveal === 'True' || dest === 'battlefield' || dest === 'graveyard' || origin.includes('battlefield') || origin.includes('graveyard') || (lib && p.ChangeType && p.ChangeType !== 'Card' && p.NoReveal !== 'True') || (cp === 0 && q.id === 0), done = [];
    if (lib && dest === 'library' && picks.length) { await G.shuffleLib(q.id); for (const c of picks) { G.removeFromZone(c); c.zone = 'library'; if (p.LibraryPosition === '-1') q.library.push(c); else q.library.splice(+(p.LibraryPosition || 0), 0, c); done.push(c); } }
    else for (const c of picks) { const ctl = gc ? (toPlayers(cx, gc(cx))[0] || q).id : p.GainControl ? cx.pid : c.owner; if (await FX.moveTo(cx, c, dest, p, { controller: ctl, host: att ? att(cx)[0] : undefined, nctr: cty ? cty(cx) : 1 })) done.push(c); }
    await G.msg(done.length ? `${show ? names(done) : `${G.P(cp).name}: ${done.length} card${done.length > 1 ? 's' : ''}`} ${done.length > 1 ? WHERES[dest] : WHERE[dest]}.` : `${G.P(cp).name} finds nothing.`);
    if (lib && dest !== 'library' && p.Shuffle !== 'False' && !p.NoShuffle) await G.shuffleLib(q.id); else if (dest === 'library' && !lib && p.Shuffle === 'True') await G.shuffleLib(q.id);
    after(cx, done);
  } }, tv: (cx, o) => {
    const q = toPlayers(cx, [o])[0], s = side(cx, q), k = all || anyN ? 3 : n(cx), G = cx.G;
    if (origin.includes('battlefield')) { const l = G.battlefield.filter(c => (scoped || c.controller === q.id) && v(G, c, cx)).map(c => moveTV(cx, c, dest)); l.sort((a, b) => (chooser || node.tgt ? cx.pid : q.id) === cx.pid ? b - a : a - b); return l.slice(0, k).reduce((a, b) => a + b, 0); }
    const z = lib ? q.library : origin.includes('hand') ? q.hand : q.graveyard, m = Math.min(k, z.filter(c => v(G, c, cx)).length);
    if (dest === 'hand') return -s * m * (origin.includes('hand') ? 0 : 2.6); if (dest === 'battlefield') return -s * m * 4; if (origin.includes('hand')) return s * m * 1.8; return dest === 'library' && lib ? -s * m * 1.3 : s * m * 0.7;
  } };
});
def('ChangeZoneAll', 'ForgetOtherRemembered ChangeType ChangeTypeDesc Origin Destination Shuffle GainControl Tapped RememberChanged LibraryPosition Random Imprint ForgetChanged RandomOrder AtEOT RememberLKI ValidDescription Hidden ExileFaceDown', (p, ab, node) => {
  const v = FX.valid(p.ChangeType || 'Card', ab), dest = p.Destination.toLowerCase(), origin = p.Origin.split(',').map(s => s.trim().toLowerCase()), who = node.tgt ? (cx) => cx.own || [] : p.Defined ? FX.defined(p.Defined, ab) : null;
  if (!ZONES.includes(dest) || !EOTS.has(p.AtEOT) || origin.some(z => !ZONES.includes(z))) uns('changezoneall zones ' + p.Origin + '>' + p.Destination);
  const list = (cx) => { const G = cx.G, ps = who ? toPlayers(cx, who(cx)) : null, out = []; for (const z of origin) out.push(...(z === 'battlefield' ? G.battlefield : [].concat(...G.players.map(q => q[z]))).filter(c => (!ps || ps.some(q => (z === 'battlefield' ? c.controller : c.owner) === q.id)) && v(G, c, cx))); return out; };
  return { time: 'sweep', run: async (cx) => {
    const G = cx.G, l = list(cx), done = [], m = FX.mem(cx.self); if (p.RandomOrder || p.Random) G.shuffle(l);
    if (dest === 'graveyard' && origin[0] === 'battlefield') { await G.putIntoGraveyard(l); done.push(...l); } else for (const c of l) if (await FX.moveTo(cx, c, dest, p, { controller: p.GainControl ? cx.pid : c.owner })) done.push(c);
    if (p.Shuffle === 'True') for (const q of who ? toPlayers(cx, who(cx)) : G.players) await G.shuffleLib(q.id);
    if (p.ForgetOtherRemembered) m.rem = []; remember(p, 'RememberChanged', cx, done); if (p.ForgetChanged) m.rem = m.rem.filter(c => !done.includes(c)); if (p.Imprint) m.imp.push(...done); atEOT(p, cx, done);
    await G.msg(!done.length ? 'Nothing moves.' : `${done.length > 5 ? done.length + ' cards' : names(done)} ${done.length > 1 ? WHERES[dest] : WHERE[dest]}.`);
  }, gv: (cx) => list(cx).reduce((t, c) => t + (c.zone === 'hand' ? side(cx, c) * (dest === 'battlefield' ? -3 : 2) : c.zone === 'library' ? 0 : moveTV(cx, c, dest, !!p.GainControl)), 0) };
});

// ---- destruction ----
def('Destroy', 'NoRegen RememberDestroyed RememberLKI AlwaysRemember RememberTargets Sacrifice', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'Self'), nr = p.NoRegen === 'True';
  return { time: 'removal', run: async (cx) => { const G = cx.G, gone = []; for (const c of cardsOnly(who(cx))) { if (!onBF(c)) continue; if (p.Sacrifice) await G.sacrifice(c); else await G.destroy(c, { noRegen: nr }); if (!onBF(c)) { gone.push(c); await G.msg(`${c.name} is destroyed.`); } else if (p.AlwaysRemember || p.RememberTargets) gone.push(c); } if (p.RememberDestroyed || p.RememberLKI || p.RememberTargets) pushRem(cx, gone); },
    tv: (cx, o) => { const G = cx.G; if (isP(o) || !onBF(o) || G.hasKW(o, 'indestructible')) return 0; return side(cx, o) * (G.isLand(o) && !G.isCreature(o) ? 2.2 : V(cx, o) + (o._linked ? 2 : 0) + (o.attachedTo && o.attachedTo.controller === cx.pid && o.controller !== cx.pid ? 2 : 0)) * (G.canRegen(o) && !nr ? 0.1 : 1); } };
});
def('DestroyAll', 'ValidCards NoRegen RememberDestroyed ValidDescription RememberAllObjects', (p, ab, node) => {
  const v = FX.valid(p.ValidCards, ab), ps = node.tgt ? (cx) => cx.own || [] : p.Defined ? FX.defined(p.Defined, ab) : null, list = (cx) => { const q = ps ? toPlayers(cx, ps(cx)).map(x => x.id) : null; return cx.G.battlefield.filter(c => (!q || q.includes(c.controller)) && v(cx.G, c, cx)); };
  return { time: 'sweep', run: async (cx) => { const G = cx.G, kill = []; for (const c of list(cx)) { if (G.hasKW(c, 'indestructible')) continue; if (p.NoRegen !== 'True' && G.canRegen(c)) { await G.regenerate(c); continue; } kill.push(c); } if (p.RememberDestroyed || p.RememberAllObjects) pushRem(cx, kill); await G.msg(kill.length ? `${kill.length > 5 ? kill.length + ' permanents' : names(kill)} ${kill.length > 1 ? 'are' : 'is'} destroyed.` : 'Nothing is destroyed.'); await G.putIntoGraveyard(kill, { reason: 'DESTROYED' }); },
    gv: (cx) => list(cx).reduce((t, c) => t + side(cx, c) * (cx.G.isLand(c) && !cx.G.isCreature(c) ? 2 : V(cx, c)), 0) };
});
def('Sacrifice', 'ChangeNum SacValid Amount Optional RememberSacrificed SacMessage Mandatory Random ImprintSacrificed StrictAmount', (p, ab, node) => {
  const self = !p.SacValid || p.SacValid === 'Self', who = objsOf(p, ab, node, 'You'), n = p.Amount === 'All' ? () => 99 : FX.count(p.Amount || p.ChangeNum || '1', ab), v = self ? null : FX.valid(p.SacValid, ab), what = self ? '' : p.SacMessage || p.SacValid.split('.')[0].toLowerCase(), byP = /ControlledBy|RememberedPlayer/.test(p.SacValid || '');
  const cards = self && p.Defined && !PLAYERISH.test(p.Defined) ? FX.defined(p.Defined, ab) : null;
  const kill = async (cx, l) => { if (!l.length) return; if (p.RememberSacrificed) pushRem(cx, l); if (p.ImprintSacrificed) FX.mem(cx.self).imp.push(...l); await cx.G.putIntoGraveyard(l, { reason: 'SACRIFICED' }); await cx.G.msg(`${names(l)} ${l.length > 1 ? 'are' : 'is'} sacrificed.`); };
  const list = (cx, q) => cx.G.perms(q.id).filter(c => v(cx.G, c, { ...cx, pid: byP ? cx.pid : q.id }));
  return { run: async (cx) => {
    const G = cx.G; if (self) { await kill(cx, (cards ? cardsOnly(cards(cx)) : [cx.self.host || cx.self]).filter(onBF)); return; }
    const all = [];
    for (const q of toPlayers(cx, who(cx))) {
      const l = list(cx, q), k = Math.min(l.length, n(cx)); if (!k) continue;
      if (p.Random) { G.shuffle(l); all.push(...l.slice(0, k)); continue; }
      if (p.Optional) { const c = await G.ask(q.id, { type: 'card', prompt: `Sacrifice ${what}? (B: no)`, options: l, optional: true, kind: 'optSac' }); if (c && l.includes(c)) all.push(c); continue; }
      all.push(...(l.length <= k ? l : await G.chooseN(q.id, l, k, `Sacrifice ${what}`, 'sacCost')));
    }
    await kill(cx, all);
  }, tv: (cx, o) => { const G = cx.G; if (self) { const c = cards ? o : cx.self.host || cx.self; return !isP(c) && onBF(c) ? side(cx, c) * V(cx, c) : 0; } const q = toPlayers(cx, [o])[0], l = list(cx, q).map(c => G.isLand(c) && !G.isCreature(c) ? 2.2 : V(cx, c)).sort((a, b) => a - b); return p.Optional ? 0 : side(cx, q) * l.slice(0, n(cx)).reduce((a, b) => a + b, 0); } };
});
def('SacrificeAll', 'ValidCards RememberSacrificed', (p, ab) => {
  const d = p.Defined ? FX.defined(p.Defined, ab) : null, v = p.ValidCards ? FX.valid(p.ValidCards, ab) : null, list = (cx) => d ? cardsOnly(d(cx)).filter(c => onBF(c) && (!v || v(cx.G, c, cx))) : cx.G.battlefield.filter(c => v(cx.G, c, cx)); if (!d && !v) uns('sacrifice all');
  return { run: async (cx) => { const l = list(cx).filter(c => c !== cx.replaced); if (p.RememberSacrificed) pushRem(cx, l); await cx.G.putIntoGraveyard(l, { reason: 'SACRIFICED' }); if (l.length) await cx.G.msg(`${names(l)} ${l.length > 1 ? 'are' : 'is'} sacrificed.`); }, gv: (cx) => list(cx).reduce((t, c) => t + side(cx, c) * V(cx, c), 0) };
});

// ---- pumping ----
const pumpKeys = 'NumAtt NumDef KW Duration RememberObjects ForgetObjects ImprintCards AtEOT NumAttAI NumDefAI PumpZone Optional RememberTargets ForgetImprinted RememberPumped';
const pumpInfo = (p, ab) => {
  chkDur(p); if (p.PumpZone && p.PumpZone !== 'Battlefield') uns('pump zone ' + p.PumpZone); if (!EOTS.has(p.AtEOT)) uns('at eot ' + p.AtEOT);
  const a = FX.count(p.NumAtt || '0', ab), d = FX.count(p.NumDef || '0', ab), kws = [], sp = [];
  for (const k of p.KW ? p.KW.split(' & ') : []) { if (/doesn't untap during your next untap step/.test(k)) sp.push('stay'); else if (/power and toughness are switched/.test(k)) sp.push('switch'); else kws.push(FX.kw(k)); }
  return { a, d, kws, sp, apply: (cx, c, dur) => {
    const x = a(cx), y = d(cx), k = FX.kws(kws, cx.self), l = []; if (x || y || k.length || sp.includes('switch')) FX.addMod(cx.G, c, { p: x, t: y, kw: k, ...(sp.includes('switch') ? { switchPT: true } : {}) }, dur); if (sp.includes('stay')) c.flags.noUntapNext = true;
    if (x || y) l.push(`gets ${x >= 0 ? '+' : ''}${x}/${y >= 0 ? '+' : ''}${y}`); if (k.length) l.push(`gains ${k.map(z => FX.kwName(z)).join(', ')}`); if (sp.includes('switch')) l.push('switches power and toughness'); if (sp.includes('stay')) l.push('will stay tapped'); return l.join(' and '); } };
};
FX.kwName = (z) => z === 'pro:artifact' ? 'protection from artifacts' : z === 'pro:creature' ? 'protection from creatures' : /^pro:/.test(z) ? 'protection from ' + COLOR_NAME_FX[z.slice(4)] : ({ cantblock: '"can\'t block"', cantattack: '"can\'t attack"', pacified: '"can\'t attack or block"', nodmgto: '"prevent all damage to it"', nodmgby: '"prevent all damage it deals"', nocombatdmg: '"prevent its combat damage"', nocombatby: '"prevent the combat damage it deals"' }[z] || z);
const listAll = (p, ab, node) => { const v = FX.valid(p.ValidCards, ab), ps = node.tgt ? (cx) => cx.own || [] : p.Defined ? FX.defined(p.Defined, ab) : null; return (cx) => { const q = ps ? toPlayers(cx, ps(cx)).map(x => x.id) : null; return cx.G.battlefield.filter(c => (!q || q.includes(c.controller)) && v(cx.G, c, cx)); }; };
def('Pump', pumpKeys + ' CanBlockAmount ActivationFirstCombat', (p, ab, node) => {
  const I = pumpInfo(p, ab), who = objsOf(p, ab, node, 'Self'), hasFx = !!(p.NumAtt || p.NumDef || p.KW), blk = p.CanBlockAmount ? +p.CanBlockAmount : 0, rem = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null, imp = p.ImprintCards ? FX.defined(p.ImprintCards, ab) : null, forget = p.ForgetObjects ? FX.defined(p.ForgetObjects, ab) : null, perm = p.Duration === 'Permanent';
  return { time: hasFx ? 'pump' : undefined, quiet: !hasFx, run: async (cx) => {
    const dur = FX.dur(p, cx), m = FX.mem(cx.self), l = cardsOnly(who(cx)).filter(onBF); if (forget) { const f = forget(cx); m.rem = m.rem.filter(o => !f.includes(o)); } if (rem) pushRem(cx, rem(cx)); if (imp) m.imp.push(...imp(cx)); if (p.ForgetImprinted) m.imp = [];
    if (blk) for (const c of l) { FX.addMod(cx.G, c, { blockN: blk }, dur); await cx.G.msg(`${c.name} can block ${blk} more creature${blk > 1 ? 's' : ''}.`); }
    if (hasFx) { if (p.Optional && !await yes(cx, cx.pid, `${cx.self.name}: use its effect?`)) return; for (const c of l) { const s = I.apply(cx, c, dur); if (s) await cx.G.msg(`${c.name} ${s}.`); } }
    if (p.RememberTargets || p.RememberPumped) pushRem(cx, l); atEOT(p, cx, l);
  }, tv: (cx, o) => {
    if (!hasFx) return 0.01 * side(cx, o); if (isP(o) || !onBF(o)) return 0; const k = FX.kws(I.kws, cx.self), G = cx.G;
    if (I.sp.includes('stay')) return side(cx, o) * (o.tapped ? V(cx, o) * 0.4 : 0.2);
    if (k.includes('cantblock')) return side(cx, o) * (G.active === cx.pid && ['main1', 'begincombat'].includes(G.step) && !o.tapped && G.creatures(cx.pid).some(x => G.canAttack(x)) ? 1.5 + V(cx, o) * 0.2 : 0.05);
    if (k.some(z => ['pacified', 'cantattack', 'nocombatdmg', 'nodmgby', 'nocombatby', 'defender'].includes(z))) return side(cx, o) * (G.combat && G.isAttacking(o) ? G.power(o) * 0.6 : 0.2);
    return pumpWorth(cx, o, I.a(cx) || later(p.NumAtt, ab), I.d(cx) || later(p.NumDef, ab), k) + (perm ? -side(cx, o) * (I.a(cx) + I.d(cx) + k.length) : 0);
  } };
});
def('PumpAll', pumpKeys + ' ValidCards ValidDescription', (p, ab, node) => {
  const I = pumpInfo(p, ab), list = listAll(p, ab, node); if (p.RememberObjects || p.ForgetObjects || p.ImprintCards) uns('pumpall variant');
  return { time: 'pump', run: async (cx) => { const dur = FX.dur(p, cx), l = list(cx); let s = ''; for (const c of l) s = I.apply(cx, c, dur) || s; if (l.length && s) await cx.G.msg(`${l.length > 4 ? l.length + ' creatures' : names(l)}: ${s}.`); atEOT(p, cx, l); },
    gv: (cx) => { const G = cx.G, k = FX.kws(I.kws, cx.self), l = list(cx), pre = G.active === cx.pid && G.step === 'main1' && !G.combat, mine = l.filter(c => c.controller === cx.pid && G.canAttack(c)); if (pre && I.a(cx) > 0 && I.d(cx) >= 0 && node.sorc) return mine.length >= 2 ? mine.length * I.a(cx) : 0; return l.reduce((t, c) => t + (k.includes('cantblock') ? side(cx, c) * (pre ? 1.2 : 0) : pumpWorth(cx, c, I.a(cx), I.d(cx), k)), 0); } };
});
def('Debuff', 'Keywords Duration', (p, ab, node) => {
  chkDur(p); const who = objsOf(p, ab, node, 'Self'), k = p.Keywords.split(' & ').map(FX.kw); if (k.some(x => typeof x !== 'string')) uns('debuff');
  return { run: async (cx) => { const dur = FX.dur(p, cx); for (const c of cardsOnly(who(cx))) if (onBF(c)) { FX.addMod(cx.G, c, { noKw: k }, dur); await cx.G.msg(`${c.name} loses ${k.join(', ')}.`); } }, tv: (cx, o) => side(cx, o) * (k.some(z => cx.G.hasKW(o, z)) ? 1 : 0) };
});
FX.askColor = async (cx, prompt, among, opp) => { const all = among || ['W', 'U', 'B', 'R', 'G']; const c = await cx.G.ask(cx.pid, { type: 'color', prompt, options: all, kind: opp ? 'runes' : 'fxcolor', card: cx.self }); return all.includes(c) ? c : all[0]; };
const gains = (p) => { const g = p.Gains, ch = p.Choices && p.Choices !== 'AnyColor' ? p.Choices.split(',').map(x => FXCOL[x.trim().toLowerCase()] || uns('protection choice ' + p.Choices)) : null; if (g === 'Choice') return async (cx) => ['pro:' + await FX.askColor(cx, 'Protection from which color?', ch, true)]; if (g === 'ChosenColor') return async (cx) => FX.mem(cx.self).color ? ['pro:' + FX.mem(cx.self).color] : []; const l = g.split(',').map(x => /^artifacts?$/i.test(x.trim()) ? 'pro:artifact' : FXCOL[x.trim()] ? 'pro:' + FXCOL[x.trim()] : uns('protection ' + g)); return async () => l; };
const proTV = (cx, o) => { const G = cx.G, top = G.stack[G.stack.length - 1]; if (side(cx, o) > 0) return -1; if (top && top.controller !== cx.pid && (top.targets || []).some(t => t && t.o === o)) return V(cx, o); return FX.saveWorth(cx, o, 999); };
def('Protection', 'Gains Choices Duration', (p, ab, node) => {
  chkDur(p); const who = objsOf(p, ab, node, 'Self'), g = gains(p);
  return { time: 'save', run: async (cx) => { const l = cardsOnly(who(cx)).filter(onBF); if (!l.length) return; const dur = FX.dur(p, cx), k = await g(cx); for (const c of l) { FX.addMod(cx.G, c, { kw: k }, dur); await cx.G.msg(`${c.name} gains ${k.map(FX.kwName).join(' and ')}.`); } }, tv: proTV };
});
def('ProtectionAll', 'Gains Choices Duration ValidCards ValidDescription', (p, ab, node) => { chkDur(p); const list = listAll(p, ab, node), g = gains(p); return { time: 'save', run: async (cx) => { const k = await g(cx), l = list(cx), dur = FX.dur(p, cx); for (const c of l) FX.addMod(cx.G, c, { kw: k }, dur); await cx.G.msg(`${k.map(FX.kwName).join(' and ')} for ${l.length} permanent${l.length === 1 ? '' : 's'}.`); }, gv: (cx) => list(cx).reduce((t, c) => t + Math.max(0, proTV(cx, c)), 0) }; });

// ---- tapping ----
FX.untap = (G, c) => { if (!c.tapped) return; c.tapped = false; G.emit({ type: 'untaps', card: c }); G.onUpdate(); };
def('Tap', 'RememberTapped ETB AlwaysRemember', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'); return { time: 'tap', run: async (cx) => { const l = cardsOnly(who(cx)).filter(onBF); for (const c of l) if (p.ETB) c.tapped = true; else if (cx.G.tap(c)) await cx.G.msg(`${c.name} becomes tapped.`); if (p.RememberTapped) pushRem(cx, l); }, tv: (cx, o) => FX.tapWorth(cx, o) }; });
def('Untap', 'UntapUpTo UntapExactly UntapType Amount RememberUntapped', (p, ab, node) => {
  const who = objsOf(p, ab, node, p.UntapType ? 'You' : 'Self'), ut = p.UntapType ? FX.valid(p.UntapType, ab) : null, n = p.Amount ? FX.count(p.Amount, ab) : () => 1;
  return { time: 'untap', run: async (cx) => {
    const G = cx.G; let l = [];
    if (ut) for (const q of toPlayers(cx, who(cx))) { const pool = G.battlefield.filter(c => c.tapped && ut(G, c, { ...cx, pid: q.id })), k = n(cx); for (let i = 0; i < k && pool.length; i++) { const c = await G.ask(q.id, { type: 'card', prompt: `Untap (${k - i} left)`, options: pool.slice(), optional: true, kind: 'fxpick', fxScore: (o) => o.controller === q.id ? FXV(G, o) + 1 : -1 }); if (!c || !pool.includes(c)) break; l.push(c); pool.splice(pool.indexOf(c), 1); } }
    else l = cardsOnly(who(cx)).filter(onBF);
    for (const c of l) if (c.tapped) { FX.untap(G, c); await G.msg(`${c.name} untaps.`); } if (p.RememberUntapped) pushRem(cx, l);
  }, tv: (cx, o) => ut ? 1 : isP(o) || !o.tapped ? 0 : -side(cx, o) * (cx.G.isCreature(o) ? 0.8 + V(cx, o) * 0.15 : 0.8) };
});
def('Phases', 'AllValid IsCurse', (p, ab, node) => { // phasing out until its controller's next untap step
  if (p.AllValid && /phasedOut/i.test(p.AllValid)) uns('phasing in');
  const who = p.AllValid ? listAll({ ...p, ValidCards: p.AllValid }, ab, node) : objsOf(p, ab, node, 'Self');
  return { time: 'instant', run: async (cx) => { const l = cardsOnly(who(cx)).filter(onBF); for (const c of l) if (onBF(c)) await cx.G.phaseOut(c, l.length > 4); if (l.length > 4) await cx.G.msg(`${l.length} permanents phase out.`); },
    tv: (cx, o) => side(cx, o) > 0 ? FX.tapWorth(cx, o) + 0.5 : -3, gv: () => p.AllValid ? 0 : -3 };
});
def('Poison', 'Num', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = +(p.Num || 1); if (!n) uns('poison count'); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { q.poison = (q.poison || 0) + n; await cx.G.msg(`${q.name} gets ${n === 1 ? 'a poison counter' : n + ' poison counters'} (${q.poison} of 10).`); } }, tv: (cx, o) => side(cx, o) * ((toPlayers(cx, [o])[0].poison || 0) + n >= 10 ? 500 : 3) }; });
def('TapAll', 'ValidCards RememberTapped', (p, ab, node) => { const list = listAll(p, ab, node); return { time: 'tap', run: async (cx) => { const l = list(cx).filter(c => cx.G.tap(c)); if (p.RememberTapped) pushRem(cx, l); await cx.G.msg(l.length ? `${l.length > 4 ? l.length + ' permanents' : names(l)} become${l.length === 1 ? 's' : ''} tapped.` : 'Nothing to tap.'); }, gv: (cx) => list(cx).reduce((t, c) => t + FX.tapWorth(cx, c), 0) }; });
def('UntapAll', 'ValidCards RememberUntapped', (p, ab, node) => { const list = listAll(p, ab, node); return { time: 'untap', run: async (cx) => { const l = list(cx).filter(c => c.tapped); for (const c of l) FX.untap(cx.G, c); if (p.RememberUntapped) pushRem(cx, l); await cx.G.msg(`${l.length} permanent${l.length === 1 ? ' untaps' : 's untap'}.`); }, gv: (cx) => list(cx).filter(c => c.tapped).reduce((t, c) => t - side(cx, c), 0) }; });
def('TapOrUntap', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'); return { time: 'tap', run: async (cx) => { for (const c of cardsOnly(who(cx)).filter(onBF)) { const k = await cx.G.ask(cx.pid, { type: 'choice', prompt: `${c.name}: tap or untap?`, options: ['TAP', 'UNTAP'], kind: 'fxchoice', best: c.controller === cx.pid ? 'UNTAP' : 'TAP' }); if (k === 'TAP') cx.G.tap(c); else FX.untap(cx.G, c); await cx.G.msg(`${c.name} is ${c.tapped ? 'tapped' : 'untapped'}.`); } }, tv: (cx, o) => isP(o) ? 0 : side(cx, o) > 0 ? FX.tapWorth(cx, o) : o.tapped ? 1 : 0 }; });

// ---- counters and tokens ----
FX.putCtr = async (G, c, key, n) => { if (key === 'p1') await G.addCounters(c, n); else { G.addCtr(c, key, n); G.emit({ type: 'ctradd', card: c, key, n }); } };
FX.ctrName = (k) => k === 'p1' ? '+1/+1' : k === 'm1' ? '-1/-1' : /^[pm]\d[pm]\d$/.test(k) ? `${k[0] === 'p' ? '+' : '-'}${k[1]}/${k[2] === 'p' ? '+' : '-'}${k[3]}` : k;
const ptCtr = (key) => /^[pm]1$|^[pm]\d[pm]\d$/.test(key);
const ctrTV = (cx, o, key, k) => { if (isP(o) || !onBF(o)) return 0.5; if (!ptCtr(key)) return 0.9 * (o.controller === cx.pid ? 1 : -0.2); const good = key[0] === 'p'; if (!good && key !== 'm1m0' && need(cx.G, o) <= k) return side(cx, o) * V(cx, o); return (good ? -1 : 1) * side(cx, o) * k * 2; };
def('PutCounter', 'RemovePhase CounterType CounterNum ETB Choices ChoiceTitle ChoiceOptional UpTo DividedAsYouChoose RememberCards RememberPut Optional', (p, ab, node) => {
  if (p.RemovePhase && !['Cleanup', 'End of Turn'].includes(p.RemovePhase)) uns('remove phase'); if (!p.CounterType || /,|EACHTYPE/.test(p.CounterType)) uns('counter type ' + p.CounterType); const key = FX.ctrKey(p.CounterType), n = FX.count(p.CounterNum || '1', ab), who = objsOf(p, ab, node, 'Self'), chv = p.Choices && !node.tgt ? FX.valid(p.Choices, ab) : null;
  return { time: 'main', run: async (cx) => {
    const G = cx.G; let l = cardsOnly(who(cx)).filter(c => onBF(c) || c.suspended), k = n(cx); if (k <= 0) return;
    if (chv) { const o = G.battlefield.filter(c => chv(G, c, cx)), c = o.length ? await G.ask(cx.pid, { type: 'card', prompt: 'Put the counter on what?', options: o, optional: !!p.ChoiceOptional, kind: 'fxpick', fxScore: (x) => ctrTV(cx, x, key, k) }) : null; l = c && o.includes(c) ? [c] : p.ChoiceOptional ? [] : o.slice(0, 1); }
    if (p.Optional && l.length && !await yes(cx, cx.pid, `Put a counter on ${names(l)}?`)) return;
    if (p.UpTo) { k = await G.ask(cx.pid, { type: 'number', prompt: 'How many counters?', min: 0, max: k, card: cx.self, kind: 'fxmax' }); k = Math.max(0, Math.min(n(cx), k | 0)); }
    let left = k; for (let i = 0; i < l.length; i++) { let q = k; if (p.DividedAsYouChoose) { q = left; if (i < l.length - 1) { q = await G.ask(cx.pid, { type: 'number', prompt: `Counters on ${l[i].name} (${left} left)`, min: 1, max: Math.max(1, left - (l.length - 1 - i)), card: cx.self, kind: 'fxshare', share: Math.ceil(k / l.length) }); q = Math.max(0, Math.min(left, q | 0)); } left -= q; } if (q > 0) { await FX.putCtr(G, l[i], key, q); if (p.RemovePhase) { const c = l[i], ver = c.ver; G.fxDelayed.push({ step: p.RemovePhase === 'Cleanup' ? 'cleanup' : 'end', ok: () => true, make: () => ({ source: cx.self, controller: cx.pid, text: `Remove the counters from ${c.name}.`, immediate: true, resolve: async (G2) => { if (onBF(c) && c.ver === ver) G2.removeCtr(c, key, q); } }) }); } await G.msg(`${l[i].name} gets ${q === 1 ? 'a' : q} ${FX.ctrName(key)} counter${q > 1 ? 's' : ''}.`); } }
    if (p.RememberCards || p.RememberPut) pushRem(cx, l);
  }, tv: (cx, o) => p.IsCurse && !ptCtr(key) && !isP(o) ? side(cx, o) * (0.9 + V(cx, o) * 0.05) : ctrTV(cx, o, key, Math.max(0, n(cx))) };
});
def('RemoveCounter', 'CounterType CounterNum UpTo RememberRemoved RememberAmount Optional', (p, ab, node) => {
  if (!p.CounterType || p.CounterType === 'Any') uns('remove any counter'); const key = FX.ctrKey(p.CounterType), all = p.CounterNum === 'All', n = all ? null : FX.count(p.CounterNum || '1', ab), who = objsOf(p, ab, node, 'Self');
  return { run: async (cx) => { const G = cx.G; for (const c of cardsOnly(who(cx)).filter(o => onBF(o) || o.suspended)) {
    const have = G.ctrOf(c, key); let k = all ? have : Math.min(have, n(cx)); if (k <= 0) continue; if (p.Optional && !await yes(cx, cx.pid, `Remove ${k} ${FX.ctrName(key)} counter(s) from ${c.name}?`, 'fxmay', c)) continue;
    if (p.UpTo) { k = Math.max(0, Math.min(k, await G.ask(cx.pid, { type: 'number', prompt: 'Remove how many counters?', min: 0, max: k, card: c, kind: 'fxmax' }) | 0)); if (!k) continue; }
    if (c.suspended && key === 'time') for (let i = 0; i < k; i++) await G.removeTimeCounter(c, true); else G.removeCtr(c, key, k); if (p.RememberRemoved || p.RememberAmount) FX.mem(cx.self).num = k; await G.msg(`${k === 1 ? 'A' : k} ${FX.ctrName(key)} counter${k > 1 ? 's' : ''} removed from ${c.name}.`);
  } }, tv: () => 0.2 };
});
def('PutCounterAll', 'CounterType CounterNum ValidCards RememberPut', (p, ab, node) => { const key = FX.ctrKey(p.CounterType), n = FX.count(p.CounterNum || '1', ab), list = listAll(p, ab, node); return { run: async (cx) => { const l = list(cx); for (const c of l) await FX.putCtr(cx.G, c, key, n(cx)); await cx.G.msg(`${n(cx)} ${FX.ctrName(key)} counter${n(cx) > 1 ? 's' : ''} on ${l.length > 4 ? l.length + ' permanents' : names(l) || 'nothing'}.`); }, gv: (cx) => list(cx).reduce((t, c) => t + ctrTV(cx, c, key, n(cx)), 0) }; });
def('RemoveCounterAll', 'CounterType CounterNum ValidCards AllCounters', (p, ab, node) => { if (p.AllCounters) uns('all counters'); const key = FX.ctrKey(p.CounterType), n = p.CounterNum === 'All' ? () => 99 : FX.count(p.CounterNum || '1', ab), list = listAll(p, ab, node); return { run: async (cx) => { for (const c of list(cx)) cx.G.removeCtr(c, key, n(cx)); }, gv: () => 0.2 }; });
FX.tokenSpec = (name) => { const T = FX.data && FX.data.tokens && FX.data.tokens[name]; if (!T) uns('token ' + name); const im = FX.compile(T); return { name: T.name, p: T.p, t: T.t, sub: T.sub, types: T.types, colors: T.colors || [], oracle: T.oracle, im }; };
def('Token', 'RememberSource TokenScript TokenAmount TokenOwner TokenPower TokenToughness TokenTapped RememberTokens ImprintTokens AtEOT TokenAttacking PumpKeywords RememberOriginalTokens', (p, ab) => {
  const specs = p.TokenScript.split(',').map(s => FX.tokenSpec(s.trim())), n = FX.count(p.TokenAmount || '1', ab), own = FX.defined(p.TokenOwner || 'You', ab), tp = p.TokenPower ? FX.count(p.TokenPower, ab) : null, tt = p.TokenToughness ? FX.count(p.TokenToughness, ab) : null, kw = p.PumpKeywords ? p.PumpKeywords.split(' & ').map(FX.kw) : null; if (!EOTS.has(p.AtEOT)) uns('at eot ' + p.AtEOT);
  return { time: 'token', run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, own(cx))) for (const s of specs) {
    const k = n(cx); if (k <= 0) continue; const l = await G.createTokens(q.id, { ...s, p: tp ? tp(cx) : s.p, t: tt ? tt(cx) : s.t }, k, { tapped: !!p.TokenTapped || !!p.TokenAttacking });
    if (p.RememberSource) for (const c of l) FX.mem(c).rem.push(cx.self.host || cx.self);
    if (kw) for (const c of l) c.flags.addKW = (c.flags.addKW || []).concat(FX.kws(kw, cx.self)); if (p.TokenAttacking && G.combat) for (const c of l) G.combat.attackers.push({ c, blockers: [], target: null });
    if (p.RememberTokens || p.RememberOriginalTokens) pushRem(cx, l); if (p.ImprintTokens) FX.mem(cx.self).imp.push(...l); atEOT(p, cx, l);
  } }, gv: (cx) => toPlayers(cx, own(cx)).reduce((t, q) => t - side(cx, q) * n(cx) * specs.reduce((u, s) => u + ((tp ? tp(cx) : +s.p || 0) * 1.3 + (tt ? tt(cx) : +s.t || 0) * 0.8 + (s.im.kw || []).length * 0.6) * (p.AtEOT ? 0.4 : 1), 0), 0) };
});
def('CopyPermanent', 'NumCopies Controller AtEOT RememberTokens PumpKeywords', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'), n = FX.count(p.NumCopies || '1', ab), ctl = p.Controller ? FX.defined(p.Controller, ab) : null, kw = p.PumpKeywords ? p.PumpKeywords.split(' & ').map(FX.kw) : []; if (!EOTS.has(p.AtEOT)) uns('at eot ' + p.AtEOT); return { time: 'token', run: async (cx) => { for (const c of cardsOnly(who(cx))) { const l = await cx.G.createCopies(ctl ? toPlayers(cx, ctl(cx))[0].id : cx.pid, c, n(cx), { kw: FX.kws(kw, cx.self) }); if (p.RememberTokens) pushRem(cx, l); atEOT(p, cx, l); } }, tv: (cx, o) => V(cx, o) * 0.9 }; });
def('Attach', 'ItemX Object Choices ChoiceTitle Optional', (p, ab, node) => {
  const obj = FX.defined(p.Object || 'Self', ab), who = objsOf(p, ab, node, 'Self'), chv = p.Choices ? FX.valid(p.Choices, ab) : null, bad = (a) => !!(a && a.im.ai && a.im.ai.fxBad);
  return { run: async (cx) => { const G = cx.G; for (const a of cardsOnly(obj(cx))) {
    let h; if (chv) { const l = G.battlefield.filter(c => c !== a.attachedTo && c !== a && chv(G, c, cx) && (!a.im.enchantFx || a.im.enchantFx(G, c, a))); if (!l.length) continue; h = await G.ask(cx.pid, { type: 'card', prompt: `Attach ${a.name} to what?`, options: l, optional: !!p.Optional, kind: 'fxpick', fxScore: (o) => (o.controller === cx.pid ? (bad(a) ? -1 : 1) : (bad(a) ? 1 : -1)) * FXV(G, o) }); if (!l.includes(h)) h = p.Optional ? null : l[0]; } else h = cardsOnly(who(cx))[0];
    if (!h || !onBF(h) || !onBF(a) || h === a) continue; a.attachedTo = h; await G.msg(`${a.name} is attached to ${h.name}.`); G.onUpdate();
  } }, tv: (cx, o) => { const a = obj(cx)[0]; return isP(o) ? 0 : (bad(a) ? 1 : -1) * side(cx, o) * V(cx, o) * 0.3; } };
});

// ---- control ----
// control changes that last while something holds are kept in G.ctlFx and checked with the state-based actions
FX.takeControl = async (G, c, pid, while_) => { if (!onBF(c) || c.controller === pid) return; const prev = c.controller; await G.gainControl(c, pid, false); if (while_) (G.ctlFx = G.ctlFx || []).push({ c, ver: c.ver, prev, pid, ok: while_ }); G.emit({ type: 'control', card: c }); };
def('GainControl', 'NewController LoseControl Untap AddKWs RememberTargets RememberControlled AllValid', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'Self'), tp = node.tgt && node.tgt.playerOnly && !p.NewController, nc = p.NewController ? FX.defined(p.NewController, ab) : tp ? (cx) => cx.own || [] : null, what = tp ? FX.defined(p.Defined || 'Self', ab) : null, kw = p.AddKWs ? p.AddKWs.split(' & ').map(FX.kw) : [], av = p.AllValid ? FX.valid(p.AllValid, ab) : null, lc = p.LoseControl ? p.LoseControl.split(',').map(s => s.trim()) : []; for (const x of lc) if (!['EOT', 'LeavesPlay', 'Untap', 'LoseControl'].includes(x)) uns('lose control ' + x);
  return { time: lc.includes('EOT') ? 'threaten' : 'main', run: async (cx) => {
    const G = cx.G, q = nc ? toPlayers(cx, nc(cx))[0] : G.P(cx.pid), h = cx.self.host || cx.self, v = h.ver, hc = h.controller; if (!q) return;
    for (const c of av ? G.battlefield.filter(x => av(G, x, cx)) : cardsOnly((what || who)(cx))) { if (!onBF(c)) continue; if (lc.includes('Untap')) h.flags.holding = true; if (lc.includes('EOT')) await G.gainControl(c, q.id, true); else await FX.takeControl(G, c, q.id, lc.length ? () => h.zone === 'battlefield' && h.ver === v && (!lc.includes('Untap') || h.tapped) && (!lc.includes('LoseControl') || h.controller === hc) : null); if (p.Untap) FX.untap(G, c); if (kw.length) FX.addMod(G, c, { kw: FX.kws(kw, cx.self) }, lc.includes('EOT') ? { eot: true } : { perm: true }); await G.msg(`${q.name} gains control of ${c.name}.`); if (p.RememberTargets || p.RememberControlled) pushRem(cx, [c]); }
  }, tv: (cx, o) => { if (tp && isP(o)) return side(cx, o) > 0 && FX.X.giveAway.has(cx.self.name) ? 3.5 : 0; if (isP(o)) return 0; const s = side(cx, o), v = V(cx, o); if (nc) { let q; try { q = toPlayers(cx, nc(cx))[0]; } catch (e) { q = null; } if (q && q.id !== cx.pid) return s < 0 ? -v * 1.4 : 0; } if (lc.includes('EOT')) return s > 0 && cx.G.step === 'main1' && cx.G.active === cx.pid ? v * 0.7 : 0; return s > 0 ? v * 1.4 : 0; } };
});
def('ExchangeControl', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'), d = p.Defined && node.tgt ? FX.defined(p.Defined, ab) : null; return { run: async (cx) => { const l = cardsOnly((d ? d(cx) : []).concat(who(cx))).filter(onBF); if (l.length < 2 || l[0].controller === l[1].controller) return; const [a, b] = l, x = a.controller, y = b.controller; await cx.G.gainControl(a, y); await cx.G.gainControl(b, x); await cx.G.msg(`${a.name} and ${b.name} change sides.`); }, tv: (cx, o) => side(cx, o) * V(cx, o) }; });
def('RemoveFromCombat', '', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'); return { run: async (cx) => { const G = cx.G; for (const c of cardsOnly(who(cx))) if (G.combat && (G.isAttacking(c) || G.isBlocking(c))) { for (const e of G.combat.attackers) e.blockers = e.blockers.filter(b => b !== c); G.combat.attackers = G.combat.attackers.filter(e => e.c !== c); await G.msg(`${c.name} is removed from combat.`); } }, tv: (cx, o) => isP(o) ? 0 : side(cx, o) * (cx.G.isAttacking(o) ? cx.G.power(o) * 0.6 : 0) }; });
def('BecomesBlocked', 'ActivationAfterBlockers', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'); return { time: 'save', run: async (cx) => { const G = cx.G; for (const c of cardsOnly(who(cx))) { const e = G.combat && G.combat.attackers.find(x => x.c === c); if (e && !e.blocked) { e.blocked = true; await G.msg(`${c.name} becomes blocked.`); } } }, tv: (cx, o) => isP(o) ? 0 : side(cx, o) * cx.G.power(o) * 0.6 }; });
def('MustBlock', 'DefinedAttacker Duration', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'), att = FX.defined(p.DefinedAttacker || 'Self', ab); return { time: 'tap', run: async (cx) => { const a = att(cx)[0]; for (const c of cardsOnly(who(cx))) if (onBF(c)) { c.flags.turn_mustBlock = a; await cx.G.msg(`${c.name} must block ${a.name} this turn if able.`); } }, tv: (cx, o) => { const a = att(cx)[0], G = cx.G; return isP(o) ? 0 : side(cx, o) * (a && a.controller === cx.pid && G.active === cx.pid && G.step !== 'main2' && G.canBlockThis(o, a) && G.power(a) >= need(G, o) ? V(cx, o) * 0.6 : 0); } }; });

// ---- changing what something is ----
const animKeys = 'RemoveTypes RemoveThisAbility RevertCost Power Toughness Types Colors OverwriteColors Keywords HiddenKeywords Duration RemoveCreatureTypes RemoveCardTypes RemoveLandTypes RemoveSubTypes RemoveEnchantmentTypes RemoveAllAbilities Abilities Triggers staticAbilities Replacements RememberObjects AtEOT RemoveKeywords';
const LANDT = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'], SUPERT = ['Snow', 'Legendary', 'World', 'Basic'];
FX.animInfo = (p, ab) => {
  chkDur(p); const pw = p.Power !== undefined ? FX.count(p.Power, ab) : null, tg = p.Toughness !== undefined ? FX.count(p.Toughness, ab) : null, types = p.Types ? p.Types.split(',').map(s => s.trim()) : [], kws = [...(p.Keywords ? p.Keywords.split(' & ') : []), ...(p.HiddenKeywords ? p.HiddenKeywords.split(' & ') : [])].filter(k => k !== 'Enchant:Creature' || !p.RemoveThisAbility ).map(FX.kw), noKw = p.RemoveKeywords ? p.RemoveKeywords.split(' & ').map(FX.kw) : null;
  for (const t of types) if (t !== 'ChosenType' && !FXTYPES.includes(t) && !FX.subs.has(t) && !SUPERT.includes(t)) uns('type ' + t);
  if (p.RemoveTypes && p.RemoveTypes !== 'Snow') uns('remove types ' + p.RemoveTypes); const licid = p.RemoveThisAbility ? FX.cost(p.RevertCost || uns('licid'), ab) : null; if (licid && (licid.parts.length || licid.x)) uns('revert cost');
  const cols = p.Colors ? p.Colors.split(',').map(s => s.trim()) : null; for (const c of cols || []) if (!['ChosenColor', 'Colorless', 'All'].includes(c) && !FXCOL[c.toLowerCase()]) uns('color ' + c);
  const im = {}, each = (k, f) => { for (const a of p[k] ? p[k].split(',') : []) f(ab.sv[a.trim()] || uns('svar ' + a), ab, im); };
  each('Abilities', FX.addAbility); each('Triggers', FX.addTrigger); each('staticAbilities', FX.addStatic); each('Replacements', FX.addRepl); if (im.static || im.cda || im.modes) uns('animate static'); FX.finish(im); if (im.fxMana) for (const m of im.fxMana) m.granted = true;
  return (cx, c, dur) => {
    const G = cx.G, m = FX.mem(cx.self), ty = types.map(t => t === 'ChosenType' ? m.type : t).filter(Boolean), mod = { kw: FX.kws(kws, cx.self) }, land = ty.filter(t => LANDT.includes(t)), T = ty.filter(t => FXTYPES.includes(t)), S = ty.filter(t => !FXTYPES.includes(t) && !SUPERT.includes(t) && !LANDT.includes(t));
    if (noKw) mod.noKw = noKw; if (pw || tg) { const b = G.basePT(c); mod.base = { p: pw ? pw(cx) : b.p, t: tg ? tg(cx) : b.t }; }
    if (cols) { mod.colors = cols.includes('Colorless') ? [] : cols.includes('All') ? COLORS_FX.slice() : cols.map(x => x === 'ChosenColor' ? m.color : FXCOL[x.toLowerCase()]).filter(Boolean); mod.addColors = !p.OverwriteColors; }
    if (land.length) { if (p.RemoveLandTypes) mod.landType = land[0]; else mod.addSub = land.slice(); }
    if (T.length) { mod.addTypes = T; if (p.RemoveCardTypes) mod.onlyTypes = true; } if (S.length || p.RemoveCreatureTypes) { mod.addSub = (mod.addSub || []).concat(S); if (p.RemoveCreatureTypes) mod.noSubs = true; }
    if (ty.includes('Snow')) mod.snow = true; if (p.RemoveAllAbilities) mod.blank = true;
    for (const k of ['abilities', 'triggers', 'rules', 'repl', 'fxMana']) if (im[k]) mod[k] = im[k];
    if (p.RemoveTypes) mod.noSnow = true;
    if (licid) { mod.licid = true; mod.abilities = [{ fx: true, licid: true, fcost: licid, key: 'licidEnd', zone: 'battlefield', cost: licid.mana, label: `${FX.costText(licid)}: End this effect (it becomes a creature again).`, abm: {}, root: { api: 'EndLicid', p: {}, kids: [], sub: null, run: async (cx2) => { const h = cx2.self; h.mods = h.mods.filter(m2 => !m2.licid); h.attachedTo = null; await cx2.G.msg(`${h.name} is a creature again.`); }, gv: () => 0 } }]; }
    FX.addMod(G, c, mod, dur);
  };
};
const COLORS_FX = ['W', 'U', 'B', 'R', 'G'];
def('Animate', animKeys, (p, ab, node) => {
  const f = FX.animInfo(p, ab), who = objsOf(p, ab, node, 'Self'), rem = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null, creature = /Creature/.test(p.Types || ''), landish = !creature && /Plains|Island|Swamp|Mountain|Forest/.test(p.Types || ''), perm = p.Duration === 'Permanent'; if (!EOTS.has(p.AtEOT)) uns('at eot ' + p.AtEOT);
  const kws = (p.Keywords ? p.Keywords.split(' & ') : []).filter(k => k !== 'Enchant:Creature' || !p.RemoveThisAbility).map(FX.kw), dp = p.Power !== undefined ? FX.count(p.Power, ab) : null, dt = p.Toughness !== undefined ? FX.count(p.Toughness, ab) : null;
  return { time: creature ? 'animate' : 'pump', run: async (cx) => {
    const G = cx.G, l = cardsOnly(who(cx)), dur = FX.dur(p, cx); if (rem) pushRem(cx, rem(cx));
    for (const c of l) { if (isS(c)) { const k = FX.mem(cx.self).color; if (p.Colors && c.card) { c.card.mods.push({ colors: [k], kw: [] }); await G.msg(`${c.name} becomes ${COLOR_NAME_FX[k]}.`); } continue; } if (!onBF(c)) continue; f(cx, c, dur); await G.msg(`${c.name} ${creature ? `becomes a ${G.power(c)}/${G.toughness(c)} creature` : 'changes'}.`); } atEOT(p, cx, l);
  }, tv: (cx, o) => {
    const G = cx.G; if (isP(o)) return 0;
    if (creature && !G.isCreature(o)) return -side(cx, o) * (perm ? 3 : G.active === cx.pid && G.step === 'main1' && !o.sick && !G.creatures(G.opp(cx.pid)).some(x => !x.tapped) ? 1.5 : 0.02);
    if (landish) return side(cx, o) * 0.4; if (p.RemoveAllAbilities) return side(cx, o) * V(cx, o) * 0.3;
    if (isS(o)) return 0; const b = G.basePT(o); return pumpWorth(cx, o, dp ? dp(cx) - b.p : 0, dt ? dt(cx) - b.t : 0, FX.kws(kws, cx.self)) + (perm ? -side(cx, o) * kws.length : 0);
  } };
});
def('AnimateAll', animKeys + ' ValidCards ValidDescription', (p, ab, node) => { const f = FX.animInfo(p, ab), list = listAll(p, ab, node); return { run: async (cx) => { const l = list(cx), dur = FX.dur(p, cx); for (const c of l) f(cx, c, dur); await cx.G.msg(`${l.length} permanent${l.length === 1 ? ' changes' : 's change'}.`); }, gv: () => 0.3 }; });

// ---- choices ----
def('ChooseColor', 'Choices', (p, ab) => { const among = p.Choices ? p.Choices.split(',').map(c => FXCOL[c.trim().toLowerCase()] || uns('color ' + c)) : null, opp = /Human|Opp/i.test(p.AILogic || ''); return { quiet: true, run: async (cx) => { const c = await FX.askColor(cx, 'Choose a color', among, opp), h = cx.self.host || cx.self; FX.mem(cx.self).color = c; if (h.flags) h.flags.color = c; await cx.G.msg(`${cx.G.P(cx.pid).name} chooses ${COLOR_NAME_FX[c]}.`); }, gv: () => 0 }; });
def('ChooseType', 'Type InvalidTypes ValidTypes', (p, ab, node) => {
  if (!['Creature', 'Basic Land', 'Land', 'Card'].includes(p.Type)) uns('choose type ' + p.Type); const who = objsOf(p, ab, node, 'You'), foe = /Opp|Worst|Curse|Human|walk/i.test(p.AILogic || '');
  return { quiet: true, run: async (cx) => {
    const G = cx.G, q = toPlayers(cx, who(cx))[0] || G.P(cx.pid), about = foe ? G.opp(q.id) : q.id, bad = (p.InvalidTypes || '').split(',').map(s => s.trim()), m = FX.mem(cx.self), h = cx.self.host || cx.self; let opts, best;
    if (p.Type === 'Creature') { const cnt = {}; for (const x of G.players) for (const c of [...x.library, ...x.hand, ...x.graveyard, ...G.perms(x.id)]) if (c.def.types.includes('Creature')) for (const s of c.def.sub) cnt[s] = (cnt[s] || 0) + (x.id === about ? 1 : 0.001); opts = Object.keys(cnt).sort(); if (!opts.length) opts = ['Human']; best = opts.slice().filter(t => !bad.includes(t)).sort((a, b) => cnt[b] - cnt[a])[0]; }
    else if (p.Type === 'Card') { opts = ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Land', 'Sorcery']; best = 'Creature'; }
    else { opts = LANDT.slice(); const c = (t) => G.lands(about).filter(l => G.hasSub(l, t)).length; best = opts.slice().sort((a, b) => c(b) - c(a))[0]; if (h.attachedTo && h.attachedTo.controller !== q.id) { const f = h.attachedTo, k = (t) => (G.hasSub(f, t) ? 99 : 0) + G.lands(f.controller).filter(l => G.hasSub(l, t)).length; best = opts.slice().sort((a, b) => k(a) - k(b))[0]; } }
    if (p.ValidTypes) opts = p.ValidTypes.split(',').map(s => s.trim()); opts = opts.filter(t => !bad.includes(t));
    const k = await G.ask(q.id, { type: 'choice', prompt: `Choose a ${p.Type.toLowerCase()} type`, options: opts, kind: 'fxchoice', best }); m.type = opts.includes(k) ? k : best || opts[0]; if (h.flags) h.flags.type = m.type; await G.msg(`${q.name} chooses ${m.type}.`);
  }, gv: () => 0 };
});
def('ChooseCard', 'ChooseEach DefinedCards EachBasicType Choices ChoiceZone Amount ChoiceTitle Mandatory MinAmount RememberChosen ImprintChosen AtRandom Reveal ControlledByPlayer', (p, ab, node) => {
  if (p.ControlledByPlayer && p.ControlledByPlayer !== 'Chooser') uns('choose card for'); const who = objsOf(p, ab, node, 'You'), v = FX.valid(p.Choices || 'Card', ab), zs = (p.ChoiceZone || 'Battlefield').split(',').map(s => s.trim().toLowerCase()), n = FX.count(p.Amount || '1', ab), curse = /Worst|Curse/i.test(p.AILogic || ''), dc = p.DefinedCards ? FX.defined(p.DefinedCards, ab) : null; if (zs.some(z => !ZONES.includes(z))) uns('choice zone');
  return { run: async (cx) => { const G = cx.G, m = FX.mem(cx.self); m.chosen = []; for (const q of toPlayers(cx, who(cx))) {
    const l = dc ? cardsOnly(dc(cx)) : []; if (!dc) for (const z of zs) l.push(...(z === 'battlefield' ? G.battlefield : [].concat(...G.players.map(y => y[z]))).filter(c => v(G, c, cx) && !m.chosen.includes(c) && (!p.ControlledByPlayer || c.controller === q.id)));
    if (p.ChooseEach) { for (const t of p.ChooseEach.split(' & ')) { const o = l.filter(c => G.isType(c, t)); if (!o.length) continue; const c = await G.ask(q.id, { type: 'card', prompt: `Keep which ${t.toLowerCase()}?`, options: o, kind: 'fxpick', fxScore: (x) => FXV(G, x) + 0.1 }), z = o.includes(c) ? c : o[0]; if (!m.chosen.includes(z)) m.chosen.push(z); } continue; }
    if (p.EachBasicType) { for (const t of LANDT) { const o = l.filter(c => G.hasSub(c, t)); if (!o.length) continue; const c = await G.ask(q.id, { type: 'card', prompt: `Choose a land of type ${t}`, options: o, kind: 'fxpick', fxScore: (x) => m.chosen.includes(x) ? 2 : 1 }), z = o.includes(c) ? c : o[0]; if (!m.chosen.includes(z)) m.chosen.push(z); } continue; }
    for (let i = 0, k = n(cx); i < k && l.length; i++) { const c = p.AtRandom ? l[Math.floor(G.rng() * l.length)] : await G.ask(q.id, { type: 'card', prompt: p.ChoiceTitle || 'Choose a card', options: l.slice(), optional: p.Mandatory !== 'True', kind: 'fxpick', fxScore: (o) => ((o.zone === 'battlefield' ? o.controller : o.owner) === q.id ? (curse ? -1 : 1) : (curse ? 1 : 0.5)) * FXV(G, o) + 0.01 }); const z = l.includes(c) ? c : p.Mandatory === 'True' ? l[0] : null; if (!z) break; m.chosen.push(z); l.splice(l.indexOf(z), 1); }
  } if (p.RememberChosen) pushRem(cx, m.chosen); if (p.ImprintChosen) m.imp.push(...m.chosen); if (m.chosen.length) await G.msg(`Chosen: ${names(m.chosen)}.`); }, gv: () => 0.1 };
});
def('ChoosePlayer', 'Choices ChoiceTitle Random RememberChosen', (p, ab) => { const v = FX.defined(p.Choices || 'Player', ab), foe = /Curse|Opp/i.test(p.AILogic || ''); return { quiet: true, run: async (cx) => { const l = v(cx); let q = l[0]; if (p.Random) q = l[Math.floor(cx.G.rng() * l.length)]; else if (l.length > 1) { const k = await cx.G.ask(cx.pid, { type: 'choice', prompt: p.ChoiceTitle || 'Choose a player', options: l.map(x => x.name), kind: 'fxchoice', best: (l.find(x => (x.id !== cx.pid) === foe) || l[0]).name }); q = l.find(x => x.name === k) || l[0]; } if (q) { FX.mem(cx.self).player = q.id; if (p.RememberChosen) pushRem(cx, [q]); } }, gv: () => 0 }; });
def('ChooseNumber', 'Min Max ListTitle Random', (p, ab) => { const a = FX.count(p.Min || '0', ab), b = p.Max && p.Max !== 'Infinite' ? FX.count(p.Max, ab) : () => 20; return { quiet: true, run: async (cx) => { const lo = a(cx), hi = Math.max(lo, b(cx)); let k = p.Random ? lo + Math.floor(cx.G.rng() * (hi - lo + 1)) : await cx.G.ask(cx.pid, { type: 'number', prompt: p.ListTitle || 'Choose a number', min: lo, max: hi, card: cx.self, kind: 'fxnum' }) | 0; k = Math.max(lo, Math.min(hi, k)); FX.mem(cx.self).num = k; await cx.G.msg(`Number chosen: ${k}.`); }, gv: () => 0 }; });
def('ChooseSource', 'Choices ChoiceTitle RememberChosen', (p, ab) => {
  const v = FX.valid(p.Choices || 'Card', ab), list = (cx) => { const G = cx.G, l = []; for (const s of G.stack) if (s !== cx.item) { const c = s.card || s.source; if (c && c.def && !l.includes(c) && v(G, c, cx)) l.push(c); } for (const c of G.battlefield) if (!l.includes(c) && v(G, c, cx)) l.push(c); return l; };
  return { time: 'save', run: async (cx) => { const G = cx.G, l = list(cx), m = FX.mem(cx.self); m.chosen = []; if (!l.length) return; const c = await G.ask(cx.pid, { type: 'card', prompt: 'Choose a source of damage', options: l, kind: 'fxpick', fxScore: (o) => FX.threat(cx, o) }); m.chosen = [l.includes(c) ? c : l[0]]; if (p.RememberChosen) pushRem(cx, m.chosen); await G.msg(`Source chosen: ${m.chosen[0].name}.`); }, gv: (cx) => Math.max(0, ...list(cx).map(c => FX.threat(cx, c))) };
});
def('GenericChoice', 'Choices ChoiceTitle ShowCurrentCard AtRandom ShowChoice TempRemember', (p, ab, node) => {
  if (p.TempRemember && p.TempRemember !== 'Chooser') uns('choice variant'); const who = node.tgt && !node.tgt.playerOnly ? FX.defined(p.Defined || 'You', ab) : objsOf(p, ab, node, 'You'), opts = p.Choices.split(',').map(s => FX.chain(ab.sv[s.trim()] || uns('svar ' + s), ab)); node.kids = opts; if (opts.some(FX.hasTgt)) uns('choice with targets');
  return { run: async (cx) => { const m = FX.mem(cx.self); for (const q of toPlayers(cx, who(cx))) {
    const labels = opts.map(o => FX.clean(o.p.SpellDescription || o.api, cx.self).slice(0, 80)); let i;
    if (p.AtRandom) i = Math.floor(cx.G.rng() * opts.length); else { const s = opts.map(o => FX.evalChain(o, cx) * (q.id === cx.pid ? 1 : -1)); const k = await cx.G.ask(q.id, { type: 'choice', prompt: p.ChoiceTitle || cx.self.name, options: labels, kind: 'fxchoice', best: labels[s.indexOf(Math.max(...s))] }); i = Math.max(0, labels.indexOf(k)); }
    await cx.G.msg(`${q.name}: ${labels[i]}`); if (p.TempRemember) m.rem.push(q); await FX.run(opts[i], cx); if (p.TempRemember) { const r = FX.mem(cx.self).rem, j = r.indexOf(q); if (j >= 0) r.splice(j, 1); }
  } }, gv: (cx) => { const q = toPlayers(cx, who(cx))[0], l = opts.map(o => FX.evalChain(o, cx)); return !q || q.id === cx.pid ? Math.max(...l) : Math.min(...l); } };
});
def('FlipCoin', 'WinSubAbility LoseSubAbility HeadsSubAbility TailsSubAbility Caller NoCall Flipper RememberWinner RememberLoser', (p, ab, node) => {
  const w = p.WinSubAbility || p.HeadsSubAbility, l = p.LoseSubAbility || p.TailsSubAbility, W = w ? FX.chain(ab.sv[w], ab) : null, L = l ? FX.chain(ab.sv[l], ab) : null, who = p.Flipper || p.Caller ? FX.defined(p.Flipper || p.Caller, ab) : objsOf(p, ab, node, 'You'); node.kids = [W, L].filter(Boolean); if (node.kids.some(FX.hasTgt)) uns('coin with targets');
  return { run: async (cx) => { const q = toPlayers(cx, who(cx))[0] || cx.G.P(cx.pid), win = await cx.G.flipCoin(q.id), o = cx.G.P(cx.G.opp(q.id)); if (p.RememberWinner) pushRem(cx, [win ? q : o]); if (p.RememberLoser) pushRem(cx, [win ? o : q]); const n = win ? W : L; if (n) await FX.run(n, cx); }, gv: (cx) => ((W ? FX.evalChain(W, cx) : 0) + (L ? FX.evalChain(L, cx) : 0)) / 2 };
});

// ---- control flow and bookkeeping ----
// ---- more: modal triggers, copies of spells, face-down, copies of permanents ----
def('Charm', 'Choices CharmNum', (p, ab, node) => {
  if (p.CharmNum && p.CharmNum !== '1') uns('charm number'); const opts = p.Choices.split(',').map(s => FX.chain(ab.sv[s.trim()] || uns('svar ' + s), ab)); node.kids = opts; if (opts.some(FX.hasTgt)) uns('modal trigger with targets');
  return { run: async (cx) => { const labels = opts.map(o => FX.clean(o.p.SpellDescription || o.api, cx.self).slice(0, 80)), s = opts.map(o => FX.evalChain(o, cx)), k = await cx.G.ask(cx.pid, { type: 'choice', prompt: cx.self.name, options: labels, kind: 'fxchoice', best: labels[s.indexOf(Math.max(...s))] }), i = Math.max(0, labels.indexOf(k)); await cx.G.msg(`${cx.G.P(cx.pid).name} chooses: ${labels[i]}`); await FX.run(opts[i], cx); }, gv: (cx) => Math.max(...opts.map(o => FX.evalChain(o, cx))) };
});
def('CopySpellAbility', 'Optional Controller MayChooseTarget Amount', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'TriggeredSpellAbility'), ctl = p.Controller ? FX.defined(p.Controller, ab) : null, n = FX.count(p.Amount || '1', ab);
  return { time: 'main', run: async (cx) => { const G = cx.G, pid = ctl ? (toPlayers(cx, ctl(cx))[0] || G.P(cx.pid)).id : cx.pid; const src = who(cx).find(isS), depth = src && src.copyDepth || 0; // the AI doesn't answer a chain for ever, nor with nothing left to gain
    const dull = depth >= 3 || (src && src.card && /^Discard/.test((src.card.def.fs || [''])[0].replace(/^A:SP\$ /, '')) && !G.P(1 - pid).hand.length); if (p.Optional && !await yes(cx, pid, `Copy ${cx.self.name}?`, dull ? 'fxno' : 'fxmay')) return; for (const s of who(cx).filter(isS)) for (let i = 0, k = n(cx); i < k; i++) {
    const c = { ...s, id: G.nextId++, copy: true, copyDepth: depth + 1, controller: pid, name: s.name.replace(/ \(copy\)$/, '') + ' (copy)' };
    if (p.MayChooseTarget && c.slots && c.slots.length && await G.ask(pid, { type: 'yesno', prompt: 'Choose new targets for the copy?', kind: 'fxmay', card: s.card || s.source })) { const t = await G.chooseTargets(c.slots, pid, c); if (t) c.targets = t; }
    G.stack.push(c); await G.msg(`${G.P(pid).name} copies ${s.name.replace(/ \(copy\)$/, '')}.`); G.emitTargeted(c);
  } }, tv: (cx, o) => isS(o) ? (o.controller === cx.pid || p.MayChooseTarget ? 2.5 : 0) : 0, gv: () => 2.5 };
});
def('SetState', 'Mode NewState', (p, ab, node) => {
  const k = p.Mode || p.NewState, down = ['TurnFaceDown', 'FaceDown'].includes(k); if (!down && !['TurnFaceUp', 'FaceUp'].includes(k)) uns('state ' + k); const who = objsOf(p, ab, node, 'Self');
  return { run: async (cx) => { for (const c of cardsOnly(who(cx)).filter(onBF)) { if (!down) { await cx.G.turnFaceUp(c, true); continue; } if (c.faceDown) continue; c.faceDown = true; await cx.G.msg(`${c.name} is turned face down.`); cx.G.onUpdate(); } }, tv: (cx, o) => down ? side(cx, o) * (V(cx, o) - 5) * 0.4 : 0.1 };
});
FX.become = (G, c, src) => { G.bfVer++; if (!c.cloned) c.cloned = { def: c.def, im: c.im, name: c.name }; c.def = src.cloned && src.zone !== 'battlefield' ? src.cloned.def : src.def; c.im = src.im; c.name = src.name; if (c.isToken) c.def = { ...c.def, token: true }; };
def('Clone', 'Choices', (p, ab, node) => { if (p.Choices) { const v = FX.valid(p.Choices, ab); return { run: async (cx) => { const G = cx.G, c = cx.self.host || cx.self, l = G.battlefield.filter(o => o !== c && v(G, o, cx)); if (!l.length) return; const o = await G.ask(cx.pid, { type: 'card', prompt: `${c.name}: copy what?`, options: l, optional: true, kind: 'fxpick', fxScore: (x) => FXV(G, x) }); if (!o || !l.includes(o)) return; const old = c.name; FX.become(G, c, o); await G.msg(`${old} enters as a copy of ${o.name}.`); await FX.onEnter(G, c); }, gv: () => 3 }; } const who = objsOf(p, ab, node, 'Targeted'); return { run: async (cx) => { const s = cardsOnly(who(cx))[0], c = cx.self.host || cx.self; if (!s || !onBF(c)) return; const old = c.name; FX.become(cx.G, c, s); await cx.G.msg(`${old} becomes a copy of ${s.name}.`); }, tv: (cx, o) => V(cx, o) }; });
def('Nothing', '', () => ({ quiet: true, run: async () => {}, gv: () => 0 }));
def('TwoPiles', 'DefinedCards ValidCards Zone Separator ChosenPile UnchosenPile Chooser', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'You'), dc = p.DefinedCards ? FX.defined(p.DefinedCards, ab) : null, v = p.ValidCards ? FX.valid(p.ValidCards, ab) : null, sep = FX.defined(p.Separator || 'You', ab), z = (p.Zone || 'Battlefield').toLowerCase(), A = p.ChosenPile ? FX.chain(ab.sv[p.ChosenPile], ab) : null, B = p.UnchosenPile ? FX.chain(ab.sv[p.UnchosenPile], ab) : null, ch = p.Chooser ? FX.defined(p.Chooser, ab) : null; node.kids = [A, B].filter(Boolean); if (node.kids.some(FX.hasTgt)) uns('piles with targets');
  return { run: async (cx) => { const G = cx.G, m = FX.mem(cx.self); for (const q of toPlayers(cx, who(cx))) {
    const all = dc ? cardsOnly(dc(cx)) : (z === 'battlefield' ? G.perms(q.id) : q[z]).filter(c => v(G, c, cx)), sp = toPlayers(cx, sep(cx))[0], cp = ch ? toPlayers(cx, ch(cx))[0] : q, one = []; if (!all.length) continue;
    const val = (c) => G.isLand(c) ? 2 : FXV(G, c), tot = all.reduce((t, c) => t + val(c), 0), left = all.slice();
    while (left.length) { const c = await G.ask(sp.id, { type: 'card', prompt: 'Separate into two piles: add to the first pile (B: done)', options: left.slice(), optional: true, kind: 'fxpick', fxScore: (o) => { const t = one.reduce((a, x) => a + val(x), 0); return Math.abs(tot / 2 - t) - Math.abs(tot / 2 - t - val(o)); } }); if (!c || !left.includes(c)) break; one.push(c); left.splice(left.indexOf(c), 1); }
    const lab = [`PILE 1: ${names(one) || 'empty'}`, `PILE 2: ${names(left) || 'empty'}`], s = (l) => l.reduce((t, c) => t + val(c), 0), bad = /Worst/.test(p.AILogic || ''), first = bad ? s(one) <= s(left) : s(one) >= s(left);
    const k = await G.ask(cp.id, { type: 'choice', prompt: `${cx.self.name}: choose a pile`, options: lab, kind: 'fxchoice', best: lab[first ? 0 : 1] }), P = k === lab[1] ? [left, one] : [one, left]; await G.msg(`${cp.name} chooses: ${names(P[0]) || 'the empty pile'}.`);
    const rem0 = m.rem; m.rem = P[0].slice(); if (A) await FX.run(A, { ...cx }); FX.mem(cx.self).rem = P[1].slice(); if (B) await FX.run(B, { ...cx }); FX.mem(cx.self).rem = dc ? [] : rem0;
  } }, tv: (cx, o) => { if (!node.tgt || dc || z !== 'battlefield') return 4; const q = toPlayers(cx, [o])[0]; return 0.4 * cx.G.perms(q.id).filter(c => v(cx.G, c, cx)).reduce((t, c) => t + side(cx, c) * V(cx, c), 0); }, gv: () => 4 };
});
def('Bookkeeping', 'RememberObjects ForgetObjects ImprintCards', (p, ab) => { const r = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null, f = p.ForgetObjects ? FX.defined(p.ForgetObjects, ab) : null, i = p.ImprintCards ? FX.defined(p.ImprintCards, ab) : null; return { quiet: true, run: async (cx) => { const m = FX.mem(cx.self); if (r) pushRem(cx, r(cx)); if (f) { const l = f(cx); m.rem = m.rem.filter(o => !l.includes(o)); } if (i) m.imp.push(...i(cx)); }, gv: () => 0 }; });
def('AddPhase', 'ExtraPhase FollowedBy', (p) => { if (p.ExtraPhase !== 'Combat' || (p.FollowedBy && p.FollowedBy !== 'Main2')) uns('extra phase'); return { run: async (cx) => { cx.G.extraCombats = (cx.G.extraCombats || 0) + 1; await cx.G.msg('There will be an additional combat phase this turn.'); }, gv: (cx) => cx.G.creatures(cx.pid).filter(c => c.flags.turn_attacked).length * 0.8 }; });
def('ManaReflected', 'ColorOrType ReflectProperty Valid', (p, ab, node) => { if (p.ReflectProperty !== 'Produced' || p.Valid) uns('reflected mana effect'); const who = objsOf(p, ab, node, 'You'); return { mana: true, to: (cx) => toPlayers(cx, who(cx)), units: () => ['same'], run: async (cx) => { const k = (cx.t && cx.t.mana) || 'C'; for (const q of toPlayers(cx, who(cx))) { if (FX.spentAlready(cx, node, 0)) continue; cx.G.addPool(q.id, k, 1); await cx.G.msg(`${q.name} adds {${k}}.`); } }, gv: () => 0.3 }; });
def('AddOrRemoveCounter', 'CounterType RemoveConditionSVar', (p, ab, node) => { const who = objsOf(p, ab, node, 'Self'), key = FX.ctrKey(p.CounterType), c = FX.count(p.RemoveConditionSVar, ab); return { run: async (cx) => { for (const o of cardsOnly(who(cx)).filter(onBF)) if (c(cx) > 0) { cx.G.removeCtr(o, key, 1); await cx.G.msg(`A counter is removed from ${o.name}.`); } else { await FX.putCtr(cx.G, o, key, 1); await cx.G.msg(`${o.name} gets a counter.`); } }, gv: () => 0.3 }; });
def('Cleanup', 'ClearRemembered ClearImprinted ClearChosenCard ClearChosenColor ClearChosenType ClearChosenPlayer ClearNamedCard ClearTriggered', (p) => ({ quiet: true, run: async (cx) => { const m = FX.mem(cx.self); if (p.ClearRemembered) m.rem = []; if (p.ClearImprinted) m.imp = []; if (p.ClearChosenCard) m.chosen = []; if (p.ClearChosenColor) m.color = null; if (p.ClearChosenType) m.type = null; if (p.ClearChosenPlayer) m.player = null; if (p.ClearNamedCard) m.name = null; }, gv: () => 0 }));
def('TargetOnly', 'RememberTargets', (p, ab, node) => { const kill = p.AILogic === 'Destroy' ? API.Destroy.make({}, ab, node).tv : null; return { quiet: true, run: async (cx) => { if (p.RememberTargets) pushRem(cx, cx.own || []); }, tv: (cx, o) => kill && !isP(o) ? kill(cx, o) : p.AILogic === 'Fight' && !isP(o) ? -side(cx, o) * (1 + cx.G.power(o)) * 0.01 : 0.01 * side(cx, o) }; });
def('StoreSVar', 'SVar Type Expression', (p, ab) => { const T = { Number: '', CountSVar: 'SVar$', Count: 'Count$', Calculate: 'Count$', Targeted: 'Targeted$', Triggered: 'Triggered$', Remembered: 'Remembered$' }; if (T[p.Type] === undefined) uns('storesvar ' + p.Type); const f = FX.count(T[p.Type] + p.Expression, ab); return { quiet: true, run: async (cx) => { FX.mem(cx.self).sv[p.SVar] = f(cx); }, gv: () => 0 }; });
def('RepeatEach', 'RepeatPlayers RepeatCards DefinedCards RepeatSubAbility UseImprinted ClearRemembered Zone ChangeZoneTable DamageMap StartingWithActivator ClearRememberedBeforeLoop', (p, ab, node) => {
  const sub = FX.chain(ab.sv[p.RepeatSubAbility], ab); if (FX.hasTgt(sub)) uns('repeat with targets'); node.kids = [sub]; const ps = p.RepeatPlayers ? FX.defined(p.RepeatPlayers, ab) : null, cs = p.DefinedCards ? FX.defined(p.DefinedCards, ab) : null, v = p.RepeatCards ? FX.valid(p.RepeatCards, ab) : null, zs = (p.Zone || 'Battlefield').split(',').map(z => z.trim().toLowerCase()), key = p.UseImprinted ? 'imp' : 'rem'; if (!ps && !cs && !v) uns('repeat what');
  const list = (cx) => (ps ? ps(cx) : cs ? cs(cx) : [].concat(...zs.map(z => z === 'battlefield' ? cx.G.battlefield : [].concat(...cx.G.players.map(y => y[z])))).filter(c => v(cx.G, c, cx))).slice();
  return { run: async (cx) => { if (p.ClearRememberedBeforeLoop) FX.mem(cx.self).rem = []; for (const o of list(cx)) { FX.mem(cx.self)[key].push(o); await FX.run(sub, { ...cx }); const l = FX.mem(cx.self)[key], i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } if (p.ClearRemembered) FX.mem(cx.self).rem = []; },
    gv: (cx) => { const m = FX.mem(cx.self); let t = 0; for (const o of list(cx)) { m[key].push(o); t += FX.evalChain(sub, cx); m[key].pop(); } return t; } };
});
def('Repeat', 'RepeatSubAbility MaxRepeat RepeatOptional RepeatOptionalDecider RepeatCheckSVar RepeatSVarCompare', (p, ab, node) => {
  const sub = FX.chain(ab.sv[p.RepeatSubAbility], ab); if (FX.hasTgt(sub)) uns('repeat with targets'); node.kids = [sub]; const mx = p.MaxRepeat ? FX.count(p.MaxRepeat, ab) : () => 30, chk = p.RepeatCheckSVar ? FX.count(p.RepeatCheckSVar, ab) : null, c = FX.compare(p.RepeatSVarCompare || 'GE1', ab), dec = p.RepeatOptionalDecider ? FX.defined(p.RepeatOptionalDecider, ab) : null;
  return { run: async (cx) => { const M = mx(cx); for (let i = 0; i < M && !cx.G.over; i++) { await FX.run(sub, { ...cx }); if (chk && !c(chk(cx), cx)) break; if (p.RepeatOptional && !await yes(cx, (dec ? toPlayers(cx, dec(cx))[0] : cx.G.P(cx.pid)).id, `${cx.self.name}: repeat?`, 'fxno')) break; } }, gv: (cx) => FX.evalChain(sub, cx) * Math.min(5, Math.max(1, p.MaxRepeat ? mx(cx) : 1)) };
});
def('Branch', 'BranchConditionSVar BranchConditionSVarCompare TrueSubAbility FalseSubAbility', (p, ab, node) => { const x = FX.count(p.BranchConditionSVar, ab), c = FX.compare(p.BranchConditionSVarCompare || 'GE1', ab), a = p.TrueSubAbility ? FX.chain(ab.sv[p.TrueSubAbility], ab) : null, b = p.FalseSubAbility ? FX.chain(ab.sv[p.FalseSubAbility], ab) : null; node.kids = [a, b].filter(Boolean); if (node.kids.some(FX.hasTgt)) uns('branch targets'); const pick = (cx) => c(x(cx), cx) ? a : b, tm = node.kids.map(k => k.time).find(Boolean); return { ...(tm ? { time: tm } : {}), run: async (cx) => { const n = pick(cx); if (n) await FX.run(n, { ...cx }); }, gv: (cx) => { const n = pick(cx); return n ? FX.evalChain(n, cx) : 0; }, ...(node.tgt ? { tv: (cx, o) => { const n = pick(cx); return n ? FX.evalChain(n, { ...cx, targeted: [o], parentTarget: [o] }) : 0; } } : {}) }; });
def('ImmediateTrigger', 'Execute TriggerDescription RememberObjects', (p, ab, node) => { const sub = FX.chain(ab.sv[p.Execute], ab), rem = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null; node.kids = [sub]; return { quiet: true, run: async (cx) => { cx.G.pending.push(FX.trigItem(cx.G, cx.self, cx.pid, sub, { t: cx.t, delRem: rem ? rem(cx) : [], x: cx.x, paid: cx.paid }, p.TriggerDescription)); }, gv: (cx) => FX.evalChain(sub, cx) }; });
const STEP = { Upkeep: 'upkeep', Draw: 'draw', Main1: 'main1', BeginCombat: 'begincombat', 'End of Turn': 'end', 'End Of Turn': 'end', EndCombat: 'endcombat', Cleanup: 'cleanup', Main2: 'main2', Untap: 'untap' };
FX.STEP = STEP;
def('DelayedTrigger', 'ValidOriginalController Mode Phase Execute TriggerDescription RememberObjects NextTurn ValidPlayer ThisTurn ValidCard Origin Destination TriggerZones OptionalDecider DelayedTriggerDefinedPlayer', (p, ab, node) => {
  const sub = FX.chain(ab.sv[p.Execute], ab), rem = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null; node.kids = [sub]; const vp = p.ValidPlayer ? FX.defined(p.ValidPlayer, ab) : null, whoT = p.DelayedTriggerDefinedPlayer ? FX.defined(p.DelayedTriggerDefinedPlayer, ab) : null;
  const worth = (cx, k) => { try { const r = rem ? rem(cx) : []; return k * FX.evalChain(sub, { ...cx, delRem: r, own: null }); } catch (e) { return 0; } };
  const snap = (cx) => ({ ...FX.mem(cx.self), rem: FX.mem(cx.self).rem.slice(), imp: FX.mem(cx.self).imp.slice(), chosen: FX.mem(cx.self).chosen.slice(), sv: { ...FX.mem(cx.self).sv } });
  if (p.Mode === 'Phase') {
    const st = STEP[p.Phase] || uns('phase ' + p.Phase);
    return { quiet: true, run: async (cx) => { const G = cx.G, r = rem ? rem(cx) : [], { pid, self, t, x, paid } = cx, turn = G.turn, step = G.step, who = whoT ? toPlayers(cx, whoT(cx)).map(q => q.id) : vp ? vp(cx).map(q => q.id) : null, memo = snap(cx);
      (G.fxDelayed = G.fxDelayed || []).push({ step: st, turn: p.ThisTurn ? turn : null, ok: (G2) => (!p.NextTurn || G2.turn > turn) && (!who || who.includes(G2.active)) && !(G2.turn === turn && step === st), make: () => FX.trigItem(G, FX.ghost(self, memo), pid, sub, { delRem: r, t, x, paid }, p.TriggerDescription, p.OptionalDecider) }); }, gv: (cx) => worth(cx, 0.8) };
  }
  if (p.Mode === 'ChangesZone' && p.Origin === 'Battlefield' && p.ValidCard) {
    const v = FX.valid(p.ValidCard, ab), dest = (p.Destination || 'Any').toLowerCase();
    return { quiet: true, run: async (cx) => { const G = cx.G, r = rem ? rem(cx) : [], { pid, self, x } = cx; let done = false; const g = FX.ghost(self, snap(cx));
      G.watchers.push({ source: self, controller: pid, untilEOT: !!p.ThisTurn, fn: (G2, ev) => { if (done || ev.type !== 'leaves' || (dest !== 'any' && ev.to !== dest)) return null; if (!v(G2, ev.card, { G: G2, self: g, pid, delRem: r, t: { card: ev.card } })) return null; done = true; return FX.trigItem(G2, g, pid, sub, { delRem: r, t: { card: ev.card, player: G2.P(ev.lki.controller) }, x }, p.TriggerDescription, p.OptionalDecider); } }); }, gv: (cx) => worth(cx, 0.4) };
  }
  if (p.Mode === 'ChangesController') { const v = FX.valid(p.ValidCard, ab); return { quiet: true, run: async (cx) => { const G = cx.G, r = rem ? rem(cx) : [], { pid, self, x } = cx, g = FX.ghost(self, snap(cx)); let done = false; G.watchers.push({ source: self, controller: pid, fn: (G2, ev) => { if (done || ev.type !== 'control' || ev.card.controller === pid || !v(G2, ev.card, { G: G2, self: g, pid, delRem: r, t: { card: ev.card } })) return null; done = true; return FX.trigItem(G2, g, pid, sub, { delRem: r, t: { card: ev.card }, x }, p.TriggerDescription); } }); }, gv: () => 0 }; }
  return uns('delayed ' + p.Mode);
});
// a stand-in for a card that keeps what the effect remembered, for things that happen later
FX.ghost = (self, memo) => ({ id: self.id, name: self.name, def: self.def, im: self.im, owner: self.owner, controller: self.controller, host: self.host || self, fx: memo, zone: 'command', flags: {}, mods: [], ctr: {}, counters: 0 });
def('Effect', 'StaticAbilities Triggers ReplacementEffects Duration RememberObjects ImprintCards ExileOnMoved ForgetOnMoved EffectOwner Name Image SetChosenNumber ForgetCounter', (p, ab, node) => {
  chkDur(p); const im = {}, sv = (k) => ab.sv[k.trim()] || uns('svar ' + k), firstS = (p.StaticAbilities || '').split(',')[0], firstR = (p.ReplacementEffects || '').split(',')[0];
  for (const k of (p.StaticAbilities || '').split(',').filter(Boolean)) FX.addStatic(sv(k), ab, im, true);
  for (const k of (p.Triggers || '').split(',').filter(Boolean)) { const raw = sv(k); if (/Static\$ True/.test(raw) && /ExileEffect|ExileSelf/.test(raw)) continue; FX.addTrigger(raw, ab, im, true); }
  for (const k of (p.ReplacementEffects || '').split(',').filter(Boolean)) FX.addRepl(sv(k), ab, im, true);
  FX.finish(im);
  const rem = p.RememberObjects ? FX.defined(p.RememberObjects, ab) : null, imp = p.ImprintCards ? FX.defined(p.ImprintCards, ab) : null, own = p.EffectOwner ? FX.defined(p.EffectOwner, ab) : null, num = p.SetChosenNumber ? FX.count(p.SetChosenNumber, ab) : null, s0 = firstS ? sv(firstS) : '', r0 = firstR ? sv(firstR) : '', saves = /DamageDone/.test(r0);
  return { time: saves ? 'save' : 'pump', run: async (cx) => {
    const G = cx.G, h = cx.self.host || cx.self, src = FX.mem(cx.self), pid = own ? toPlayers(cx, own(cx))[0].id : cx.pid, dur = FX.dur(p, cx);
    const m = { rem: rem ? rem(cx).slice() : src.rem.slice(), imp: imp ? imp(cx).slice() : src.imp.slice(), chosen: src.chosen.slice(), exiled: src.exiled, color: src.color, type: src.type, num: num ? num(cx) : src.num, player: src.player, name: src.name, sv: { ...src.sv, ...(cx.prevented !== undefined ? { PreventedDamage: cx.prevented } : {}) } }, vers = m.rem.filter(o => !isP(o) && !isS(o)).map(o => [o, o.ver]);
    G.emblems.push({ id: G.nextId++, name: h.name, host: h, controller: pid, owner: pid, im, zone: 'command', def: { name: h.name, types: [], sub: [], super: [], oracle: '' }, flags: {}, mods: [], ctr: {}, counters: 0, fx: m, hidden: true, x: cx.x, eot: !dur.perm, ok: (G2) => (!dur.until || dur.until(G2)) && !((p.ExileOnMoved || p.ForgetOnMoved) && vers.length && vers.every(([o, v]) => o.ver !== v) && !m.rem.some(isP)) });
    G.onUpdate(); if (p.SpellDescription) { const t = FX.clean(p.SpellDescription, h); await G.msg(t.length > 220 ? t.slice(0, 217).replace(/\s\S*$/, '') + '...' : t); }
  }, tv: (cx, o) => { if (saves) return FX.X.harm.has(cx.self.name) ? 0.001 * side(cx, o) : FX.saveWorth(cx, o, 999); if (isP(o)) return 0.3 * side(cx, o); if (/CantBlockBy/.test(s0)) return pumpWorth(cx, o, 0, 0, ['unblockable']); if (/CantRegenerate/.test(s0)) return side(cx, o) * 0.2; if (/CantAttack|CantBlock/.test(s0)) return side(cx, o) * (cx.G.active === cx.pid && cx.G.step === 'main1' && /CantBlock/.test(s0) ? 1.5 : 0.1); if (/Untap/.test(r0)) return side(cx, o) * (o.tapped ? 2 : 1); return FX.X.harm.has(cx.self.name) ? 0.3 * side(cx, o) : 0.3; }, gv: (cx) => saves ? FX.fogWorth(cx) * 0.5 : 0.3 };
});
def('SkipPhase', 'Step Phase', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), s = p.Step || p.Phase, k = { Draw: 'skipDraw', Untap: 'skipUntap', BeginCombat: 'skipCombat', Combat: 'skipCombat' }[s] || uns('skip ' + s), t = { skipDraw: 'draw step', skipUntap: 'untap step', skipCombat: 'combat phase' }[k]; return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { q[k] = (q[k] || 0) + 1; await cx.G.msg(`${q.name} will skip the next ${t}.`); } }, tv: (cx, o) => side(cx, o) * 2.3 }; });
def('SkipTurn', 'NumTurns', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumTurns || '1', ab); return { run: async (cx) => { for (const q of toPlayers(cx, who(cx))) { q.skipTurn = (q.skipTurn || 0) + n(cx); await cx.G.msg(`${q.name} will skip ${n(cx) > 1 ? 'the next ' + n(cx) + ' turns' : 'the next turn'}.`); } }, tv: (cx, o) => side(cx, o) * 7 }; });
def('AddTurn', 'NumTurns ExtraTurnDelayedTrigger ExtraTurnDelayedTriggerExcute', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = FX.count(p.NumTurns || '1', ab), dl = p.ExtraTurnDelayedTriggerExcute ? FX.chain(ab.sv[p.ExtraTurnDelayedTriggerExcute], ab) : null; return { run: async (cx) => { const G = cx.G, { self, pid } = cx, turn = G.turn; for (const q of toPlayers(cx, who(cx))) for (let i = 0; i < n(cx); i++) (G.extraTurns = G.extraTurns || []).push(q.id); if (dl) (G.fxDelayed = G.fxDelayed || []).push({ step: 'end', ok: (G2) => G2.turn > turn && G2.active === pid, make: () => FX.trigItem(G, self, pid, dl, {}, 'At the end of the extra turn...') }); await G.msg('An extra turn!'); }, tv: (cx, o) => -side(cx, o) * (dl ? 1 : 8) }; });

// ---- the stack and mana ----
def('Counter', 'TargetValidTargeting Destination RememberCountered RememberCounteredCMC DestroyPermanent LibraryPosition', (p, ab, node) => {
  const who = objsOf(p, ab, node, 'TriggeredSpellAbility'), dest = p.Destination && p.Destination !== 'Graveyard' ? p.Destination.toLowerCase() : null; if (dest && !['exile', 'hand', 'topoflibrary', 'bottomoflibrary', 'battlefield', 'library'].includes(dest)) uns('counter to ' + dest);
  if (p.TargetValidTargeting) { const tv = FX.valid(p.TargetValidTargeting, ab), ex = node.tgt.extra; node.tgt.extra = (G, o, cx, ch) => ex(G, o, cx, ch) && (o.targets || []).some(t => t && tv(G, t.o, cx)); }
  return { time: 'counter', run: async (cx) => { const G = cx.G; for (const s of who(cx).filter(isS)) {
    const c = s.card || s.source, cmc = s.card ? G.cmc(s.card) : 0; if (!await G.counter(s)) { if (s.uncounterable) await G.msg(`${s.name} can't be countered.`); continue; }
    if (p.RememberCountered) pushRem(cx, [c]); if (p.RememberCounteredCMC) FX.mem(cx.self).num = cmc; if (p.DestroyPermanent && s.kind === 'ability' && onBF(c)) await G.destroy(c);
    if (dest && s.kind === 'spell' && !s.copy && c.zone === 'graveyard') { if (dest === 'battlefield') await G.move(c, 'battlefield', { controller: cx.pid }); else await G.move(c, /library/.test(dest) ? 'library' : dest, { bottom: dest === 'bottomoflibrary' || p.LibraryPosition === '-1' }); await G.msg(`${c.name} ${WHERE[/library/.test(dest) ? 'library' : dest]} instead.`); }
  } }, tv: (cx, o) => isS(o) ? side(cx, o) * (o.kind === 'spell' ? Math.max(1.5, cx.G.cmc(o.card) * 1.1 + (o.targets || []).reduce((t, x) => t + (x && x.o && !isP(x.o) && !isS(x.o) && x.o.controller === cx.pid ? 2 : 0), 0)) : 2) : 0 };
});
// "G W" adds both, "Combo G W" adds one of them, "Any" one of any color
FX.manaChoice = (prod) => {
  const pick = (l) => async (cx, pid) => { const o = typeof l === 'function' ? l(cx) : l; if (o.length < 2) return o; const nm5 = o.map(c => (COLOR_NAME_FX[c] || 'colorless').toUpperCase()), dc = cx.G.P(pid).deckColors || [], k = await cx.G.ask(pid, { type: 'choice', prompt: 'Add which mana?', options: nm5, kind: 'fxchoice', best: nm5[Math.max(0, o.findIndex(c => dc.includes(c)))] }); return [o[Math.max(0, nm5.indexOf(k))]]; };
  if (prod === 'Any' || prod === 'Combo Any') return pick(COLORS_FX); if (prod === 'Chosen') return pick((cx) => [FX.mem(cx.self).color || 'W']);
  const m = /^Combo (.+)$/.exec(prod); if (m) { const l = m[1].split(' '); if (l.some(c => !/^[WUBRGC]$/.test(c))) uns('mana ' + prod); return pick(l); }
  const l = prod.split(' '); if (l.some(c => !/^[WUBRGC]$/.test(c))) uns('mana ' + prod); return async () => l;
};
def('Mana', 'Produced Amount', (p, ab, node) => { const who = objsOf(p, ab, node, 'You'), n = FX.count(p.Amount || '1', ab), f = FX.manaChoice(p.Produced || uns('mana')); const unit = /^[WUBRGC]$/.test(p.Produced) ? p.Produced : p.Produced === 'Any' ? 'any' : null; return { mana: true, to: (cx) => toPlayers(cx, who(cx)), units: unit ? (cx) => Array(Math.max(0, n(cx))).fill(unit) : null, run: async (cx) => { const G = cx.G; for (const q of toPlayers(cx, who(cx))) { let t = ''; for (let i = 0, k = n(cx); i < k; i++) if (!FX.spentAlready(cx, node, i)) for (const c of await f(cx, q.id)) { G.addPool(q.id, c, 1); t += `{${c}}`; } if (t) await G.msg(`${q.name} adds ${t}.`); } }, gv: () => 0.3 }; });
if (typeof module !== 'undefined') module.exports = { API };
