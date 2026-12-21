// ===================== Card implementations: Urza's Saga =====================
// Theme decks first (Sleeper, Special Delivery, The Plague, Tombstone); the rest of the set
// is added further down as the booster pool grows.
'use strict';
function addUSG(IMPL, H) {
  const { S, etb } = H;
  const add = (o) => Object.assign(IMPL, o);
  const say = (G, s) => G.msg(s);
  const leaves = (text, resolve, opts = {}) => (G, self, ev) => (ev.type === 'leaves' && ev.card === self && (!opts.to || ev.to === opts.to)) ? { text, resolve, targets: opts.targets } : null;
  const returnsToHand = leaves('Return it to its owner\'s hand.', async (G, item, self) => { if (self.zone === 'graveyard') { G.rawMove(self, 'hand'); await say(G, `${self.name} returns to its owner's hand.`); } }, { to: 'graveyard' });
  const upkeepMine = (text, resolve, opts = {}) => (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && (!opts.cond || opts.cond(G, self))) ? { text, resolve, quiet: opts.quiet } : null;
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const enchTarget = (prompt, extra = {}) => ({ prompt, kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Enchantment'), ...extra });
  const artTarget = (prompt, extra = {}) => ({ prompt, kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact'), ...extra });
  const destroyT = (i = 0, noRegen = false) => async (G, item) => { const t = G.tv(item, i); if (!t) return; if (noRegen) t.flags.noRegenTurn = true; await G.destroy(t, { noRegen }); await say(G, `${t.name} is destroyed.`); };
  const dmgT = (n, i = 0) => async (G, item, card) => { const t = G.tv(item, i); const k = typeof n === 'function' ? n(G, item) : n; if (t) { await G.damage(card, t, k); await say(G, `${card.name} deals ${k} damage to ${t.name}.`); } };
  const aura = (fx, extra = {}) => ({ static: (G, self, c) => self.attachedTo === c ? (typeof fx === 'function' ? fx(G, self, c) : fx) : null, ...extra });
  // "Sleeper" enchantments: when an opponent casts the right spell, become a creature for good
  const sleeper = (spec, cond = (G, ev) => G.isCreature(ev.card)) => ({
    triggers: [(G, self, ev) => (ev.type === 'cast' && ev.controller !== self.controller && self.zone === 'battlefield' && !self.flags.animated && G.isType(self, 'Enchantment') && cond(G, ev)) ? { text: `It becomes a ${spec.p}/${spec.t} ${spec.sub.join(' ')} creature.`, resolve: async (G2) => {
      if (self.zone !== 'battlefield' || self.flags.animated || !G2.isType(self, 'Enchantment')) return;
      const kw = (spec.kw || []).concat(spec.proFromSpell ? ev.colors.map(c => 'pro:' + c) : []);
      self.flags.animated = { p: spec.p, t: spec.t, sub: spec.sub, kw, replace: true, permanent: true }; self.sick = true;
      await say(G2, `${self.name} awakens as a ${spec.p}/${spec.t} ${spec.sub.join(' ')}!`); G2.onUpdate();
    } } : null],
    ai: { kind: 'artifact', score: 22 },
  });
  const KNIGHT = { name: 'Knight', p: 2, t: 2, colors: ['W'], sub: ['Knight'] };
  const isEnch = (G, c) => G.isType(c, 'Enchantment');

  add({
    // ================= SLEEPER (mono-W enchantments) =================
    'Angelic Page': { abilities: [{ label: 'Attacker/blocker +1/+1 (T)', tap: true, targets: [{ prompt: 'Which attacking or blocking creature gets +1/+1?', kind: 'creature', filter: (G, c) => G.isAttacking(c) || G.isBlocking(c) }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); }, ai: 'combatpump' }] },
    "Barrin's Codex": {
      triggers: [upkeepMine('Put a page counter on it.', async (G2, item, self) => { G2.addCtr(self, 'page', 1); G2.log(`Barrin's Codex: ${self.ctr.page} page counters.`); }, { quiet: true })],
      abilities: [{ label: 'Draw X cards ({4}, T, sacrifice)', cost: { g: 4 }, tap: true, sac: true, effect: async (G, item) => { const n = item.data.pages || 0; await G.draw(item.controller, n); await say(G, `${G.P(item.controller).name} draws ${n} cards.`); }, ai: 'codex', capture: (G, c) => ({ pages: c.ctr.page || 0 }) }],
      ai: { kind: 'artifact', score: 18 },
    },
    'Brilliant Halo': aura({ p: 1, t: 2 }, { triggers: [returnsToHand], ai: { kind: 'auraBuff' } }),
    'Clear': { targets: [enchTarget('Destroy which enchantment?')], resolve: destroyT(), ai: { kind: 'brokenwings' } },
    'Disenchant': { targets: [{ prompt: 'Destroy which artifact or enchantment?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') || isEnch(G, c) }], resolve: destroyT(), ai: { kind: 'brokenwings' } },
    'Dragon Blood': { abilities: [{ label: '+1/+1 counter ({3}, T)', cost: { g: 3 }, tap: true, targets: [S.myCreature('Put a +1/+1 counter on which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, ai: 'counter' }], ai: { kind: 'artifact', score: 16 } },
    'Endoskeleton': {
      mayStayTapped: true,
      abilities: [{ label: 'Creature gets +0/+3 while tapped ({2}, T)', cost: { g: 2 }, tap: true, targets: [S.myCreature('Which creature gets +0/+3?')], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield') { self.flags.locking = t; await say(G, `${t.name} gets +0/+3 while Endoskeleton stays tapped.`); } }, ai: 'endo' }],
      static: (G, self, c) => (self.tapped && self.flags.locking === c) ? { t: 3 } : null,
      ai: { kind: 'artifact', score: 14 },
    },
    'Humble': { targets: [hostileCr('Humble which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_blank = true; t.mods.push({ base: { p: 0, t: 1 } }); await say(G, `${t.name} becomes a 0/1 with no abilities.`); G.onUpdate(); } }, ai: { kind: 'ovinize' } },
    'Monk Idealist': { triggers: [etb('Return target enchantment card from your graveyard to your hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to hand.`); } }, { targets: [{ prompt: 'Return which enchantment card?', kind: 'gy', optional: true, filter: (G, c, pid) => c.owner === pid && isEnch(G, c) }] })] },
    'Monk Realist': { triggers: [etb('Destroy target enchantment.', destroyT(), { targets: [enchTarget('Destroy which enchantment?', { optional: true })] })] },
    'Opal Caryatid': sleeper({ p: 2, t: 2, sub: ['Soldier'] }),
    'Opal Gargoyle': sleeper({ p: 2, t: 2, sub: ['Gargoyle'], kw: ['flying'] }),
    'Opal Titan': sleeper({ p: 4, t: 4, sub: ['Giant'], proFromSpell: true }),
    'Opal Acrolith': { ...sleeper({ p: 2, t: 4, sub: ['Soldier'] }), abilities: [{ label: 'Become an enchantment again ({0})', cost: { g: 0 }, cond: (G, c) => !!c.flags.animated, effect: async (G, item, self) => { delete self.flags.animated; await say(G, 'Opal Acrolith becomes an enchantment again.'); G.onUpdate(); }, ai: 'acrolith' }] },
    'Sanctum Custodian': { abilities: [{ label: 'Prevent the next 2 damage (T)', tap: true, targets: [{ prompt: 'Protect what?', kind: 'any' }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.prevent = (t.prevent || 0) + 2; await say(G, `The next 2 damage to ${t.name} will be prevented.`); } }, ai: 'custodian' }] },
    "Serra's Embrace": aura({ p: 2, t: 2, kw: ['flying', 'vigilance'] }, { ai: { kind: 'auraBuff' } }),
    'Songstitcher': { abilities: [{ label: 'Prevent a flier\'s combat damage ({1}{W})', cost: { g: 1, W: 1 }, targets: [hostileCr('Which attacking flier?', { filter: (G, c) => G.isAttacking(c) && G.hasKW(c, 'flying') })], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_noCombatDealt = true; await say(G, `${t.name} will deal no combat damage this turn.`); } }, ai: 'songstitch' }] },
    'Waylay': { flash: true, resolve: async (G, item) => { const ks = await G.createTokens(item.controller, KNIGHT, 3); for (const k of ks) k.flags.cleanupExile = true; }, ai: { kind: 'waylay' } },

    // ================= SPECIAL DELIVERY (R/G big creatures) =================
    'Argothian Wurm': { triggers: [etb('Any player may sacrifice a land to put it on top of its owner\'s library.', async (G, item, self) => {
      const opp = G.opp(item.controller); if (self.zone !== 'battlefield' || !G.lands(opp).length) return;
      if (await G.ask(opp, { type: 'yesno', prompt: 'Sacrifice a land to put Argothian Wurm on top of its owner\'s library?', kind: 'wurmland', card: self })) {
        const ls = G.lands(opp); const l = await G.ask(opp, { type: 'card', prompt: 'Sacrifice a land', options: ls, kind: 'sacCost' });
        await G.sacrifice(ls.includes(l) ? l : ls[0]); if (self.zone === 'battlefield') { await G.move(self, 'library'); await say(G, 'Argothian Wurm goes back on top of its owner\'s library.'); }
      }
    })] },
    'Wild Dogs': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && G.P(0).life !== G.P(1).life) ? { text: 'The player with the most life gains control of Wild Dogs.', resolve: async (G2) => { const top = G2.P(0).life > G2.P(1).life ? 0 : 1; if (self.zone === 'battlefield' && self.controller !== top) { self.controller = top; await say(G2, `${G2.P(top).name} gains control of Wild Dogs.`); G2.onUpdate(); } } } : null] },
    'Heat Ray': { targets: [hostileCr('X damage to which creature?')], resolve: dmgT((G, item) => item.x), ai: { kind: 'xdamage' } },
    'Scrap': { targets: [artTarget('Destroy which artifact?')], resolve: destroyT(), ai: { kind: 'brokenwings' } },
    'Shower of Sparks': { targets: [hostileCr('1 damage to which creature?', { dmg: 1 }), S.opponent('1 damage to which player?')], resolve: async (G, item, card) => { const a = G.tv(item, 0), b = G.tv(item, 1); if (a) await G.damage(card, a, 1); if (b) await G.damage(card, b, 1); await say(G, 'Shower of Sparks deals 1 damage twice.'); }, ai: { kind: 'damage', amount: 1 } },
    'Symbiosis': { targets: [S.creature('First creature to get +2/+2?'), S.creature('Second creature to get +2/+2?')], resolve: async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) G.pump(t, 2, 2); } await say(G, 'Two creatures get +2/+2.'); }, ai: { kind: 'pump', p: 2, t: 2 } },
    'Arc Lightning': { targets: [{ prompt: 'Arc Lightning: first target', kind: 'any', hostile: true, dmg: 3 }, { prompt: 'Second target (optional)', kind: 'any', hostile: true, optional: true }, { prompt: 'Third target (optional)', kind: 'any', hostile: true, optional: true }], resolve: async (G, item, card) => { await G.divideDamage(item.controller, card, 3, [0, 1, 2].map(i => G.tv(item, i))); await say(G, 'Arc Lightning crackles across the battlefield.'); }, ai: { kind: 'damage', amount: 3 } },
    'Hush': { resolve: async (G) => { const es = G.battlefield.filter(c => isEnch(G, c)); for (const c of es) await G.destroy(c); await say(G, 'All enchantments are destroyed.'); }, ai: { kind: 'hush' } },
    'Jagged Lightning': { targets: [hostileCr('3 damage to which creature?', { dmg: 3 }), hostileCr('3 damage to which other creature?', { dmg: 3 })], resolve: async (G, item, card) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) await G.damage(card, t, 3); } await say(G, 'Jagged Lightning strikes twice.'); }, ai: { kind: 'damage', amount: 3 } },
    'Wildfire': { resolve: async (G, item, card) => {
      for (const pid of [G.active, G.opp(G.active)]) for (let i = 0; i < 4; i++) { const ls = G.lands(pid); if (!ls.length) break; const l = await G.ask(pid, { type: 'card', prompt: `Sacrifice a land (${4 - i} left)`, options: ls, kind: 'sacCost' }); await G.sacrifice(ls.includes(l) ? l : ls[0]); }
      for (const c of G.creatures()) await G.damage(card, c, 4); await say(G, 'Wildfire scorches the land and deals 4 damage to each creature.');
    }, ai: { kind: 'wildfire' } },
    'Fiery Mantle': aura((G, self) => ({ abilities: [{ label: '+1/+0 ({R})', cost: { g: 0, R: 1 }, effect: async (G2, item, s) => { G2.pump(s, 1, 0); }, ai: 'firebreath' }] }), { triggers: [returnsToHand], ai: { kind: 'auraBuff' } }),
    'Hidden Ancients': sleeper({ p: 5, t: 5, sub: ['Treefolk'] }, (G, ev) => G.isType(ev.card, 'Enchantment')),
    'Hidden Spider': sleeper({ p: 3, t: 5, sub: ['Spider'], kw: ['reach'] }, (G, ev) => G.isCreature(ev.card) && (ev.card.im.kw || []).includes('flying')),
    "Shiv's Embrace": aura((G, self) => ({ p: 2, t: 2, kw: ['flying'], abilities: [{ label: '+1/+0 ({R})', cost: { g: 0, R: 1 }, effect: async (G2, item, s) => { G2.pump(s, 1, 0); }, ai: 'firebreath' }] }), { ai: { kind: 'auraBuff' } }),
    'Torch Song': {
      triggers: [upkeepMine('Put a verse counter on it.', async (G2, item, self) => { G2.addCtr(self, 'verse', 1); G2.log(`Torch Song: ${self.ctr.verse} verse counters.`); }, { quiet: true })],
      abilities: [{ label: 'X damage to any target ({2}{R}, sacrifice)', cost: { g: 2, R: 1 }, sac: true, targets: [{ prompt: 'Torch Song deals damage to what?', kind: 'any', hostile: true }], effect: async (G, item, self) => { const t = G.tv(item, 0), n = item.data.verses || 0; if (t) { await G.damage(self, t, n); await say(G, `Torch Song deals ${n} damage to ${t.name}.`); } }, ai: 'torchsong', capture: (G, c) => ({ verses: c.ctr.verse || 0 }) }],
      ai: { kind: 'artifact', score: 18 },
    },
    'Thran Turbine': { triggers: [upkeepMine('Add {C}{C} (abilities only).', async (G2, item, self) => { G2.addPool(self.controller, 'C', 2); }, { quiet: true })], ai: { kind: 'artifact', score: 4 } },

    // ================= THE PLAGUE (W/B Pestilence) =================
    'Blood Vassal': { manaFor: () => ({ col: 'B', n: 2, pri: 9 }), manaNoTap: true, sacOnMana: true },
    'Flesh Reaver': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.source === self && (ev.target.life === undefined || ev.target.id !== self.controller)) ? { text: `It deals ${ev.n} damage to you.`, resolve: async (G2) => { await G2.damage(self, G2.P(self.controller), ev.n); } } : null] },
    'Sanctum Guardian': { abilities: [{ label: 'Prevent a source\'s next damage (sacrifice)', sac: true, effect: async (G, item) => { const srcs = G.battlefield.filter(c => c.controller !== item.controller && (G.isCreature(c) || c.im.abilities)); if (!srcs.length) return; const s = await G.ask(item.controller, { type: 'card', prompt: 'Choose a damage source', options: srcs, kind: 'dirgeSource' }); const pick = srcs.includes(s) ? s : srcs[0]; pick.flags.turn_preventNext = true; await say(G, `The next damage from ${pick.name} this turn will be prevented.`); }, ai: 'guardian' }] },
    'Silent Attendant': { abilities: [{ label: 'Gain 1 life (T)', tap: true, effect: async (G, item) => { await G.gainLife(item.controller, 1); }, ai: 'lifetap' }] },
    'Unworthy Dead': { abilities: [{ label: 'Regenerate ({B})', cost: { g: 0, B: 1 }, effect: async (G, item, self) => { self.regen++; await say(G, 'Unworthy Dead will regenerate.'); }, ai: 'regen' }] },
    'Wall of Junk': { triggers: [(G, self, ev) => (ev.type === 'blocks' && ev.card === self) ? { text: 'Return it to its owner\'s hand at end of combat.', quiet: true, resolve: async (G2) => { G2.endCombatFns = G2.endCombatFns || []; G2.endCombatFns.push(async (G3) => { if (self.zone === 'battlefield') { await G3.move(self, 'hand'); await say(G3, 'Wall of Junk returns to its owner\'s hand.'); } }); } } : null] },
    'Expunge': { targets: [hostileCr('Destroy which nonartifact, nonblack creature?', { filter: (G, c) => !G.isType(c, 'Artifact') && !G.isColor(c, 'B') })], resolve: destroyT(0, true), ai: { kind: 'removal' } },
    'Befoul': { targets: [{ prompt: 'Destroy which land or nonblack creature?', kind: 'perm', hostile: true, filter: (G, c) => G.isLand(c) || (G.isCreature(c) && !G.isColor(c, 'B')) }], resolve: destroyT(0, true), ai: { kind: 'removal' } },
    'Corrupt': { targets: [{ prompt: 'Corrupt deals damage to what?', kind: 'any', hostile: true }], resolve: async (G, item, card) => { const t = G.tv(item, 0); const n = G.perms(item.controller).filter(l => G.hasSub(l, 'Swamp')).length; if (!t) return; const d = await G.damage(card, t, n); await say(G, `Corrupt deals ${d} damage to ${t.name}.`); if (d) await G.gainLife(item.controller, d); }, ai: { kind: 'corrupt' } },
    'Pariah': { pariah: true, ai: { kind: 'auraBad', pariah: true }, auraTarget: { prompt: 'Enchant which creature with Pariah?', kind: 'creature', filter: (G, c, pid) => c.controller === pid } },
    'Pestilence': {
      abilities: [{ label: '1 damage to each creature and player ({B})', cost: { g: 0, B: 1 }, effect: async (G, item, self) => { for (const c of G.creatures()) await G.damage(self, c, 1); for (const p of G.players) await G.damage(self, p, 1); await say(G, 'Pestilence deals 1 damage to each creature and each player.'); }, ai: 'pestilence' }],
      triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield' && !G.creatures().length) ? { text: 'No creatures: sacrifice Pestilence.', resolve: async (G2) => { if (self.zone === 'battlefield' && !G2.creatures().length) { await G2.sacrifice(self); await say(G2, 'Pestilence is sacrificed.'); } } } : null],
      ai: { kind: 'artifact', score: 24 },
    },
    'Rune of Protection: Black': { abilities: [{ label: 'Prevent the next black damage to you ({W})', cost: { g: 0, W: 1 }, effect: async (G, item) => { const p = G.P(item.controller); p.runes = p.runes || {}; p.runes.B = (p.runes.B || 0) + 1; await say(G, 'The next damage from a black source this turn will be prevented.'); }, ai: 'rune' }], ai: { kind: 'artifact', score: 8 } },
    'Sicken': aura({ p: -1, t: -1 }, { ai: { kind: 'auraBad', shrink: 1 } }),
    'Worship': { worship: true, ai: { kind: 'artifact', score: 20 } },
    "Urza's Armor": { armor: 1, ai: { kind: 'artifact', score: 12 } },

    // ================= TOMBSTONE (U/B reanimation) =================
    'Exhume': { resolve: async (G, item) => { for (const pid of [G.active, G.opp(G.active)]) { const cs = G.P(pid).graveyard.filter(c => G.isCreature(c)); if (!cs.length) continue; const c = await G.ask(pid, { type: 'card', prompt: 'Return which creature card to the battlefield?', options: cs, kind: 'regrow' }); const pick = cs.includes(c) ? c : cs[0]; await G.move(pick, 'battlefield', { controller: pid }); await say(G, `${pick.name} returns to the battlefield.`); } }, ai: { kind: 'exhume' } },
    'Abyssal Horror': { triggers: [etb('Target player discards two cards.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.discard(t.id, 2); }, { targets: [S.opponent('Who discards two cards?')] })] },
    'Phyrexian Ghoul': { abilities: [{ label: '+2/+2 (sacrifice a creature)', costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, effect: async (G, item, self) => { G.pump(self, 2, 2); }, ai: 'sacgrow' }] },
    'Stern Proctor': { triggers: [etb('Return target artifact or enchantment to its owner\'s hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to its owner's hand.`); } }, { targets: [{ prompt: 'Bounce which artifact or enchantment?', kind: 'perm', hostile: true, optional: true, filter: (G, c) => G.isType(c, 'Artifact') || isEnch(G, c) }] })] },
    'Turnabout': { targets: [S.player('Target player')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return;
      const mine = t.id === item.controller;
      const types = ['ARTIFACT', 'CREATURE', 'LAND'];
      const ty = await G.ask(item.controller, { type: 'choice', prompt: 'Turnabout: choose a type', options: types, kind: 'turnaboutType' });
      const typ = { ARTIFACT: 'Artifact', CREATURE: 'Creature', LAND: 'Land' }[ty] || 'Creature';
      const mode = await G.ask(item.controller, { type: 'choice', prompt: 'Tap or untap them?', options: ['TAP', 'UNTAP'], kind: 'turnaboutMode', mine });
      const untap = mode === 'UNTAP';
      for (const c of G.perms(t.id)) if (G.isType(c, typ)) c.tapped = !untap;
      await say(G, `Turnabout ${untap ? 'untaps' : 'taps'} all ${typ.toLowerCase()}s ${t.name} controls.`); G.onUpdate();
    }, ai: { kind: 'turnabout' } },
    'Somnophore': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.target.life !== undefined) ? { text: 'Tap target creature that player controls; it stays tapped while Somnophore remains.', targets: [{ prompt: 'Put which creature to sleep?', kind: 'creature', hostile: true, filter: (G2, c) => c.controller === ev.target.id }], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) { t.tapped = true; t.flags.heldBy = self; await say(G2, `${t.name} falls into a deep sleep.`); } } } : null] },
    'Power Sink': { targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s, pid) => s.controller !== pid }], resolve: async (G, item) => {
      const s = G.tv(item, 0); if (!s) return; const x = item.x; const plan = G.planPayment(s.controller, { g: x });
      if (plan && x >= 0 && await G.ask(s.controller, { type: 'yesno', prompt: `Pay {${x}} or ${s.name} is countered?`, kind: 'paymana' })) { await G.payPlan(plan); await say(G, `${G.P(s.controller).name} pays {${x}}.`); return; }
      await G.counter(s); for (const l of G.lands(s.controller)) l.tapped = true; G.P(s.controller).pool = {}; await say(G, `${G.P(s.controller).name} taps all their lands.`);
    }, ai: { kind: 'counterspell', filter: () => true } },
    'Rescind': { targets: [{ prompt: 'Return which permanent?', kind: 'perm', hostile: true, filter: (G, c, pid) => c.controller !== pid }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to its owner's hand.`); } }, ai: { kind: 'removal' } },
    'Wizard Mentor': { abilities: [{ label: 'Return it and a creature you control (T)', tap: true, targets: [S.myCreature('Return which creature with Wizard Mentor?')], effect: async (G, item, self) => { const t = G.tv(item, 0); if (self.zone === 'battlefield') await G.move(self, 'hand'); if (t && t.zone === 'battlefield') await G.move(t, 'hand'); await say(G, 'Wizard Mentor and its pupil return to hand.'); }, ai: 'mentor' }] },
    'Catalog': { resolve: async (G, item) => { await G.draw(item.controller, 2); await G.discard(item.controller, 1); }, ai: { kind: 'draw' } },
    'Confiscate': {
      auraTarget: { prompt: 'Confiscate which permanent?', kind: 'perm', hostile: true, filter: (G, c, pid) => c.controller !== pid }, enchantPerm: true,
      triggers: [etb('Gain control of the enchanted permanent.', async (G, item, self) => { const t = self.attachedTo; if (t && t.zone === 'battlefield') { self.flags.stolenFrom = t.controller; await G.gainControl(t, self.controller); await say(G, `${G.P(self.controller).name} gains control of ${t.name}.`); } }),
        leaves('Return control of the permanent.', async (G, item, self) => { for (const c of G.battlefield) if (c.flags.confiscatedBy === self || (c.controller !== c.owner && c.flags.confiscatedBy === undefined && false)) {} }),
      ],
      ai: { kind: 'auraBad', steal: true },
    },
    'Diabolic Servitude': {
      triggers: [
        etb('Return target creature card from your graveyard to the battlefield.', async (G, item, self) => { const t = G.tv(item, 0); if (!t || self.zone !== 'battlefield') return; await G.move(t, 'battlefield', { controller: item.controller }); self._servant = t; t._servedBy = self; t._servedVer = t.ver; await say(G, `${t.name} returns as Diabolic Servitude's servant.`); }, { targets: [S.myGyCreature('Return which creature card?')] }),
        (G, self, ev) => (ev.type === 'dies' && self._servant === ev.card && self.zone === 'battlefield') ? { text: 'Exile the servant and return Diabolic Servitude to its owner\'s hand.', resolve: async (G2) => { const t = ev.card; if (t.zone === 'graveyard') await G2.move(t, 'exile'); self._servant = null; if (self.zone === 'battlefield') await G2.move(self, 'hand'); await say(G2, 'Diabolic Servitude returns to its owner\'s hand.'); } } : null,
        (G, self, ev) => (ev.type === 'leaves' && ev.card === self && self._servant) ? { text: 'Exile the servant.', resolve: async (G2) => { const t = self._servant; self._servant = null; if (t && t.zone === 'battlefield') { await G2.move(t, 'exile'); await say(G2, `${t.name} is exiled.`); } } } : null,
      ],
      ai: { kind: 'reanimate' },
    },
    'Victimize': { targets: [S.myGyCreature('First creature card to return?'), S.myGyCreature('Second creature card to return?')], resolve: async (G, item) => {
      const cs = G.creatures(item.controller); if (!cs.length) return;
      const s = await G.ask(item.controller, { type: 'card', prompt: 'Sacrifice a creature', options: cs, kind: 'sacCost' }); await G.sacrifice(cs.includes(s) ? s : cs[0]);
      for (const i of [0, 1]) { const t = G.tv(item, i); if (t) { await G.move(t, 'battlefield', { controller: item.controller, tapped: true }); await say(G, `${t.name} returns to the battlefield tapped.`); } }
    }, ai: { kind: 'victimize' } },
    'Despondency': aura({ p: -2, t: 0 }, { triggers: [returnsToHand], ai: { kind: 'auraBad', shrink: 2 } }),
  });
  // Confiscate: give control back when it leaves (track the stolen permanent on the aura)
  IMPL['Confiscate'].triggers[1] = leaves('Return control of the permanent.', async (G, item, self) => {
    const t = self._stolen; self._stolen = null;
    if (t && t.zone === 'battlefield' && t.controller === self.controller) { t.controller = t.owner; await say(G, `${t.name} returns to ${G.P(t.owner).name}.`); G.onUpdate(); }
  });
  IMPL['Confiscate'].triggers[0] = etb('Gain control of the enchanted permanent.', async (G, item, self) => { const t = self.attachedTo; if (t && t.zone === 'battlefield') { self._stolen = t; await G.gainControl(t, self.controller); await say(G, `${G.P(self.controller).name} gains control of ${t.name}.`); } });
  if (typeof addUSG2 === 'function') addUSG2(IMPL, H);
}
if (typeof module !== 'undefined') module.exports = { addUSG };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addUSG(IMPL, { S, etb, attacks });
