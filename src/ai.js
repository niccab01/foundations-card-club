// ===================== AI opponent =====================
'use strict';

const HOSTILE = new Set(['Assassinate', 'Sudden Death', 'Ground Rift', 'Krosan Grip', 'Molder', 'Feebleness', 'Gaze of Justice', 'Errant Doomsayers', "D'Avenant Healer", 'Quilled Sliver', 'Icatian Javelineers', 'Serrated Arrows', 'Riftwing Cloudskate', 'Clockwork Hydra', 'Pentarch Paladin', 'Cloudchaser Kestrel', 'Harmonic Sliver', 'Avoid Fate', 'Gustcloak Cavalier', 'Deathspore Thallid', 'Ignite Memories', 'Grapeshot', 'Rift Bolt', 'Giant Oyster', 'Joust Through', 'Prayer of Binding', 'Banishing Light', 'Pacifism', 'Starlight Snare', 'Uncharted Voyage', 'Bigfin Bouncer', 'Unsummon', 'Eaten Alive', "Hero's Downfall", 'Burst Lightning', 'Drakuseth, Maw of Flames', 'Scorching Dragonfire', 'Incinerating Blast', 'Broken Wings', 'Affectionate Indrik', 'Gatekeeper of Malakir', 'Kalastria Highborn', 'Vengeful Bloodwitch', 'Fanatical Firebrand', 'Cathar Commando', 'Thrashing Brontodon', 'Refute']);
const DMG = { 'Grapeshot': 1, 'Rift Bolt': 3, 'Clockwork Hydra': 1, "D'Avenant Healer": 1, 'Quilled Sliver': 1, 'Icatian Javelineers': 1, 'Sudden Death': 4, 'Serrated Arrows': 1, 'Deathspore Thallid': 1,  'Joust Through': 3, 'Burst Lightning': 2, 'Scorching Dragonfire': 3, 'Incinerating Blast': 6, 'Fanatical Firebrand': 1, 'Drakuseth, Maw of Flames': 4 };
const DESTROY = new Set(['Eaten Alive', "Hero's Downfall", 'Uncharted Voyage', 'Unsummon', 'Bigfin Bouncer', 'Pacifism', 'Starlight Snare', 'Banishing Light', 'Prayer of Binding']);

function value(G, c) {
  if (!c) return 0;
  if (c.life !== undefined) return 0;
  if (c.kind === 'spell') return G.cmc(c.card) * 2;
  if (G.isCreature(c)) {
    const p = c.zone === 'battlefield' ? G.power(c) : (typeof c.def.p === 'number' ? c.def.p : 2);
    const t = c.zone === 'battlefield' ? G.toughness(c) : (typeof c.def.t === 'number' ? c.def.t : 2);
    let v = Math.max(0, p) * 1.6 + Math.max(0, t) * 0.8;
    const kw = (k) => c.zone === 'battlefield' ? G.hasKW(c, k) : (c.im.kw || []).includes(k);
    if (kw('flying')) v += 1.5 + p * 0.3;
    if (kw('deathtouch')) v += 2;
    if (kw('lifelink')) v += 1 + p * 0.2;
    if (kw('first strike')) v += 1;
    if (kw('double strike')) v += p;
    if (kw('trample')) v += 0.5;
    if (kw('vigilance')) v += 0.5;
    if (kw('hexproof')) v += 1;
    if (kw('defender')) v -= p * 1.6 + 1;
    if (c.zone === 'battlefield' && G.hasKW(c, 'pacified')) v *= 0.15;
    if (c.im.abilities) v += 1;
    if (c.im.triggers) v += 1;
    if (c.def.super.includes('Legendary')) v += 1.5;
    return v + G.cmc(c) * 0.3;
  }
  if (G.isLand(c)) return 0.5;
  if (c._linked) return value(G, c._linked);
  if (c.attachedTo) return 2;
  return G.cmc(c) * 1.2;
}
const lethalNeeded = (G, c) => Math.max(0, G.toughness(c) - c.damage);
const kills = (G, src, srcPow, tgt) => srcPow > 0 && (srcPow >= lethalNeeded(G, tgt) || G.hasKW(src, 'deathtouch'));

function bestBy(list, f) { let b = null, bv = -Infinity; for (const x of list) { const v = f(x); if (v > bv) { bv = v; b = x; } } return b; }

class AI {
  constructor(opts = {}) { this.opts = opts; }

  async choose(G, pid, req) {
    try { return this.decide(G, pid, req); }
    catch (e) { console.error('AI error', e); if (req.type === 'priority') return { kind: 'pass' }; return null; }
  }

  decide(G, pid, req) {
    switch (req.type) {
      case 'priority': return this.priority(G, pid, req.actions);
      case 'target': return this.target(G, pid, req);
      case 'attackers': return this.attackers(G, pid, req.candidates, req.planeswalkers);
      case 'blockers': return req.candidates.some(c => c.controller !== pid) ? [] : this.blockers(G, pid, req.attackers, req.candidates); // choosing the opponent's blocks (Melee): none
      case 'yesno': return this.yesno(G, pid, req);
      case 'card': return this.card(G, pid, req);
      case 'color': return (req.kind === 'paladin' || req.kind === 'runes') ? this.oppMainColor(G, pid) : (G.P(pid).deckColor || 'W');
      case 'choice': return this.choice(G, pid, req);
      case 'number': {
        if (req.kind === 'bandDamage') return this.bandDamage(G, pid, req);
        if (req.kind === 'abilityX' && req.card && req.card.name === 'Crypt Rats') return this.cryptX(G, pid, req.card, req.max);
        if (req.kind === 'remedyN') return req.max;
        if (req.kind === 'divide' && req.target) { const t = req.target; const need = t.life !== undefined ? req.max : G.isCreature(t) ? Math.max(1, G.toughness(t) - t.damage) : ((t.ctr && t.ctr.loyalty) || 1); return Math.max(req.min, Math.min(req.max, need)); }
        if (req.card && req.card.name === 'Molder') { const ts = G.perms(G.opp(pid)).filter(x => (G.isType(x, 'Artifact') || G.isType(x, 'Enchantment')) && G.cmc(x) <= req.max); const t = bestBy(ts, x => value(G, x)); return t ? G.cmc(t) : 0; }
        return req.max;
      }
    }
    return null;
  }

  // ---------------- targets ----------------
  target(G, pid, req) {
    const opts = req.options, ctx = req.ctx || {};
    const name = ctx.aiName || (ctx.card ? ctx.card.name : (ctx.source ? ctx.source.name : (ctx.self ? ctx.self.name : '')));
    const idx = ctx.slots ? ctx.slots.indexOf(req.slot) : 0;
    const opp = G.opp(pid), oppP = G.P(opp);
    const mine = opts.filter(o => (o.life !== undefined ? o.id === pid : (o.kind ? o.controller === pid : o.controller === pid)));
    const theirs = opts.filter(o => !mine.includes(o));
    let friendly = !HOSTILE.has(name) || (name === 'Bite Down' && idx === 0) || (name === 'Primal Might' && idx === 0) || (name === 'Bushwhack' && idx === 0);
    if (ctx.card && ctx.card.im.ai && /^aura(Bad|Steal)$/.test(ctx.card.im.ai.kind)) friendly = false;
    if (req.slot && req.slot.hostile !== undefined) friendly = !req.slot.hostile;
    if (req.slot && req.slot.kind === 'gyAny') { const th = opts.filter(c => c.owner !== pid); const own = opts.filter(c => c.owner === pid && G.isCreature(c)); return bestBy(th.length ? th : own, c => value(G, c)) || (req.optional ? null : opts[0]); }
    if (req.slot && req.slot.kind === 'perm' && friendly) { const m = opts.filter(o => o.controller === pid); return bestBy(m, c => value(G, c)) || (req.optional ? null : opts[0]); }
    const hostileFight = (name === 'Bite Down' || name === 'Primal Might' || name === 'Bushwhack') && idx === 1;
    if (name === 'Divine Congregation') return bestBy(opts, p => G.creatures(p.id).length);
    if (name === 'Careful Consideration') return mine[0] || opts[0];
    if (name === 'Clockspinning' || name === "Jhoira's Timebug") return bestBy(opts, c => (c.suspended && c.owner === pid ? 10 - (c.ctr.time || 0) : 0) + (c.suspended && c.owner !== pid ? 2 : 0));
    if (name === 'Cloudchaser Kestrel' || name === 'Harmonic Sliver') { const th = theirs.filter(c => c.life === undefined); if (th.length) return bestBy(th, c => value(G, c) + (c._linked ? value(G, c._linked) : 0)); return bestBy(opts, c => -value(G, c)); }
    if (name === 'Riftwing Cloudskate') { const th = theirs.filter(c => c.life === undefined && !G.isLand(c)); if (th.length) return bestBy(th, c => value(G, c)); return bestBy(theirs.length ? theirs : opts, c => G.isLand(c) ? 1 : 0); }
    if (name === 'Gustcloak Cavalier') { const th = theirs.filter(c => c.life === undefined && !c.tapped); return bestBy(th, c => value(G, c)) || null; }
    if (name === 'Errant Doomsayers') { const th = theirs.filter(c => c.life === undefined); return bestBy(th, c => value(G, c)) || opts[0]; }
    if (name === 'Giant Oyster') { const th = theirs.filter(c => c.life === undefined); return bestBy(th, c => value(G, c)) || opts[0]; }
    if (name === "Jhoira's Timebug") return bestBy(mine.filter(c => c.suspended), c => -(c.ctr.time || 0)) || opts[0];
    if (name === 'Savage Thallid' || name === 'Thallid Germinator' || name === 'Zhalfirin Commander' || name === 'Pendelhaven' || name === 'Strength in Numbers' || name === 'Might of Old Krosa') {
      const inCombat = mine.filter(c => G.isAttacking(c) || G.isBlocking(c));
      return bestBy(inCombat.length ? inCombat : mine, c => value(G, c)) || opts[0];
    }
    if (req.slot && req.slot.kind === 'gy') return bestBy(opts, c => value(G, c) + (G.isLand(c) ? -1 : 0));
    if (req.slot && req.slot.kind === 'spell') return bestBy(theirs, s => value(G, s)) || (req.optional ? null : opts[0]);
    if (req.slot && req.slot.kind === 'player' && /draws? |gains? /.test(req.slot.prompt || req.prompt || '') && !/discard|lose/.test(req.slot.prompt || '')) return mine[0] || opts[0]; // "target player draws four cards"
    if (req.slot && req.slot.kind === 'player') return theirs[0] || (req.optional ? null : opts[0]);
    if (hostileFight) {
      const mineT = req.chosen && req.chosen[0] && req.chosen[0].o;
      let pow = mineT ? G.power(mineT) : 2;
      if (name === 'Primal Might') pow += ctx.x || 0;
      const killable = theirs.filter(c => mineT ? kills(G, mineT, pow, c) : true);
      return bestBy(killable.length ? killable : theirs, c => value(G, c)) || null;
    }
    if (name === 'Broken Wings' || name === 'Cathar Commando' || name === 'Thrashing Brontodon') {
      const score = (c) => {
        if (c.controller !== pid) { if (c._linked) return value(G, c._linked) + 1; if (G.isCreature(c)) return value(G, c); if (c.attachedTo && c.attachedTo.controller !== pid) return 4; return 1; }
        if (c.attachedTo && c.attachedTo.controller === pid && c.im.ai && c.im.ai.kind === 'auraBad') return value(G, c.attachedTo);
        return -10;
      };
      const b = bestBy(opts, score); return score(b) > 0 ? b : (req.optional ? null : b);
    }
    if (!friendly) {
      const dmg = DMG[name] || (req.slot && req.slot.dmg) || (name === 'Burst Lightning' && ctx.kicked ? 4 : 0) || (name === 'Drakuseth, Maw of Flames' ? (idx === 0 ? 4 : 3) : 0);
      const dmgN = name === 'Burst Lightning' ? (ctx.kicked ? 4 : 2) : dmg;
      const oppPlayer = theirs.find(o => o.life !== undefined);
      if (dmgN && oppPlayer && oppP.life <= dmgN) return oppPlayer;
      let creatures = theirs.filter(o => o.life === undefined && o.zone === 'battlefield');
      if (name === 'Pacifism' || name === 'Starlight Snare') creatures = creatures.filter(c => !G.hasKW(c, 'pacified') && !G.battlefield.some(a => a.attachedTo === c && a.im.lockUntap));
      if (dmgN) {
        const killable = creatures.filter(c => c.dt || dmgN >= lethalNeeded(G, c));
        const b = bestBy(killable, c => value(G, c));
        if (b && value(G, b) >= 2) return b;
        if (oppPlayer) return oppPlayer;
        if (b) return b;
      }
      if (name === 'Affectionate Indrik') {
        const self = ctx.source; const pw = self ? G.power(self) : 4;
        const good = creatures.filter(c => kills(G, self, pw, c));
        return bestBy(good.length ? good : creatures, c => value(G, c) - (G.power(c) >= 4 ? 3 : 0));
      }
      const pickC = bestBy(creatures.length ? creatures : theirs.filter(o => o.life === undefined), c => value(G, c));
      if (pickC) return pickC;
      if (oppPlayer) return oppPlayer;
      return req.optional ? null : opts[0];
    }
    // friendly
    if (name === 'Axgard Cavalry' || name === 'Surrak, the Hunt Caller') {
      const sick = mine.filter(c => c.sick && !c.tapped && !G.hasKW(c, 'haste') && !G.hasKW(c, 'defender'));
      return bestBy(sick.length ? sick : mine, c => G.power(c)) || (req.optional ? null : opts[0]);
    }
    if (name === 'Moment of Triumph' || name === 'Wildheart Invoker' || name === "Rogue's Passage") {
      const inCombat = mine.filter(c => G.isAttacking(c) || G.isBlocking(c));
      return bestBy(inCombat.length ? inCombat : mine, c => value(G, c)) || (req.optional ? null : opts[0]);
    }
    if (name === 'Bite Down' || name === 'Primal Might' || name === 'Bushwhack') return bestBy(mine, c => G.power(c) * 2 + G.toughness(c)) || opts[0];
    if (mine.length) return bestBy(mine, c => value(G, c));
    return req.optional ? null : opts[0];
  }

  // ---------------- priority ----------------
  priority(G, pid, acts) {
    const best = this.bestAction(G, pid, acts);
    return best || { kind: 'pass' };
  }
  bestAction(G, pid, acts) {
    let best = null, bs = 0;
    for (const a of acts) {
      const s = this.score(G, pid, a);
      if (s > bs) { bs = s; best = a; }
    }
    return best;
  }
  bestOpp(G, pid, filter) { return bestBy(G.creatures(G.opp(pid)).filter(c => !G.hexproofFrom(c, pid) && (!filter || filter(c))), c => value(G, c)); }
  score(G, pid, a) {
    const opp = G.opp(pid), me = G.P(pid), them = G.P(opp);
    const myTurn = G.active === pid, step = G.step;
    const main = G.canSorcery(pid);
    const topOpp = G.stack.length && G.stack[G.stack.length - 1].controller === opp ? G.stack[G.stack.length - 1] : null;
    const oppEnd = !myTurn && step === 'end' && !G.stack.length;
    const myCombat = G.combat && (step === 'blockers' || step === 'attackers');
    if (a.kind === 'land') return main ? 1000 : 0;
    if (a.kind === 'discard') return 0;
    if (G.stack.length && !topOpp) return 0; // let my own stuff resolve
    const c = a.card, name = c.name, ai = (c.im.ai || {});
    if (a.kind === 'cast' && a.v.suspend) {
      if (!main) return 0;
      const hard = G.castVariants(pid, c, 'hand').some(v => !v.suspend);
      if (hard && G.cmc(c) <= G.lands(pid).length) return 0;
      const n = c.im.suspend.n;
      if (n >= 9 && G.turn < 3) return 26;
      return n <= 5 ? 30 + G.cmc(c) : 18;
    }
    if (a.kind === 'cast') {
      const v = a.v;
      if (v.buyback && G.availableMana(pid) - G.cmc(c) - (c.im.buyback.g || 0) < 0) return 0;
      if (topOpp) {
        if (name === 'Avoid Fate') return 70;
        if (name === 'Refute') {
          const t = topOpp;
          const isThreat = t.kind === 'spell' && (G.cmc(t.card) >= 3 || (t.targets || []).some(x => x && x.o && x.o.controller === pid && value(G, x.o) >= 4));
          return isThreat ? 70 : 0;
        }
        if (ai.kind === 'counterspell' || ai.kind === 'protect') { const r = this.scoreExt(G, pid, a, { main, oppEnd, myTurn, step, myCombat, topOpp, bo: this.bestOpp(G, pid), me, them, opp }); return r || 0; }
        return 0;
      }
      if (G.isCreature(c)) {
        if (!main) return (oppEnd && c.im.flash) ? 30 : 0;
        const haste = (c.im.kw || []).includes('haste');
        if (step === 'main1' && !haste && !(c.im.triggers && name === 'Dauntless Veteran')) {
          if (name === 'Massacre Wurm' || name === 'Bigfin Bouncer' || name === 'Affectionate Indrik' || name === 'Gatekeeper of Malakir' || name === 'Terror of Mount Velus') {/* fine pre-combat */}
          else return 0;
        }
        if (ai.raid && step === 'main1') return 0;
        let s = 50 + G.cmc(c) * 5;
        if (v.kicked) s += G.creatures(opp).length ? 15 : -100;
        if (name === 'Bloodtithe Collector' && them.lostLifeThisTurn > 0) s += 5;
        return s;
      }
      const kind = ai.kind;
      const bo = this.bestOpp(G, pid);
      const ext = this.scoreExt(G, pid, a, { main, oppEnd, myTurn, step, myCombat, topOpp, bo, me, them, opp });
      if (ext !== undefined) return ext;
      switch (kind) {
        case 'removal': {
          if (!(main || oppEnd || (myCombat && !myTurn))) return 0;
          if (name === 'Uncharted Voyage' || name === 'Unsummon') { if (main) return 0; }
          if (name === 'Creeping Mold' || ((name === 'Befoul' || name === 'Make Your Move') && (!bo || value(G, bo) < 4))) { // also hits lands, artifacts or enchantments
            const l = G.targetCandidates(G.spellSlots(c, v)[0], pid, [], { self: c, card: c, v }).filter(o => o.controller === opp && !G.isCreature(o)), t = main && bestBy(l, x => value(G, x));
            return t ? 36 + value(G, t) : 0;
          }
          if (!bo || value(G, bo) < 4) return 0;
          if (name === 'Eaten Alive') {
            if (v.alt === 'sac') { const fod = bestBy(G.creatures(pid), x => -value(G, x)); if (!fod || value(G, fod) > value(G, bo) * 0.5 || value(G, bo) < 6) return 0; }
          }
          if (!myTurn && myCombat) { const att = this.bestOpp(G, pid, x => G.isAttacking(x)); return att && value(G, att) >= 4 ? 45 + value(G, att) : 0; }
          return 40 + value(G, bo);
        }
        case 'damage': case 'burn': {
          const n = kind === 'burn' ? (v.kicked ? ai.kickAmount : ai.amount) : ai.amount;
          if (kind === 'burn' && them.life <= n) return 500;
          if (ai.combatOnly && !G.combat) return 0;
          if (!(main || oppEnd || myCombat)) return 0;
          const kill = bestBy(G.creatures(opp).filter(x => !G.hexproofFrom(x, pid) && (n >= lethalNeeded(G, x) || x.dt) && (!ai.combatOnly || G.isAttacking(x) || G.isBlocking(x))), x => value(G, x));
          if (!kill || value(G, kill) < 3) return 0;
          if (v.kicked && n === 4 && 2 >= lethalNeeded(G, kill)) return 0;
          return 40 + value(G, kill) + (v.kicked ? 1 : 0);
        }
        case 'exile': {
          if (!(main || (oppEnd && c.im.flash))) return 0;
          const t = bestBy(G.perms(opp).filter(x => !G.isLand(x) && !G.hexproofFrom(x, pid)), x => value(G, x));
          return t && value(G, t) >= 3 ? 40 + value(G, t) : 0;
        }
        case 'auraBad': {
          if (!main) return 0;
          const t = this.bestOpp(G, pid, x => !G.hasKW(x, 'pacified'));
          return t && value(G, t) >= 4 ? 35 + value(G, t) : 0;
        }
        case 'auraGood': {
          if (!main || !G.creatures(pid).length) return 0;
          if (ai.forests) { const n = G.lands(pid).filter(l => G.hasSub(l, 'Forest')).length; return n >= 2 ? 25 + n : 0; } // auras that care about Forests
          return step === 'main1' ? 30 : 26; // before combat when it helps the attack
        }
        case 'pump': {
          if (!G.combat || step !== 'blockers') return 0;
          for (const e of G.combat.attackers) {
            const sides = e.c.controller === pid ? [[e.c, e.blockers]] : e.blockers.filter(b => b.controller === pid).map(b => [b, [e.c]]);
            for (const [mineC, foes] of sides) {
              const incoming = foes.reduce((s, f) => s + G.power(f), 0);
              const dies = foes.some(f => G.hasKW(f, 'deathtouch')) ? true : incoming >= lethalNeeded(G, mineC);
              const savable = !foes.some(f => G.hasKW(f, 'deathtouch')) && incoming < lethalNeeded(G, mineC) + 2;
              if (dies && savable && foes.length) return 45 + value(G, mineC);
            }
          }
          return 0;
        }
        case 'bite': case 'primal': case 'bushwhack': {
          if (kind === 'bushwhack' && v.mode === 0) {
            if (!main) return 0;
            return (!me.hand.some(x => G.isLand(x)) && G.lands(pid).length < 6) ? 20 : 0;
          }
          if (kind !== 'bite' && !main) return 0;
          if (kind === 'bite' && !(main || oppEnd)) return 0;
          const mine = bestBy(G.creatures(pid), x => G.power(x));
          if (!mine) return 0;
          let pw = G.power(mine);
          if (kind === 'primal') { let x = 0; const base = G.spellCost(pid, c, { x: 0 }); while (G.planPayment(pid, G.addCost(base, { g: x + 1 }))) x++; pw += x; }
          const t = bestBy(G.creatures(opp).filter(x => !G.hexproofFrom(x, pid) && kills(G, mine, pw, x)), x => value(G, x));
          if (!t || value(G, t) < 3) return 0;
          if (kind !== 'bite') { const back = G.power(t); const tough = G.toughness(mine) + (kind === 'primal' ? pw - G.power(mine) : 0); if ((back >= tough || G.hasKW(t, 'deathtouch')) && value(G, t) < value(G, mine)) return 0; }
          return 38 + value(G, t);
        }
        case 'brokenwings': {
          if (!(main || oppEnd)) return 0;
          const ts = G.perms(opp).filter(x => (G.isType(x, 'Artifact') || G.isType(x, 'Enchantment') || (G.isCreature(x) && G.hasKW(x, 'flying'))) && !G.hexproofFrom(x, pid));
          const mineBad = G.perms(opp).filter(x => x.attachedTo && x.attachedTo.controller === pid);
          const t = bestBy(ts.concat(mineBad), x => value(G, x) + (x.attachedTo && x.attachedTo.controller === pid ? value(G, x.attachedTo) : 0));
          return t && value(G, t) >= 3 ? 38 + value(G, t) : 0;
        }
        case 'reanimate': {
          if (!main) return 0;
          const t = bestBy(me.graveyard.filter(x => G.isCreature(x)), x => value(G, x));
          return t && value(G, t) >= 6 ? 45 + value(G, t) : 0;
        }
        case 'regrowth': {
          if (!main) return 0;
          return me.graveyard.some(x => G.isCreature(x)) ? 18 : 0;
        }
        case 'draw': {
          if (oppEnd) return 20;
          if (main && step === 'main2' && G.availableMana(pid) >= 4) return 6;
          return 0;
        }
        case 'aetherize': {
          if (myTurn || step !== 'blockers' || !G.combat) return 0;
          const unblocked = G.combat.attackers.filter(e => !e.blocked).reduce((s, e) => s + G.power(e.c), 0);
          const tot = G.combat.attackers.reduce((s, e) => s + G.power(e.c), 0);
          return (tot >= 6 || unblocked >= me.life || G.combat.attackers.length >= 3) ? 60 : 0;
        }
        case 'bounce': {
          if (myTurn || !G.combat || step !== 'attackers') return 0;
          const att = this.bestOpp(G, pid, x => G.isAttacking(x));
          return att && value(G, att) >= 6 ? 40 : 0;
        }
        case 'counter': return 0;
        case 'avoidfate': return 0;
        case 'artifact': return main && step === 'main2' ? (ai.score || 20) : 0;
        case 'enchantment': return main && step === 'main2' ? (ai.score || 20) : 0;
        case 'groundrift': {
          if (!(main && step === 'main1')) return 0;
          const myPow = G.creatures(pid).filter(x => G.canAttack(x)).reduce((s2, x) => s2 + G.power(x), 0);
          const blockers = G.creatures(opp).filter(x => G.canBlockAtAll(x) && !G.hasKW(x, 'flying'));
          return myPow >= them.life && blockers.length && blockers.length <= G.spellsThisTurn + 1 ? 45 : 0;
        }
        case 'token': return oppEnd ? 14 : 0;
        case 'warrens': return main && step === 'main2' ? 30 + G.spellsThisTurn * 8 : (main ? 20 : 0);
        case 'grapeshot': {
          if (!main) return 0;
          const n = G.spellsThisTurn + 1;
          if (them.life <= n) return 500;
          const kill = bestBy(G.creatures(opp).filter(x => n >= lethalNeeded(G, x) && !G.hexproofFrom(x, pid)), x => value(G, x));
          if (kill && value(G, kill) >= 3) return 35 + value(G, kill);
          return n >= 3 ? 35 : 0;
        }
        case 'ignite': return main ? 30 + G.spellsThisTurn * 6 : 0;
        case 'groundrift': return 0;
        case 'congregation': { if (!main) return 0; const n = Math.max(G.creatures(0).length, G.creatures(1).length); return n >= 3 ? 20 + n : 0; }
        case 'sin': {
          if (!G.combat || step !== 'blockers' || G.active !== pid) return 0;
          return G.combat.attackers.some(e => e.c.controller === pid && (!e.blocked || e.blockers.length === 1)) && G.combat.attackers.length >= 2 ? 40 : 0;
        }
        case 'fortify': {
          if (!G.combat || step !== 'blockers') return 0;
          if (v.mode === 0 && G.active === pid) return G.combat.attackers.filter(e => !e.blocked).length >= 2 ? 40 : 0;
          if (v.mode === 1 && G.active !== pid) return G.combat.attackers.some(e => e.blockers.some(b => b.controller === pid && G.power(e.c) >= lethalNeeded(G, b))) ? 38 : 0;
          return 0;
        }
        case 'clockspin': {
          if (!(oppEnd || main)) return 0;
          const mineS = G.suspended(pid).filter(x => x.ctr.time > 0 && x.ctr.time <= 2);
          return mineS.length ? 16 : 0;
        }
        case 'molder': {
          if (!(main || oppEnd)) return 0;
          const t = bestBy(G.perms(opp).filter(x => G.isType(x, 'Artifact') || G.isType(x, 'Enchantment')), x => value(G, x) + (x._linked ? value(G, x._linked) : 0));
          return t && G.availableMana(pid) >= G.cmc(t) + 1 ? 36 : 0;
        }
      }
      return 0;
    }
    if (a.kind === 'ability') {
      const ab = a.ab, tag = ab.ai;
      const spare = G.availableMana(pid, ab.tap ? c.id : null);
      const ext = this.abilityExt(G, pid, a, { main, oppEnd, myTurn, step, me, them, opp, spare });
      if (ext !== undefined) return ext;
      switch (tag) {
        case 'draw': {
          if (name === 'Cryptic Caves') return (oppEnd && G.lands(pid).length >= 7) ? 10 : 0;
          if (name === 'Arcanis the Omnipotent') return (oppEnd || (main && step === 'main2' && G.creatures(opp).length === 0)) ? 25 : 0;
          return oppEnd ? 15 : 0;
        }
        case 'surveil': return oppEnd ? 5 : 0;
        case 'drain': return oppEnd ? 15 : 0;
        case 'grow': return (main && step === 'main2') ? 25 : (oppEnd ? 20 : 0);
        case 'counter': return (main && step === 'main2') ? 18 : 0;
        case 'haste': {
          if (!(main && step === 'main1')) return 0;
          const sick = G.creatures(pid).filter(x => x.sick && !G.hasKW(x, 'haste') && G.power(x) >= 3 && x !== c);
          return sick.length ? 30 : 0;
        }
        case 'unblockable': {
          if (!(main && step === 'main1')) return 0;
          const blockers = G.creatures(opp).filter(x => G.canBlockAtAll(x));
          if (!blockers.length) return 0;
          const big = G.creatures(pid).filter(x => G.canAttack(x) && G.power(x) >= 4 && !G.hasKW(x, 'unblockable'));
          return big.length && spare >= 4 ? 15 : 0;
        }
        case 'ping': {
          if (them.life <= 1) return 300;
          const t = this.bestOpp(G, pid, x => lethalNeeded(G, x) <= 1);
          return t && value(G, t) >= 3 && (main || oppEnd) ? 30 : 0;
        }
        case 'naturalize': {
          const ts = G.perms(opp).filter(x => (G.isType(x, 'Artifact') || G.isType(x, 'Enchantment')));
          const t = bestBy(ts, x => (x._linked ? value(G, x._linked) : 0) + (x.attachedTo && x.attachedTo.controller === pid ? value(G, x.attachedTo) : 0) + (x.attachedTo && x.attachedTo.controller !== pid ? 3 : 0));
          if (!t) return 0;
          const sc = (t._linked ? value(G, t._linked) : 0) + (t.attachedTo && t.attachedTo.controller === pid ? value(G, t.attachedTo) : 0) + (t.attachedTo && t.attachedTo.controller !== pid ? 3 : 0);
          return sc >= value(G, c) + 1 && (main || oppEnd) ? 35 : 0;
        }
        case 'firebreath': {
          if (!G.combat || step !== 'blockers' || !G.isAttacking(c)) return 0;
          const e = G.combat.attackers.find(x => x.c === c);
          if (!e.blocked) return 20;
          return 10;
        }
        case 'invoke': {
          if (!G.combat || step !== 'blockers' || G.active !== pid) return 0;
          return G.combat.attackers.some(e => !e.blocked && e.c.controller === pid) ? 30 : 0;
        }
        case 'save': return 0;
        case 'token': return (oppEnd || (main && step === 'main2') || (G.combat && step === 'blockers')) ? 22 : 0;
        case 'tokenmaker': return oppEnd ? 18 : 0;
        case 'crier': return oppEnd && me.hand.filter(x => G.isLand(x)).length >= 2 && G.lands(pid).length >= 4 ? 15 : 0;
        case 'combatping': {
          if (!G.combat || step !== 'blockers') return 0;
          const t = bestBy(G.creatures(opp).filter(x => (G.isAttacking(x) || G.isBlocking(x)) && lethalNeeded(G, x) <= 1), x => value(G, x));
          return t ? 30 : 0;
        }
        case 'tapdown': {
          if (main && step === 'main1') { const t = bestBy(G.creatures(opp).filter(x => !x.tapped && G.toughness(x) <= 2 && G.canBlockAtAll(x)), x => value(G, x)); return t && G.creatures(pid).some(x => G.canAttack(x)) ? 20 : 0; }
          if (!myTurn && step === 'begincombat') { const t = bestBy(G.creatures(opp).filter(x => !x.tapped && G.toughness(x) <= 2 && G.canAttack(x)), x => value(G, x)); return t ? 20 : 0; }
          return 0;
        }
        case 'arrows': {
          if (!(main || oppEnd)) return 0;
          const t = bestBy(G.creatures(opp).filter(x => G.toughness(x) <= 1), x => value(G, x));
          if (t && value(G, t) >= 2) return 30;
          return oppEnd && (c.ctr.arrowhead || 0) >= 2 ? 10 : 0;
        }
        case 'hydra': return oppEnd ? 10 : 0;
        case 'paladin': { if (!(main || oppEnd)) return 0; const col = c.flags.color; const t = bestBy(G.perms(opp).filter(x => col && G.isColor(x, col) && !G.hexproofFrom(x, pid)), x => value(G, x)); return t && value(G, t) >= 3 ? 38 + value(G, t) : 0; }
        case 'fetch': return main ? 50 : 8;
        case 'store': return oppEnd && G.availableMana(pid, c.id) >= 2 ? 5 : 0;
        case 'thelon': return oppEnd ? 12 : 0;
        case 'oyster': { const t = bestBy(G.creatures(opp).filter(x => x.tapped), x => value(G, x)); return t && value(G, t) >= 4 && (oppEnd || main) ? 25 : 0; }
        case 'noregen': return 0;
        case 'pendel': case 'elder': case 'knightpump': case 'sappump': {
          if (!G.combat || step !== 'blockers') return 0;
          const mineIn = G.creatures(pid).filter(x => G.isAttacking(x) || G.isBlocking(x));
          if (!mineIn.length) return 0;
          if (tag === 'elder' || tag === 'pendel') return mineIn.some(x => G.power(x) === 1 && G.toughness(x) === 1) ? 18 : 0;
          if (tag === 'knightpump') return mineIn.some(x => G.hasSub(x, 'Knight')) ? 12 : 0;
          return mineIn.some(x => !x.isToken) && G.creatures(pid).filter(x => x.isToken && !G.isAttacking(x) && !G.isBlocking(x)).length ? 10 : 0;
        }
        case 'timebug': return (oppEnd && G.suspended(pid).some(x => x.ctr.time > 0)) ? 12 : 0;
        case 'regen': case 'shrink': case 'fallenideal': case 'walk': case 'animate': case 'claws': return 0;
      }
    }
    return 0;
  }

  // ---------------- combat ----------------
  attackers(G, pid, cands, pws) {
    const base = this.attackersBase(G, pid, cands);
    if (!pws || !pws.length || !base.length) return base;
    const them = G.P(G.opp(pid)), tot = base.reduce((s, a) => s + Math.max(0, G.power(a)), 0);
    if (tot >= them.life) return base;
    const out = []; const left = base.slice().sort((a, b) => G.power(a) - G.power(b));
    for (const pw of pws) { let need = pw.ctr.loyalty || 0; while (need > 0 && left.length) { const a = left.shift(); out.push([a, pw]); need -= G.power(a); } }
    return out.concat(left);
  }
  attackersBase(G, pid, cands) {
    const opp = G.opp(pid), them = G.P(opp), me = G.P(pid);
    const blockers = G.creatures(opp).filter(c => G.canBlockAtAll(c) || (c.tapped && !G.hasKW(c, 'pacified') && !G.hasKW(c, 'cantblock') && false));
    const canBlock = (b, a) => G.canBlockThis(b, a);
    const evasive = cands.filter(a => !blockers.some(b => canBlock(b, a)));
    const evDmg = evasive.reduce((s, a) => s + Math.max(0, G.power(a)), 0);
    const totDmg = cands.reduce((s, a) => s + Math.max(0, G.power(a)), 0);
    if (evDmg >= them.life) return cands.filter(a => G.power(a) > 0);
    if (totDmg - blockers.reduce((s, b) => s + 0, 0) >= them.life + blockers.length * 3 && blockers.length <= 1) return cands.filter(a => G.power(a) > 0);
    const oppPower = G.creatures(opp).filter(c => !G.hasKW(c, 'pacified') && !G.hasKW(c, 'defender')).reduce((s, c) => s + Math.max(0, G.power(c)), 0);
    const out = [];
    for (const a of cands) {
      const pa = G.power(a);
      if (pa <= 0) continue;
      const bs = blockers.filter(b => canBlock(b, a));
      let safe = true;
      for (const b of bs) {
        const bKills = kills(G, b, G.power(b), a) || (G.hasKW(b, 'first strike') && G.power(b) >= lethalNeeded(G, a));
        const aKills = kills(G, a, pa, b);
        if (bKills && !(aKills && value(G, b) >= value(G, a) * 0.9)) { safe = false; break; }
      }
      if (!safe) continue;
      out.push(a);
    }
    // defense: don't leave myself dead on the crack-back
    if (oppPower >= me.life && out.length) {
      const remaining = G.creatures(pid).filter(c => !out.includes(c) || G.hasKW(c, 'vigilance'));
      const blockable = remaining.length;
      if (blockable < 2) return out.filter(c => G.hasKW(c, 'vigilance') || evasive.includes(c) && G.power(c) >= 3).slice(0, 2);
    }
    return out;
  }
  blockers(G, pid, attackers, cands) {
    const me = G.P(pid);
    const avail = cands.slice();
    const res = [];
    let incoming = attackers.reduce((s, a) => s + Math.max(0, G.power(a)), 0);
    const sorted = attackers.slice().sort((a, b) => G.power(b) - G.power(a));
    const seenBand = new Set();
    for (const a0 of sorted) {
      // a band is blocked as a group: the blocker takes the whole band's damage, and the attacker puts the blocker's
      // damage on whichever member survives it best (the toughest), so judge the block against that member
      const mates = G.bandMates ? G.bandMates(a0) : [a0];
      if (mates.length > 1) { if (mates.some(m => seenBand.has(m))) continue; mates.forEach(m => seenBand.add(m)); }
      const a = mates.length > 1 ? bestBy(mates, m => lethalNeeded(G, m) + (G.hasKW(m, 'first strike') ? 0.5 : 0)) : a0;
      const pa = mates.reduce((t, m) => t + Math.max(0, G.power(m)), 0);
      const able = avail.filter(b => mates.some(m => G.canBlockThis(b, m)));
      if (!able.length) continue;
      if (G.hasKW(a, 'menace')) {
        if (incoming >= me.life && able.length >= 2) { const two = able.slice().sort((x, y) => value(G, x) - value(G, y)).slice(0, 2); for (const b of two) { res.push([b, a]); avail.splice(avail.indexOf(b), 1); } incoming -= pa; }
        continue;
      }
      const aFS = G.hasKW(a, 'first strike') || G.hasKW(a, 'double strike');
      const survives = (b) => !(kills(G, a, pa, b)) || (G.hasKW(b, 'first strike') && !aFS && kills(G, b, G.power(b), a));
      const killsA = (b) => kills(G, b, G.power(b), a) && !(aFS && kills(G, a, pa, b) && !G.hasKW(b, 'first strike'));
      let pick = bestBy(able.filter(b => killsA(b) && survives(b)), b => -value(G, b));
      if (!pick) pick = bestBy(able.filter(b => killsA(b) && value(G, a) >= value(G, b) * 0.95), b => -value(G, b));
      if (!pick) pick = bestBy(able.filter(b => survives(b) && pa > 0), b => -value(G, b));
      if (!pick && incoming >= me.life) pick = bestBy(able, b => -value(G, b));
      if (pick) {
        res.push([pick, mates.find(m => G.canBlockThis(pick, m)) || a]); avail.splice(avail.indexOf(pick), 1);
        if (!G.hasKW(a, 'trample')) incoming -= pa; else incoming -= Math.min(pa, G.toughness(pick));
      }
    }
    return res;
  }

  // ---- scoring for Foundations booster cards ----
  scoreExt(G, pid, a, k) {
    const c = a.card, v = a.v, ai = c.im.ai || {}, kind = ai.kind, opp = k.opp;
    { const r = this.spellMIR(G, pid, a, k); if (r !== undefined) return r; }
    const myCr = G.creatures(pid), thCr = G.creatures(opp);
    const sumV = (l) => l.reduce((s, x) => s + value(G, x), 0);
    if (k.topOpp && kind === 'counterspell') { const t = k.topOpp; return (t.kind === 'spell' && ai.filter(G, t.card) && G.cmc(t.card) >= 2) ? 55 + G.cmc(t.card) : 0; }
    if (k.topOpp && kind === 'protect') { const t = k.topOpp; return (t.targets || []).some(x => x && x.o && x.o.controller === pid && value(G, x.o) >= 3) ? 60 : 0; }
    if (k.topOpp) return undefined;
    if (G.isCreature(c)) { if (ai.xCreature && v.x !== undefined) return undefined; return undefined; }
    switch (kind) {
      case 'pumpall': {
        if (G.isType(c, 'Sorcery')) { const atk = myCr.filter(x => G.canAttack(x)); return k.main && k.step === 'main1' && atk.length >= 2 && atk.reduce((s2, x) => s2 + G.power(x), 0) + atk.length * (ai.big ? 6 : 3) >= k.them.life * 0.6 ? 45 : 0; }
        if (ai.precombat) return k.main && k.step === 'main1' && myCr.length >= 2 ? 30 + myCr.length * 3 : 0;
        if (!G.combat || k.step !== 'blockers' || !k.myTurn) return 0;
        const att = G.combat.attackers.filter(e => e.c.controller === pid);
        return att.length >= (ai.big ? 2 : 2) ? 40 + att.length * 4 : 0;
      }
      case 'protect': return 0;
      case 'wrath': { if (!k.main) return 0; const d = sumV(thCr) - sumV(myCr); return d >= 8 ? 40 + d : 0; }
      case 'counterspell': return 0;
      case 'face': return k.main ? (k.them.life <= (ai.amount || 3) ? 500 : 12) : 0;
      case 'xdamage': { if (!k.main) return 0; const t = this.bestOpp(G, pid); return t && G.availableMana(pid) - 2 >= Math.max(1, G.toughness(t) - t.damage) && value(G, t) >= 4 ? 40 + value(G, t) : 0; }
      case 'xdrain': return k.main && k.step === 'main2' && G.availableMana(pid) >= 6 ? 30 + G.availableMana(pid) : (k.them.life <= G.availableMana(pid) - 2 ? 500 : 0);
      case 'sweep': { if (!k.main) return 0; const n = ai.amount; const hit = (x) => (!ai.ground || !G.hasKW(x, 'flying')) && G.toughness(x) - x.damage <= n; const d = sumV(thCr.filter(hit)) - sumV(myCr.filter(hit)); return d >= 6 ? 35 + d : 0; }
      case 'copy': return k.main && myCr.length && (ai.haste ? k.step === 'main1' : k.step === 'main2') && bestBy(myCr, x => value(G, x)) && value(G, bestBy(myCr, x => value(G, x))) >= 4 ? 35 : 0;
      case 'threaten': return k.main && k.step === 'main1' && k.bo && value(G, k.bo) >= 5 ? 35 + value(G, k.bo) : 0;
      case 'ramp': return k.main && k.step === 'main1' && G.lands(pid).length <= 6 ? 30 : 0;
      case 'xramp': return k.main && G.availableMana(pid) >= 7 ? 40 : 0;
      case 'massreanimate': { if (!k.main) return 0; const gy = [].concat(...G.players.map(p => p.graveyard)).filter(x => G.isCreature(x) && (ai.small ? x.owner === pid && G.cmc(x) <= 2 : true)); return gy.length >= (ai.small ? 2 : 3) ? 40 + gy.length * 3 : 0; }
      case 'ratTokens': return k.main && k.me.graveyard.filter(x => G.isCreature(x)).length >= 2 ? 30 : 0;
      case 'folly': return k.main ? (v.mode === 1 ? (thCr.filter(x => G.toughness(x) - x.damage <= 1).length >= 2 ? 40 : 0) : (k.them.hand.length >= 2 ? 25 : 0)) : 0;
      case 'discard': return k.main && k.them.hand.length ? 25 : 0;
      case 'timestop': return !k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.reduce((s, e) => s + G.power(e.c), 0) >= 5 ? 50 : 0;
      case 'bounceTrade': { if (!k.main) return 0; const t = this.bestOpp(G, pid); const mine = bestBy(myCr, x => -value(G, x)); return t && mine && value(G, t) >= value(G, mine) + 3 ? 35 : 0; }
      case 'rite': return k.them.life === 10 ? 500 : 0;
      case 'auraBuff': { if (!k.main || !myCr.length) return 0; return 25; }
      case 'pump': return undefined;
      case 'dawncharm': {
        if (v.mode === 0) return (!k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.filter(e => !e.blocked).reduce((s2, e) => s2 + G.power(e.c), 0) >= Math.min(6, k.me.life)) ? 55 : 0;
        if (v.mode === 2) return k.topOpp ? 60 : 0;
        return 0;
      }
      case 'frenzy': { if (!G.combat || k.step !== 'blockers' || !k.myTurn) return 0; const e = G.combat.attackers.find(x => x.c.controller === pid && !x.blocked && G.power(x.c) >= 3); return e && G.power(e.c) * 2 >= k.them.life ? 500 : 0; }
      case 'timecrafting': {
        if (!(k.main || k.oppEnd) || !v.x) return 0;
        if (v.mode === 0) { const mine = G.suspended(pid).find(c => (c.ctr.time || 0) <= v.x); return mine ? 30 + G.cmc(mine) : 0; }
        return 0;
      }
      case 'ovinize': { if (!(k.main || k.oppEnd || (G.combat && k.step === 'blockers'))) return 0; const t = k.bo; return t && value(G, t) >= 5 ? 35 + value(G, t) : 0; }
      case 'pongify': { if (!(k.main || k.oppEnd)) return 0; const t = k.bo; return t && value(G, t) >= 6 ? 38 + value(G, t) : 0; }
      case 'piracy': { if (v.mode === 2) return k.main && k.them.hand.length >= 2 ? 15 : 0; if (v.mode === 1) { const kill = this.bestOpp(G, pid, x => G.toughness(x) - x.damage <= 1); return (k.main || k.oppEnd) && kill && value(G, kill) >= 3 ? 35 + value(G, kill) : 0; } return 0; }
      case 'evocharm': { if (!k.main) return 0; if (v.mode === 1) return k.me.graveyard.some(x => G.isCreature(x) && value(G, x) >= 5) ? 28 : 0; if (v.mode === 0) return G.lands(pid).length < 5 && !k.me.hand.some(x => G.isLand(x)) ? 22 : 0; return 0; }
      case 'browbeat': return k.main ? (k.them.life <= 5 ? 0 : 24) : 0;
      case 'urge': return k.main && k.step === 'main1' && k.them.hand.length >= 2 ? 30 : 0;
      case 'kordirge': return 0;
      case 'hush': { if (!k.main) return 0; const d = G.battlefield.filter(x => G.isType(x, 'Enchantment')).reduce((s2, x) => s2 + (x.controller === pid ? -1 : 1) * (value(G, x) + 1), 0); return d >= 3 ? 30 + d : 0; }
      case 'wildfire': { if (!k.main) return 0; const hit = (x) => G.toughness(x) - x.damage <= 4; const d = sumV(thCr.filter(hit)) - sumV(myCr.filter(hit)); return d >= 6 && G.lands(pid).length >= G.lands(opp).length ? 35 + d : 0; }
      case 'waylay': return (!k.myTurn && G.combat && k.step === 'attackers') ? 45 : 0;
      case 'exhume': { if (!k.main) return 0; const best = (p) => Math.max(0, ...G.P(p).graveyard.filter(x => G.isCreature(x)).map(x => value(G, x))); return best(pid) >= best(opp) + 3 ? 35 + best(pid) : 0; }
      case 'victimize': { if (!k.main || !myCr.length) return 0; const gy = k.me.graveyard.filter(x => G.isCreature(x)); const fod = bestBy(myCr, x => -value(G, x)); return gy.length >= 2 && fod && value(G, fod) < 4 ? 40 : 0; }
      case 'corrupt': { if (!k.main) return 0; const n = G.perms(pid).filter(l => G.hasSub(l, 'Swamp')).length; if (k.them.life <= n) return 500; const t = this.bestOpp(G, pid, x => G.toughness(x) - x.damage <= n); return t && value(G, t) >= 4 ? 35 + value(G, t) : (n >= 5 ? 25 : 0); }
      case 'turnabout': return (!k.myTurn && k.step === 'begincombat' && thCr.filter(x => !x.tapped).length >= 2) ? 35 : 0;
      case 'waylayish': return 0;
      case 'landkill': return k.main && G.lands(opp).length >= 3 ? 20 : 0;
      case 'fog': return (!k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.filter(e => !e.blocked).reduce((s2, e) => s2 + G.power(e.c), 0) >= Math.min(6, k.me.life)) ? 55 : 0;
      case 'falter': { if (!(k.main && k.step === 'main1')) return 0; const atk = myCr.filter(x => G.canAttack(x)).reduce((s2, x) => s2 + G.power(x), 0); return atk >= k.them.life ? 60 : 0; }
      case 'rush': return (k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.some(e => e.blocked)) ? 30 : 0;
      case 'windfall': return k.main && k.me.hand.length <= 1 && k.them.hand.length >= 4 ? 30 : 0;
      case 'hibernation': { const d = G.perms(opp).filter(x => G.isColor(x, 'G') && !G.isLand(x)).length - G.perms(pid).filter(x => G.isColor(x, 'G') && !G.isLand(x)).length; return (k.oppEnd || k.main) && d >= 2 ? 35 : 0; }
      case 'acidsoil': return k.main && G.lands(opp).length >= G.lands(pid).length && k.them.life <= G.lands(opp).length ? 500 : 0;
      case 'boombust': return 0;
      case 'ritual': return 0; if (ai.mode !== undefined && v.mode !== undefined && v.mode !== ai.mode) return 0; return k.oppEnd || (k.main && k.step === 'main2') ? 22 : 0;
      case 'damage': if (ai.modeDamage !== undefined && v.mode !== undefined && v.mode !== ai.modeDamage) return 0; return undefined;
    }
    if (!kind && !G.isCreature(c)) return k.main && k.step === 'main2' ? 15 : 0; // generic fallback for unhinted cards
    return undefined;
  }
  abilityExt(G, pid, a, k) {
    const ab = a.ab, c = a.card, tag = ab.ai, opp = k.opp;
    { const r = this.abilityMIR(G, pid, a, k); if (r !== undefined) return r; }
    if (ab.pw !== undefined) {
      if (!k.main) return 0;
      if (tag === 'pwminus') return ab.aiWhen && ab.aiWhen(G, pid, c) ? 60 + (-ab.pw) : 0;
      if (tag === 'pwplus2') return ab.aiWhen && ab.aiWhen(G, pid, c) ? 55 : 0;
      return 50; // plus abilities: always worth it
    }
    switch (tag) {
      case 'pestilence': {
        if (!(k.main || k.oppEnd || (G.combat && k.step === 'damage'))) return 0;
        const sumV = (l) => l.reduce((s2, x) => s2 + value(G, x), 0);
        const dying = (p) => G.creatures(p).filter(x => G.toughness(x) - x.damage <= 1 && !G.canRegen(x));
        const d = sumV(dying(opp)) - sumV(dying(pid));
        if (k.them.life <= 1 && k.me.life > 1) return 500;
        return d >= 2 && k.me.life > 4 ? 30 + d : 0;
      }
      case 'torchsong': { const n = c.ctr.verse || 0; if (k.them.life <= n) return 500; const t = this.bestOpp(G, pid, x => G.toughness(x) - x.damage <= n); return t && value(G, t) >= 5 && (k.main || k.oppEnd) ? 30 + value(G, t) : 0; }
      case 'codex': return (c.ctr.page || 0) >= 3 && (k.oppEnd || (k.main && k.step === 'main2')) ? 25 : 0;
      case 'korlis': return k.me.lostLifeThisTurn >= 4 && (k.oppEnd || k.me.life <= 5) ? 30 : 0;
      case 'lifetap': return k.oppEnd ? 6 : 0;
      case 'guardian': return 0;
      case 'rune': return 0;
      case 'custodian': return 0;
      case 'songstitch': return (!k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.some(e => !e.blocked && G.hasKW(e.c, 'flying') && G.power(e.c) >= 3)) ? 35 : 0;
      case 'combatpump': return (G.combat && k.step === 'blockers') ? 12 : 0;
      case 'endo': return (!k.myTurn && G.combat && k.step === 'blockers') ? 20 : 0;
      case 'acrolith': return 0;
      case 'switchpt': case 'serendib': return 0;
      case 'mentor': return 0;
      case 'greenseeker': return k.main && G.lands(pid).length < 5 && !k.me.hand.some(x => G.isLand(x)) && k.me.hand.length >= 2 ? 20 : 0;
      case 'spikemove': return k.oppEnd && G.creatures(pid).length >= 2 ? 10 : 0;
      case 'spikelife': return k.me.life <= 4 ? 25 : 0;
      case 'phantasm': return k.main && k.me.hand.length >= 5 ? 15 : 0;
      case 'arena': { if (!(k.main || k.oppEnd)) return 0; const mine = bestBy(G.creatures(pid).filter(x => x !== c), x => G.power(x)); const weakest = bestBy(G.creatures(opp), x => -value(G, x)); return mine && weakest && G.power(mine) >= G.toughness(weakest) && G.power(weakest) < G.toughness(mine) ? 25 : 0; }
      case 'mindlash': return k.main && k.them.hand.length >= 1 && k.me.hand.length === 0 ? 20 : 0;
      case 'kusite': case 'trespasser': return (k.myTurn && G.combat && k.step === 'blockers' && k.me.hand.some(x => x.im.madness)) ? 30 : 0;
      case 'undertaker': return k.main && k.me.hand.some(x => x.im.madness || G.isLand(x)) && k.me.graveyard.some(x => G.isCreature(x) && value(G, x) >= 4) ? 28 : 0;
      case 'jodah': return 0;
      case 'ovinomancer': { const t = this.bestOpp(G, pid); return t && value(G, t) >= 6 && (k.main || k.oppEnd) ? 35 + value(G, t) : 0; }
      case 'cycle': {
        const lands = G.lands(pid).length + k.me.hand.filter(x => G.isLand(x)).length;
        if (!(k.oppEnd || (k.main && k.step === 'main2'))) return 0;
        if (G.isLand(c)) return lands >= 6 ? 16 : 0;
        return G.cmc(c) > G.lands(pid).length + 3 || (c.im.ai && c.im.ai.cycleFirst) ? 14 : 0;
      }
      case 'unmorph': {
        if (G.combat && k.myCombat) return 45;
        if (k.main && k.step === 'main1') return 35;
        return k.oppEnd ? 30 : 0;
      }
      case 'equip': { if (!k.main) return 0; const has = (x) => G.battlefield.some(e => e.attachedTo === x && G.hasSub(e, 'Equipment')); const t = bestBy(G.creatures(pid).filter(x => !has(x) && x !== c.attachedTo), x => value(G, x)); return t && !c.attachedTo ? 35 : (t && c.attachedTo && value(G, t) > value(G, c.attachedTo) + 3 ? 15 : 0); }
      case 'food': return (k.oppEnd && k.spare >= 2 && k.me.life <= 14) ? 18 : 0;
      case 'dig': return k.oppEnd || (k.main && k.step === 'main2') ? 20 : 0;
      case 'sacgrow': return 0; // handled conservatively
      case 'harvest': return k.main || k.oppEnd ? 30 : 0;
      case 'snack': return k.main && k.me.gainedThisTurn >= 3 ? 25 : 0;
      case 'discard': return k.main && k.them.hand.length ? 22 : 0;
      case 'zul': return k.main && k.step === 'main1' ? 20 : 0;
      case 'reassemble': return k.main && k.step === 'main2' ? 15 : (k.oppEnd ? 15 : 0);
      case 'kellan': return k.main && k.step === 'main1' ? 20 : 0;
      case 'noblock': return k.myTurn && k.step === 'begincombat' ? 20 : 0;
      case 'immolate': { const t = this.bestOpp(G, pid, x => G.power(c) >= G.toughness(x) - x.damage); return t && value(G, t) >= value(G, c) + 2 && (k.main || k.oppEnd) ? 35 : 0; }
      case 'ooze': return (k.oppEnd || k.main) && G.players.some(p => p.graveyard.some(x => G.isCreature(x) && x.owner !== pid)) ? 14 : 0;
      case 'lathril': return 80;
      case 'double': return k.main && k.step === 'main1' ? 20 : 0;
      case 'bait': return k.oppEnd ? 10 : 0;
      case 'amulet': return 0;
      case 'amulet2': return k.them.life <= (c.ctr.soul || 0) ? 500 : 0;
    }
    return undefined;
  }
  oppMainColor(G, pid) {
    const cnt = {}; for (const c of G.perms(G.opp(pid)).concat(G.P(G.opp(pid)).graveyard)) for (const col of G.colorsOf(c)) cnt[col] = (cnt[col] || 0) + 1;
    const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    return best || G.P(G.opp(pid)).deckColor || 'B';
  }
  choice(G, pid, req) {
    const o = req.options;
    if (req.kind === 'playDraw') return 'PLAY FIRST'; // tempo matters more than the extra card for these decks
    if (req.kind === 'curatorPile') { const sum = (l) => l.reduce((s2, c) => s2 + value(G, c) + (G.isLand(c) ? 0.5 : 0), 0); const [down, up] = req.piles; const giveDown = sum(down) <= sum(up); return o[giveDown ? 0 : 1]; }
    if (req.kind === 'perforate') { const me = G.P(pid); if (me.life > 10 && o.includes('LOSE 3 LIFE')) return 'LOSE 3 LIFE'; if (o.includes('DISCARD A CARD')) return 'DISCARD A CARD'; return o[0]; }
    if (req.kind === 'kykar' || req.kind === 'stomper' || req.kind === 'wardens' || req.kind === 'scavenge') { if (req.kind === 'scavenge' && /RACCOON$/.test(o[1])) return o[1]; if (req.kind === 'wardens') return G.P(pid).life >= 10 ? o[1] : o[0]; return o[0]; }
    if (req.kind === 'sarpadian') { const m = { W: 'white Citizen', U: 'blue Camarid', B: 'black Thrull', R: 'red Goblin', G: 'green Saproling' }; return m[G.P(pid).deckColor] || o[0]; }
    if (req.kind === 'clockDir') { const c = req.card; if (req.ctrType === 'time') return (c.owner === pid) ? 'REMOVE' : 'ADD'; if (req.ctrType === 'm1') return (c.controller === pid) ? 'REMOVE' : 'ADD'; if (req.ctrType === 'p1') return c.controller === pid ? 'ADD' : 'REMOVE'; return c.controller === pid ? 'ADD' : 'REMOVE'; }
    return o[0];
  }
  // ---------------- misc choices ----------------
  yesno(G, pid, req) {
    const me = G.P(pid);
    { const r = this.yesnoVIS(G, pid, req); if (r !== undefined) return r; }
    switch (req.kind) {
      case 'mulligan': { const n = me.hand.filter(c => G.isLand(c)).length; return req.mulls >= 1 || (n >= 2 && n <= 5); }
      case 'surveil': {
        const c = req.card, lands = G.lands(pid).length + me.hand.filter(x => G.isLand(x)).length;
        if (G.isLand(c)) return lands >= 6;
        return G.cmc(c) > lands + 3;
      }
      case 'voyage': return req.card.owner === pid;
      case 'etali': return true;
      case 'fight': { const a = req.a, b = req.b; return kills(G, a, G.power(a), b) && (!kills(G, b, G.power(b), a) || value(G, b) >= value(G, a)); }
      case 'paylife': return me.life > 7;
      case 'paymana': return true;
      case 'maydraw': return me.library.length > 5;
      case 'pulmonic': return true;
      case 'echo': { const c = req.card; return value(G, c) >= 3 || !G.isCreature(c); }
      case 'madness': return true;
      case 'browbeat': return me.life > 12;
      case 'discard3': return me.hand.length >= 5;
      case 'sacCounter': { const cs = G.creatures(pid); return cs.some(c => c.isToken || value(G, c) < 3); }
      case 'ovinomancer': return G.lands(pid).length >= 6;
      case 'pileDown': return G.isLand(req.card);
      case 'openinghand': return true;
      case 'quandary': return me.hand.some(c => G.isLand(c)) || me.life <= 6;
      case 'spinner': return true;
      case 'pardic': return true;
      case 'gustcloak': { const c = req.card; const inc = (req.blockers || []).reduce((s2, b) => s2 + G.power(b), 0); return inc >= G.toughness(c) - c.damage; }
    }
    return true;
  }
  card(G, pid, req) {
    if (req.kind === 'bandLead' || req.kind === 'bandMember') return this.bandPick(G, pid, req);
    { const r = this.cardVIS(G, pid, req); if (r !== undefined) return r; }
    const me = G.P(pid), opts = req.options;
    const lands = G.lands(pid).length;
    const worst = () => {
      const handLands = opts.filter(c => G.isLand(c));
      if (handLands.length && (lands + handLands.length >= 7 || handLands.length >= 3)) return handLands[0];
      const spells = opts.filter(c => !G.isLand(c));
      if (!spells.length) return opts[0];
      return bestBy(spells, c => G.cmc(c) - value(G, c) * 0.2);
    };
    if (/Discard|bottom/i.test(req.prompt) && !req.kind) return worst();
    if (req.kind === 'sacCost' || req.kind === 'tapCost' || /Sacrifice/.test(req.prompt)) return bestBy(opts, c => -(value(G, c) + (c.isToken ? -2 : 0) + (G.isLand(c) ? 3 : 0)));
    if (req.kind === 'exileCost') return opts.find(c => c.owner !== pid) || opts[0];
    if (req.kind === 'lookpick' || req.kind === 'tutor' || req.kind === 'regrow' || req.kind === 'keep' || req.kind === 'pilfer') { const lands2 = G.lands(pid).length; if (req.kind === 'lookpick' && lands2 < 4) { const l = opts.find(c => G.isLand(c)); if (l) return l; } return bestBy(opts, c => value(G, c) + (G.isLand(c) ? (lands2 < 5 ? 3 : -2) : 0)); }
    if (req.kind === 'playpick') return bestBy(opts, c => G.isLand(c) ? (me.landsPlayed ? -5 : 4) : value(G, c) - Math.max(0, G.cmc(c) - G.lands(pid).length - 3) * 3);
    if (req.kind === 'optSac') { const t = bestBy(opts, c => -value(G, c)); return t && (t.isToken || value(G, t) < 2.5) ? t : null; }
    if (req.kind === 'sageorder') { const lands = G.lands(pid).length; if (lands < 5) { const l = opts.find(c => G.isLand(c)); if (l) return l; } return bestBy(opts.filter(c => !G.isLand(c)), c => -Math.abs(G.cmc(c) - lands - 1)) || opts[0]; }
    if (req.kind === 'basic') { const cols = G.P(pid).deckColors || [G.P(pid).deckColor]; const nm = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' }; const have = (col) => G.lands(pid).filter(l => l.name === nm[col]).length; const want = cols.slice().sort((a, b) => have(a) - have(b)); for (const col of want) { const f = opts.find(c => c.name === nm[col]); if (f) return f; } return opts[0]; }
    if (req.kind === 'gourmand') { const f = bestBy(opts, c => -value(G, c)); return f && value(G, f) < 3 ? f : null; }
    if (req.kind === 'springbloom') { return me.library.filter(c => c.def.super.includes('Basic')).length >= 2 ? (opts.find(c => c.def.super.includes('Basic') && c.tapped) || opts.find(c => c.def.super.includes('Basic')) || null) : null; }
    if (req.kind === 'rummage') { const hl = opts.filter(c => G.isLand(c)); return (hl.length && lands >= 5) ? hl[0] : null; }
    if (/basic land/i.test(req.prompt)) return opts.find(c => c.name === { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' }[me.deckColor]) || opts[0];
    if (/back on top/.test(req.prompt)) {
      if (lands < 4) { const l = opts.find(c => G.isLand(c)); if (l) return l; }
      return bestBy(opts.filter(c => !G.isLand(c)), c => value(G, c)) || opts[0];
    }
    return opts[0];
  }
}


// ---- Mirage block ----
AI.prototype.abilityMIR = function (G, pid, a, k) {
  const ab = a.ab, c = a.card, tag = ab.ai, opp = k.opp;
  const killable = (n) => bestBy(G.creatures(opp).filter(x => !G.hexproofFrom(x, pid) && lethalNeeded(G, x) <= n), x => value(G, x));
  switch (tag) {
    case 'mistfly': return k.main && k.step === 'main1' ? 25 : 0;
    case 'mistland': return 0;
    case 'flameel': { if (!(k.main || k.oppEnd)) return 0; const t = killable(G.power(c)); return t && value(G, t) > value(G, c) ? 35 : 0; }
    case 'quake': {
      if (!(k.main || k.oppEnd)) return 0;
      const hit = (x) => !G.hasKW(x, 'flying') && !G.proFrom(x, c) && lethalNeeded(G, x) <= 1;
      const d = G.creatures(opp).filter(hit).reduce((s, x) => s + value(G, x), 0) - G.creatures(pid).filter(hit).reduce((s, x) => s + value(G, x), 0);
      return d >= 3 ? 30 + d : 0;
    }
    case 'darts': return k.oppEnd || (k.main && k.step === 'main2' && k.spare >= 2) ? 8 : 0;
    case 'spiritnight': return k.main ? 70 : 0;
  }
  return undefined;
};
AI.prototype.spellMIR = function (G, pid, a, k) {
  const c = a.card, v = a.v, ai = c.im.ai || {}, kind = ai.kind, opp = k.opp;
  if (c.name === 'Ivory Charm') {
    if (v.mode === 1) { if (!(k.myTurn && (k.step === 'begincombat' || k.step === 'main1'))) return 0; const t = bestBy(G.creatures(opp).filter(x => !x.tapped && G.canBlockAtAll(x)), x => value(G, x)); return t && value(G, t) >= 4 && G.creatures(pid).some(x => G.canAttack(x)) ? 25 : 0; }
    if (v.mode === 0) { if (k.myTurn || !G.combat || k.step !== 'blockers') return 0; const tot = G.combat.attackers.reduce((s, e) => s + G.power(e.c), 0); return G.combat.attackers.length >= 2 && tot >= 5 ? 40 : 0; }
    return 0;
  }
  if (kind === 'spitting') {
    if (!(k.main || k.oppEnd)) return 0;
    const n = G.lands(pid).filter(l => G.hasSub(l, 'Mountain')).length;
    const t = bestBy(G.creatures(opp).filter(x => !G.hexproofFrom(x, pid) && lethalNeeded(G, x) <= n), x => value(G, x));
    return t && value(G, t) >= 3 ? 40 + value(G, t) : 0;
  }
  return undefined;
};

// ---- banding ----
// Divide a creature's combat damage among my own creatures so I lose as little as possible (brute force over the splits).
AI.prototype.bandDamage = function (G, pid, req) {
  const plan = this.bandPlan(G, req.source, req.remaining, req.options);
  return plan[0];
};
AI.prototype.bandPlan = function (G, source, total, cands) {
  const dies = (c, n) => {
    if (n <= 0 || G.proFrom(c, source)) return false;
    const eff = Math.max(0, n - (c.prevent || 0));
    if (eff <= 0) return false;
    if (G.hasKW(c, 'indestructible')) return false;
    return G.hasKW(source, 'deathtouch') || eff >= Math.max(0, G.toughness(c) - c.damage);
  };
  const k = cands.length;
  let best = null, bestCost = Infinity;
  const cur = new Array(k).fill(0);
  let count = 0;
  const walk = (i, left) => {
    if (count > 20000) return;
    if (i === k - 1) {
      cur[i] = left; count++;
      let cost = 0, spread = 0;
      for (let j = 0; j < k; j++) { if (dies(cands[j], cur[j])) cost += value(G, cands[j]) * 100; spread += cur[j] * cur[j] / Math.max(1, G.toughness(cands[j])); }
      cost += spread * 0.01; // tie-break: keep damage light where it doesn't kill
      if (cost < bestCost) { bestCost = cost; best = cur.slice(); }
      return;
    }
    for (let n = 0; n <= left; n++) { cur[i] = n; walk(i + 1, left - n); }
  };
  walk(0, total);
  if (!best) { best = new Array(k).fill(0); best[k - 1] = total; }
  return best;
};
// Attacking bands: band a creature with banding with a partner when some single blocker could kill the weaker of the
// two but not the tougher one (we then put that blocker's damage on the tougher one).
AI.prototype.bandPick = function (G, pid, req) {
  const opp = G.opp(pid), opts = req.options;
  const blockers = G.creatures(opp).filter(b => G.canBlockAtAll(b));
  const goodPair = (x, y) => blockers.some(b => (G.canBlockThis(b, x) || G.canBlockThis(b, y)) && G.power(b) >= Math.min(lethalNeeded(G, x), lethalNeeded(G, y)) && G.power(b) < Math.max(lethalNeeded(G, x), lethalNeeded(G, y)))
    && G.hasKW(x, 'flying') === G.hasKW(y, 'flying'); // don't let a ground blocker stop a flyer by banding it with a ground creature
  if (req.kind === 'bandLead') return opts.find(l => G.combat.attackers.some(e => e.c !== l && e.band === undefined && goodPair(l, e.c))) || null;
  if ((req.band || []).length >= 2) return null;
  const lead = req.band[0];
  return bestBy(opts.filter(o => goodPair(lead, o)), o => lethalNeeded(G, o)) || null;
};

// ---- Visions / Weatherlight ----
AI.prototype.cryptX = function (G, pid, rats, max) {
  // the X that kills the most enemy value without killing me or more of my own value
  const opp = G.opp(pid); let best = 0, bestScore = 0;
  for (let x = 1; x <= max; x++) {
    if (G.P(pid).life <= x) break;
    const dead = (l) => l.filter(c => !G.proFrom(c, rats) && lethalNeeded(G, c) <= x).reduce((t, c) => t + value(G, c), 0);
    const sc = dead(G.creatures(opp)) - dead(G.creatures(pid).filter(c => c !== rats)) + (G.P(opp).life <= x ? 100 : 0) + x * 0.3;
    if (sc > bestScore) { bestScore = sc; best = x; }
  }
  return best;
};
AI.prototype.yesnoVIS = function (G, pid, req) {
  const me = G.P(pid), c = req.card;
  switch (req.kind) {
    case 'cumUpkeep': {
      if (req.life) return me.life - req.life >= 8 && req.n <= 3;
      if (req.m1) return G.toughness(c) - req.m1 >= 3;
      const tot = Object.values(req.cost || {}).reduce((t, v) => t + v, 0);
      return tot <= Math.max(2, Math.floor(G.lands(pid).length / 2));
    }
    case 'coral': return !G.isLand(req.card) || G.lands(G.opp(pid)).length >= 5;
    case 'ophidian': return true;
    case 'bullElephant': return G.lands(pid).length >= 5;
    case 'sentinel': return true;
    case 'etherBottom': return true;
    case 'asUnblocked': return true; // Lone Wolf: hit the player rather than trade with the blocker
    case 'gamekeeper': return true;
  }
  return undefined;
};
AI.prototype.cardVIS = function (G, pid, req) {
  const opts = req.options || [];
  switch (req.kind) {
    case 'arrange': { // own library: best card first; an opponent's: worst first
      const mine = req.owner === pid, score = (c) => (G.isLand(c) ? (G.lands(pid).length < 5 ? 6 : 1) : Math.min(8, G.cmc(c) + 2));
      return bestBy(opts, c => mine ? score(c) : -score(c));
    }
    case 'impulse': { const needLand = G.lands(pid).length < 4 && !G.P(pid).hand.some(x => G.isLand(x)); return bestBy(opts, c => needLand ? (G.isLand(c) ? 10 : 0) : (G.isLand(c) ? 0 : G.cmc(c) + (G.isCreature(c) ? 1 : 0))); }
    case 'coercion': case 'sealedFate': return bestBy(opts.filter(c => !G.isLand(c)).concat(opts.filter(c => G.isLand(c))), c => G.isLand(c) ? 0 : G.cmc(c) + (G.isCreature(c) ? 1 : 0));
    case 'returnLand': return bestBy(opts, c => (c.tapped ? 1 : 0));
    case 'horrorDiscard': return bestBy(opts, c => -G.cmc(c));
    case 'vandal': return bestBy(opts, c => G.cmc(c));
    case 'bounceOwn': return bestBy(opts, c => (c.flags.wasCast && G.cmc(c) <= 2 ? 5 : 0) - value(G, c)); // cheap ETB creatures first, else the least valuable
  }
  return undefined;
};
{
  const prevAbility = AI.prototype.abilityMIR;
  AI.prototype.abilityMIR = function (G, pid, a, k) {
    const r0 = prevAbility.call(this, G, pid, a, k); if (r0 !== undefined) return r0;
    const ab = a.ab, c = a.card, opp = k.opp;
    switch (ab.ai) {
      case 'never': case 'saveaura': case 'tribute': return 0;
      case 'healer': return 0;
      case 'attackpump': { if (!k.myTurn || !G.combat || k.step !== 'blockers') return 0; return G.combat.attackers.some(e => e.blockers.length && G.toughness(e.c) + 1 > Math.max(...e.blockers.map(b => G.power(b))) && G.toughness(e.c) <= Math.max(...e.blockers.map(b => G.power(b)))) ? 30 : (G.combat.attackers.some(e => !e.blockers.length) ? 8 : 0); }
      case 'noblock': return k.myTurn && (k.step === 'main1' || k.step === 'begincombat') && G.creatures(opp).some(x => !x.tapped && value(G, x) >= 3) && G.creatures(pid).some(x => G.canAttack(x)) ? 20 : 0;
      case 'fog1': { if (k.myTurn || !G.combat || k.step !== 'blockers') return 0; const t = bestBy(G.combat.attackers.filter(e => !e.blockers.length).map(e => e.c), x => G.power(x)); return t && G.power(t) >= 4 ? 30 : 0; }
      case 'magmaadd': return k.oppEnd && k.spare >= 4 ? 6 : 0;
      case 'magmafire': { const n = G.ctrOf(c, 'pressure'); if (n >= G.P(opp).life) return 200; const t = bestBy(G.creatures(opp).filter(x => lethalNeeded(G, x) <= n), x => value(G, x)); return t && value(G, t) >= 4 && (k.main || k.oppEnd) ? 30 : 0; }
      case 'necrosavant': return G.creatures(pid).some(x => value(G, x) <= 3 && x.name !== 'Necrosavant') ? 30 : 0;
      case 'shoreline': { const t = bestBy(G.creatures(opp), x => value(G, x)); return t && value(G, t) >= 6 && k.oppEnd ? 25 : 0; }
      case 'caterpillar': return k.oppEnd && G.creatures(opp).some(x => G.hasKW(x, 'flying')) === false && G.P(opp).life <= 6 ? 10 : 0;
      case 'toughpump': return 0;
      case 'untapself': return 0;
      case 'soothsayer': return k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.length >= 3 ? 25 : 0;
      case 'artkill': { const t = bestBy(G.perms(opp).filter(x => G.isType(x, 'Artifact') && G.cmc(x) < G.toughness(c) - c.damage), x => value(G, x) + G.cmc(x)); return t && (k.main || k.oppEnd) ? 25 : 0; }
      case 'cryptrats': { if (!(k.main || k.oppEnd)) return 0; let mx = 0; while (mx < 20 && G.planPayment(pid, { g: 0, B: mx + 1 })) mx++; const x = this.cryptX(G, pid, c, mx); return x > 0 ? 30 : 0; }
      case 'combattrick': return k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.some(e => e.blockers.length) ? 25 : 0;
      case 'behemoth': return 0;
      case 'mindstone': return k.oppEnd && G.lands(pid).length >= 6 ? 8 : 0;
      case 'necratog': return k.myTurn && G.combat && k.step === 'blockers' && G.isAttacking(c) ? 20 : 0;
      case 'strands': return k.main && G.P(pid).life > 6 && G.lands(pid).filter(l => G.hasSub(l, 'Swamp')).length >= 4 && G.P(pid).graveyard.some(x => G.isCreature(x) && G.cmc(x) >= 4) ? 30 : 0;
      case 'biskelion': { if (!(k.main || k.oppEnd)) return 0; const t = bestBy(G.creatures(opp).filter(x => lethalNeeded(G, x) <= 1 && !x.dt), x => value(G, x)); return t && value(G, t) >= 2 && G.toughness(c) > 1 ? 25 : 0; }
      case 'illusionist': { if (k.myTurn || !G.combat || k.step !== 'blockers') return 0; const t = bestBy(G.combat.attackers.filter(e => !e.blockers.length).map(e => e.c), x => G.power(x)); return t && G.power(t) >= 3 ? 30 : 0; }
      case 'sling': return 0;
      case 'kukemssa': return 0;
    }
    return undefined;
  };
  const prevSpell = AI.prototype.spellMIR;
  AI.prototype.spellMIR = function (G, pid, a, k) {
    const r0 = prevSpell.call(this, G, pid, a, k); if (r0 !== undefined) return r0;
    const c = a.card, v = a.v, ai = c.im.ai || {}, kind = ai.kind, opp = k.opp;
    const myV = G.creatures(pid).reduce((t, x) => t + value(G, x), 0), thV = G.creatures(opp).reduce((t, x) => t + value(G, x), 0);
    switch (kind) {
      case 'blinding': return k.myTurn && k.step === 'main1' && G.creatures(opp).filter(x => !x.tapped && !G.isColor(x, 'W')).length >= 1 && G.creatures(pid).filter(x => G.canAttack(x)).length >= 2 ? 30 : 0;
      case 'meek': { if (!k.main) return 0; const big = (p) => G.creatures(p).filter(x => G.power(x) >= 4).reduce((t, x) => t + value(G, x), 0); return big(opp) - big(pid) >= 5 ? 50 : 0; }
      case 'twister': { if (!k.main || !v.x) return 0; const dead = (p) => G.creatures(p).filter(x => lethalNeeded(G, x) <= v.x).reduce((t, x) => t + value(G, x), 0); const d = dead(opp) - dead(pid); return d >= 5 ? 40 + d : 0; }
      case 'thunderbolt': { if (v.mode === 0) return G.P(opp).life <= 3 ? 500 : (k.oppEnd && G.P(opp).life <= 8 ? 10 : 0); const t = bestBy(G.creatures(opp).filter(x => G.hasKW(x, 'flying') && lethalNeeded(G, x) <= 4), x => value(G, x)); return t && (k.main || k.oppEnd) && value(G, t) >= 3 ? 40 + value(G, t) : 0; }
      case 'naturalorder': { if (!k.main) return 0; const big = bestBy(G.P(pid).library.filter(x => G.isCreature(x) && G.isColor(x, 'G')), x => G.cmc(x)); const fod = bestBy(G.creatures(pid).filter(x => G.isColor(x, 'G')), x => -value(G, x)); return big && fod && G.cmc(big) >= 5 && value(G, fod) <= 3 ? 45 : 0; }
      case 'crypt': return k.main && v.x >= 2 && G.P(pid).life > v.x + 6 && G.P(pid).hand.length <= 2 ? 25 + v.x : 0;
      case 'sealedfate': return k.oppEnd && v.x >= 2 ? 12 : 0;
      case 'rockslide': { if (!G.combat || k.step !== 'blockers' || !v.x) return 0; const t = bestBy(G.creatures(opp).filter(x => (G.isAttacking(x) || G.isBlocking(x)) && !G.hasKW(x, 'flying') && lethalNeeded(G, x) <= v.x), x => value(G, x)); return t && value(G, t) >= 3 ? 40 + value(G, t) : 0; }
      case 'songofblood': return k.myTurn && k.step === 'main1' && G.creatures(pid).filter(x => G.canAttack(x)).length >= 3 ? 20 : 0;
      case 'firestorm': { if (!v.x || !(k.main || k.oppEnd)) return 0; if (G.P(opp).life <= v.x) return 400; const kills = G.creatures(opp).filter(x => lethalNeeded(G, x) <= v.x).sort((x, y) => value(G, y) - value(G, x)).slice(0, v.x); return kills.length >= v.x && v.x >= 1 && kills.reduce((t, x) => t + value(G, x), 0) >= 4 * v.x ? 40 : 0; }
      case 'buried': return 0;
      case 'remedy': return 0;
      case 'charm': return this.charmScore(G, pid, a, k);
      case 'auraSteal': { if (!k.main) return 0; const t = bestBy(G.creatures(opp), x => value(G, x)); return t && value(G, t) >= 5 ? 45 + value(G, t) : 0; }
    }
    return undefined;
  };
  AI.prototype.charmScore = function (G, pid, a, k) {
    const c = a.card, m = a.v.mode, opp = k.opp, n = c.name;
    const killWith = (dmg) => bestBy(G.creatures(opp).filter(x => lethalNeeded(G, x) <= dmg && !G.hexproofFrom(x, pid)), x => value(G, x));
    if (n === 'Chaos Charm') { if (m === 0) return G.creatures(opp).some(x => G.hasSub(x, 'Wall') && value(G, x) >= 2) && k.main ? 30 : 0; if (m === 1) { const t = killWith(1); return t && value(G, t) >= 2 && (k.main || k.oppEnd) ? 30 + value(G, t) : 0; } return 0; }
    if (n === 'Hope Charm') { if (m === 2) return G.perms(opp).some(x => G.hasSub(x, 'Aura') && x.attachedTo && x.attachedTo.controller === opp) && k.main ? 25 : 0; if (m === 1) return k.oppEnd && G.P(pid).life <= 5 ? 10 : 0; return 0; }
    if (n === 'Funeral Charm') { if (m === 0) return k.main && G.P(opp).hand.length >= 1 && G.P(opp).hand.length <= 2 ? 20 : 0; if (m === 2) return k.myTurn && k.step === 'main1' && G.lands(opp).some(l => G.hasSub(l, 'Swamp')) && G.creatures(pid).some(x => G.canAttack(x) && G.power(x) >= 3) ? 20 : 0; return 0; }
    if (n === 'Emerald Charm') { if (m === 1) return G.perms(opp).some(x => G.isType(x, 'Enchantment') && !G.hasSub(x, 'Aura')) && k.main ? 25 : 0; return 0; }
    if (n === 'Hearth Charm') { if (m === 0) { const t = bestBy(G.creatures(opp).filter(x => G.isType(x, 'Artifact')), x => value(G, x)); return t && k.main ? 30 : 0; } if (m === 1) return k.myTurn && G.combat && k.step === 'blockers' && G.combat.attackers.filter(e => !e.blockers.length).length >= 2 ? 20 : 0; return 0; }
    if (n === 'Vision Charm') return 0;
    return 0;
  };
}

// ---- Urza's Legacy / Urza's Destiny ----
{
  const prevAbility = AI.prototype.abilityMIR;
  AI.prototype.abilityMIR = function (G, pid, a, k) {
    const r0 = prevAbility.call(this, G, pid, a, k); if (r0 !== undefined) return r0;
    const ab = a.ab, c = a.card, opp = k.opp;
    const combatStep = G.combat && k.step === 'blockers';
    switch (ab.ai) {
      case 'sacdraw': return k.oppEnd && k.spare >= 2 && !G.isCreature(c) ? 6 : (c.damage >= G.toughness(c) - 0 && combatStep ? 20 : 0);
      case 'shrinksac': { const n = ab.n; const t = bestBy(G.creatures(opp).filter(x => G.toughness(x) - x.damage <= n), x => value(G, x)); return t && value(G, t) > value(G, c) + 1 && (k.main || k.oppEnd || combatStep) ? 25 + value(G, t) : 0; }
      case 'manland': return k.myTurn && k.step === 'main1' && k.spare >= 4 && G.creatures(opp).filter(x => !x.tapped).length === 0 ? 12 : 0;
      case 'runes': { if (!G.stack.length || G.stack[G.stack.length - 1].controller === pid) return 0; const top = G.stack[G.stack.length - 1]; return (top.targets || []).some(t => t && t.o && t.o.def && t.o.controller === pid && G.isCreature(t.o)) ? 40 : 0; }
      case 'sacping': { const t = bestBy(G.creatures(opp).filter(x => G.toughness(x) - x.damage <= 1), x => value(G, x)); return t && value(G, t) >= 3 && (k.main || k.oppEnd) ? 20 : 0; }
      case 'hydragrow': return k.oppEnd && k.spare >= 3 ? 10 : 0;
      case 'hydrafire': { const n = c.counters; if (n >= G.P(opp).life) return 200; const t = bestBy(G.creatures(opp).filter(x => G.toughness(x) - x.damage <= n), x => value(G, x)); return t && value(G, t) >= 3 && (k.main || k.oppEnd) ? 25 : 0; }
      case 'reclaim': return k.oppEnd && G.P(pid).life > 8 && G.P(pid).graveyard.some(x => G.isCreature(x) && G.cmc(x) >= 3) ? 12 : 0;
      case 'seer': { const x = G.P(pid).hand.filter(h => G.isColor(h, 'B')).length; const t = bestBy(G.creatures(opp).filter(y => G.toughness(y) - y.damage <= x), y => value(G, y)); return t && (k.main || k.oppEnd) ? 25 : 0; }
      case 'attrition': { const fod = bestBy(G.creatures(pid).filter(x => x !== c), x => -value(G, x)); const t = bestBy(G.creatures(opp).filter(x => !G.isColor(x, 'B')), x => value(G, x)); return fod && t && value(G, t) > value(G, fod) + 2 && k.main ? 30 : 0; }
      case 'norest': return G.P(pid).graveyard.filter(x => G.isCreature(x) && x.flags.diedTurn === G.turn).length >= 2 ? 30 : 0;
      case 'warcry': return k.myTurn && combatStep && G.combat.attackers.some(e => !e.blockers.length) ? 10 : 0;
      case 'tapper': { if (k.myTurn && k.step === 'main1') { const t = bestBy(G.creatures(opp).filter(x => !x.tapped), x => value(G, x)); return t && value(G, t) >= 3 ? 15 : 0; } return 0; }
      case 'drawtap': return k.oppEnd || (k.myTurn && k.step === 'main2') ? 15 : 0;
      case 'anthroplasm': return 0;
      case 'sponge': return 0;
      case 'flyself': return k.myTurn && k.step === 'main1' && k.spare >= 2 && !G.hasKW(c, 'flying') && G.creatures(opp).every(x => !G.hasKW(x, 'flying') && !G.hasKW(x, 'reach')) ? 10 : 0;
      case 'lifegain': return k.oppEnd ? 3 : 0;
    }
    return undefined;
  };
  const prevSpell = AI.prototype.spellMIR;
  AI.prototype.spellMIR = function (G, pid, a, k) {
    const r0 = prevSpell.call(this, G, pid, a, k); if (r0 !== undefined) return r0;
    const c = a.card, ai = c.im.ai || {}, opp = k.opp;
    switch (ai.kind) {
      case 'scent': { const x = G.P(pid).hand.filter(h => h !== c && G.isColor(h, 'B')).length; const t = bestBy(G.creatures(opp).filter(y => G.toughness(y) - y.damage <= x), y => value(G, y)); return t && (k.main || k.oppEnd) && value(G, t) >= 2 ? 30 + value(G, t) : 0; }
      case 'fatigue': return k.main ? 8 : 0;
      case 'drain': { if (G.P(opp).life <= (ai.amount || 0)) return 500; return k.main && G.step === 'main2' ? 25 : 0; }
      case 'exhaustion': return k.myTurn && k.step === 'main2' && G.creatures(opp).length >= 2 ? 25 : 0;
    }
    return undefined;
  };
}
if (typeof module !== 'undefined') { module.exports = { AI, value }; require('./ai_fx.js'); }
