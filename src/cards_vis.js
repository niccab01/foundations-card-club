// ===================== Visions and Weatherlight: cards of their eight MTGO theme decks =====================
// Visions: Legion of Glory (W), Savage Stompdown (R/G), Unnatural Forces (U/B), Wild-Eyed Frenzy (R goblins).
// Weatherlight: Air Forces, Dead and Alive, Fiery Fury, Gatecrasher.
'use strict';
function addVIS(IMPL, H) {
  const { S, etb, attacks } = H;
  const add = (o) => Object.assign(IMPL, o);
  const say = (G, s) => G.msg(s);
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const aura = (fx, extra = {}) => ({ static: (G, self, c) => self.attachedTo === c ? (typeof fx === 'function' ? fx(G, self, c) : fx) : null, ...extra });
  const pumpSelf = (cost, p, t, extra = {}) => ({ label: `+${p}/+${t}`, cost, effect: async (G, item, self) => { G.pump(self, p, t); }, ai: 'firebreath', ...extra });
  const regenSelf = (cost, extra = {}) => ({ label: 'Regenerate', cost, effect: async (G, item, self) => { self.regen++; await say(G, `${self.name} will regenerate.`); }, ai: 'regen', ...extra });
  const upkeep = (text, fn) => (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text, resolve: async (G2) => { if (self.zone === 'battlefield') await fn(G2, self); } } : null;
  const dies = (text, fn, opts = {}) => (G, self, ev) => (ev.type === 'dies' && ev.card === self) ? { text, targets: opts.targets, resolve: async (G2, item) => fn(G2, item, self, ev) } : null;
  const leaves = (text, fn) => (G, self, ev) => (ev.type === 'leaves' && ev.card === self) ? { text, resolve: async (G2, item) => fn(G2, item, self, ev) } : null;
  const drawNextUpkeep = (G, pid, src) => G.delayed.push({ when: 'upkeep', turn: G.turn, text: 'Draw a card.', source: src, controller: pid, fn: async (G2) => { await G2.draw(pid, 1); await say(G2, `${G2.P(pid).name} draws a card.`); } });
  const atNextEnd = (G, pid, src, text, fn) => G.delayed.push({ when: 'end', text, source: src, controller: pid, fn });
  const cText = (c) => Object.entries(c).filter(([k, v]) => v).map(([k, v]) => k === 'g' ? `{${v}}` : `{${k}}`.repeat(v)).join('') || '{0}';
  const topCreatureInGy = (G, pid) => G.P(pid).graveyard.slice().reverse().find(c => G.isCreature(c));
  // cumulative upkeep: an age counter, then pay the cost once per counter or sacrifice it
  const cumUpkeep = (spec) => upkeep(`Cumulative upkeep: ${spec.label}.`, async (G, self) => {
    G.addCtr(self, 'age', 1); const n = G.ctrOf(self, 'age'), pid = self.controller;
    let paid = false;
    if (spec.mana) {
      const cost = { g: 0 }; for (const k in spec.mana) cost[k] = spec.mana[k] * n;
      const plan = G.planPayment(pid, cost);
      if (plan && await G.ask(pid, { type: 'yesno', prompt: `Pay ${cText(cost)} to keep ${self.name}? (${n} age counter${n > 1 ? 's' : ''})`, kind: 'cumUpkeep', card: self, cost, n })) { await G.payPlan(plan); paid = true; await say(G, `${G.P(pid).name} pays ${cText(cost)} for ${self.name}.`); }
    } else if (spec.life) {
      if (G.P(pid).life >= n * spec.life && await G.ask(pid, { type: 'yesno', prompt: `Pay ${n * spec.life} life to keep ${self.name}?`, kind: 'cumUpkeep', card: self, life: n * spec.life, n })) { await G.loseLife(pid, n * spec.life); paid = true; await say(G, `${G.P(pid).name} pays ${n * spec.life} life for ${self.name}.`); }
    } else if (spec.m1) {
      if (await G.ask(pid, { type: 'yesno', prompt: `Put ${n} -1/-1 counter${n > 1 ? 's' : ''} on ${self.name} to keep it?`, kind: 'cumUpkeep', card: self, m1: n, n })) { G.addCtr(self, 'm1', n); paid = true; await say(G, `${self.name} gets ${n} -1/-1 counter${n > 1 ? 's' : ''}.`); }
    }
    if (!paid) { await G.sacrifice(self); await say(G, `${self.name} is sacrificed.`); if (spec.onUnpaid) await spec.onUnpaid(G, self, n); }
  });
  // "look at the top N cards and put them back in any order" (also used to arrange a chosen set)
  const arrangeTop = async (G, chooser, owner, cards, prompt) => {
    const lib = G.P(owner).library, rest = cards.slice(), order = [];
    while (rest.length > 1) {
      const pick = await G.ask(chooser, { type: 'card', prompt: `${prompt} (${order.length + 1} of ${cards.length}: next card from the top)`, options: rest, kind: 'arrange', owner });
      const c = rest.includes(pick) ? pick : rest[0]; order.push(c); rest.splice(rest.indexOf(c), 1);
    }
    order.push(...rest);
    for (const c of cards) { const i = lib.indexOf(c); if (i >= 0) lib.splice(i, 1); }
    lib.unshift(...order);
  };
  const exileTopCreature = async (G, pid) => { const c = topCreatureInGy(G, pid); if (!c) return null; await G.move(c, 'exile'); return c; };
  const charm = (modes, ai) => ({ modes, ai });
  add({
    // ======================= Visions: white =======================
    'Blinding Light': { resolve: async (G) => { const ts = G.creatures().filter(c => !G.isColor(c, 'W')); for (const c of ts) G.tap(c); G.onUpdate(); await say(G, `${ts.length} nonwhite creature(s) are tapped.`); }, ai: { kind: 'blinding' } },
    'Femeref Healer': { abilities: [{ label: 'Prevent the next 1 damage', tap: true, targets: [S.anyTarget('Prevent the next 1 damage to what?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.prevent = (t.prevent || 0) + 1; await say(G, `The next 1 damage to ${t.name} is prevented.`); } }, ai: 'healer' }] },
    'Infantry Veteran': { abilities: [{ label: 'Attacking creature +1/+1', tap: true, targets: [{ prompt: 'Which attacking creature?', kind: 'creature', filter: (G, c) => G.isAttacking(c) }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); }, ai: 'attackpump' }] },
    'Jamuraan Lion': { abilities: [{ label: 'Target creature can\'t block', cost: { g: 0, W: 1 }, tap: true, targets: [hostileCr('Which creature can\'t block this turn?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['cantblock']); await say(G, `${t.name} can't block this turn.`); } }, ai: 'noblock' }] },
    'Knight of Valor': { abilities: [{ label: 'Its blockers get -1/-1', cost: { g: 1, W: 1 }, once: true, cond: (G, c) => G.isAttacking(c) && G.combat.attackers.some(e => e.c === c && e.blockers.length),
      effect: async (G, item, self) => { const e = G.combat && G.combat.attackers.find(x => x.c === self); for (const b of (e ? e.blockers : [])) if (!G.hasKW(b, 'flanking')) G.pump(b, -1, -1); await say(G, 'Knight of Valor\'s blockers falter.'); }, ai: 'combatping' }], onceEachTurn: true },
    'Longbow Archer': { kw: ['reach'] },
    'Resistance Fighter': { abilities: [{ label: 'Prevent its combat damage (sac)', sac: true, targets: [hostileCr('Which creature deals no combat damage this turn?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_noCombatDealt = true; await say(G, `${t.name} will deal no combat damage this turn.`); } }, ai: 'fog1' }] },
    'Zhalfirin Crusader': { abilities: [{ label: 'Redirect the next 1 damage to it', cost: { g: 1, W: 1 }, targets: [S.anyTarget('Redirect the damage to what?')], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield') { self.redirect = (self.redirect || []).concat([t]); await say(G, `The next 1 damage to Zhalfirin Crusader will hit ${t.name}.`); } }, ai: 'save' }] },
    'Hope Charm': charm([
      { label: 'Target creature gains first strike', targets: [S.myCreature('Which creature gains first strike?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['first strike']); } },
      { label: 'Target player gains 2 life', targets: [S.player('Which player gains 2 life?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.gainLife(t.id, 2); } },
      { label: 'Destroy target Aura', targets: [{ prompt: 'Destroy which Aura?', kind: 'perm', hostile: true, filter: (G, c) => G.hasSub(c, 'Aura') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } } },
    ], { kind: 'charm' }),
    'Miraculous Recovery': { targets: [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await G.addCounters(t, 1); await say(G, `${t.name} returns with a +1/+1 counter.`); } }, ai: { kind: 'reanimate' } },
    'Remedy': { resolve: async (G, item) => {
      const pid = item.controller; let left = 5;
      const opts = [G.P(pid), ...G.creatures(pid)];
      while (left > 0) {
        const t = await G.ask(pid, { type: 'target', prompt: `Remedy: prevent damage to what? (${left} left, B: done)`, options: opts, optional: true, kind: 'remedy' });
        if (!t || !opts.includes(t)) break;
        const n = Math.max(1, Math.min(left, (await G.ask(pid, { type: 'number', prompt: `Prevent how much to ${t.name}?`, min: 1, max: left, kind: 'remedyN' })) | 0));
        t.prevent = (t.prevent || 0) + n; left -= n; await say(G, `The next ${n} damage to ${t.name} is prevented.`);
      }
    }, ai: { kind: 'remedy' } },
    'Retribution of the Meek': { resolve: async (G) => { const big = G.creatures().filter(c => G.power(c) >= 4); for (const c of big) { c.flags.noRegenTurn = true; await G.destroy(c, { noRegen: true }); } await say(G, big.length ? `${big.map(c => c.name).join(', ')} ${big.length > 1 ? 'are' : 'is'} destroyed.` : 'No creature is big enough.'); }, ai: { kind: 'meek' } },
    'Sun Clasp': aura({ p: 1, t: 3 }, { abilities: [{ label: 'Return the enchanted creature to hand', cost: { g: 0, W: 1 }, cond: (G, c) => !!c.attachedTo, effect: async (G, item, self) => { const t = self.attachedTo; if (t && t.zone === 'battlefield') { await G.bounce(t); await say(G, `${t.name} returns to its owner's hand.`); } }, ai: 'saveaura' }], ai: { kind: 'auraGood' } }),
    'Warrior\'s Honor': { resolve: async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 1, 1); await say(G, `${G.P(item.controller).name}'s creatures get +1/+1.`); }, ai: { kind: 'combatpump' } },
    'Magma Mine': { abilities: [
      { label: 'Add a pressure counter ({4})', cost: { g: 4 }, effect: async (G, item, self) => { G.addCtr(self, 'pressure', 1); await say(G, `Magma Mine has ${G.ctrOf(self, 'pressure')} pressure counter(s).`); }, ai: 'magmaadd' },
      { label: 'Damage = pressure counters (T, sac)', tap: true, sac: true, capture: (G, c) => ({ n: G.ctrOf(c, 'pressure') }), targets: [{ prompt: 'Damage what?', kind: 'any', hostile: true }], effect: async (G, item, self) => { const t = G.tv(item, 0), n = item.data.n || 0; if (t && n) { await G.damage(self, t, n); await say(G, `Magma Mine deals ${n} damage to ${t.name}.`); } }, ai: 'magmafire' },
    ], ai: { kind: 'artifact', score: 6 } },
    // ======================= Visions: blue/black =======================
    'Coral Fighters': { triggers: [(G, self, ev) => (ev.type === 'unblocked' && ev.card === self) ? { text: 'Look at the top card of the defending player\'s library.', resolve: async (G2) => {
      const dp = G2.opp(self.controller), top = G2.P(dp).library[0]; if (!top) return;
      if (await G2.ask(self.controller, { type: 'yesno', prompt: `The top card is ${top.name}. Put it on the bottom?`, kind: 'coral', card: top })) { G2.P(dp).library.shift(); G2.P(dp).library.push(top); await say(G2, 'Coral Fighters sends the card to the bottom.'); }
    } } : null] },
    'Kukemssa Serpent': { attackIf: (G, c) => G.lands(G.opp(c.controller)).some(l => G.hasSub(l, 'Island')),
      abilities: [{ label: 'An opponent\'s land becomes an Island', cost: { g: 0, U: 1 }, costs: { sac: { prompt: 'Sacrifice an Island', filter: (G, x) => G.isLand(x) && G.hasSub(x, 'Island') } }, targets: [{ prompt: 'Which land becomes an Island?', kind: 'perm', hostile: true, filter: (G, c, pid) => G.isLand(c) && c.controller !== pid }],
        effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_landType = 'Island'; G.onUpdate(); await say(G, `${t.name} becomes an Island until end of turn.`); } }, ai: 'kukemssa' }],
      triggers: [(G, self, ev) => (self.zone === 'battlefield' && ev.type !== 'step' && !G.lands(self.controller).some(l => G.hasSub(l, 'Island'))) ? { text: 'No Islands: sacrifice Kukemssa Serpent.', quiet: true, resolve: async (G2) => { if (self.zone === 'battlefield' && !G2.lands(self.controller).some(l => G2.hasSub(l, 'Island'))) { await G2.sacrifice(self); await say(G2, 'Kukemssa Serpent is sacrificed (no Islands).'); } } } : null] },
    'Man-o\'-War': { triggers: [etb('Return target creature to its owner\'s hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await say(G, `${t.name} returns to its owner's hand.`); } }, { targets: [hostileCr('Return which creature?')] })] },
    'Necrosavant': { gyAbilities: [{ label: 'Return to the battlefield ({3}{B}{B}, sac a creature)', cost: { g: 3, B: 2 }, costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, cond: (G, c, pid) => G.step === 'upkeep' && G.active === pid,
      effect: async (G, item, self) => { if (self.zone === 'graveyard') { await G.move(self, 'battlefield', { controller: item.controller }); await say(G, 'Necrosavant rises again.'); } }, ai: 'necrosavant' }] },
    'Nekrataal': { triggers: [etb('Destroy target nonartifact, nonblack creature. It can\'t be regenerated.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.noRegenTurn = true; await G.destroy(t, { noRegen: true }); await say(G, `${t.name} is destroyed.`); } }, { targets: [hostileCr('Destroy which creature?', { filter: (G, c) => !G.isType(c, 'Artifact') && !G.isColor(c, 'B') })] })] },
    'Shrieking Drake': { triggers: [etb('Return a creature you control to its owner\'s hand.', async (G, item, self) => { const opts = G.creatures(self.controller); if (!opts.length) return; const pick = await G.ask(self.controller, { type: 'card', prompt: 'Return a creature you control', options: opts, kind: 'bounceOwn' }); const c = opts.includes(pick) ? pick : opts[0]; await G.bounce(c); await say(G, `${c.name} returns to its owner's hand.`); })] },
    'Waterspout Djinn': { triggers: [upkeep('Return an untapped Island or sacrifice Waterspout Djinn.', async (G, self) => {
      const opts = G.lands(self.controller).filter(l => !l.tapped && G.hasSub(l, 'Island'));
      const pick = opts.length ? await G.ask(self.controller, { type: 'card', prompt: 'Return an untapped Island to keep Waterspout Djinn? (skip = sacrifice it)', options: opts, optional: true, kind: 'returnLand' }) : null;
      if (pick && opts.includes(pick)) { await G.bounce(pick); await say(G, `${pick.name} returns to hand.`); } else { await G.sacrifice(self); await say(G, 'Waterspout Djinn is sacrificed.'); }
    })] },
    'Zombie Mob': { asEnters: async (G, self) => { const n = G.P(self.controller).graveyard.filter(c => G.isCreature(c)).length; if (n) await G.addCounters(self, n); self.flags.mobCount = n; },
      triggers: [etb('Exile all creature cards from your graveyard.', async (G, item, self) => { const cs = G.P(self.controller).graveyard.filter(c => G.isCreature(c)); for (const c of cs) await G.move(c, 'exile'); if (cs.length) await say(G, `${cs.length} creature card(s) are exiled.`); })] },
    'Brood of Cockroaches': { triggers: [dies('At the next end step: lose 1 life and return it to hand.', async (G, item, self) => {
      const pid = self.owner;
      atNextEnd(G, pid, self, 'Brood of Cockroaches returns to hand.', async (G2) => { await G2.loseLife(pid, 1); if (self.zone === 'graveyard') { await G2.move(self, 'hand'); await say(G2, 'Brood of Cockroaches crawls back to hand.'); } });
    })] },
    'Ether Well': { targets: [{ prompt: 'Put which creature on top of its owner\'s library?', kind: 'creature', hostile: true }], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return;
      const bottom = G.isColor(t, 'R') && await G.ask(item.controller, { type: 'yesno', prompt: `${t.name} is red: put it on the BOTTOM instead?`, kind: 'etherBottom' });
      await G.move(t, 'library', { bottom }); await say(G, `${t.name} goes to the ${bottom ? 'bottom' : 'top'} of its owner's library.`);
    }, ai: { kind: 'removal' } },
    'Funeral Charm': charm([
      { label: 'Target player discards a card', targets: [S.opponent('Which player discards?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.discard(t.id, 1); } },
      { label: 'Target creature gets +2/-1', targets: [S.creature('Which creature gets +2/-1?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 2, -1); } },
      { label: 'Target creature gains swampwalk', targets: [S.myCreature('Which creature gains swampwalk?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['swampwalk']); } },
    ], { kind: 'charm' }),
    'Impulse': { resolve: async (G, item) => {
      const pid = item.controller, top = G.P(pid).library.slice(0, 4); if (!top.length) return;
      const pick = await G.ask(pid, { type: 'card', prompt: 'Impulse: put one into your hand', options: top, kind: 'impulse' });
      const c = top.includes(pick) ? pick : top[0]; G.rawMove(c, 'hand');
      for (const x of top.filter(y => y !== c)) { const lib = G.P(pid).library; lib.splice(lib.indexOf(x), 1); lib.push(x); }
      await say(G, `${G.P(pid).name} takes a card and puts ${top.length - 1} on the bottom.`);
    }, ai: { kind: 'draw' } },
    'Inspiration': { targets: [S.player('Which player draws two cards?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.draw(t.id, 2); await say(G, `${t.name} draws two cards.`); } }, ai: { kind: 'draw' } },
    'Ray of Command': { targets: [hostileCr('Take which creature until end of turn?', { filter: (G, c, pid) => c.controller !== pid })], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return;
      await G.gainControl(t, item.controller, true); t.tapped = false; t.sick = false; G.pump(t, 0, 0, ['haste']); t.flags.turn_tapOnReturn = true;
      await say(G, `${G.P(item.controller).name} takes ${t.name} until end of turn.`);
      atNextEnd(G, item.controller, t, `${t.name} is tapped as it returns.`, async () => { G.tap(t); });
    }, ai: { kind: 'threaten' } },
    'Vision Charm': charm([
      { label: 'Target player mills four cards', targets: [S.player('Which player mills four?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.mill(t.id, 4); } },
      { label: 'One land type becomes a basic type', resolve: async (G, item) => {
        const types = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'], pid = item.controller;
        // any land type may be chosen: the basics, plus the nonbasic ones that are on the battlefield (the rest would do nothing)
        const others = G.landTypes.filter(t => !types.includes(t) && G.battlefield.some(c => G.isLand(c) && G.hasSub(c, t)));
        const from = await G.ask(pid, { type: 'choice', prompt: 'Lands of which type change?', options: types.concat(others) }) || 'Island', to = await G.ask(pid, { type: 'choice', prompt: 'They become which basic land type?', options: types }) || 'Swamp';
        for (const l of G.battlefield.filter(c => G.isLand(c) && G.hasSub(c, from))) l.flags.turn_landType = to;
        G.onUpdate(); await say(G, `Every ${from} becomes a ${to} until end of turn.`);
      } },
      { label: 'Target artifact phases out', targets: [{ prompt: 'Which artifact phases out?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.phaseOut(t); } },
    ], { kind: 'charm' }),
    'Coercion': { targets: [S.opponent('Whose hand?')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const h = G.P(t.id).hand.slice();
      if (!h.length) { await say(G, `${t.name}'s hand is empty.`); return; }
      await say(G, `${t.name} reveals: ${h.map(c => c.name).join(', ')}.`);
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Choose a card for them to discard', options: h, kind: 'coercion' });
      await G.discardCard(t.id, h.includes(pick) ? pick : h[0]);
    }, ai: { kind: 'discard' } },
    'Sealed Fate': { targets: [S.opponent('Whose library?')], resolve: async (G, item) => {
      const t = G.tv(item, 0), x = item.x || 0; if (!t || !x) return;
      const top = G.P(t.id).library.slice(0, x); if (!top.length) return;
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Exile which card?', options: top, kind: 'sealedFate' });
      const ex = top.includes(pick) ? pick : top[0]; await G.move(ex, 'exile'); await say(G, `${ex.name} is exiled.`);
      const rest = top.filter(c => c !== ex); if (rest.length > 1) await arrangeTop(G, item.controller, t.id, rest, 'Put the rest back');
    }, ai: { kind: 'sealedfate' } },
    'Enfeeblement': aura({ p: -2, t: -2 }, { ai: { kind: 'auraBad', shrink: 2 } }),
    'Flooded Shoreline': { abilities: [{ label: 'Bounce a creature ({U}{U}, return two Islands)', cost: { g: 0, U: 2 }, cond: (G, c, pid) => G.lands(pid).filter(l => G.hasSub(l, 'Island')).length >= 2,
      targets: [hostileCr('Return which creature?')], effect: async (G, item) => {
        const pid = item.controller, isl = G.lands(pid).filter(l => G.hasSub(l, 'Island'));
        const picks = isl.length <= 2 ? isl : await G.chooseN(pid, isl, 2, 'Return two Islands', 'returnLand');
        for (const l of picks) await G.bounce(l);
        const t = G.tv(item, 0); if (t) { await G.bounce(t); await say(G, `${t.name} is swept back to its owner's hand.`); }
      }, ai: 'shoreline' }] },
    'Necromancy': { flash: true, triggers: [
      etb('Put a creature card from a graveyard onto the battlefield under your control.', async (G, item, self) => {
        if (!self.flags.castAsSorcery && self.flags.wasCast) self.flags.cleanupSac = true;
        const t = G.tv(item, 0); if (!t || self.zone !== 'battlefield') return;
        await G.move(t, 'battlefield', { controller: self.controller }); self.attachedTo = t; self._necro = t; G.onUpdate();
        await say(G, `${t.name} rises under ${G.P(self.controller).name}'s control.`);
      }, { targets: [{ prompt: 'Return which creature card?', kind: 'gyAny', filter: (G, c) => G.isCreature(c) }] }),
      leaves('Its creature is sacrificed.', async (G, item, self) => { const t = self._necro; self._necro = null; if (t && t.zone === 'battlefield') { await G.sacrifice(t); await say(G, `${t.name} crumbles.`); } }),
      (G, self, ev) => (ev.type === 'leaves' && self._necro && ev.card === self._necro && self.zone === 'battlefield') ? { text: 'Necromancy has nothing to enchant.', quiet: true, resolve: async (G2) => { self._necro = null; if (self.zone === 'battlefield') await G2.move(self, 'graveyard'); } } : null,
    ], ai: { kind: 'reanimate' } },
    // ======================= Visions: red/green =======================
    'Ekundu Cyclops': { attacksIfAnyAttacks: true },
    'Giant Caterpillar': { abilities: [{ label: 'Make a Butterfly at end of turn ({G}, sac)', cost: { g: 0, G: 1 }, sac: true, effect: async (G, item) => { const pid = item.controller; atNextEnd(G, pid, null, 'Create a 1/1 flying Butterfly.', async (G2) => { await G2.createTokens(pid, { name: 'Butterfly', p: 1, t: 1, colors: ['G'], sub: ['Insect'], kw: ['flying'] }); }); await say(G, 'Giant Caterpillar spins a cocoon.'); }, ai: 'caterpillar' }] },
    'Granger Guildmage': { abilities: [
      { label: '1 damage to any target (and 1 to you)', cost: { g: 0, R: 1 }, tap: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 1); await G.damage(self, G.P(item.controller), 1); }, ai: 'ping' },
      { label: 'Target creature gains first strike', cost: { g: 0, W: 1 }, tap: true, targets: [S.myCreature('Which creature gains first strike?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['first strike']); }, ai: 'knightpump' },
    ] },
    'Hulking Cyclops': { kw: ['cantblock'] },
    'Jungle Troll': { abilities: [regenSelf({ g: 0, R: 1 }, { label: 'Regenerate ({R})' }), regenSelf({ g: 0, G: 1 }, { label: 'Regenerate ({G})' })] },
    'King Cheetah': { flash: true },
    'Kyscu Drake': { abilities: [pumpSelf({ g: 0, G: 1 }, 0, 1, { once: true, label: '+0/+1', ai: 'toughpump' }),
      { label: 'Summon Viashivan Dragon', cond: (G, c) => G.creatures(c.controller).some(x => x.name === 'Spitting Drake'), effect: async (G, item, self) => {
        const sd = G.creatures(item.controller).find(x => x.name === 'Spitting Drake'); if (sd) await G.sacrifice(sd); await G.sacrifice(self);
        await G.tutor(item.controller, (c) => c.name === 'Viashivan Dragon', 'Search for Viashivan Dragon', 'battlefield');
      }, ai: 'spiritnight' }], onceEachTurn: true },
    'Locust Swarm': { abilities: [regenSelf({ g: 0, G: 1 }), { label: 'Untap', cost: { g: 0, G: 1 }, once: true, cond: (G, c) => c.tapped, effect: async (G, item, self) => { self.tapped = false; G.onUpdate(); }, ai: 'untapself' }], onceEachTurn: true },
    'Raging Gorilla': { triggers: [(G, self, ev) => ((ev.type === 'blocks' && ev.card === self) || (ev.type === 'blocked' && ev.card === self)) ? { text: 'Raging Gorilla gets +2/-2.', quiet: true, resolve: async (G2) => { G2.pump(self, 2, -2); } } : null] },
    'Spitting Drake': { abilities: [pumpSelf({ g: 0, R: 1 }, 1, 0, { once: true })], onceEachTurn: true },
    'Viashivan Dragon': { abilities: [pumpSelf({ g: 0, R: 1 }, 1, 0), pumpSelf({ g: 0, G: 1 }, 0, 1, { label: '+0/+1', ai: 'toughpump' })] },
    'Bull Elephant': { triggers: [etb('Return two Forests you control, or sacrifice Bull Elephant.', async (G, item, self) => {
      const fs = G.lands(self.controller).filter(l => G.hasSub(l, 'Forest'));
      if (fs.length >= 2 && await G.ask(self.controller, { type: 'yesno', prompt: 'Return two Forests to keep Bull Elephant?', kind: 'bullElephant' })) {
        const picks = fs.length === 2 ? fs : await G.chooseN(self.controller, fs, 2, 'Return two Forests', 'returnLand');
        for (const l of picks) await G.bounce(l); await say(G, 'Two Forests return to hand.');
      } else { await G.sacrifice(self); await say(G, 'Bull Elephant is sacrificed.'); }
    })] },
    'Emerald Charm': charm([
      { label: 'Untap target permanent', targets: [{ prompt: 'Untap which permanent?', kind: 'perm', filter: (G, c, pid) => c.controller === pid && c.tapped }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = false; G.onUpdate(); } } },
      { label: 'Destroy target non-Aura enchantment', targets: [{ prompt: 'Destroy which enchantment?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Enchantment') && !G.hasSub(c, 'Aura') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } } },
      { label: 'Target creature loses flying', targets: [hostileCr('Which creature loses flying?', { filter: (G, c) => G.hasKW(c, 'flying') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_noFly = true; G.onUpdate(); await say(G, `${t.name} loses flying.`); } } },
    ], { kind: 'charm' }),
    'Feral Instinct': { targets: [S.myCreature('Which creature gets +1/+1?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); drawNextUpkeep(G, item.controller, item.card); }, ai: { kind: 'pump' } },
    'Hearth Charm': charm([
      { label: 'Destroy target artifact creature', targets: [hostileCr('Destroy which artifact creature?', { filter: (G, c) => G.isType(c, 'Artifact') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.destroy(t); } },
      { label: 'Attacking creatures get +1/+0', resolve: async (G) => { for (const e of (G.combat ? G.combat.attackers : [])) G.pump(e.c, 1, 0); } },
      { label: 'A creature with power 2 or less can\'t be blocked', targets: [{ prompt: 'Which creature can\'t be blocked?', kind: 'creature', filter: (G, c, pid) => c.controller === pid && G.power(c) <= 2 }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['unblockable']); } },
    ], { kind: 'charm' }),
    'Rock Slide': { targets: [1, 2, 3, 4].map(i => ({ prompt: `Rock Slide: target ${i} (B: done)`, kind: 'creature', hostile: true, optional: i > 1, filter: (G, c) => (G.isAttacking(c) || G.isBlocking(c)) && !G.hasKW(c, 'flying') })),
      castIf: (G) => !!G.combat, resolve: async (G, item, card) => { await G.divideDamage(item.controller, card, item.x || 0, [0, 1, 2, 3].map(i => G.tv(item, i))); }, ai: { kind: 'rockslide' } },
    'Volcanic Geyser': { targets: [{ prompt: 'X damage to what?', kind: 'any', hostile: true }], resolve: async (G, item, card) => { const t = G.tv(item, 0), x = item.x || 0; if (t && x) { await G.damage(card, t, x); await say(G, `Volcanic Geyser deals ${x} damage to ${t.name}.`); } }, ai: { kind: 'xdamage' } },
    'Creeping Mold': { targets: [{ prompt: 'Destroy which artifact, enchantment or land?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') || G.isLand(c) }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Natural Order': { addl: { sac: true, sacFilter: (G, c) => G.isColor(c, 'G') }, castIf: (G, pid) => G.creatures(pid).some(c => G.isColor(c, 'G')), resolve: async (G, item) => { await G.tutor(item.controller, (c) => G.isCreature(c) && G.isColor(c, 'G'), 'Search for a green creature', 'battlefield'); }, ai: { kind: 'naturalorder' } },
    'Unyaro Bee Sting': { targets: [{ prompt: '2 damage to what?', kind: 'any', hostile: true, dmg: 2 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 2); await say(G, `Unyaro Bee Sting deals 2 damage to ${t.name}.`); } }, ai: { kind: 'burn', amount: 2 } },
    // ======================= Visions: goblins =======================
    'Goblin Elite Infantry': { triggers: [(G, self, ev) => ((ev.type === 'blocks' && ev.card === self) || (ev.type === 'blocked' && ev.card === self)) ? { text: 'Goblin Elite Infantry gets -1/-1.', quiet: true, resolve: async (G2) => { G2.pump(self, -1, -1); } } : null] },
    'Goblin Recruiter': { triggers: [etb('Search for any number of Goblins and put them on top.', async (G, item, self) => {
      const pid = self.controller, gobs = G.P(pid).library.filter(c => G.hasSub(c, 'Goblin'));
      const picks = gobs.length ? await G.chooseN(pid, gobs, gobs.length, 'Which Goblins go on top? (any number)', 'recruiter') : [];
      await G.shuffleLib(pid);
      if (picks.length) { await arrangeTop(G, pid, pid, picks, 'Order the Goblins'); await say(G, `${G.P(pid).name} stacks ${picks.length} Goblin(s) on top.`); }
    })] },
    'Goblin Soothsayer': { abilities: [{ label: 'Red creatures +1/+1 ({R}, T, sac a Goblin)', cost: { g: 0, R: 1 }, tap: true, costs: { sac: { prompt: 'Sacrifice a Goblin', filter: (G, x) => G.isCreature(x) && G.hasSub(x, 'Goblin') } }, effect: async (G) => { for (const c of G.creatures().filter(x => G.isColor(x, 'R'))) G.pump(c, 1, 1); await say(G, 'Red creatures get +1/+1.'); }, ai: 'soothsayer' }] },
    'Goblin Swine-Rider': { triggers: [(G, self, ev) => (ev.type === 'blocked' && ev.card === self) ? { text: 'Goblin Swine-Rider deals 2 damage to each attacking and blocking creature.', resolve: async (G2) => {
      const hit = new Set(); for (const e of (G2.combat ? G2.combat.attackers : [])) { hit.add(e.c); e.blockers.forEach(b => hit.add(b)); }
      for (const c of hit) if (c.zone === 'battlefield') await G2.damage(self, c, 2); await say(G2, 'The swine stampedes through the fight!');
    } } : null] },
    'Goblin Tinkerer': { abilities: [{ label: 'Destroy target artifact ({R}, T)', cost: { g: 0, R: 1 }, tap: true, targets: [{ prompt: 'Destroy which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }],
      effect: async (G, item, self) => { const t = G.tv(item, 0); if (!t) return; const n = G.cmc(t); await G.destroy(t); await say(G, `${t.name} is destroyed.`); if (n > 0 && self.zone === 'battlefield') await G.damage(t, self, n); }, ai: 'artkill' }] },
    'Keeper of Kookus': { abilities: [{ label: 'Protection from red', cost: { g: 0, R: 1 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['pro:R']); }, ai: 'save' }] },
    'Kookus': { kw: ['trample'], abilities: [pumpSelf({ g: 0, R: 1 }, 1, 0)],
      triggers: [upkeep('Kookus burns you unless you control Keeper of Kookus.', async (G, self) => {
        if (G.creatures(self.controller).some(c => c.name === 'Keeper of Kookus')) return;
        await G.damage(self, G.P(self.controller), 3); self.flags.turn_mustAttack = true; await say(G, 'Kookus rages! It must attack this turn.');
      })], mustAttackIf: (G, c) => !!c.flags.turn_mustAttack },
    'Ogre Enforcer': { singleSourceLethal: true },
    'Talruum Champion': { triggers: [(G, self, ev) => {
      const foes = ev.type === 'blocks' && ev.card === self ? [ev.attacker] : ev.type === 'blocked' && ev.card === self ? ev.blockers : [];
      if (!foes.length) return null;
      return { text: 'Those creatures lose first strike.', quiet: true, resolve: async () => { for (const f of foes) f.flags.turn_noFS = true; } };
    }] },
    'Talruum Piper': { lureFlyers: true },
    'Viashino Sandstalker': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield') ? { text: 'Viashino Sandstalker returns to its owner\'s hand.', resolve: async (G2) => { if (self.zone === 'battlefield') await G2.bounce(self); } } : null] },
    'Chaos Charm': charm([
      { label: 'Destroy target Wall', targets: [hostileCr('Destroy which Wall?', { filter: (G, c) => G.hasSub(c, 'Wall') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.destroy(t); } },
      { label: '1 damage to target creature', targets: [hostileCr('1 damage to which creature?', { dmg: 1 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 1); } },
      { label: 'Target creature gains haste', targets: [S.myCreature('Which creature gains haste?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['haste']); } },
    ], { kind: 'charm' }),
    'Fireblast': { altCost: { cost: { g: 0 }, cond: (G, pid) => G.lands(pid).filter(l => G.hasSub(l, 'Mountain')).length >= 2,
      pay: async (G, pid) => { const ms = G.lands(pid).filter(l => G.hasSub(l, 'Mountain')); const picks = ms.length === 2 ? ms : await G.chooseN(pid, ms, 2, 'Sacrifice two Mountains', 'sacCost'); for (const l of picks) await G.sacrifice(l); await say(G, `${G.P(pid).name} sacrifices two Mountains.`); } },
      targets: [{ prompt: '4 damage to what?', kind: 'any', hostile: true, dmg: 4 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 4); await say(G, `Fireblast deals 4 damage to ${t.name}.`); } }, ai: { kind: 'burn', amount: 4 } },
    'Flare': { targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 1); drawNextUpkeep(G, item.controller, item.card); }, ai: { kind: 'burn', amount: 1 } },
    'Song of Blood': { resolve: async (G, item) => {
      const pid = item.controller, milled = await G.mill(pid, 4), n = milled.filter(c => G.isCreature(c)).length;
      await say(G, `${n} creature card(s) milled: attackers get +${n}/+0 this turn.`);
      if (n) G.watchers.push({ untilEOT: true, source: item.card, controller: pid, fn: (G2, ev) => ev.type === 'attacks' ? { text: `+${n}/+0 (Song of Blood).`, quiet: true, resolve: async () => { G2.pump(ev.card, n, 0); } } : null });
    }, ai: { kind: 'songofblood' } },
    'Unerring Sling': { abilities: [{ label: 'Shoot a flyer in combat ({3}, T, tap a creature)', cost: { g: 3 }, tap: true, costs: { tapOthers: { n: 1, prompt: 'Tap a creature to load the sling' } },
      capture: (G, c) => ({}), targets: [hostileCr('Which attacking or blocking flyer?', { filter: (G, x) => G.hasKW(x, 'flying') && (G.isAttacking(x) || G.isBlocking(x)) })],
      effect: async (G, item, self) => { const t = G.tv(item, 0), shooter = item.data.tapped && item.data.tapped[0]; const n = shooter ? G.power(shooter) : 0; if (t && n > 0) { await G.damage(self, t, n); await say(G, `Unerring Sling hits ${t.name} for ${n}.`); } }, ai: 'sling' }], ai: { kind: 'artifact', score: 5 } },
    'Mob Mentality': aura({ kw: ['trample'] }, { triggers: [(G, self, ev) => {
      if (ev.type !== 'attack' || !self.attachedTo || ev.pid !== self.controller) return null;
      const mine = G.creatures(self.controller).filter(c => !G.hasSub(c, 'Wall'));
      if (!mine.length || !mine.every(c => ev.attackers.includes(c))) return null;
      return { text: 'Every creature attacks: the mob grows.', resolve: async (G2) => { const t = self.attachedTo; if (t) { G2.pump(t, ev.attackers.length, 0); await say(G2, `${t.name} gets +${ev.attackers.length}/+0.`); } } };
    }], ai: { kind: 'auraGood' } }),
    // ======================= Weatherlight =======================
    'Abduction': { ...aura(null), auraTarget: hostileCr('Abduct which creature?'), triggers: [
      etb('Untap the creature and gain control of it.', async (G, item, self) => { const t = self.attachedTo; if (t && t.zone === 'battlefield') { t.tapped = false; self._stolen = t; await G.gainControl(t, self.controller); await say(G, `${G.P(self.controller).name} abducts ${t.name}.`); } }),
      leaves('Control returns.', async (G, item, self) => { const t = self._stolen; self._stolen = null; if (t && t.zone === 'battlefield' && t.controller !== t.owner) { t.controller = t.owner; G.onUpdate(); await say(G, `${t.name} returns to ${G.P(t.owner).name}.`); } }),
      (G, self, ev) => (ev.type === 'dies' && self._stolen && ev.card === self._stolen) ? { text: 'It returns to the battlefield under its owner\'s control.', resolve: async (G2) => { const t = ev.card; self._stolen = null; if (t.zone === 'graveyard') { await G2.move(t, 'battlefield', { controller: t.owner }); await say(G2, `${t.name} returns home.`); } } } : null,
    ], ai: { kind: 'auraSteal' } },
    'Aboroth': { triggers: [cumUpkeep({ label: 'a -1/-1 counter per age counter', m1: true })] },
    'Alabaster Dragon': { triggers: [dies('Shuffle it into its owner\'s library.', async (G, item, self) => { if (self.zone === 'graveyard') { G.rawMove(self, 'library'); await G.shuffleLib(self.owner); await say(G, 'Alabaster Dragon is shuffled back into the library.'); } })] },
    'Arctic Wolves': { triggers: [cumUpkeep({ label: '{2} per age counter', mana: { g: 2 } }), etb('Draw a card.', async (G, item, self) => { await G.draw(self.controller, 1); })] },
    'Barrow Ghoul': { triggers: [upkeep('Exile the top creature card of your graveyard or sacrifice Barrow Ghoul.', async (G, self) => { const c = await exileTopCreature(G, self.controller); if (c) await say(G, `${c.name} is exiled to feed Barrow Ghoul.`); else { await G.sacrifice(self); await say(G, 'Barrow Ghoul is sacrificed.'); } })] },
    'Benalish Knight': { flash: true },
    'Bloodrock Cyclops': { mustAttack: true },
    'Bogardan Firefiend': { triggers: [dies('It deals 2 damage to target creature.', async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 2); await say(G, `Bogardan Firefiend deals 2 damage to ${t.name}.`); } }, { targets: [hostileCr('2 damage to which creature?', { dmg: 2 })] })] },
    'Buried Alive': { resolve: async (G, item) => { const pid = item.controller, cs = G.P(pid).library.filter(c => G.isCreature(c)); const picks = cs.length ? await G.chooseN(pid, cs, Math.min(3, cs.length), 'Put up to three creature cards into your graveyard', 'buried') : []; for (const c of picks) G.rawMove(c, 'graveyard'); await G.shuffleLib(pid); await say(G, `${G.P(pid).name} buries ${picks.length} creature(s).`); }, ai: { kind: 'buried' } },
    'Circling Vultures': { discardAnytime: true, triggers: [upkeep('Exile the top creature card of your graveyard or sacrifice Circling Vultures.', async (G, self) => { const c = await exileTopCreature(G, self.controller); if (c) await say(G, `${c.name} is exiled to feed Circling Vultures.`); else { await G.sacrifice(self); await say(G, 'Circling Vultures is sacrificed.'); } })] },
    'Cloud Djinn': { cantBlockIf: (G, self, attacker) => !G.hasKW(attacker, 'flying') },
    'Cone of Flame': { targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }, { prompt: '2 damage to another target', kind: 'any', hostile: true, dmg: 2 }, { prompt: '3 damage to a third target', kind: 'any', hostile: true, dmg: 3 }],
      resolve: async (G, item, card) => { for (const [i, n] of [[0, 1], [1, 2], [2, 3]]) { const t = G.tv(item, i); if (t) await G.damage(card, t, n); } await say(G, 'Cone of Flame sweeps the field.'); }, ai: { kind: 'damage', amount: 6 } },
    'Crypt Rats': { abilities: [{ label: 'X damage to each creature and player (black X)', xColor: 'B', effect: async (G, item, self) => { const x = item.data.x || 0; if (!x) return; for (const c of G.creatures()) await G.damage(self, c, x); for (const p of G.players) await G.damage(self, p, x); await say(G, `Crypt Rats deals ${x} damage to everything.`); }, ai: 'cryptrats' }] },
    'Crystal Vein': { mana: 'C', abilities: [{ label: 'Add {C}{C} (T, sac)', tap: true, sac: true, effect: async (G, item) => { G.addPool(item.controller, 'C', 2); await say(G, `${G.P(item.controller).name} adds {C}{C}.`); }, ai: 'never' }] },
    'Debt of Loyalty': { targets: [S.creature('Regenerate which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.regen++; t.flags.turn_debtTo = item.controller; await say(G, `${t.name} will regenerate${t.controller !== item.controller ? ' - and change sides if it does' : ''}.`); } }, ai: { kind: 'save' } },
    'Disrupt': { targets: [{ prompt: 'Counter which instant or sorcery?', kind: 'spell', filter: (G, s) => (G.isType(s.card, 'Instant') || G.isType(s.card, 'Sorcery')) && !s.uncounterable }], resolve: async (G, item) => {
      const t = item.targets[0] && item.targets[0].o;
      if (t && G.stack.includes(t)) { const plan = G.planPayment(t.controller, { g: 1 }); if (plan && await G.ask(t.controller, { type: 'yesno', prompt: `Pay {1} or ${t.name} is countered?`, kind: 'paymana' })) { await G.payPlan(plan); await say(G, `${G.P(t.controller).name} pays {1}.`); } else await G.counter(t); }
      await G.draw(item.controller, 1);
    }, ai: { kind: 'counterspell', filter: (G, c) => G.isType(c, 'Instant') || G.isType(c, 'Sorcery') } },
    'Dragon Mask': { abilities: [{ label: '+2/+2, returns to hand at end of turn ({3}, T)', cost: { g: 3 }, tap: true, targets: [S.myCreature('Which creature gets +2/+2?')],
      effect: async (G, item, self) => { const t = G.tv(item, 0); if (!t) return; G.pump(t, 2, 2); atNextEnd(G, item.controller, t, `${t.name} returns to its owner's hand.`, async (G2) => { if (t.zone === 'battlefield') await G2.bounce(t); }); }, ai: 'combattrick' }], ai: { kind: 'artifact', score: 5 } },
    'Empyrial Armor': aura((G, self, c) => { const n = G.P(self.controller).hand.length; return { p: n, t: n }; }, { ai: { kind: 'auraGood' } }),
    'Fallen Askari': { kw: ['cantblock'] },
    'Fire Whip': { ...aura(null), auraTarget: S.myCreature('Enchant which creature you control?'), abilities: [{ label: 'Sac: 1 damage to any target', sac: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 1); }, ai: 'ping' }],
      static: (G, self, c) => self.attachedTo === c ? { abilities: [{ label: 'Fire Whip: 1 damage (T)', tap: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G2, item, src) => { const t = G2.tv(item, 0); if (t) { await G2.damage(src, t, 1); await say(G2, `${src.name} whips ${t.name} for 1.`); } }, ai: 'ping' }] } : null, ai: { kind: 'auraGood' } },
    'Firestorm': { chooseX: (G, pid, card) => G.P(pid).hand.filter(c => c !== card).length, chooseXPrompt: 'Discard how many cards (X)?', discardX: true,
      slotsFor: (G, v) => Array.from({ length: v.x || 0 }, (_, i) => ({ prompt: `Firestorm: target ${i + 1} of ${v.x}`, kind: 'any', hostile: true })),
      resolve: async (G, item, card) => { const x = item.x || 0; for (let i = 0; i < x; i++) { const t = G.tv(item, i); if (t) await G.damage(card, t, x); } await say(G, `Firestorm deals ${x} damage to each of ${x} targets.`); }, ai: { kind: 'firestorm' } },
    'Fledgling Djinn': { triggers: [upkeep('Fledgling Djinn deals 1 damage to you.', async (G, self) => { await G.damage(self, G.P(self.controller), 1); })] },
    'Fog Elemental': { triggers: [(G, self, ev) => ((ev.type === 'attacks' && ev.card === self) || (ev.type === 'blocks' && ev.card === self)) ? { text: 'Fog Elemental will be sacrificed at end of combat.', quiet: true, resolve: async (G2) => { G2.endCombatFns = G2.endCombatFns || []; G2.endCombatFns.push(async (G3) => { if (self.zone === 'battlefield') { await G3.sacrifice(self); await say(G3, 'Fog Elemental dissipates.'); } }); } } : null] },
    'Goblin Vandal': { triggers: [(G, self, ev) => (ev.type === 'unblocked' && ev.card === self) ? { text: 'Pay {R} to destroy an artifact?', resolve: async (G2) => {
      const arts = G2.perms(G2.opp(self.controller)).filter(c => G2.isType(c, 'Artifact')), plan = G2.planPayment(self.controller, { g: 0, R: 1 });
      if (!arts.length || !plan) return;
      const pick = await G2.ask(self.controller, { type: 'card', prompt: 'Pay {R} to destroy which artifact? (skip: deal damage)', options: arts, optional: true, kind: 'vandal' });
      if (pick && arts.includes(pick)) { await G2.payPlan(plan); await G2.destroy(pick); self.flags.turn_noCombatDealt = true; await say(G2, `Goblin Vandal smashes ${pick.name}.`); }
    } } : null] },
    'Heart of Bogardan': { triggers: [cumUpkeep({ label: '{2} per age counter', mana: { g: 2 }, onUnpaid: async (G, self, n) => {
      const x = 2 * n - 2; if (x <= 0) return;
      const tp = await G.ask(self.controller, { type: 'target', prompt: `Heart of Bogardan erupts for ${x}: which player?`, options: G.players.slice(), kind: 'heartTarget' });
      const p = G.players.includes(tp) ? tp : G.P(G.opp(self.controller));
      await G.damage(self, p, x); for (const c of G.creatures(p.id)) await G.damage(self, c, x); await say(G, `Heart of Bogardan erupts: ${x} damage to ${p.name} and their creatures.`);
    } })] },
    'Heavy Ballista': { abilities: [{ label: '2 damage to an attacker or blocker', tap: true, targets: [hostileCr('Shoot which attacking or blocking creature?', { filter: (G, x) => G.isAttacking(x) || G.isBlocking(x), dmg: 2 })], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 2); await say(G, `Heavy Ballista hits ${t.name}.`); } }, ai: 'combatping' }] },
    'Hidden Horror': { triggers: [etb('Discard a creature card or sacrifice Hidden Horror.', async (G, item, self) => {
      const cs = G.P(self.controller).hand.filter(c => G.isCreature(c));
      const pick = cs.length ? await G.ask(self.controller, { type: 'card', prompt: 'Discard a creature card to keep Hidden Horror? (skip: sacrifice it)', options: cs, optional: true, kind: 'horrorDiscard' }) : null;
      if (pick && cs.includes(pick)) await G.discardCard(self.controller, pick); else { await G.sacrifice(self); await say(G, 'Hidden Horror is sacrificed.'); }
    })] },
    'Infernal Tribute': { abilities: [{ label: 'Draw a card ({2}, sac a nontoken permanent)', cost: { g: 2 }, costs: { sac: { prompt: 'Sacrifice a nontoken permanent', filter: (G, x) => !x.isToken } }, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'tribute' }] },
    'Lava Hounds': { triggers: [etb('Lava Hounds deals 4 damage to you.', async (G, item, self) => { await G.damage(self, G.P(self.controller), 4); })] },
    'Llanowar Behemoth': { abilities: [{ label: '+1/+1 (tap an untapped creature)', costs: { tapOthers: { n: 1, prompt: 'Tap a creature' } }, effect: async (G, item, self) => { G.pump(self, 1, 1); }, ai: 'behemoth' }] },
    'Llanowar Sentinel': { triggers: [etb('You may pay {1}{G} to fetch another Llanowar Sentinel.', async (G, item, self) => {
      const plan = G.planPayment(self.controller, { g: 1, G: 1 }); if (!plan || !G.P(self.controller).library.some(c => c.name === 'Llanowar Sentinel')) return;
      if (await G.ask(self.controller, { type: 'yesno', prompt: 'Pay {1}{G} to search for another Llanowar Sentinel?', kind: 'sentinel' })) { await G.payPlan(plan); await G.tutor(self.controller, (c) => c.name === 'Llanowar Sentinel', 'Search for Llanowar Sentinel', 'battlefield'); }
    })] },
    'Maraxus of Keld': { cda: (G, c) => { const n = G.perms(c.controller).filter(x => !x.tapped && (G.isType(x, 'Artifact') || G.isCreature(x) || G.isLand(x))).length; return { p: n, t: n }; } },
    'Mind Stone': { mana: 'C', abilities: [{ label: 'Draw a card ({1}, T, sac)', cost: { g: 1 }, tap: true, sac: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'mindstone' }], ai: { kind: 'artifact', score: 25 } },
    'Memory Lapse': { targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => !s.uncounterable }], resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t) && await G.counter(t) && t.kind === 'spell' && !t.copy && t.card.zone === 'graveyard') { G.rawMove(t.card, 'library'); await say(G, `${t.name} goes on top of its owner's library.`); } }, ai: { kind: 'counterspell', filter: () => true } },
    'Mischievous Poltergeist': { abilities: [{ label: 'Regenerate (pay 1 life)', payLife: 1, effect: async (G, item, self) => { self.regen++; }, ai: 'regen' }] },
    'Mistmoon Griffin': { triggers: [dies('Exile it and return the top creature card of your graveyard.', async (G, item, self) => {
      if (self.zone === 'graveyard') await G.move(self, 'exile');
      const c = topCreatureInGy(G, self.owner); if (c) { await G.move(c, 'battlefield', { controller: self.owner }); await say(G, `${c.name} returns from the graveyard.`); }
    })] },
    'Morinfen': { triggers: [cumUpkeep({ label: '1 life per age counter', life: 1 })] },
    'Necratog': { abilities: [{ label: '+2/+2 (exile the top creature card of your graveyard)', cond: (G, c) => !!topCreatureInGy(G, c.controller), effect: async (G, item, self) => { const c = await exileTopCreature(G, item.controller); if (c) G.pump(self, 2, 2); }, ai: 'necratog' }] },
    'Ophidian': { triggers: [(G, self, ev) => (ev.type === 'unblocked' && ev.card === self) ? { text: 'Draw a card instead of dealing damage?', resolve: async (G2) => { if (await G2.ask(self.controller, { type: 'yesno', prompt: 'Ophidian: draw a card (and deal no combat damage)?', kind: 'ophidian' })) { await G2.draw(self.controller, 1); self.flags.turn_noCombatDealt = true; await say(G2, 'Ophidian draws a card.'); } } } : null] },
    'Roc Hatchling': { asEnters: async (G, self) => { G.addCtr(self, 'shell', 4); },
      static: (G, self, c) => c === self && !G.ctrOf(self, 'shell') ? { p: 3, t: 2, kw: ['flying'] } : null,
      triggers: [upkeep('Remove a shell counter from Roc Hatchling.', async (G, self) => { if (G.ctrOf(self, 'shell')) { G.removeCtr(self, 'shell', 1); await say(G, `Roc Hatchling: ${G.ctrOf(self, 'shell')} shell counter(s) left.`); } })] },
    'Savage Twister': { resolve: async (G, item, card) => { const x = item.x || 0; for (const c of G.creatures()) await G.damage(card, c, x); await say(G, `Savage Twister deals ${x} damage to each creature.`); }, ai: { kind: 'twister' } },
    'Serrated Biskelion': { abilities: [{ label: '-1/-1 counter on it and on target creature', tap: true, targets: [hostileCr('Which creature gets a -1/-1 counter?')], effect: async (G, item, self) => { const t = G.tv(item, 0); G.addCtr(self, 'm1', 1); if (t) G.addCtr(t, 'm1', 1); G.onUpdate(); await say(G, `Serrated Biskelion and ${t ? t.name : 'its target'} get -1/-1 counters.`); }, ai: 'biskelion' }] },
    'Sewer Rats': { abilities: [{ label: '+1/+0 ({B}, 1 life)', cost: { g: 0, B: 1 }, payLife: 1, cond: (G, c) => (c.flags.turn_rats || 0) < 3, effect: async (G, item, self) => { self.flags.turn_rats = (self.flags.turn_rats || 0) + 1; G.pump(self, 1, 0); }, ai: 'firebreath' }] },
    'Shattered Crypt': { slotsFor: (G, v) => Array.from({ length: v.x || 0 }, (_, i) => ({ prompt: `Return which creature card? (${i + 1} of ${v.x})`, kind: 'gy', filter: (G2, c, pid) => c.owner === pid && G2.isCreature(c) })),
      resolve: async (G, item) => { let n = 0; for (let i = 0; i < (item.x || 0); i++) { const t = G.tv(item, i); if (t) { await G.move(t, 'hand'); n++; } } await G.loseLife(item.controller, item.x || 0); await say(G, `${G.P(item.controller).name} returns ${n} creature card(s) and loses ${item.x || 0} life.`); }, ai: { kind: 'crypt' } },
    'Spinning Darkness': { altCost: { cost: { g: 0 }, cond: (G, pid, card) => G.P(pid).graveyard.filter(c => G.isColor(c, 'B') && c !== card).length >= 3,
      pay: async (G, pid, card) => { const bs = G.P(pid).graveyard.filter(c => G.isColor(c, 'B') && c !== card).slice(-3); for (const c of bs) await G.move(c, 'exile'); await say(G, `${G.P(pid).name} exiles ${bs.map(c => c.name).join(', ')}.`); } },
      targets: [hostileCr('3 damage to which nonblack creature?', { filter: (G, c) => !G.isColor(c, 'B'), dmg: 3 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 3); await G.gainLife(item.controller, 3); await say(G, `Spinning Darkness drains ${t ? t.name : 'nothing'}; ${G.P(item.controller).name} gains 3 life.`); }, ai: { kind: 'damage', amount: 3 } },
    'Stampeding Wildebeests': { triggers: [upkeep('Return a green creature you control to its owner\'s hand.', async (G, self) => { const gs = G.creatures(self.controller).filter(c => G.isColor(c, 'G')); if (!gs.length) return; const pick = gs.length === 1 ? gs[0] : await G.ask(self.controller, { type: 'card', prompt: 'Return a green creature you control', options: gs, kind: 'bounceOwn' }); const c = gs.includes(pick) ? pick : gs[0]; await G.bounce(c); await say(G, `${c.name} returns to hand.`); })] },
    'Strands of Night': { abilities: [{ label: 'Reanimate ({B}{B}, 2 life, sac a Swamp)', cost: { g: 0, B: 2 }, payLife: 2, costs: { sac: { prompt: 'Sacrifice a Swamp', filter: (G, x) => G.isLand(x) && G.hasSub(x, 'Swamp') } },
      targets: [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await say(G, `${t.name} returns.`); } }, ai: 'strands' }] },
    'Striped Bears': { triggers: [etb('Draw a card.', async (G, item, self) => { await G.draw(self.controller, 1); })] },
    'Sage Owl': { triggers: [etb('Look at the top four cards and put them back in any order.', async (G, item, self) => { const top = G.P(self.controller).library.slice(0, 4); if (top.length > 1) await arrangeTop(G, self.controller, self.controller, top, 'Sage Owl'); })] },
    'Thunderbolt': { modes: [
      { label: '3 damage to target player', targets: [{ prompt: '3 damage to which player?', kind: 'player', hostile: true }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 3); } },
      { label: '4 damage to target creature with flying', targets: [hostileCr('4 damage to which flyer?', { filter: (G, c) => G.hasKW(c, 'flying'), dmg: 4 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 4); } },
    ], ai: { kind: 'thunderbolt' } },
    'Uktabi Efreet': { triggers: [cumUpkeep({ label: '{G} per age counter', mana: { G: 1 } })] },
    'Uktabi Orangutan': { triggers: [etb('Destroy target artifact.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, { targets: [{ prompt: 'Destroy which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }] })] },
    'Vodalian Illusionist': { abilities: [{ label: 'Target creature phases out ({U}{U}, T)', cost: { g: 0, U: 2 }, tap: true, targets: [S.creature('Which creature phases out?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.phaseOut(t); }, ai: 'illusionist' }] },
    'Wall of Roots': { kw: ['defender'], manaNoTap: true, manaFor: (G, c) => c.flags.turn_roots ? null : ({ col: 'G', pri: 6 }),
      onMana: async (G, c) => { c.flags.turn_roots = true; G.addCtr(c, 'm0m1', 1); }, static: (G, self, c) => c === self && G.ctrOf(self, 'm0m1') ? { t: -G.ctrOf(self, 'm0m1') } : null },
    'Ward of Lights': { flash: true, auraTarget: S.myCreature('Enchant which creature?'),
      asEnters: async (G, self) => { const col = await G.ask(self.controller, { type: 'color', prompt: 'Ward of Lights: protection from which color?', kind: 'paladin' }); self.flags.color = col || 'B'; await say(G, `Ward of Lights: protection from ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' })[self.flags.color] || self.flags.color}.`); if (!self.flags.castAsSorcery && self.flags.wasCast) self.flags.cleanupSac = true; },
      static: (G, self, c) => self.attachedTo === c && self.flags.color ? { kw: ['pro:' + self.flags.color] } : null, ai: { kind: 'auraGood' } },
    'Zombie Scavengers': { abilities: [{ label: 'Regenerate (exile the top creature card of your graveyard)', cond: (G, c) => !!topCreatureInGy(G, c.controller), effect: async (G, item, self) => { const c = await exileTopCreature(G, item.controller); if (c) self.regen++; }, ai: 'regen' }] },
  });
}
if (typeof module !== 'undefined') module.exports = { addVIS };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addVIS(IMPL, { S, etb, attacks });
