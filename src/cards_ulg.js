// ===================== Urza's Legacy and Urza's Destiny: cards of their eight theme decks =====================
// Urza's Legacy: Crusher, Phyrexian Assault, Radiant's Revenge, Time Drain.
// Urza's Destiny: Assassin, Battle Surge, Enchanter, Fiendish Nature.
// Simplified: Nightshade Seer / Scent of
// Nightshade reveal every black card in hand; Rayne draws only for permanents (not for you as a player).
'use strict';
function addULG(IMPL, H) {
  const { S, etb } = H;
  const add = (o) => Object.assign(IMPL, o);
  const say = (G, s) => G.msg(s);
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const aura = (fx, extra = {}) => ({ static: (G, self, c) => self.attachedTo === c ? (typeof fx === 'function' ? fx(G, self, c) : fx) : null, ...extra });
  const upkeep = (text, fn, quiet) => (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text, quiet, resolve: async (G2) => { if (self.zone === 'battlefield') await fn(G2, self); } } : null;
  const dies = (text, fn, opts = {}) => (G, self, ev) => (ev.type === 'dies' && ev.card === self) ? { text, targets: opts.targets, resolve: async (G2, item) => fn(G2, item, self, ev) } : null;
  const leavesToGy = (text, fn, opts = {}) => (G, self, ev) => (ev.type === 'leaves' && ev.card === self && ev.to === 'graveyard') ? { text, targets: opts.targets, resolve: async (G2, item) => fn(G2, item, self, ev) } : null;
  const endStep = (text, fn) => (G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield') ? { text, resolve: async (G2) => { if (self.zone === 'battlefield') await fn(G2, self); } } : null;
  const regen = (cost) => ({ label: 'Regenerate', cost, effect: async (G, item, self) => { self.regen++; await say(G, `${self.name} will regenerate.`); }, ai: 'regen' });
  const sacDraw = (cost = { g: 2 }) => ({ label: `Draw a card (${'{' + cost.g + '}'}, sacrifice)`, cost, sac: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'sacdraw' });
  const shrinkSac = (n, cost) => ({ label: `-${n}/-${n} (T, sacrifice)`, tap: true, sac: true, cost, targets: [hostileCr(`Which creature gets -${n}/-${n}?`)], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, -n, -n); await say(G, `${t.name} gets -${n}/-${n}.`); } }, ai: 'shrinksac', n });
  const untapLands = async (G, pid, n) => { let k = 0; for (const l of G.lands(pid)) if (l.tapped && k < n) { l.tapped = false; k++; } if (k) await say(G, `${G.P(pid).name} untaps ${k} land${k > 1 ? 's' : ''}.`); G.onUpdate(); };
  const manland = (cost, spec) => ({ entersTapped: true, abilities: [{ label: `Becomes a ${spec.p}/${spec.t} ${spec.sub[0]} until end of turn`, cost, cond: (G, c) => !c.flags.animated,
    effect: async (G, item, self) => { self.flags.animated = { p: spec.p, t: spec.t, sub: spec.sub, kw: spec.kw || [], colors: spec.colors, eot: true }; G.onUpdate(); await say(G, `${self.name} becomes a ${spec.p}/${spec.t} creature until end of turn.`); }, ai: 'manland' }].concat(spec.more || []) });
  const blackInHand = (G, pid, except) => G.P(pid).hand.filter(c => c !== except && G.isColor(c, 'B')).length;
  const exileAllNamed = async (G, victim) => { // Eradicate / Quash / Splinter
    const pid = victim.owner, P = G.P(pid), n = victim.name;
    let k = 0; for (const z of ['graveyard', 'hand', 'library']) for (const c of P[z].filter(x => x !== victim && x.name === n)) { G.rawMove(c, 'exile'); k++; }
    await G.shuffleLib(pid); if (k) await say(G, `${k} more ${n} exiled from ${P.name}'s graveyard, hand and library.`);
  };
  const chooseTypeFrom = async (G, pid, poolPid, prompt) => {
    const cnt = {}; for (const c of G.creatures(poolPid).concat(poolPid === pid ? G.P(pid).hand.filter(x => G.isCreature(x)) : [])) for (const s of c.def.sub) cnt[s] = (cnt[s] || 0) + 1;
    const opts = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8); if (!opts.length) opts.push('Human');
    const r = await G.ask(pid, { type: 'choice', prompt, options: opts.map(o => o.toUpperCase()), kind: 'creaturetype' });
    return opts.find(o => o.toUpperCase() === r) || opts[0];
  };
  const counterTarget = (filter) => ({ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => !s.uncounterable && (!filter || filter(G, s)) });
  const enchantedBonus = (fx) => ({ static: (G, self, c) => c === self && G.battlefield.some(a => a.attachedTo === self && G.hasSub(a, 'Aura')) ? fx : null });
  const empty = {}; // keyword-only cards: the keywords come from the card data
  add({
    // ---------- keyword-only ----------
    'Simian Grunts': {}, 'Defender of Chaos': {}, 'Bloated Toad': {}, 'Darkwatch Elves': {}, 'Yavimaya Scion': {},
    'Thran War Machine': { mustAttack: true }, 'Wall of Glare': { extraBlock: 99 },
    // ---------- green / white (Crusher, Fiendish Nature) ----------
    'Defense of the Heart': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && G.creatures(G.opp(self.controller)).length >= 3) ? { text: 'Sacrifice it: search for two creatures.', resolve: async (G2) => {
      if (self.zone !== 'battlefield' || G2.creatures(G2.opp(self.controller)).length < 3) return;
      await G2.sacrifice(self); const pid = self.controller, cs = G2.P(pid).library.filter(c => G2.isCreature(c));
      const picks = cs.length ? await G2.chooseN(pid, cs, Math.min(2, cs.length), 'Put up to two creatures onto the battlefield', 'tutorBig') : [];
      for (const c of picks) await G2.move(c, 'battlefield', { controller: pid }); await G2.shuffleLib(pid);
      await say(G2, `Defense of the Heart brings out ${picks.map(c => c.name).join(' and ') || 'nothing'}.`);
    } } : null] },
    'Erase': { targets: [{ prompt: 'Exile which enchantment?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Enchantment') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'exile'); await say(G, `${t.name} is exiled.`); } }, ai: { kind: 'removal' } },
    'Gang of Elk': { triggers: [(G, self, ev) => (ev.type === 'blocked' && ev.card === self) ? { text: '+2/+2 for each blocker.', quiet: true, resolve: async (G2) => { const n = ev.blockers.length; G2.pump(self, 2 * n, 2 * n); } } : null] },
    'Lone Wolf': { asUnblocked: true },
    'Mother of Runes': { abilities: [{ label: 'Protection from a color', tap: true, targets: [S.myCreature('Which creature gains protection?')], effect: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const col = await G.ask(item.controller, { type: 'color', prompt: `${t.name} gains protection from which color?`, kind: 'runes', card: t }) || 'B';
      G.pump(t, 0, 0, ['pro:' + col]); await say(G, `${t.name} gains protection from ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' })[col]}.`);
    }, ai: 'runes' }] },
    'Radiant\'s Judgment': { targets: [hostileCr('Destroy which creature (power 4 or more)?', { filter: (G, c) => G.power(c) >= 4 })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Rancor': { ...aura({ p: 2, t: 0, kw: ['trample'] }), triggers: [leavesToGy('Return Rancor to its owner\'s hand.', async (G, item, self) => { if (self.zone === 'graveyard') { G.rawMove(self, 'hand'); await say(G, 'Rancor returns to its owner\'s hand.'); } })], ai: { kind: 'auraGood' } },
    'Silk Net': { targets: [S.creature('Which creature gets +1/+1 and reach?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1, ['reach']); }, ai: { kind: 'pump' } },
    'Ticking Gnomes': { abilities: [{ label: '1 damage (sacrifice)', sac: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 1); }, ai: 'sacping' }] },
    'Treetop Village': manland({ g: 1, G: 1 }, { p: 3, t: 3, sub: ['Ape'], kw: ['trample'], colors: ['G'] }),
    'Weatherseed Treefolk': { triggers: [dies('Return it to its owner\'s hand.', async (G, item, self) => { if (self.zone === 'graveyard') { G.rawMove(self, 'hand'); await say(G, 'Weatherseed Treefolk returns to hand.'); } })] },
    'Wing Snare': { targets: [hostileCr('Destroy which flyer?', { filter: (G, c) => G.hasKW(c, 'flying') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Yavimaya Granger': { triggers: [etb('Search for a basic land, tapped.', async (G, item, self) => { const c = await G.tutor(self.controller, (x) => G.isLand(x) && x.def.super && x.def.super.includes('Basic'), 'Search for a basic land', 'battlefield'); if (c) { c.tapped = true; G.onUpdate(); } })] },
    'Hunting Moa': { triggers: [etb('Put a +1/+1 counter on target creature.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, { targets: [S.myCreature('Which creature gets a +1/+1 counter?')] }),
      dies('Put a +1/+1 counter on target creature.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, { targets: [S.myCreature('Which creature gets a +1/+1 counter?')] })] },
    'Heart Warden': { mana: 'G', abilities: [{ label: 'Draw a card ({2}, sacrifice)', cost: { g: 2 }, sac: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'sacdraw' }] },
    'Marker Beetles': { abilities: [sacDraw()], triggers: [dies('Target creature gets +1/+1.', async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); }, { targets: [S.myCreature('Which creature gets +1/+1?')] })] },
    'Yavimaya Elder': { abilities: [sacDraw()], triggers: [dies('Search for up to two basic lands.', async (G, item, self) => {
      const pid = self.controller, bs = G.P(pid).library.filter(x => G.isLand(x) && x.def.super && x.def.super.includes('Basic'));
      const picks = bs.length ? await G.chooseN(pid, bs, Math.min(2, bs.length), 'Put up to two basic lands into your hand', 'tutorLand') : [];
      for (const c of picks) G.rawMove(c, 'hand'); await G.shuffleLib(pid); if (picks.length) await say(G, `${G.P(pid).name} takes ${picks.map(c => c.name).join(' and ')}.`);
    })] },
    'Gamekeeper': { triggers: [dies('Exile it: reveal until a creature and put it onto the battlefield.', async (G, item, self) => {
      if (self.zone !== 'graveyard') return; const pid = self.owner;
      if (!await G.ask(pid, { type: 'yesno', prompt: 'Exile Gamekeeper to reveal cards until a creature?', kind: 'gamekeeper' })) return;
      await G.move(self, 'exile'); const lib = G.P(pid).library, milled = [];
      while (lib.length) { const c = lib[0]; if (G.isCreature(c)) { await G.move(c, 'battlefield', { controller: pid }); await say(G, `Gamekeeper finds ${c.name}.`); break; } G.rawMove(c, 'graveyard'); milled.push(c); }
      if (milled.length) await say(G, `${milled.length} card(s) go to the graveyard.`);
    })] },
    'Pattern of Rebirth': { ...aura(null), triggers: [(G, self, ev) => (ev.type === 'dies' && self._host && ev.card === self._host) ? { text: 'Search for a creature and put it onto the battlefield.', resolve: async (G2) => {
      const pid = ev.card.controller; if (await G2.ask(pid, { type: 'yesno', prompt: 'Pattern of Rebirth: search for a creature?', kind: 'gamekeeper' })) await G2.tutor(pid, (c) => G2.isCreature(c), 'Search for a creature', 'battlefield');
    } } : null, (G, self, ev) => (ev.type === 'etb' && ev.card === self) ? { quiet: true, text: '', resolve: async () => { self._host = self.attachedTo; } } : null], ai: { kind: 'auraGood' } },
    'Ancient Silverback': { abilities: [regen({ g: 0, G: 1 })] },
    'Splinter': { targets: [{ prompt: 'Exile which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'exile'); await say(G, `${t.name} is exiled.`); await exileAllNamed(G, t); } }, ai: { kind: 'removal' } },
    'Braidwood Cup': { abilities: [{ label: 'Gain 1 life', tap: true, effect: async (G, item) => { await G.gainLife(item.controller, 1); }, ai: 'lifegain' }], ai: { kind: 'artifact', score: 3 } },
    // ---------- black / red (Phyrexian Assault, Assassin) ----------
    'Bone Shredder': { triggers: [etb('Destroy target nonartifact, nonblack creature.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, { targets: [hostileCr('Destroy which creature?', { filter: (G, c) => !G.isType(c, 'Artifact') && !G.isColor(c, 'B') })] })] },
    'Engineered Plague': { asEnters: async (G, self) => { self.flags.type = await chooseTypeFrom(G, self.controller, G.opp(self.controller), 'Engineered Plague: creatures of which type get -1/-1?'); await say(G, `Engineered Plague: ${self.flags.type}s get -1/-1.`); },
      static: (G, self, c) => self.flags.type && G.isCreature(c) && G.hasSub(c, self.flags.type) ? { p: -1, t: -1 } : null, ai: { kind: 'enchantment', score: 8 } },
    'Fog of Gnats': { abilities: [regen({ g: 0, B: 1 })] },
    'Ghitu Encampment': manland({ g: 1, R: 1 }, { p: 2, t: 1, sub: ['Warrior'], kw: ['first strike'], colors: ['R'] }),
    'Spawning Pool': manland({ g: 1, B: 1 }, { p: 1, t: 1, sub: ['Skeleton'], colors: ['B'], more: [{ label: 'Regenerate', cost: { g: 0, B: 1 }, cond: (G, c) => !!c.flags.animated, effect: async (G, item, self) => { self.regen++; }, ai: 'regen' }] }),
    'Faerie Conclave': manland({ g: 1, U: 1 }, { p: 2, t: 1, sub: ['Faerie'], kw: ['flying'], colors: ['U'] }),
    'Ghitu Slinger': { triggers: [etb('It deals 2 damage to any target.', async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 2); }, { targets: [{ prompt: '2 damage to what?', kind: 'any', hostile: true, dmg: 2 }] })] },
    'Goblin Medics': { triggers: [(G, self, ev) => (ev.type === 'tapped' && ev.card === self) ? { text: 'Goblin Medics deals 1 damage to any target.', targets: [{ prompt: 'Goblin Medics: 1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) await G2.damage(self, t, 1); } } : null] },
    'Molten Hydra': { abilities: [
      { label: '+1/+1 counter ({1}{R}{R})', cost: { g: 1, R: 2 }, effect: async (G, item, self) => { await G.addCounters(self, 1); }, ai: 'hydragrow' },
      { label: 'Damage = counters (T, remove them)', tap: true, cond: (G, c) => c.counters > 0, capture: (G, c) => ({ n: c.counters }), targets: [{ prompt: 'Damage what?', kind: 'any', hostile: true }],
        effect: async (G, item, self) => { const n = item.data.n || 0; self.counters = 0; G.onUpdate(); const t = G.tv(item, 0); if (t && n) { await G.damage(self, t, n); await say(G, `Molten Hydra deals ${n} damage to ${t.name}.`); } }, ai: 'hydrafire' }] },
    'Phyrexian Broodlings': { abilities: [{ label: '+1/+1 counter ({1}, sacrifice a creature)', cost: { g: 1 }, costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x, self) => G.isCreature(x) && x !== self } }, effect: async (G, item, self) => { await G.addCounters(self, 1); }, ai: 'never' }] },
    'Phyrexian Debaser': { abilities: [shrinkSac(2)] },
    'Phyrexian Defiler': { abilities: [shrinkSac(3)] },
    'Phyrexian Denouncer': { abilities: [shrinkSac(1)] },
    'Phyrexian Plaguelord': { abilities: [shrinkSac(4), { label: '-1/-1 (sacrifice a creature)', costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, targets: [hostileCr('Which creature gets -1/-1?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, -1, -1); }, ai: 'never' }] },
    'Phyrexian Reclamation': { abilities: [{ label: 'Return a creature card ({1}{B}, 2 life)', cost: { g: 1, B: 1 }, payLife: 2, targets: [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.rawMove(t, 'hand'); await say(G, `${t.name} returns to hand.`); } }, ai: 'reclaim' }] },
    'Tethered Skirge': { triggers: [(G, self, ev) => (ev.type === 'targeted' && ev.card === self) ? { text: 'You lose 1 life.', quiet: true, resolve: async (G2) => { await G2.loseLife(self.controller, 1); } } : null] },
    'Treacherous Link': { ...aura(null), linkDamage: true, ai: { kind: 'auraBad', shrink: 0 } },
    'Viashino Cutthroat': { triggers: [endStep('Return Viashino Cutthroat to its owner\'s hand.', async (G, self) => { await G.bounce(self); })] },
    'Viashino Sandscout': { triggers: [endStep('Return Viashino Sandscout to its owner\'s hand.', async (G, self) => { await G.bounce(self); })] },
    'Viashino Heretic': { abilities: [{ label: 'Destroy an artifact ({1}{R}, T)', cost: { g: 1, R: 1 }, tap: true, targets: [{ prompt: 'Destroy which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }],
      effect: async (G, item, self) => { const t = G.tv(item, 0); if (!t) return; const n = G.cmc(t), who = t.controller; await G.destroy(t); if (n) await G.damage(self, G.P(who), n); await say(G, `${t.name} is destroyed.`); }, ai: 'artkill' }] },
    'Body Snatcher': { triggers: [
      etb('Discard a creature card or exile Body Snatcher.', async (G, item, self) => {
        const cs = G.P(self.controller).hand.filter(c => G.isCreature(c));
        const pick = cs.length ? await G.ask(self.controller, { type: 'card', prompt: 'Discard a creature card to keep Body Snatcher? (skip: exile it)', options: cs, optional: true, kind: 'horrorDiscard' }) : null;
        if (pick && cs.includes(pick)) await G.discardCard(self.controller, pick); else if (self.zone === 'battlefield') { await G.move(self, 'exile'); await say(G, 'Body Snatcher is exiled.'); }
      }),
      dies('Exile it and return a creature card to the battlefield.', async (G, item, self) => { if (self.zone === 'graveyard') await G.move(self, 'exile'); const t = G.tv(item, 0); if (t && t.zone === 'graveyard') { await G.move(t, 'battlefield', { controller: self.owner }); await say(G, `${t.name} returns.`); } },
        { targets: [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) && c.name !== 'Body Snatcher' }] }),
    ] },
    'Disease Carriers': { triggers: [dies('Target creature gets -2/-2.', async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, -2, -2); }, { targets: [hostileCr('Which creature gets -2/-2?')] })] },
    'Nightshade Seer': { abilities: [{ label: '-X/-X, X = black cards in hand ({2}{B}, T)', cost: { g: 2, B: 1 }, tap: true, targets: [hostileCr('Which creature shrinks?')],
      effect: async (G, item) => { const t = G.tv(item, 0), x = blackInHand(G, item.controller); if (t && x) { G.pump(t, -x, -x); await say(G, `${G.P(item.controller).name} reveals ${x} black card(s): ${t.name} gets -${x}/-${x}.`); } }, ai: 'seer' }] },
    'Plague Dogs': { abilities: [sacDraw()], triggers: [dies('All creatures get -1/-1.', async (G) => { for (const c of G.creatures()) G.pump(c, -1, -1); await say(G, 'All creatures get -1/-1.'); })] },
    'Ravenous Rats': { triggers: [etb('Target opponent discards a card.', async (G, item, self) => { await G.discard(G.opp(self.controller), 1); })] },
    'Slinking Skirge': { abilities: [sacDraw()] },
    'Phyrexian Monitor': { abilities: [regen({ g: 0, B: 1 })] },
    'Attrition': { abilities: [{ label: 'Destroy a nonblack creature ({B}, sacrifice a creature)', cost: { g: 0, B: 1 }, costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, targets: [hostileCr('Destroy which nonblack creature?', { filter: (G, c) => !G.isColor(c, 'B') })],
      effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: 'attrition' }] },
    'Dying Wail': { ...aura(null), triggers: [(G, self, ev) => (ev.type === 'dies' && self._host && ev.card === self._host) ? { text: 'Target player discards two cards.', resolve: async (G2) => { await G2.discard(G2.opp(self.controller), 2); } } : null,
      (G, self, ev) => (ev.type === 'etb' && ev.card === self) ? { quiet: true, text: '', resolve: async () => { self._host = self.attachedTo; } } : null], ai: { kind: 'auraGood' } },
    'Festering Wound': { ...aura(null), triggers: [
      upkeep('You may put an infection counter on Festering Wound.', async (G, self) => { G.addCtr(self, 'infection', 1); }, true),
      (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && self.attachedTo && ev.active === self.attachedTo.controller && self.zone === 'battlefield' && G.ctrOf(self, 'infection')) ? { text: 'Festering Wound deals damage to the creature\'s controller.', resolve: async (G2) => { const n = G2.ctrOf(self, 'infection'), h = self.attachedTo; if (h && n) await G2.damage(self, G2.P(h.controller), n); } } : null,
    ], ai: { kind: 'auraBad', shrink: 0 } },
    'Scent of Nightshade': { targets: [hostileCr('Which creature shrinks?')], resolve: async (G, item, card) => { const t = G.tv(item, 0), x = blackInHand(G, item.controller, card); if (t && x) { G.pump(t, -x, -x); await say(G, `${G.P(item.controller).name} reveals ${x} black card(s): ${t.name} gets -${x}/-${x}.`); } }, ai: { kind: 'scent' } },
    'Eradicate': { targets: [hostileCr('Exile which nonblack creature?', { filter: (G, c) => !G.isColor(c, 'B') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'exile'); await say(G, `${t.name} is exiled.`); await exileAllNamed(G, t); } }, ai: { kind: 'removal' } },
    'Ostracize': { targets: [S.opponent('Whose hand?')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const h = G.P(t.id).hand; await say(G, `${t.name} reveals: ${h.map(c => c.name).join(', ') || 'nothing'}.`);
      const cs = h.filter(c => G.isCreature(c)); if (!cs.length) return;
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Choose a creature card for them to discard', options: cs, kind: 'coercion' }); await G.discardCard(t.id, cs.includes(pick) ? pick : cs[0]);
    }, ai: { kind: 'discard' } },
    'Soul Feast': { targets: [S.opponent('Which player loses 4 life?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.loseLife(t.id, 4); await G.gainLife(item.controller, 4); await say(G, `Soul Feast drains 4 life.`); }, ai: { kind: 'drain', amount: 4 } },
    'No Rest for the Wicked': { abilities: [{ label: 'Return creatures that died this turn (sacrifice)', sac: true, effect: async (G, item) => {
      const pid = item.controller, cs = G.P(pid).graveyard.filter(c => G.isCreature(c) && c.flags.diedTurn === G.turn); for (const c of cs) G.rawMove(c, 'hand'); await say(G, `${cs.length} creature card(s) return to hand.`);
    }, ai: 'norest' }], triggers: [(G, self, ev) => (ev.type === 'dies' && ev.card.owner === self.controller && self.zone === 'battlefield') ? { quiet: true, text: '', resolve: async () => { ev.card.flags.diedTurn = G.turn; } } : null] },
    'Chime of Night': { ...aura(null), triggers: [leavesToGy('Destroy target nonblack creature.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, { targets: [hostileCr('Destroy which nonblack creature?', { filter: (G, c) => !G.isColor(c, 'B') })] })], ai: { kind: 'auraGood' } },
    'Twisted Experiment': aura({ p: 3, t: -1 }, { ai: { kind: 'auraGood' } }),
    // ---------- red / blue (Battle Surge) ----------
    'Goblin Marshal': { triggers: [etb('Create two 1/1 Goblins.', async (G, item, self) => { await G.createTokens(self.controller, { name: 'Goblin', p: 1, t: 1, colors: ['R'], sub: ['Goblin'] }, 2); }),
      dies('Create two 1/1 Goblins.', async (G, item, self) => { await G.createTokens(self.controller, { name: 'Goblin', p: 1, t: 1, colors: ['R'], sub: ['Goblin'] }, 2); })] },
    'Keldon Champion': { triggers: [etb('It deals 3 damage to target player.', async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 3); }, { targets: [{ prompt: '3 damage to which player?', kind: 'player', hostile: true }] })] },
    'Kingfisher': { triggers: [dies('Draw a card.', async (G, item, self) => { await G.draw(self.controller, 1); })] },
    'Mark of Fury': { ...aura({ kw: ['haste'] }), triggers: [endStep('Return Mark of Fury to its owner\'s hand.', async (G, self) => { await G.bounce(self); })], ai: { kind: 'auraGood' } },
    'Parch': { modes: [
      { label: '2 damage to any target', targets: [{ prompt: '2 damage to what?', kind: 'any', hostile: true, dmg: 2 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 2); } },
      { label: '4 damage to target blue creature', targets: [hostileCr('4 damage to which blue creature?', { filter: (G, c) => G.isColor(c, 'U'), dmg: 4 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 4); } },
    ], ai: { kind: 'burn', amount: 2 } },
    'Thieving Magpie': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.target && ev.target.life !== undefined && ev.target.id !== self.controller) ? { text: 'Draw a card.', resolve: async (G2) => { await G2.draw(self.controller, 1); } } : null] },
    'Trumpet Blast': { castIf: (G) => !!G.combat, resolve: async (G) => { for (const e of (G.combat ? G.combat.attackers : [])) G.pump(e.c, 2, 0); await say(G, 'Attacking creatures get +2/+0.'); }, ai: { kind: 'combatpump' } },
    'Urza\'s Incubator': { asEnters: async (G, self) => { self.flags.type = await chooseTypeFrom(G, self.controller, self.controller, 'Urza\'s Incubator: creature spells of which type cost {2} less?'); await say(G, `Urza's Incubator: ${self.flags.type} spells cost {2} less.`); },
      reduce: (G, s, card) => (s.flags.type && G.isCreature(card) && card.def.sub.includes(s.flags.type)) ? 2 : 0, ai: { kind: 'artifact', score: 6 } },
    'Aether Sting': { triggers: [(G, self, ev) => (ev.type === 'cast' && ev.controller !== self.controller && self.zone === 'battlefield' && !ev.noncreature) ? { text: 'Aether Sting deals 1 damage to that player.', resolve: async (G2) => { await G2.damage(self, G2.P(ev.controller), 1); } } : null], ai: { kind: 'enchantment', score: 6 } },
    'Ghitu War Cry': { abilities: [{ label: '+1/+0 ({R})', cost: { g: 0, R: 1 }, targets: [S.myCreature('Which creature gets +1/+0?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 0); }, ai: 'warcry' }] },
    'Fatigue': { targets: [S.opponent('Which player skips their next draw step?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.P(t.id).skipDraw = (G.P(t.id).skipDraw || 0) + 1; await say(G, `${t.name} will skip their next draw.`); } }, ai: { kind: 'fatigue' } },
    // ---------- blue / white (Radiant's Revenge, Time Drain, Enchanter) ----------
    'Miscalculation': { targets: [counterTarget()], resolve: async (G, item) => {
      const t = item.targets[0] && item.targets[0].o; if (!t || !G.stack.includes(t)) return;
      const plan = G.planPayment(t.controller, { g: 2 });
      if (plan && await G.ask(t.controller, { type: 'yesno', prompt: `Pay {2} or ${t.name} is countered?`, kind: 'paymana' })) { await G.payPlan(plan); await say(G, `${G.P(t.controller).name} pays {2}.`); } else await G.counter(t);
    }, ai: { kind: 'counterspell', filter: () => true } },
    'Intervene': { targets: [counterTarget((G, s) => (s.targets || []).some(x => x && x.o && x.o.def && G.isCreature(x.o)))], resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t)) await G.counter(t); }, ai: { kind: 'counterspell', filter: () => true } },
    'Quash': { targets: [counterTarget((G, s) => G.isType(s.card, 'Instant') || G.isType(s.card, 'Sorcery'))], resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t) && await G.counter(t)) { if (t.card.zone === 'graveyard') G.rawMove(t.card, 'exile'); await exileAllNamed(G, t.card); } }, ai: { kind: 'counterspell', filter: (G, c) => G.isType(c, 'Instant') || G.isType(c, 'Sorcery') } },
    'Opal Champion': { triggers: [(G, self, ev) => (ev.type === 'cast' && ev.controller !== self.controller && !ev.noncreature && self.zone === 'battlefield' && !self.flags.animated) ? { text: 'Opal Champion becomes a 3/3 Knight with first strike.', resolve: async (G2) => {
      if (self.zone !== 'battlefield' || self.flags.animated) return; self.flags.animated = { p: 3, t: 3, sub: ['Knight'], kw: ['first strike'], replace: true, permanent: true }; self.sick = true; G2.onUpdate(); await say(G2, 'Opal Champion becomes a 3/3 Knight with first strike.');
    } } : null] },
    'Opportunity': { targets: [S.player('Which player draws four cards?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.draw(t.id, 4); await say(G, `${t.name} draws four cards.`); } }, ai: { kind: 'draw' } },
    'Radiant\'s Dragoons': { triggers: [etb('You gain 5 life.', async (G, item, self) => { await G.gainLife(self.controller, 5); })] },
    'Raven Familiar': { triggers: [etb('Look at the top three; take one.', async (G, item, self) => {
      const pid = self.controller, top = G.P(pid).library.slice(0, 3); if (!top.length) return;
      const pick = await G.ask(pid, { type: 'card', prompt: 'Raven Familiar: put one into your hand', options: top, kind: 'impulse' }); const c = top.includes(pick) ? pick : top[0];
      G.rawMove(c, 'hand'); for (const x of top.filter(y => y !== c)) { const lib = G.P(pid).library; lib.splice(lib.indexOf(x), 1); lib.push(x); } await say(G, `${G.P(pid).name} takes a card.`);
    })] },
    'Ring of Gix': { abilities: [{ label: 'Tap an artifact, creature or land ({1}, T)', cost: { g: 1 }, tap: true, targets: [{ prompt: 'Tap what?', kind: 'perm', hostile: true, filter: (G, c) => !c.tapped && (G.isCreature(c) || G.isLand(c) || G.isType(c, 'Artifact')) }],
      effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.tap(t); G.onUpdate(); await say(G, `${t.name} is tapped.`); } }, ai: 'tapper' }], ai: { kind: 'artifact', score: 5 } },
    'Sustainer of the Realm': { triggers: [(G, self, ev) => (ev.type === 'blocks' && ev.card === self) ? { text: '+0/+2.', quiet: true, resolve: async (G2) => { G2.pump(self, 0, 2); } } : null] },
    'Thornwind Faeries': { abilities: [{ label: '1 damage to any target', tap: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 1); }, ai: 'ping' }] },
    'Urza\'s Blueprints': { abilities: [{ label: 'Draw a card', tap: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'drawtap' }], ai: { kind: 'artifact', score: 8 } },
    'Vigilant Drake': { abilities: [{ label: 'Untap ({2}{U})', cost: { g: 2, U: 1 }, cond: (G, c) => c.tapped, effect: async (G, item, self) => { self.tapped = false; G.onUpdate(); }, ai: 'untapself' }] },
    'Anthroplasm': { asEnters: async (G, self) => { await G.addCounters(self, 2); },
      abilities: [{ label: 'Reset to X counters ({X}, T)', tap: true, xColor: 'g', effect: async (G, item, self) => { self.counters = item.data.x || 0; G.onUpdate(); await say(G, `Anthroplasm now has ${self.counters} +1/+1 counter(s).`); }, ai: 'anthroplasm' }] },
    'Archivist': { abilities: [{ label: 'Draw a card', tap: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'drawtap' }] },
    'Cloud of Faeries': { triggers: [etb('Untap up to two lands.', async (G, item, self) => { await untapLands(G, self.controller, 2); })] },
    'Walking Sponge': { abilities: [{ label: 'A creature loses flying, first strike or trample', tap: true, targets: [hostileCr('Which creature?')], effect: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const opts = ['FLYING', 'FIRST STRIKE', 'TRAMPLE'].filter(k => G.hasKW(t, k.toLowerCase())); if (!opts.length) return;
      const k = opts.length === 1 ? opts[0] : await G.ask(item.controller, { type: 'choice', prompt: `${t.name} loses which ability?`, options: opts, kind: 'sponge' });
      if (k === 'FLYING') t.flags.turn_noFly = true; else if (k === 'FIRST STRIKE') t.flags.turn_noFS = true; else t.flags.turn_noTrample = true; G.onUpdate(); await say(G, `${t.name} loses ${String(k).toLowerCase()}.`);
    }, ai: 'sponge' }] },
    'Frantic Search': { resolve: async (G, item) => { const pid = item.controller; await G.draw(pid, 2); await G.discard(pid, 2); await untapLands(G, pid, 3); }, ai: { kind: 'draw' } },
    'Snap': { targets: [hostileCr('Return which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await say(G, `${t.name} returns to its owner's hand.`); } await untapLands(G, item.controller, 2); }, ai: { kind: 'bounce' } },
    'Exhaustion': { targets: [S.opponent('Whose creatures and lands stay tapped?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; for (const c of G.perms(t.id)) if (G.isCreature(c) || G.isLand(c)) c.flags.noUntapNext = true; await say(G, `${t.name}'s creatures and lands won't untap next turn.`); }, ai: { kind: 'exhaustion' } },
    'Mantis Engine': { abilities: [{ label: 'Flying ({2})', cost: { g: 2 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['flying']); }, ai: 'flyself' }, { label: 'First strike ({2})', cost: { g: 2 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['first strike']); }, ai: 'knightpump' }] },
    'Fledgling Osprey': { kwIf: (G, c) => G.battlefield.some(a => a.attachedTo === c && G.hasSub(a, 'Aura')) ? ['flying'] : null },
    'Metathran Elite': { kwIf: (G, c) => G.battlefield.some(a => a.attachedTo === c && G.hasSub(a, 'Aura')) ? ['unblockable'] : null },
    'Thran Golem': enchantedBonus({ p: 2, t: 2, kw: ['flying', 'first strike', 'trample'] }),
    'Rayne, Academy Chancellor': { triggers: [(G, self, ev) => (((ev.type === 'targeted' && ev.card.controller === self.controller) || (ev.type === 'targetedPlayer' && ev.pid === self.controller)) && ev.item && ev.item.controller !== self.controller && self.zone === 'battlefield') ? { text: 'You may draw a card.', resolve: async (G2) => {
      const pid = self.controller, may = (prompt) => G2.ask(pid, { type: 'yesno', prompt, kind: 'maydraw', card: self });
      if (await may('Rayne: draw a card?')) { await G2.draw(pid, 1); await say(G2, `Rayne: ${G2.P(pid).name} draws a card.`); }
      if (G2.battlefield.some(a => a.attachedTo === self && G2.hasSub(a, 'Aura')) && await may('Rayne is enchanted: draw an additional card?')) { await G2.draw(pid, 1); await say(G2, `Rayne: ${G2.P(pid).name} draws an additional card.`); }
    } } : null] },
    'Archery Training': { ...aura(null), triggers: [upkeep('You may put an arrow counter on Archery Training.', async (G, self) => { G.addCtr(self, 'arrow', 1); }, true)],
      static: (G, self, c) => self.attachedTo === c ? { abilities: [{ label: 'Shoot an attacker or blocker (T)', tap: true, targets: [hostileCr('Shoot which attacking or blocking creature?', { filter: (G2, x) => G2.isAttacking(x) || G2.isBlocking(x) })],
        effect: async (G2, item, src) => { const t = G2.tv(item, 0), n = G2.ctrOf(self, 'arrow'); if (t && n) { await G2.damage(src, t, n); await say(G2, `${src.name} shoots ${t.name} for ${n}.`); } }, ai: 'combatping' }] } : null, ai: { kind: 'auraGood' } },
    'Capashen Standard': { ...aura({ p: 1, t: 1 }), abilities: [{ label: 'Draw a card ({2}, sacrifice)', cost: { g: 2 }, sac: true, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'never' }], ai: { kind: 'auraGood' } },
    'Mask of Law and Grace': aura({ kw: ['pro:B', 'pro:R'] }, { ai: { kind: 'auraGood' } }),
    'Private Research': { ...aura(null), triggers: [upkeep('You may put a page counter on Private Research.', async (G, self) => { G.addCtr(self, 'page', 1); }, true),
      (G, self, ev) => (ev.type === 'dies' && self._host && ev.card === self._host) ? { text: 'Draw a card for each page counter.', resolve: async (G2) => { const n = G2.ctrOf(self, 'page'); if (n) { await G2.draw(self.controller, n); await say(G2, `Private Research draws ${n}.`); } } } : null,
      (G, self, ev) => (ev.type === 'etb' && ev.card === self) ? { quiet: true, text: '', resolve: async () => { self._host = self.attachedTo; } } : null], ai: { kind: 'auraGood' } },
    'Sigil of Sleep': { ...aura(null), triggers: [(G, self, ev) => (ev.type === 'damage' && self.attachedTo && ev.source === self.attachedTo && ev.target && ev.target.life !== undefined) ? { text: 'Return target creature that player controls to its owner\'s hand.',
      targets: [{ prompt: 'Return which creature?', kind: 'creature', filter: (G2, c) => c.controller === ev.target.id }], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) { await G2.bounce(t); await say(G2, `${t.name} returns to its owner's hand.`); } } } : null], ai: { kind: 'auraGood' } },
  });
}
if (typeof module !== 'undefined') module.exports = { addULG };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addULG(IMPL, { S, etb });
