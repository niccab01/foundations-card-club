// ===================== Card implementations (Foundations Welcome Decks) =====================
'use strict';

// ---- target slot helpers ----
const S = {
  anyTarget: (prompt = 'Choose a target') => ({ prompt, kind: 'any' }),
  creature: (prompt = 'Choose a creature') => ({ prompt, kind: 'creature' }),
  myCreature: (prompt = 'Choose a creature you control') => ({ prompt, kind: 'creature', filter: (G, c, pid) => c.controller === pid }),
  oppCreature: (prompt = "Choose a creature you don't control") => ({ prompt, kind: 'creature', filter: (G, c, pid) => c.controller !== pid }),
  oppNonland: (prompt = 'Choose a nonland permanent an opponent controls') => ({ prompt, kind: 'perm', filter: (G, c, pid) => c.controller !== pid && !G.isLand(c) }),
  artEnch: (prompt = 'Choose an artifact or enchantment') => ({ prompt, kind: 'perm', filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') }),
  player: (prompt = 'Choose a player') => ({ prompt, kind: 'player' }),
  opponent: (prompt = 'Choose an opponent') => ({ prompt, kind: 'player', filter: (G, p, pid) => p.id !== pid }),
  myGyCreature: (prompt = 'Choose a creature card in your graveyard') => ({ prompt, kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) }),
};
const basicLand = (col) => ({ mana: col });
const ctlOf = (G, self) => self.controller;
const isMe = (ev, self) => ev.card === self;

// trigger builders
const etb = (text, resolve, opts = {}) => (G, self, ev, ctl) => {
  if (ev.type !== 'etb' || ev.card !== self) return null;
  if (opts.cond && !opts.cond(G, self, ctl)) return null;
  return { text, resolve, targets: opts.targets };
};
const attacks = (text, resolve, opts = {}) => (G, self, ev) => {
  if (ev.type !== 'attacks' || ev.card !== self) return null;
  return { text, resolve, targets: opts.targets };
};
const otherCreatureEnters = (text, resolve) => (G, self, ev) => {
  if (ev.type !== 'etb' || ev.card === self || self.zone !== 'battlefield') return null;
  if (!G.isCreature(ev.card) || ev.card.controller !== self.controller) return null;
  return { text, resolve };
};
const youGainLife = (text, resolve) => (G, self, ev) => {
  if (ev.type !== 'lifegain' || self.zone !== 'battlefield' || ev.pid !== self.controller) return null;
  return { text, resolve };
};
const exileUntilLeaves = async (G, item, self, target) => {
  if (!target || self.zone !== 'battlefield') return;
  await G.move(target, 'exile');
  self.flags.linked = target;
  await G.msg(`${target.name} is exiled.`);
};
const returnLinked = (G, self, ev) => {
  if (ev.type !== 'leaves' || ev.card !== self) return null;
  const t = self.flags.linked || ev.card._linkedCopy;
  return null;
};

const IMPL = {
  // ---------------- lands ----------------
  Plains: basicLand('W'), Island: basicLand('U'), Swamp: basicLand('B'), Mountain: basicLand('R'), Forest: basicLand('G'),
  'Cryptic Caves': {
    mana: 'C',
    abilities: [{
      label: 'Draw a card ({1},T,sac)', cost: { g: 1 }, tap: true, sac: true,
      cond: (G, c) => G.lands(c.controller).length >= 5,
      effect: async (G, item) => { await G.draw(item.controller, 1); await G.msg(`${G.P(item.controller).name} draws a card.`); },
      ai: 'draw',
    }],
  },
  "Rogue's Passage": {
    mana: 'C',
    abilities: [{
      label: 'Creature unblockable ({4},T)', cost: { g: 4 }, tap: true, targets: [S.creature('Make which creature unblockable?')],
      effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['unblockable']); await G.msg(`${t.name} can't be blocked this turn.`); } },
      ai: 'unblockable',
    }],
  },

  // ---------------- WHITE ----------------
  "Healer's Hawk": { kw: ['flying', 'lifelink'] },
  "Ajani's Pridemate": {
    triggers: [youGainLife('Put a +1/+1 counter on it.', async (G, item, self) => { await G.addCounters(self, 1); })],
  },
  'Joust Through': {
    targets: [{ prompt: 'Choose an attacking or blocking creature', kind: 'creature', filter: (G, c) => G.isAttacking(c) || G.isBlocking(c) }],
    resolve: async (G, item, card) => {
      const t = G.tv(item, 0); if (t) { await G.damage(card, t, 3); await G.msg(`Joust Through deals 3 damage to ${t.name}.`); }
      await G.gainLife(item.controller, 1);
    },
    ai: { kind: 'damage', amount: 3, combatOnly: true },
  },
  'Prayer of Binding': {
    flash: true,
    triggers: [
      etb('Exile up to one nonland permanent an opponent controls. You gain 2 life.', async (G, item, self) => {
        const t = G.tv(item, 0);
        await exileUntilLeaves(G, item, self, t);
        await G.gainLife(item.controller, 2);
      }, { targets: [{ ...S.oppNonland(), optional: true }] }),
      (G, self, ev) => (ev.type === 'leaves' && ev.card === self && self._linked) ? { text: 'The exiled card returns.', resolve: async (G2) => { const t = self._linked; self._linked = null; if (t.zone === 'exile') { await G2.move(t, 'battlefield', { controller: t.owner }); await G2.msg(`${t.name} returns to the battlefield.`); } } } : null,
    ],
    ai: { kind: 'exile' },
  },
  'Helpful Hunter': { triggers: [etb('Draw a card.', async (G, item) => { await G.draw(item.controller, 1); })] },
  "Bishop's Soldier": { kw: ['lifelink'] },
  'Serra Angel': { kw: ['flying', 'vigilance'] },
  'Herald of Faith': {
    kw: ['flying'],
    triggers: [attacks('You gain 2 life.', async (G, item) => { await G.gainLife(item.controller, 2); })],
  },
  Pacifism: {
    static: (G, self, c) => self.attachedTo === c ? { kw: ['pacified'] } : null,
    ai: { kind: 'auraBad' },
  },
  'Cathar Commando': {
    flash: true,
    abilities: [{
      label: 'Destroy artifact/enchantment ({1},sac)', cost: { g: 1 }, sac: true, targets: [S.artEnch()],
      effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } },
      ai: 'naturalize',
    }],
  },
  'Inspiring Overseer': {
    kw: ['flying'],
    triggers: [etb('You gain 1 life and draw a card.', async (G, item) => { await G.gainLife(item.controller, 1); await G.draw(item.controller, 1); })],
  },
  'Crusader of Odric': {
    cda: (G, self) => { const n = G.creatures(self.controller).length; return { p: n, t: n }; },
  },
  'Dazzling Angel': {
    kw: ['flying'],
    triggers: [otherCreatureEnters('You gain 1 life.', async (G, item) => { await G.gainLife(item.controller, 1); })],
  },
  'Exemplar of Light': {
    kw: ['flying'],
    triggers: [
      youGainLife('Put a +1/+1 counter on it.', async (G, item, self) => { await G.addCounters(self, 1); }),
      (G, self, ev) => {
        if (ev.type !== 'counters' || ev.card !== self || self.zone !== 'battlefield') return null;
        if (self.flags.turn_exemplar) return null;
        self.flags.turn_exemplar = true;
        return { text: 'Draw a card.', resolve: async (G2, item) => { await G2.draw(item.controller, 1); } };
      },
    ],
  },
  'Lyra Dawnbringer': {
    kw: ['flying', 'first strike', 'lifelink'],
    static: (G, self, c) => (c !== self && G.isCreature(c) && c.controller === self.controller && G.hasSub(c, 'Angel')) ? { p: 1, t: 1, kw: ['lifelink'] } : null,
  },
  'Linden, the Steadfast Queen': {
    kw: ['vigilance'],
    triggers: [(G, self, ev) => {
      if (ev.type !== 'attacks' || self.zone !== 'battlefield' || ev.card.controller !== self.controller) return null;
      if (!G.colorsOf(ev.card).includes('W')) return null;
      return { text: 'You gain 1 life.', resolve: async (G2, item) => { await G2.gainLife(item.controller, 1); } };
    }],
  },
  'Dauntless Veteran': {
    triggers: [attacks('Creatures you control get +1/+1.', async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 1, 1); })],
  },
  'Moment of Triumph': {
    targets: [S.creature('Give +2/+2 to which creature?')],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 2, 2); await G.gainLife(item.controller, 2); },
    ai: { kind: 'pump', p: 2, t: 2 },
  },
  'Banishing Light': {
    triggers: [
      etb('Exile a nonland permanent an opponent controls.', async (G, item, self) => {
        const t = G.tv(item, 0); await exileUntilLeaves(G, item, self, t);
      }, { targets: [S.oppNonland()] }),
      (G, self, ev) => (ev.type === 'leaves' && ev.card === self && self._linked) ? { text: 'The exiled card returns.', resolve: async (G2) => { const t = self._linked; self._linked = null; if (t.zone === 'exile') { await G2.move(t, 'battlefield', { controller: t.owner }); await G2.msg(`${t.name} returns to the battlefield.`); } } } : null,
    ],
    ai: { kind: 'exile' },
  },
  'Diamond Mare': {
    asEnters: async (G, self) => {
      const col = await G.ask(self.controller, { type: 'color', prompt: 'Diamond Mare: choose a color' });
      self.flags.color = col || 'W';
      await G.msg(`Diamond Mare: chosen color ${self.flags.color}.`);
    },
    triggers: [(G, self, ev) => {
      if (ev.type !== 'cast' || self.zone !== 'battlefield' || ev.controller !== self.controller) return null;
      if (!ev.colors.includes(self.flags.color)) return null;
      return { text: 'You gain 1 life.', resolve: async (G2, item) => { await G2.gainLife(item.controller, 1); } };
    }],
  },
  'Hinterland Sanctifier': {
    triggers: [otherCreatureEnters('You gain 1 life.', async (G, item) => { await G.gainLife(item.controller, 1); })],
  },

  // ---------------- BLUE ----------------
  'Kitesail Corsair': { static: (G, self, c) => (c === self && G.isAttacking(self)) ? { kw: ['flying'] } : null },
  'Spectral Sailor': {
    flash: true, kw: ['flying'],
    abilities: [{ label: 'Draw a card ({3}{U})', cost: { g: 3, U: 1 }, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'draw' }],
  },
  'Starlight Snare': {
    lockUntap: true,
    triggers: [etb('Tap enchanted creature.', async (G, item, self) => { if (self.attachedTo) { G.tap(self.attachedTo); G.onUpdate(); } })],
    ai: { kind: 'auraBad' },
  },
  Refute: {
    targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => !s.uncounterable }],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.counter(t); await G.loot(item.controller); },
    ai: { kind: 'counter' },
  },
  'Think Twice': {
    flashback: { g: 2, U: 1 },
    resolve: async (G, item) => { await G.draw(item.controller, 1); },
    ai: { kind: 'draw' },
  },
  'Uncharted Voyage': {
    targets: [S.creature('Choose a creature')],
    resolve: async (G, item) => {
      const t = G.tv(item, 0);
      if (t) {
        const top = await G.ask(t.owner, { type: 'yesno', prompt: `Put ${t.name} on TOP of your library? (No = bottom)`, kind: 'voyage', card: t });
        G.rawMove(t, 'library', { bottom: !top });
        await G.afterMoves([{ c: t, from: 'battlefield', to: 'library', lki: { controller: t.owner, creature: true, sub: t.def.sub } }]);
        await G.msg(`${t.name} goes to the ${top ? 'top' : 'bottom'} of its owner's library.`);
      }
      await G.surveil(item.controller, 1);
    },
    ai: { kind: 'removal' },
  },
  'Sphinx of the Final Word': { uncounterable: true, protectsSpells: true, kw: ['flying', 'hexproof'] },
  'Icewind Elemental': { kw: ['flying'], triggers: [etb('Draw a card, then discard a card.', async (G, item) => { await G.loot(item.controller); })] },
  'Storm Fleet Spy': {
    triggers: [etb('Raid - draw a card.', async (G, item) => { await G.draw(item.controller, 1); }, { cond: (G, self, ctl) => G.P(ctl).attackedThisTurn })],
    ai: { raid: true },
  },
  Aetherize: {
    resolve: async (G) => {
      if (!G.combat) return;
      const list = G.combat.attackers.map(a => a.c).filter(c => c.zone === 'battlefield');
      for (const c of list) await G.bounce(c);
      await G.msg(`Aetherize returns ${list.length} attacking creature(s).`);
    },
    ai: { kind: 'aetherize' },
  },
  'Bigfin Bouncer': {
    triggers: [etb("Return target creature an opponent controls to its owner's hand.", async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await G.msg(`${t.name} returns to its owner's hand.`); } }, { targets: [S.oppCreature('Bounce which creature?')] })],
  },
  'Rune-Sealed Wall': {
    kw: ['defender'],
    abilities: [{ label: 'Surveil 1 (T)', tap: true, effect: async (G, item) => { await G.surveil(item.controller, 1); }, ai: 'surveil' }],
  },
  'Tempest Djinn': {
    kw: ['flying'],
    cda: (G, self) => ({ p: G.lands(self.controller).filter(l => l.name === 'Island').length, t: 4 }),
  },
  'Arcanis the Omnipotent': {
    abilities: [
      { label: 'Draw three cards (T)', tap: true, effect: async (G, item) => { await G.draw(item.controller, 3); await G.msg(`${G.P(item.controller).name} draws three cards.`); }, ai: 'draw' },
      { label: 'Return to hand ({2}{U}{U})', cost: { g: 2, U: 2 }, effect: async (G, item, self) => { if (self.zone === 'battlefield') { await G.bounce(self); await G.msg('Arcanis returns to hand.'); } }, ai: 'save' },
    ],
  },
  Unsummon: {
    targets: [S.creature('Return which creature?')],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await G.msg(`${t.name} returns to its owner's hand.`); } },
    ai: { kind: 'bounce' },
  },
  'Mocking Sprite': {
    kw: ['flying'],
    reduce: (G, self, card) => (G.isType(card, 'Instant') || G.isType(card, 'Sorcery')) ? 1 : 0,
  },
  'Quick Study': { resolve: async (G, item) => { await G.draw(item.controller, 2); }, ai: { kind: 'draw' } },
  'Strix Lookout': {
    kw: ['flying', 'vigilance'],
    abilities: [{ label: 'Draw, then discard ({1}{U},T)', cost: { g: 1, U: 1 }, tap: true, effect: async (G, item) => { await G.loot(item.controller); }, ai: 'draw' }],
  },
  'Aegis Turtle': {},

  // ---------------- BLACK ----------------
  'Vampire Interloper': { kw: ['flying', 'cantblock'] },
  'Gutless Plunderer': {
    kw: ['deathtouch'],
    triggers: [etb('Raid - look at the top three cards.', async (G, item) => {
      const p = G.P(item.controller);
      const top = p.library.slice(0, 3);
      if (!top.length) return;
      const keep = await G.ask(item.controller, { type: 'card', prompt: 'Put one back on top? (B = none)', options: top, optional: true });
      for (const c of top) if (c !== keep) G.rawMove(c, 'graveyard');
      await G.msg(`${p.name} mills ${top.filter(c => c !== keep).length} card(s)${keep ? ' and keeps one on top' : ''}.`);
    }, { cond: (G, self, ctl) => G.P(ctl).attackedThisTurn })],
    ai: { raid: true },
  },
  'Eaten Alive': {
    altPay: { g: 3, B: 1 },
    targets: [S.creature('Exile which creature?')],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.exile(t); await G.msg(`${t.name} is exiled.`); } },
    ai: { kind: 'removal' },
  },
  'Vampire Neonate': {
    abilities: [{ label: 'Drain 1 ({2},T)', cost: { g: 2 }, tap: true, effect: async (G, item) => { await G.drain(item.controller, 1, 'Vampire Neonate'); }, ai: 'drain' }],
  },
  'Vampire Gourmand': {
    triggers: [attacks('You may sacrifice another creature to draw and become unblockable.', async (G, item, self) => {
      const others = G.creatures(item.controller).filter(c => c !== self);
      if (!others.length) return;
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Sacrifice another creature? (B = no)', options: others, optional: true, kind: 'gourmand' });
      if (!pick || !others.includes(pick)) return;
      await G.sacrifice(pick);
      await G.draw(item.controller, 1);
      if (self.zone === 'battlefield') G.pump(self, 0, 0, ['unblockable']);
      await G.msg(`Sacrificed ${pick.name}: draw a card, Gourmand can't be blocked.`);
    })],
  },
  "Hero's Downfall": {
    targets: [S.creature('Destroy which creature?')],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } },
    ai: { kind: 'removal' },
  },
  'Stromkirk Bloodthief': {
    triggers: [(G, self, ev) => {
      if (ev.type !== 'step' || ev.step !== 'end' || ev.active !== self.controller || self.zone !== 'battlefield') return null;
      if (!(G.P(G.opp(self.controller)).lostLifeThisTurn > 0)) return null;
      return {
        text: 'Put a +1/+1 counter on target Vampire you control.',
        targets: [{ prompt: 'Choose a Vampire you control', kind: 'creature', filter: (G2, c, pid) => c.controller === pid && G2.hasSub(c, 'Vampire') }],
        resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) await G2.addCounters(t, 1); },
      };
    }],
  },
  'Vampire Soulcaller': {
    kw: ['flying', 'cantblock'],
    triggers: [etb('Return target creature card from your graveyard to your hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { G.rawMove(t, 'hand'); await G.msg(`${t.name} returns to hand.`); } }, { targets: [S.myGyCreature()] })],
  },
  'Crossway Troublemakers': {
    static: (G, self, c) => (c.controller === self.controller && G.hasSub(c, 'Vampire') && G.isAttacking(c)) ? { kw: ['deathtouch', 'lifelink'] } : null,
    triggers: [(G, self, ev, ctl) => {
      if (ev.type !== 'dies' || !ev.lki.sub.includes('Vampire') || ev.lki.controller !== ctl) return null;
      if (self.zone !== 'battlefield' && ev.card !== self) return null;
      return {
        text: 'You may pay 2 life to draw a card.',
        resolve: async (G2, item) => {
          const yes = await G2.ask(item.controller, { type: 'yesno', prompt: 'Pay 2 life to draw a card?', kind: 'paylife' });
          if (yes) { await G2.loseLife(item.controller, 2); await G2.draw(item.controller, 1); await G2.msg(`${G2.P(item.controller).name} pays 2 life and draws.`); }
        },
      };
    }],
  },
  'Vampire Nighthawk': { kw: ['flying', 'deathtouch', 'lifelink'] },
  'Kalastria Highborn': {
    triggers: [(G, self, ev, ctl) => {
      if (ev.type !== 'dies' || !ev.lki.sub.includes('Vampire') || ev.lki.controller !== ctl) return null;
      if (self.zone !== 'battlefield' && ev.card !== self) return null;
      return {
        text: 'You may pay {B}: target player loses 2 life and you gain 2.',
        targets: [S.player('Choose a player to lose 2 life')],
        resolve: async (G2, item) => {
          const plan = G2.planPayment(item.controller, { g: 0, B: 1 });
          if (!plan) return;
          const yes = await G2.ask(item.controller, { type: 'yesno', prompt: 'Pay {B} for Kalastria Highborn?', kind: 'paymana' });
          if (!yes) return;
          await G2.payPlan(plan);
          const t = G2.tv(item, 0);
          if (t) await G2.loseLife(t.id, 2);
          await G2.gainLife(item.controller, 2);
          await G2.msg(`Kalastria Highborn: ${t ? t.name : '?'} loses 2 and ${G2.P(item.controller).name} gains 2.`);
        },
      };
    }],
  },
  Zombify: {
    targets: [S.myGyCreature('Return which creature to the battlefield?')],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); } },
    ai: { kind: 'reanimate' },
  },
  'Macabre Waltz': {
    targets: [{ ...S.myGyCreature('Return a creature card (1st)'), optional: true }, { ...S.myGyCreature('Return a creature card (2nd)'), optional: true }],
    resolve: async (G, item) => {
      for (let i = 0; i < 2; i++) { const t = G.tv(item, i); if (t) { G.rawMove(t, 'hand'); await G.msg(`${t.name} returns to hand.`); } }
      await G.discard(item.controller, 1);
    },
    ai: { kind: 'regrowth' },
  },
  'Vengeful Bloodwitch': {
    triggers: [(G, self, ev, ctl) => {
      if (ev.type !== 'dies' || ev.lki.controller !== ctl) return null;
      if (self.zone !== 'battlefield' && ev.card !== self) return null;
      return {
        text: 'Target opponent loses 1 life and you gain 1 life.',
        targets: [S.opponent()],
        resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) await G2.loseLife(t.id, 1); await G2.gainLife(item.controller, 1); },
      };
    }],
  },
  'Vampire Spawn': { triggers: [etb('Each opponent loses 2 life and you gain 2 life.', async (G, item) => { await G.drain(item.controller, 2, 'Vampire Spawn'); })] },
  'Massacre Wurm': {
    triggers: [
      etb('Creatures your opponents control get -2/-2.', async (G, item) => { for (const c of G.creatures(G.opp(item.controller))) G.pump(c, -2, -2); }),
      (G, self, ev) => {
        if (ev.type !== 'dies' || self.zone !== 'battlefield' || ev.lki.controller === self.controller) return null;
        const victim = ev.lki.controller;
        return { text: 'That player loses 2 life.', resolve: async (G2) => { await G2.loseLife(victim, 2); } };
      },
    ],
  },
  'Bloodtithe Collector': {
    kw: ['flying'],
    triggers: [etb('Each opponent discards a card.', async (G, item) => { await G.discard(G.opp(item.controller), 1); }, { cond: (G, self, ctl) => G.P(G.opp(ctl)).lostLifeThisTurn > 0 })],
  },
  'Gatekeeper of Malakir': {
    kicker: { g: 0, B: 1 },
    triggers: [etb('Target player sacrifices a creature.', async (G, item) => {
      const t = G.tv(item, 0); if (!t) return;
      const cs = G.creatures(t.id); if (!cs.length) return;
      const pick = await G.ask(t.id, { type: 'card', prompt: 'Sacrifice a creature', options: cs });
      const s = cs.includes(pick) ? pick : cs[0];
      await G.sacrifice(s); await G.msg(`${t.name} sacrifices ${s.name}.`);
    }, { cond: (G, self) => self.flags.kicked, targets: [S.player('Which player sacrifices?')] })],
  },
  'Sanguine Syphoner': { triggers: [attacks('Each opponent loses 1 life and you gain 1 life.', async (G, item) => { await G.drain(item.controller, 1, 'Sanguine Syphoner'); })] },
  'Pulse Tracker': { triggers: [attacks('Each opponent loses 1 life.', async (G, item) => { await G.loseLife(G.opp(item.controller), 1); })] },

  // ---------------- RED ----------------
  'Burst Lightning': {
    kicker: { g: 4 },
    targets: [S.anyTarget('Burst Lightning: choose a target')],
    resolve: async (G, item, card) => { const t = G.tv(item, 0); const n = item.kicked ? 4 : 2; if (t) { await G.damage(card, t, n); await G.msg(`Burst Lightning deals ${n} to ${t.name}.`); } },
    ai: { kind: 'burn', amount: 2, kickAmount: 4 },
  },
  'Carnelian Orb of Dragonkind': { mana: 'R' },
  'Firespitter Whelp': {
    kw: ['flying'],
    triggers: [(G, self, ev) => {
      if (ev.type !== 'cast' || self.zone !== 'battlefield' || ev.controller !== self.controller) return null;
      if (G.isCreature(ev.card) && !G.hasSub(ev.card, 'Dragon')) return null;
      return { text: '1 damage to each opponent.', resolve: async (G2, item, s) => { await G2.damage(s, G2.P(G2.opp(item.controller)), 1); } };
    }],
  },
  'Kargan Dragonrider': {
    static: (G, self, c) => (c === self && G.controls(self.controller, x => G.isCreature(x) && G.hasSub(x, 'Dragon'))) ? { kw: ['flying'] } : null,
  },
  'Drakuseth, Maw of Flames': {
    kw: ['flying'],
    triggers: [attacks('4 damage to any target and 3 to up to two others.', async (G, item, self) => {
      const t0 = G.tv(item, 0), t1 = G.tv(item, 1), t2 = G.tv(item, 2);
      if (t0) await G.damage(self, t0, 4);
      if (t1) await G.damage(self, t1, 3);
      if (t2) await G.damage(self, t2, 3);
      await G.msg(`Drakuseth breathes fire${t0 ? ': 4 to ' + t0.name : ''}${t1 ? ', 3 to ' + t1.name : ''}${t2 ? ', 3 to ' + t2.name : ''}.`);
    }, { targets: [S.anyTarget('Drakuseth: 4 damage to?'), { ...S.anyTarget('Drakuseth: 3 damage to? (B=skip)'), optional: true }, { ...S.anyTarget('Drakuseth: 3 damage to? (B=skip)'), optional: true }] })],
  },
  'Scorching Dragonfire': {
    targets: [S.creature('Scorching Dragonfire: which creature?')],
    resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { t.flags.exileIfDies = true; await G.damage(card, t, 3); await G.msg(`Scorching Dragonfire deals 3 to ${t.name}.`); } },
    ai: { kind: 'damage', amount: 3 },
  },
  'Spitfire Lagac': {
    triggers: [(G, self, ev) => {
      if (ev.type !== 'etb' || self.zone !== 'battlefield' || !G.isLand(ev.card) || ev.card.controller !== self.controller) return null;
      return { text: 'Landfall - 1 damage to each opponent.', resolve: async (G2, item, s) => { await G2.damage(s, G2.P(G2.opp(item.controller)), 1); } };
    }],
  },
  'Incinerating Blast': {
    targets: [S.creature('Incinerating Blast: which creature?')],
    resolve: async (G, item, card) => {
      const t = G.tv(item, 0); if (t) { await G.damage(card, t, 6); await G.msg(`Incinerating Blast deals 6 to ${t.name}.`); }
      const p = G.P(item.controller);
      if (p.hand.length) {
        const c = await G.ask(item.controller, { type: 'card', prompt: 'Discard a card to draw a card? (B = no)', options: p.hand.slice(), optional: true, kind: 'rummage' });
        if (c && p.hand.includes(c)) { await G.move(c, 'graveyard'); await G.draw(item.controller, 1); await G.msg(`${p.name} discards ${c.name} and draws.`); }
      }
    },
    ai: { kind: 'damage', amount: 6 },
  },
  "Dragonlord's Servant": { reduce: (G, self, card) => G.hasSub(card, 'Dragon') ? 1 : 0 },
  'Axgard Cavalry': {
    abilities: [{ label: 'Give haste (T)', tap: true, targets: [S.creature('Give haste to which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['haste']); }, ai: 'haste' }],
  },
  'Terror of Mount Velus': {
    kw: ['flying', 'double strike'],
    triggers: [etb('Creatures you control gain double strike.', async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 0, 0, ['double strike']); })],
  },
  'Brazen Scourge': { kw: ['haste'] },
  'Etali, Primal Storm': {
    triggers: [attacks("Exile the top card of each library; cast any of them free.", async (G, item, self) => {
      const ex = [];
      for (const p of G.players) { const c = p.library[0]; if (c) { G.rawMove(c, 'exile'); ex.push(c); } }
      await G.msg(`Etali exiles ${ex.map(c => c.name).join(' and ') || 'nothing'}.`);
      for (const c of ex) {
        if (G.isLand(c)) continue;
        const yes = await G.ask(item.controller, { type: 'yesno', prompt: `Cast ${c.name} for free?`, kind: 'etali', card: c });
        if (yes) await G.castFree(item.controller, c);
      }
    })],
  },
  'Skyraker Giant': { kw: ['reach'] },
  'Shivan Dragon': {
    kw: ['flying'],
    abilities: [{ label: '+1/+0 ({R})', cost: { g: 0, R: 1 }, effect: async (G, item, self) => { G.pump(self, 1, 0); }, ai: 'firebreath' }],
  },
  'Fanatical Firebrand': {
    kw: ['haste'],
    abilities: [{ label: '1 damage (T, sac)', tap: true, sac: true, targets: [S.anyTarget('Firebrand: 1 damage to?')], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await G.msg(`Fanatical Firebrand deals 1 to ${t.name}.`); } }, ai: 'ping' }],
  },

  // ---------------- GREEN ----------------
  'Llanowar Elves': { mana: 'G' },
  'Thrashing Brontodon': {
    abilities: [{ label: 'Destroy artifact/enchantment ({1},sac)', cost: { g: 1 }, sac: true, targets: [S.artEnch()], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, ai: 'naturalize' }],
  },
  'Mild-Mannered Librarian': {
    abilities: [{
      label: 'Become a Werewolf ({3}{G})', cost: { g: 3, G: 1 }, once: true,
      effect: async (G, item, self) => { if (self.zone === 'battlefield') { await G.addCounters(self, 2); self.flags.werewolf = true; } await G.draw(item.controller, 1); await G.msg('The Librarian becomes a Werewolf!'); },
      ai: 'grow',
    }],
  },
  'Bite Down': {
    targets: [S.myCreature('Which of your creatures bites?'), S.oppCreature('Bite which creature?')],
    resolve: async (G, item) => {
      const a = G.tv(item, 0), b = G.tv(item, 1);
      if (a && b) { const n = G.power(a); await G.damage(a, b, n); await G.msg(`${a.name} deals ${n} to ${b.name}.`); }
    },
    ai: { kind: 'bite' },
  },
  'Wary Thespian': {
    triggers: [
      etb('Surveil 1.', async (G, item) => { await G.surveil(item.controller, 1); }),
      (G, self, ev, ctl) => (ev.type === 'dies' && ev.card === self) ? { text: 'Surveil 1.', resolve: async (G2, item) => { await G2.surveil(item.controller, 1); } } : null,
    ],
  },
  'Magnigoth Sentry': { kw: ['reach'] },
  'Springbloom Druid': {
    triggers: [etb('You may sacrifice a land to search for two basic lands.', async (G, item) => {
      const lands = G.lands(item.controller);
      if (!lands.length) return;
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Sacrifice a land? (B = no)', options: lands, optional: true, kind: 'springbloom' });
      if (!pick || !lands.includes(pick)) return;
      await G.sacrifice(pick);
      await G.msg(`${G.P(item.controller).name} sacrifices ${pick.name}.`);
      await G.searchBasic(item.controller, true, 2);
    })],
  },
  'Pelakka Wurm': {
    kw: ['trample'],
    triggers: [
      etb('You gain 7 life.', async (G, item) => { await G.gainLife(item.controller, 7); }),
      (G, self, ev) => (ev.type === 'dies' && ev.card === self) ? { text: 'Draw a card.', resolve: async (G2, item) => { await G2.draw(item.controller, 1); } } : null,
    ],
  },
  'Elvish Regrower': {
    triggers: [etb('Return target permanent card from your graveyard to your hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { G.rawMove(t, 'hand'); await G.msg(`${t.name} returns to hand.`); } },
      { targets: [{ prompt: 'Return which permanent card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && !G.isType(c, 'Instant') && !G.isType(c, 'Sorcery') }] })],
  },
  'Blanchwood Armor': {
    static: (G, self, c) => { if (self.attachedTo !== c) return null; const n = G.lands(self.controller).filter(l => G.hasSub(l, 'Forest')).length; return { p: n, t: n }; },
    ai: { kind: 'auraGood', forests: true },
  },
  'Primal Might': {
    targets: [S.myCreature('Which of your creatures gets +X/+X?'), { ...S.oppCreature('Then fight which creature? (B=none)'), optional: true }],
    resolve: async (G, item) => {
      const a = G.tv(item, 0), b = G.tv(item, 1);
      if (a) { G.pump(a, item.x, item.x); if (b) await G.fight(a, b); }
    },
    ai: { kind: 'primal' },
  },
  'Broken Wings': {
    targets: [{ prompt: 'Destroy which artifact, enchantment or flyer?', kind: 'perm', filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') || (G.isCreature(c) && G.hasKW(c, 'flying')) }],
    resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } },
    ai: { kind: 'brokenwings' },
  },
  'Wildheart Invoker': {
    abilities: [{ label: '+5/+5 and trample ({8})', cost: { g: 8 }, targets: [S.creature('Give +5/+5 and trample to?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 5, 5, ['trample']); await G.msg(`${t.name} gets +5/+5 and trample.`); } }, ai: 'invoke' }],
  },
  'Thornweald Archer': { kw: ['reach', 'deathtouch'] },
  'Vizier of the Menagerie': { castFromTop: true, anyColorCreatures: true },
  'Surrak, the Hunt Caller': {
    triggers: [(G, self, ev) => {
      if (ev.type !== 'step' || ev.step !== 'begincombat' || ev.active !== self.controller || self.zone !== 'battlefield') return null;
      const tot = G.creatures(self.controller).reduce((s, c) => s + Math.max(0, G.power(c)), 0);
      if (tot < 8) return null;
      return { text: 'Formidable - target creature you control gains haste.', targets: [S.myCreature('Give haste to which creature?')], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) G2.pump(t, 0, 0, ['haste']); } };
    }],
  },
  'Affectionate Indrik': {
    triggers: [etb("You may have it fight target creature you don't control.", async (G, item, self) => {
      const t = G.tv(item, 0); if (!t || self.zone !== 'battlefield') return;
      const yes = await G.ask(item.controller, { type: 'yesno', prompt: `Have Affectionate Indrik fight ${t.name}?`, kind: 'fight', a: self, b: t });
      if (yes) await G.fight(self, t);
    }, { targets: [S.oppCreature('Indrik may fight which creature?')] })],
  },
  Bushwhack: {
    modes: [
      { label: 'Search for a basic land', targets: [], resolve: async (G, item) => { await G.searchBasic(item.controller, false, 1); } },
      { label: 'Fight', targets: [S.myCreature('Which of your creatures fights?'), S.oppCreature('Fight which creature?')], resolve: async (G, item) => { const a = G.tv(item, 0), b = G.tv(item, 1); if (a && b) await G.fight(a, b); } },
    ],
    ai: { kind: 'bushwhack' },
  },
  'Treetop Snarespinner': {
    kw: ['reach', 'deathtouch'],
    abilities: [{ label: '+1/+1 counter ({2}{G}, sorcery)', cost: { g: 2, G: 1 }, sorcery: true, targets: [S.myCreature('Put a +1/+1 counter on?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, ai: 'counter' }],
  },
};

// Linked exile: store on the source card object (_linked survives because flags are wiped on leave)
for (const n of ['Banishing Light', 'Prayer of Binding']) {
  const trig = IMPL[n].triggers[0];
  IMPL[n].triggers[0] = (G, self, ev, ctl) => {
    const t = trig(G, self, ev, ctl);
    if (!t) return null;
    const orig = t.resolve;
    t.resolve = async (G2, item, s) => {
      const target = G2.tv(item, 0);
      if (!target || s.zone !== 'battlefield') { if (orig === undefined) return; }
      if (n === 'Prayer of Binding') {
        if (target && s.zone === 'battlefield') { await G2.move(target, 'exile'); s._linked = target; await G2.msg(`${target.name} is exiled.`); }
        await G2.gainLife(item.controller, 2);
      } else if (target && s.zone === 'battlefield') { await G2.move(target, 'exile'); s._linked = target; await G2.msg(`${target.name} is exiled.`); }
    };
    return t;
  };
}

if (typeof module !== 'undefined') { require('./cards_tsp.js').addTSP(IMPL, { S, etb, attacks }); require('./cards_fdn2.js').addFDN2(IMPL, { S, etb, attacks }); require('./cards_fdn3.js').addFDN3(IMPL, { S, etb, attacks });
  require('./cards_plc.js').addPLC(IMPL, { S, etb, attacks }); require('./cards_plc.js').addPLC2(IMPL, { S, etb, attacks });
  global.addUSG2 = require('./cards_usg2.js').addUSG2; require('./cards_usg.js').addUSG(IMPL, { S, etb, attacks });
  require('./cards_mir.js').addMIR(IMPL, { S, etb, attacks });
  require('./cards_vis.js').addVIS(IMPL, { S, etb, attacks });
  require('./cards_ulg.js').addULG(IMPL, { S, etb });
  require('./cards_block.js').addBLOCK(IMPL);
  { const data = JSON.parse(require('fs').readFileSync(__dirname + '/../data/carddata.json')); require('./forge_load.js').FX.init(IMPL, data); require('./auto.js').autoImpl(IMPL, data); }
  module.exports = { IMPL }; }
