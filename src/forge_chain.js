// ===================== Forge script translator, part 3: effect chains and their targets =====================
'use strict';
// parameters every effect may carry; most are text or AI hints for Forge's own AI and don't change the rules
const COMMON = new Set(('Cost SubAbility SpellDescription StackDescription TgtPrompt ValidTgts ValidTgtsDesc TargetMin TargetMax TargetUnique AILogic AITgts AIPhyrexianPayment AINoRecursiveCheck AIValidTgts AIActivateLast AIPrecon AIXMax AIMaxAmount AITgtsBeforeCostEval AITgtBeforeCostEval AIManaPref AICheckSVar '
  + 'IsCurse Activation SorcerySpeed ActivationPhases ActivationLimit ActivationZone Activator PlayerTurn OpponentTurn PrecostDesc CostDesc Secondary UnlessCost UnlessPayer UnlessSwitched UnlessResolveSubs UnlessAI TargetType TgtZone Defined Hidden IsPresent PresentCompare PresentZone PresentDefined CheckSVar SVarCompare Planeswalker '
  + 'AILifeThreshold ShowCurrentCard NoRedirection AITgtsStrict AICheckSVar RevealTitle TargetsWithSameController TargetsWithDefinedController TargetingPlayer ConditionPhases ConditionNoDifferentColors PresentPlayer CheckSecondSVar CheckThirdSVar ValidAfterStack ConditionDefined ConditionPresent ConditionCompare ConditionCheckSVar ConditionSVarCompare Condition ConditionDescription ConditionPlayerTurn ConditionZone Stackable NonStackingEffect WarnUser References XMin AdditionalDescription Triggers_ NonBasicSpell').split(' '));
FX.clean = (s, c) => String(s || '').replace(/CARDNAME|EFFECTSOURCE/g, c ? c.name : 'it').replace(/NICKNAME/g, c ? c.name.split(',')[0] : 'it').replace(/\\n/g, ' ').replace(/ABILITY/g, '').trim();

// ---- conditions: IsPresent / CheckSVar on abilities and triggers, Condition... on effects ----
FX.namedCond = (c) => {
  let m; if (c === 'Threshold') return (cx) => cx.G.threshold(cx.pid); if (c === 'Hellbent') return (cx) => !cx.G.P(cx.pid).hand.length;
  if (c === 'Kicked') return (cx) => FX.kicked(cx); if (c === 'NotKicked') return (cx) => !FX.kicked(cx); if (c === 'PlayerTurn') return (cx) => cx.G.active === cx.pid; if (c === 'NotPlayerTurn') return (cx) => cx.G.active !== cx.pid;
  if ((m = /^Kicked (\d)$/.exec(c))) { const i = +m[1] - 1; return (cx) => { const k = cx.item && cx.item.kind === 'spell' ? cx.item.v.k : cx.self.flags.k; return !!k && !!k[i]; }; }
  return uns('condition ' + c);
};
FX.presence = (p, ab, eff) => {
  const tests = [], pres = eff ? p.ConditionPresent : p.IsPresent, comp = eff ? p.ConditionCompare : p.PresentCompare, zone = (eff ? p.ConditionZone : p.PresentZone) || 'Battlefield', defd = eff ? p.ConditionDefined : p.PresentDefined, sv = eff ? p.ConditionCheckSVar : p.CheckSVar, named = eff ? p.Condition : p.Activation || p.Condition;
  if (pres) {
    const v = FX.valid(pres, ab), c = FX.compare(comp || 'GE1', ab), d = defd ? FX.defined(defd, ab) : null; if (!['Battlefield', 'Graveyard', 'Hand', 'Exile', 'Library', 'Stack'].includes(zone)) uns('present zone ' + zone);
    tests.push((cx) => c((d ? d(cx) : zone === 'Stack' ? cx.G.stack : zone === 'Battlefield' ? cx.G.battlefield : [].concat(...cx.G.players.map(q => q[zone.toLowerCase()]))).filter(o => v(cx.G, o, cx) && (!p.PresentPlayer || eff || (o.zone === 'battlefield' ? o.controller : o.owner) === cx.pid)).length, cx));
  } else if (defd) uns('condition defined alone');
  if (sv) { const x = FX.count(sv, ab), c = FX.compare((eff ? p.ConditionSVarCompare : p.SVarCompare) || 'GE1', ab); tests.push((cx) => c(x(cx), cx)); }
  if (named) tests.push(FX.namedCond(named));
  if (!eff && p.LifeTotal) { const c = FX.compare(p.LifeAmount, ab); if (p.LifeTotal !== 'You') uns('life total of'); tests.push((cx) => c(cx.G.P(cx.pid).life, cx)); }
  if (!eff && p.IsPresent2) { const v = FX.valid(p.IsPresent2, ab), c = FX.compare(p.PresentCompare2 || 'GE1', ab); tests.push((cx) => c(cx.G.battlefield.filter(o => v(cx.G, o, cx)).length, cx)); }
  if (!eff) for (const k of ['CheckSecondSVar', 'CheckThirdSVar']) if (p[k]) { const x = FX.count(p[k], ab); tests.push((cx) => x(cx) >= 1); }
  if (eff && p.ConditionPhases) { const l = p.ConditionPhases.split(',').map(x => FX.STEP[x.trim()] || uns('condition phases')); tests.push((cx) => l.includes(cx.G.step)); }
  if (eff && p.ConditionNoDifferentColors) { const d = FX.defined(p.ConditionNoDifferentColors, ab); tests.push((cx) => { const l = d(cx).map(c => cx.G.colorsOf(c).slice().sort().join('')); return l.every(x => x === l[0]); }); }
  if (eff ? p.ConditionPlayerTurn : p.PlayerTurn) { const w = (eff ? p.ConditionPlayerTurn : p.PlayerTurn) === 'True'; tests.push((cx) => (cx.G.active === cx.pid) === w); }
  if (!eff && p.OpponentTurn) tests.push((cx) => cx.G.active !== cx.pid);
  return tests.length ? (cx) => tests.every(t => t(cx)) : null;
};

// ---- building a chain: an effect, its targets, and the effects that follow it ----
FX.chain = (raw, ab) => {
  if (raw === undefined) uns('missing ability'); const p = typeof raw === 'string' ? FX.parse(raw) : raw, api = p.DB || p.AB || p.SP || p.ST || uns('no effect in: ' + String(raw).slice(0, 40));
  if ((ab.guard || 0) > 40) uns('ability loop'); ab = { ...ab, guard: (ab.guard || 0) + 1 };
  const A = API[api]; if (!A) uns('effect ' + api); if (FX.X.fix[api]) { const q = { ...p }; FX.X.fix[api](q, ab); for (const k in p) if (!(k in q)) delete p[k]; Object.assign(p, q); }
  for (const k in p) if (!['DB', 'AB', 'SP', 'ST', '__act'].includes(k) && !COMMON.has(k) && !A.keys.has(k)) uns(`${api} parameter ${k}`);
  const node = { api, p, kids: [] };
  if (p.PresentPlayer && p.PresentPlayer !== 'You') uns('present player'); if (p.DB && p.Cost) uns('cost on a follow-up effect');
  if (p.ValidTgts) {
    const v = FX.valid(p.ValidTgts, ab), kinds = [...v.kinds], playerOnly = kinds.every(k => k === 'player');
    const z = p.TgtZone || (api === 'Counter' || api === 'CopySpellAbility' || p.TargetType ? 'Stack' : /^ChangeZone/.test(api) && p.Hidden !== 'True' && !playerOnly ? (p.Origin || 'Battlefield') : 'Battlefield'), zones = z.split(',').map(s => s.trim().toLowerCase());
    for (const w of zones) if (!['battlefield', 'graveyard', 'stack', 'exile'].includes(w)) uns('target zone ' + z); if (p.TargetMin === 'OneEach') uns('one of each');
    const twd = p.TargetsWithDefinedController ? FX.defined(p.TargetsWithDefinedController, ab) : null, own = (o) => isP(o) ? o.id : o.zone === 'battlefield' ? o.controller : o.owner; let vas = null; if (p.ValidAfterStack) { const m = /^Ability\.IsTargeting Player\.HasCardsInHand_Card_GE(\w+)$/.exec(p.ValidAfterStack) || (FX.X.vas[p.ValidAfterStack] ? null : uns('valid after stack')), y = m ? FX.count(m[1], ab) : null; vas = m ? (G, o, cx) => o.hand.length >= y(cx) : FX.X.vas[p.ValidAfterStack](ab); }
    node.tgt = { extra: (G, o, cx, chosen) => (!twd || twd(cx).some(q => own(o) === own(q))) && (!vas || vas(G, o, cx)) && (!p.TargetsWithSameController || !chosen || !chosen.length || own(chosen[0]) === own(o)), by: p.TargetingPlayer ? FX.defined(p.TargetingPlayer, ab) : null, v, tt: p.TargetType ? FX.valid(p.TargetType, ab) : null, min: p.TargetMin !== undefined ? FX.count(p.TargetMin, ab) : () => 1, max: p.TargetMax !== undefined ? FX.count(p.TargetMax, ab) : () => 1, zones, playerOnly, kinds,
      prompt: p.TgtPrompt ? FX.clean(p.TgtPrompt).replace(/^Select /, 'Choose ') : 'Choose ' + (p.ValidTgts.split(',').map(s => s.split('.')[0].toLowerCase()).join(' or ').replace(/^any$/, 'any target')) };
  }
  Object.assign(node, A.make(p, ab, node));
  node.cond = FX.presence(p, ab, true); node.kickOnly = p.Condition === 'Kicked' ? true : /^Kicked \d$/.test(p.Condition || '') ? +p.Condition.slice(7) : false;
  if (p.UnlessCost) {
    const cost = FX.cost(p.UnlessCost, ab); if (cost.manaX) { cost.x = cost.parts.some(q => q.isX); cost.manaX = false; cost.dyn = (cost.dyn || []).concat((cx) => (cx.x || 0) * (cost.xn || 1)); }
    const who = p.UnlessPayer ? FX.defined(p.UnlessPayer, ab) : FX.defined('TargetedController', ab); if (cost.tap || cost.untap || cost.x) uns('unless cost ' + p.UnlessCost);
    if (p.UnlessResolveSubs && !['WhenPaid', 'WhenNotPaid'].includes(p.UnlessResolveSubs)) uns('unless subs'); node.unless = { cost, who, sw: p.UnlessSwitched === 'True', subs: p.UnlessResolveSubs };
  }
  // an effect of a trigger that starts with a cost: "you may pay {1}. If you do, ..."
  if (p.AB && !p.__act && p.Cost && p.Cost !== '0') { if (p.UnlessCost) uns('two costs'); const cost = FX.cost(p.Cost, ab); if (cost.tap || cost.untap || (cost.x && (!cost.manaX || cost.parts.length))) uns('trigger cost ' + p.Cost); node.unless = { x: cost.manaX, cost, who: FX.defined('You'), sw: true, subs: 'WhenPaid' }; }
  if (p.SubAbility) { if (ab.sv[p.SubAbility] === undefined) uns('svar ' + p.SubAbility); node.sub = FX.chain(ab.sv[p.SubAbility], ab); }
  return node;
};
FX.each = (n, f) => { for (let x = n; x; x = x.sub) { f(x); for (const k of x.kids) FX.each(k, f); } };
FX.hasTgt = (n) => { let r = false; FX.each(n, x => { if (x.tgt) r = true; }); return r; };

// ---- targets ----
// the target slots of a chain, in the shape the engine expects
const slotCx = (cx, G, pid, ctx, chosen) => {
  const d = (ctx && ctx.data) || {}, s = (ctx && (ctx.source || ctx.card || ctx.self)) || cx.self;
  return { G, self: cx.self && (cx.self.host || cx.self.im && cx.self.zone === 'command') ? cx.self : s, pid, item: ctx && ctx.id ? ctx : null, t: d.t || cx.t, x: d.x !== undefined ? d.x : ctx && ctx.x !== undefined ? ctx.x : cx.x, paid: d.paid || cx.paid, delRem: cx.delRem, chooser: cx.chooser, targeted: (chosen && chosen.length ? chosen : (ctx && ctx.targets) || []).filter(Boolean).map(t => t.o), parentTarget: [] };
};
const HARM = new Set(['DealDamage', 'DamageAll', 'Destroy', 'DestroyAll', 'Tap', 'TapAll', 'Mill', 'Discard', 'ChangeZoneAll', 'LoseLife', 'Sacrifice', 'SacrificeAll', 'GainControl', 'PeekAndReveal', 'Debuff', 'SkipTurn', 'SkipPhase']);
FX.slots = (root, cx, v) => {
  const out = [];
  // what the effect before the one now looking for targets has already been given
  const before = (slots, chosen, n, ctx) => { if (!chosen || !chosen.length) chosen = ctx && ctx.targets; if (!chosen) return []; let f = slots.findIndex(x => x && x.fx === n); if (f < 1) return []; const m = slots[f - 1].fx; return chosen.filter((x, i) => x && i < f && slots[i].fx === m).map(x => x.o); };
  for (let n = root; n; n = n.sub) {
    if (!n.tgt || (v && n.kickOnly && !(n.kickOnly === true ? v.kicked : v.k && v.k[n.kickOnly - 1]))) continue;
    const T = n.tgt, mx = Math.max(0, Math.min(12, T.max(cx))), mn = Math.min(mx, T.min(cx)), group = [], K = T.kinds;
    const kind = T.zones.length === 1 && T.zones[0] === 'stack' ? 'fxstack' : T.zones.length === 1 && T.zones[0] === 'graveyard' ? 'gy' : T.playerOnly ? 'player' : K.length === 1 && K[0] === 'creature' && T.zones.length === 1 ? 'creature' : K.length === 1 && K[0] === 'any' ? 'any' : 'fxany';
    for (let i = 0; i < mx; i++) {
      const sl = { prompt: T.prompt + (mx > 1 ? ` (${mn < mx ? 'up to ' : ''}${mx - i})` : ''), kind, zones: T.zones, optional: i >= mn, distinct: false, fx: n }; if (T.by) { const q = FX.toPlayers(cx, T.by(cx))[0]; if (q) sl.by = q.id; }
      group.push(sl);
      sl.filter = (G, o, pid, chosen, ctx) => {
        const slots = (ctx && ctx.slots) || out; if (chosen) for (let j = 0; j < chosen.length; j++) if (chosen[j] && chosen[j].o === o && (group.includes(slots[j]) || n.p.TargetUnique)) return false;
        const c2 = slotCx(cx, G, pid, ctx, chosen); c2.parentTarget = before(slots, chosen, n, ctx); if (T.tt && !T.tt(G, o, c2)) return false; const mates = chosen && (T.v, n.p.TargetsWithSameController) ? chosen.filter((x, j) => x && group.includes(slots[j])).map(x => x.o) : null; return T.v(G, o, c2) && T.extra(G, o, c2, mates);
      };
      // for the AI: this effect on that object, plus the later effects that refer back to it
      sl.aiTV = (G, o, pid, ctx, chosen) => {
        const c2 = slotCx(cx, G, pid, ctx, chosen); c2.own = [o]; c2.mates = (chosen || []).filter((x, j) => x && (((ctx && ctx.slots) || out)[j] || {}).fx === n).map(x => x.o); c2.targeted = [o]; c2.parentTarget = before((ctx && ctx.slots) || out, chosen, n, ctx); let t = 0;
        for (let y = n; y; y = y.sub) { if (y !== n && (y.tgt || !y.p.Defined || !/^(Targeted|ParentTarget|ThisTargeted)/.test(y.p.Defined))) { if (y !== n && y.tgt) break; continue; } if (!y.tv) { if (y === n && y.gv) try { t += y.gv(c2) || 0; } catch (e) { /* not known yet */ } continue; } try { t += y === n ? y.tv(c2, o) : FX.defined(y.p.Defined)(c2).reduce((a, z) => a + y.tv(c2, z), 0); } catch (e) { /* depends on something not known yet */ } }
        // worth nothing right now, but it needs a target: harmful effects still go to the opponent's side, the others to mine
        return t || sl.optional ? t : side(c2, o) * (HARM.has(n.api) || n.p.IsCurse || (n.api === 'Effect' && FX.X.harm.has(c2.self.name)) ? 1 : -1) * 0.001;
      };
      out.push(sl);
    }
  }
  return out;
};
// split an item's chosen targets among the chain's effects (only the ones still legal)
FX.bind = (G, item) => { const map = new Map(); (item.slots || []).forEach((s, i) => { if (!s.fx) return; if (!map.has(s.fx)) map.set(s.fx, []); const o = G.tv(item, i); if (o) map.get(s.fx).push(o); }); return map; };

// ---- running a chain ----
FX.run = async (root, cx) => {
  const G = cx.G; let last = cx.targeted || [], parent = cx.parentTarget || [];
  for (let n = root; n; n = n.sub) {
    if (G.over) return;
    let own = null; if (n.tgt) { own = (cx.bound && cx.bound.get(n)) || []; parent = last; last = own; }
    const c = { ...cx, own, targeted: last, parentTarget: n.tgt ? parent : parent.length ? parent : last, allT: cx.bound ? [...cx.bound.values()].flat() : last }; let stop = false;
    if (n.cond && !n.cond(c)) continue;
    if (n.unless && n.unless.x) { // "you may pay {X}"
      const base = n.unless.cost.mana; let mx = 0; while (mx < 40 && G.planPayment(c.pid, { ...base, g: base.g + mx + 1 })) mx++; const k = mx ? await G.ask(c.pid, { type: 'number', prompt: `${c.self.name}: pay {X}? (0 = no)`, min: 0, max: mx, card: c.self.host || c.self, kind: 'fxX', fxEval: (q) => q ? FX.evalNode(n, { ...c, x: q }) - q * 0.05 : 0 }) | 0 : 0; if (k <= 0 || k > mx) return;
      await G.payPlan(G.planPayment(c.pid, { ...base, g: base.g + k })); await G.msg(`${G.P(c.pid).name} pays {${k}}.`); c.x = cx.x = k; await n.run(c); continue;
    }
    if (n.unless) {
      let paid = false;
      for (const q of FX.toPlayers(c, n.unless.who(c))) {
        const pc = { ...c, pid: c.pid, paid: FX.paid() }, cost = n.unless.cost; if (!FX.canPay(cost, pc, q.id)) continue;
        const txt = FX.costText({ ...cost, mana: FX.manaOf(cost, pc) }), w = FX.evalNode(n, c) * (q.id === c.pid ? 1 : -1) * (n.unless.sw ? 1 : -1);
        if (await G.ask(q.id, { type: 'yesno', prompt: `${c.self.name}: ${/^\{/.test(txt) ? 'pay ' + txt : txt} ${n.unless.sw ? 'to use its effect' : 'to stop its effect'}?`, kind: 'fxunless', card: c.self.host || c.self, worth: w, price: FX.price(cost, pc, q.id) }) && await FX.pay(cost, pc, q.id)) { paid = true; c.paid = cx.paid = pc.paid; await G.msg(`${q.name} pays (${txt}).`); break; }
      }
      if (n.unless.subs) stop = (n.unless.subs === 'WhenPaid') !== paid;
      if (paid !== n.unless.sw) { if (stop) return; continue; }
    }
    await n.run(c); if (c.x !== cx.x) cx.x = c.x; if (stop) return;
  }
};

// ---- for the AI ----
// how much paying a cost hurts, on the same scale as the values of effects
// what X costs the AI besides mana: life (never the last few points) and cards; `counted` when 1 per X was already taken off
FX.xPain = (costs, x, G, pid, counted) => { let t = 0; for (const k of costs) for (const q of k.parts) if (q.isX) { if (q.life) { if (x > Math.max(0, G.P(pid).life - 5)) return 99; t += x * (counted ? 0 : 0.6) + Math.max(0, x - 6) * 2.5; } else if (!counted && /^Disc/.test(q.k)) t += x * 1.5; else if (q.k === 'Sac') t += x * (counted ? 1.3 : 2.3); } return t; };
FX.price = (cost, cx, pid) => {
  const G = cx.G, m = FX.manaOf(cost, cx); let t = Object.values(m).reduce((a, b) => a + b, 0) * 0.35;
  for (const p of cost.parts) {
    const n = p.isX || !p.n ? 1 : p.n(cx); if (p.k === 'SacSelf' || (p.self && p.k !== 'DiscSelf')) t += p.k === 'Return' ? 1.5 : cx.self.zone === 'battlefield' ? FXV(G, cx.self) : 1; else if (p.k === 'DiscSelf') t += 1.5;
    else if (p.k === 'Sac' || p.k === 'Exile') { const l = p.list(cx, pid).map(c => G.isLand(c) && !G.isCreature(c) ? (G.lands(pid).length > 6 ? 1.2 : 2.6) : FXV(G, c)).sort((a, b) => a - b); t += l.slice(0, n).reduce((a, b) => a + b, 0) + 0.3; }
    else if (p.k === 'Discard') t += (p.label === 'discard your hand' ? G.P(pid).hand.length : n) * (G.P(pid).hand.some(c => G.isLand(c)) && G.lands(pid).length >= 5 ? 1.2 : 2); else if (p.k === 'ExileFromHand') t += n * 2.2;
    else if (p.life) t += n * (G.P(pid).life <= n ? 100 : G.P(pid).life > 12 ? 0.35 : 0.8); else if (p.k === 'Return') t += n * 1.5; else if (p.k === 'SubCounter') t += n * (p.ctr === 'p1' ? 1.8 : 0.3); else if (p.k === 'tapXType') t += n * 0.4; else t += n * 0.3;
  }
  return t;
};
const PLAYERY = new Set(['GainLife', 'LoseLife', 'SetLife', 'LosesGame', 'Draw', 'Discard', 'Mill', 'Dig', 'DigUntil', 'SkipPhase', 'SkipTurn', 'AddTurn', 'RevealHand', 'Reveal', 'RearrangeTopOfLibrary']);
FX.evalNode = (n, cx) => {
  try {
    if (n.cond && !n.cond({ ...cx, targeted: cx.targeted || [] })) return 0; let r = 0;
    if (n.tgt && n.tv && !n.defFirst) r = (cx.own || []).reduce((t, o) => t + n.tv(cx, o), 0); else if (n.gv) r = n.gv(cx);
    else if (n.tv) { const you = cx.G.P(cx.pid), self = cx.self.host || cx.self, d = n.p.Defined ? FX.defined(n.p.Defined)(cx) : PLAYERY.has(n.api) || (n.api === 'Sacrifice' && n.p.SacValid && n.p.SacValid !== 'Self') || (n.api === 'ChangeZone' && (n.p.ChangeType || n.p.Hidden || /Library|Hand/.test(n.p.Origin || ''))) ? [you] : [self]; r = d.reduce((t, o) => t + n.tv(cx, o), 0); }
    return Number.isFinite(r) ? r : 0;
  } catch (e) { FX.aiErr(e, n.api); return 0; }
};
// problems while judging an effect never stop a game; the simulations list them
FX.aiErrs = {}; FX.aiErr = (e, w) => { const k = w + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' '); FX.aiErrs[k] = (FX.aiErrs[k] || 0) + 1; };
FX.evalChain = (root, cx) => { let t = 0; for (let n = root; n; n = n.sub) t += FX.evalNode(n, cx); return t; };
// pick the best targets greedily and add everything up; null when there is no legal target
FX.evalPlan = (root, cx, v) => {
  const G = cx.G, slots = FX.slots(root, cx, v), chosen = [], ctx = { self: cx.self, v, data: { x: cx.x, t: cx.t }, slots }, by = new Map();
  for (const s of slots) {
    const c = G.targetCandidates(s, cx.pid, chosen, ctx); let b = null, bv = -Infinity; for (const o of c) { const w = s.aiTV(G, o, cx.pid, ctx, chosen); if (w > bv) { bv = w; b = o; } }
    if (!b && !s.optional) return null; if (!b || (s.optional && bv <= 0)) { chosen.push(null); continue; } chosen.push({ o: b }); if (!by.has(s.fx)) by.set(s.fx, []); by.get(s.fx).push(b);
  }
  let t = 0, last = [];
  for (let n = root; n; n = n.sub) {
    if (n.kickOnly && v && !v.kicked) continue; const own = n.tgt ? by.get(n) || [] : null; if (own) last = own; const c = { ...cx, own, targeted: last, parentTarget: last }; let w = FX.evalNode(n, c);
    if (n.unless) { let q; try { q = FX.toPlayers(cx, n.unless.who(c))[0]; } catch (e) { q = null; } const can = q && FX.canPay(n.unless.cost, { ...c, paid: FX.paid() }, q.id); if (n.unless.sw) w = can ? Math.max(0, w - FX.price(n.unless.cost, c, cx.pid) * (q.id === cx.pid ? 1 : 0)) : 0; else if (can) w = q.id === cx.pid ? Math.max(w, -FX.price(n.unless.cost, c, q.id)) : w * 0.45; }
    t += w;
  }
  return { value: t, by };
};
