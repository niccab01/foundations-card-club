// ===================== AI for translated cards =====================
// Every translated effect can say what it is worth right now (FX.evalPlan); this file turns that into decisions.
'use strict';
{
  const A = typeof AI === 'function' ? AI : require('./ai.js').AI, val = typeof value === 'function' ? value : require('./ai.js').value;
  const best = (l, f) => { let b = null, v = -Infinity; for (const x of l) { const w = f(x); if (w > v) { v = w; b = x; } } return [b, v]; };
  const decide0 = A.prototype.decide, score0 = A.prototype.score;
  const rootOf = (c, v) => v && v.mode !== undefined && c.im.modes ? c.im.modes[v.mode].root : c.im.root;
  A.prototype.decide = function (G, pid, req) {
    const k = req.kind;
    if (req.type === 'target') {
      const s = req.slot || {}, ctx = req.ctx || {};
      if (s.fx) { const [b, v] = best(req.options, o => s.aiTV(G, o, pid, ctx, req.chosen)); return v <= 0 && req.optional ? null : b; }
      const c = ctx.card; if (c && c.im.fxCard && G.hasSub(c, 'Aura')) { const bad = c.im.ai.fxBad, own = (o) => o.controller === pid, l = req.options; return best(l, o => (own(o) !== !!bad ? 100 : 0) + val(G, o) * (G.hasKW(o, 'pacified') && bad ? 0.1 : 1) + (o.tapped ? 0.1 : 0))[0]; }
    }
    if (req.type === 'yesno') {
      if (k === 'fxmay') return true; if (k === 'fxno') return false; if (k === 'fxstay') return !!req.card.flags.holding;
      if (k === 'fxopt') return req.worth === undefined || req.worth >= 0; if (k === 'fxunless') return req.worth > req.price;
    }
    if (req.type === 'card') {
      if (k === 'fxpick') { const [b, v] = best(req.options, req.fxScore); return v <= 0 && req.optional ? null : b; }
      if (k === 'fxDiscard') { const r = decide0.call(this, G, pid, { type: 'card', prompt: 'Discard a card', options: req.options }); return r && req.options.includes(r) ? r : req.options[0]; }
      if (k === 'revealCost') return req.options[0];
    }
    if (req.type === 'choice' && k === 'fxchoice') return req.best;
    if (req.type === 'color' && req.card && req.card.name === 'Dromar, the Banisher') return best(req.options, c => G.battlefield.reduce((t, o) => t + (G.isCreature(o) && G.isColor(o, c) ? (o.controller === pid ? -1 : 1) * val(G, o) : 0), 0))[0];
    if (req.type === 'color' && k === 'fxcolor') { const dc = G.P(pid).deckColors || []; return (req.options || []).includes(dc[0]) ? dc[0] : (req.options || ['W'])[0]; }
    if (req.type === 'number') {
      if (k === 'fxX') { let b = req.min, v = -Infinity; for (let i = req.min; i <= Math.min(req.max, req.min + 30); i++) { const w = req.fxEval(i); if (w > v + 1e-9) { v = w; b = i; } } return b; }
      if (k === 'fxmax') return req.max; if (k === 'fxnum') return Math.min(req.max, Math.max(req.min, 3)); if (k === 'fxshare') return Math.min(req.max, req.share);
      if (req.card && req.v && rootOf(req.card, req.v)) return this.fxBestX(G, pid, req.card, req.v, req.max)[0];
    }
    return decide0.call(this, G, pid, req);
  };
  const XCAP = { 'Read the Runes': 3 };
  A.prototype.fxBestX = function (G, pid, c, v, max) {
    if (XCAP[c.name]) max = Math.min(max, XCAP[c.name]);
    const root = rootOf(c, v), base = { G, self: c, pid, item: { kind: 'spell', v, kicked: v.kicked }, paid: FX.paid() }; let b = 0, bv = -Infinity;
    for (let x = 0; x <= Math.min(max, 25); x++) { const r = FX.evalPlan(root, { ...base, x }, v), w = r ? r.value - x * 0.08 - FX.xPain(G.fxCosts(c, v), x, G, pid) : -99; if (w > bv) { bv = w; b = x; } } return [b, bv];
  };
  const timeOf = (root) => { for (let n = root; n; n = n.sub) if (n.time) return n.time; return null; };
  // turn "worth w, of this kind" into a score for this moment of the turn; 0 = not now
  A.prototype.fxWhen = function (G, pid, time, w, o) {
    const mine = G.active === pid, st = G.step, main = G.canSorcery(pid), top = G.stack[G.stack.length - 1], topOpp = top && top.controller !== pid ? top : null, end = !mine && st === 'end' && !G.stack.length, fight = G.combat && st === 'blockers' && !G.stack.length;
    if (w >= 400) return o.slow && !main ? 0 : 500; if (time === 'counter') return topOpp && w >= 2 ? 55 + w : 0;
    if (topOpp) return time === 'save' && w >= 1.5 ? 50 + w : 0;
    if (o.slow && !main) return 0; const late = (main && st === 'main2') || (o.now && !top), cheap = o.free ? 0.5 : 0;
    switch (time) {
      case 'save': return w >= 1 - cheap ? 40 + w : 0;
      case 'pump': return o.slow ? (st === 'main1' && w >= 1 ? 30 + w : 0) : fight && w >= (o.ability ? 0.5 : 1.8) ? 35 + w : mine && main && st === 'main1' && w >= 1.2 ? 24 + w : 0;
      case 'removal': case 'sweep': return (main || end || (fight && !mine)) && w >= (o.ability ? 1.2 : o.low || 3) - cheap ? 40 + w : 0;
      case 'tap': return w >= (o.ability ? 1.2 : 2.2) ? 30 + w : 0;
      case 'threaten': case 'animate': return main && st === 'main1' && w >= 1.2 ? 30 + w : 0;
      case 'untap': return w >= 0.8 && (end || late || fight) ? 16 + w : 0;
      default: return (late || end || (main && !o.ability && w >= 4)) && w >= (o.ability ? 0.8 : 1) - cheap ? 22 + w : 0;
    }
  };
  // cards that wreck their own side: only when that hurts the opponent more
  const mineN = (G, p) => G.perms(p).filter(c => !c.attachedTo).length, landN = (G, p) => G.lands(p).length;
  const HOLD = {
    'Worldgorger Dragon': (G, p) => G.P(G.opp(p)).life <= 14 && G.creatures(p).length <= 1, 'Phyrexian Dreadnought': () => false, 'Overlaid Terrain': () => false, 'Insidious Dreams': () => false, 'Cannibalize': () => false,
    'Death Pit Offering': (G, p) => !G.creatures(p).length, 'Cataclysm': (G, p) => mineN(G, p) < mineN(G, G.opp(p)) - 2, 'Limited Resources': (G, p) => landN(G, p) <= Math.min(5, landN(G, G.opp(p))),
    'Phyrexian Purge': (G, p) => G.P(p).life > 3 * G.creatures(G.opp(p)).length + 3, 'Natural Emergence': (G, p) => G.perms(p).some(c => G.isType(c, 'Enchantment') && (G.isColor(c, 'R') || G.isColor(c, 'G'))), 'Donate': () => false, 'Ancestral Knowledge': () => false, 'Doomsday': () => false,
    'Bend or Break': (G, p) => landN(G, p) < landN(G, G.opp(p)), 'Keldon Firebombers': (G, p) => landN(G, p) <= landN(G, G.opp(p)), 'Heightened Awareness': (G, p) => G.P(p).hand.length <= 2,
  };
  A.prototype.score = function (G, pid, a) {
    if (a.kind === 'cast' && !a.v.morph && Object.hasOwn(HOLD, a.card.name) && !HOLD[a.card.name](G, pid)) return 0;
    const c = a.card;
    if (a.kind === 'cast' && !a.v.morph && c.im.always && c.im.always.some(w => { let bad = false; FX.each(w.root, n => { if (n.api === 'Sacrifice' && (!n.p.SacValid || n.p.SacValid === 'Self')) bad = true; }); try { return bad && w.cond({ G, self: c, pid, x: 0, paid: FX.paid() }); } catch (e) { return false; } })) return 0; // it would be sacrificed at once
    if (a.kind === 'ability' && a.ab.fx) return this.fxAbility(G, pid, c, a.ab);
    if (a.kind === 'cast' && c.im.fxCard && !a.v.suspend) {
      if (G.stack.length && G.stack[G.stack.length - 1].controller === pid) return 0;
      const v = a.v, root = rootOf(c, v), extra = this.fxExtra(G, pid, c, v); if (root) return this.fxSpell(G, pid, c, v, root, extra);
      if (G.stack.length) return 0; const main = G.canSorcery(pid), bad = c.im.ai && c.im.ai.fxBad;
      if (G.isCreature(c) || v.morph) { if (v.flashed) return 0; const s = score0.call(this, G, pid, { ...a, v: { ...v, kicked: false } }); return s > 0 ? Math.max(0, s + (v.kicked ? 12 : 0) + (v.morph && !G.isCreature(c) ? 0 : 0) - extra * 6) : 0; }
      if (G.isLand(c)) return 0; if (!main && !(c.im.flash && G.active !== pid && G.step === 'end')) return 0;
      if (G.hasSub(c, 'Aura')) {
        const l = G.targetCandidates(c.im.auraTarget || { kind: 'creature' }, pid, [], { self: c, v, card: c }).filter(o => (o.controller === pid) !== !!bad), [b, bv] = best(l, o => G.isCreature(o) ? val(G, o) : 2.5);
        if (!b || (bad && (bv < (G.isCreature(b) ? 4 : 2) || G.battlefield.some(x => x.attachedTo === b && x.im.ai && x.im.ai.fxBad)))) return 0; if (!bad && G.battlefield.filter(x => x.attachedTo === b).length > 1) return 0; return (bad ? 33 + bv : G.step === 'main1' ? 27 : 22) - extra * 4;
      }
      if (G.perms(pid).some(x => x.name === c.name) && !G.isType(c, 'Artifact')) return 0; return G.step === 'main2' || c.im.fxMana ? Math.max(1, 20 + G.cmc(c) - extra * 4) : 0;
    }
    return score0.call(this, G, pid, a);
  };
  A.prototype.fxExtra = function (G, pid, c, v) { const l = G.fxCosts(c, v); if (!l.length) return 0; const cx = { G, self: c, pid, x: 1, paid: FX.paid() }; return l.reduce((t, k) => t + FX.price({ ...k, mana: { g: 0 }, dyn: null }, cx, pid), 0); };
  A.prototype.fxSpell = function (G, pid, c, v, root, extra) {
    const slow = (c.im.modes && c.im.modes[v.mode] && c.im.splitFx ? c.im.modes[v.mode].sorcery : G.isType(c, 'Sorcery')) || false; if (slow && !G.canSorcery(pid)) return 0; let w;
    if (c.def.cost && c.def.cost.X && !v.free && !c.im.fixX) { const base = G.spellCost(pid, c, { ...v, x: 0 }), used = Object.values(base).reduce((x, y) => x + y, 0), mx = Math.floor(Math.max(0, G.availableMana(pid) - used) / (c.im.xMult || 1)); if (mx < 1) return 0; w = this.fxBestX(G, pid, c, v, mx)[1]; }
    else if (c.im.chooseX) w = this.fxBestX(G, pid, c, v, Math.max(0, c.im.chooseX(G, pid, c) | 0))[1];
    else { const r = FX.evalPlan(root, { G, self: c, pid, x: 0, item: { kind: 'spell', v, kicked: v.kicked }, paid: FX.paid() }, v); if (!r) return 0; w = r.value; }
    w -= extra; if (w <= 0) return 0; let low = 0; const time = timeOf(root);
    if (time === 'removal' && w < 3 && w >= 0.9) { // cards that can only hit lands, artifacts or enchantments: those are worth less than creatures, so the bar is lower
      const sl = G.spellSlots(c, v)[0], l = sl ? G.targetCandidates(sl, pid, [], { self: c, card: c, v }) : []; if (l.length && !l.some(o => !o.card && !o.zone || G.isCreature(o))) low = root.unless ? 0.9 : 1.8;
    }
    const s = this.fxWhen(G, pid, time, w, { slow, low, now: !!c.im.onlyWhen }); return s ? s + (v.buyback ? 1 : 0) + (v.flashback ? 0.5 : 0) : 0;
  };
  A.prototype.fxAbility = function (G, pid, c, ab) {
    if (ab.isManaAbility) return 0; if (G.stack.length && G.stack[G.stack.length - 1].controller === pid) return 0; if ((c.flags.turn_fxuse || 0) >= 8) return 0;
    const cx = FX.abCx(G, pid, c), k = ab.fcost; let w, r;
    if (k.x) { const mx = FX.maxX(G, pid, c, ab); w = -1; for (let x = k.xmin; x <= Math.min(mx, 20); x++) { const q = FX.evalPlan(ab.root, { ...cx, x }); if (q) w = Math.max(w, q.value - x * (k.manaX ? 0.1 : 1) - FX.xPain([k], x, G, pid, true)); } } else { r = FX.evalPlan(ab.root, cx); if (!r) return 0; w = r.value; }
    const price = FX.price({ ...k, mana: { g: 0 }, dyn: null }, cx, pid) + Object.values(k.mana).reduce((a, b) => a + b, 0) * 0.08; if (w < 400) w -= price;
    if (w <= 0.05) return 0; const time = timeOf(ab.root);
    // a creature that could attack or block doesn't tap for small gains before the turn is over
    if (k.tap && G.isCreature(c) && G.active === pid && G.step === 'main1' && G.canAttack(c) && w < 3 && !['tap', 'removal'].includes(time)) return 0;
    return this.fxWhen(G, pid, time, w, { slow: ab.sorcery, ability: true, free: !Object.values(k.mana).some(x => x) });
  };
}
