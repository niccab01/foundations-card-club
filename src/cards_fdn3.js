// ===================== Foundations main set (booster cards) part 2: red, green, multicolor, artifacts, lands =====================
'use strict';

function addFDN3(IMPL, H0) {
  const fh = (typeof fdnHelpers !== 'undefined') ? fdnHelpers : require('./cards_fdn2.js').fdnHelpers;
  const H = fh(H0);
  const { S, etb, attacks, myCr, oppCr, anyCr, on, T, landfall, castIS, castNC, castBy, endStep, upkeep, beginCombat, raid, morbid, diesSelf, combatToPlayer, youAttack, otherEnters, lifeGain, power4, tok, isPerm, allMine, chooseMode, exileTopPlay, revealUntil } = H;
  const add = (o) => Object.assign(IMPL, o);
  const anyTgt = (prompt = 'Choose any target') => ({ prompt, kind: 'any', hostile: true });
  const copyHasteSac = async (G, pid, t) => { if (t) await G.createCopies(pid, t, 1, { kw: ['haste'], sacEnd: true }); };

  // ======================= RED =======================
  add({
    'Battlesong Berserker': { triggers: [youAttack('Target creature you control gets +1/+0 and gains menace.', async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 0, ['menace']); }, null, [myCr()])] },
    Boltwave: { resolve: async (G, item) => { await G.damage(item.card, G.P(G.opp(item.controller)), 3); await G.msg('Boltwave deals 3 damage to each opponent.'); }, ai: { kind: 'face', amount: 3 } },
    'Bulk Up': { flashback: { g: 4, R: 2 }, targets: [myCr('Double which creature\'s power?', { filter: null })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { const p = G.power(t); G.pump(t, Math.max(0, p), 0); await G.msg(`${t.name}'s power doubles.`); } }, ai: { kind: 'pump' } },
    'Chandra, Flameshaper': {
      loyalty: [
        { n: 2, label: 'Add {R}{R}{R}; exile 3, play one this turn', effect: async (G, item) => { G.addPool(item.controller, 'R', 3); await exileTopPlay(G, item.controller, 3, G.turn, true); }, ai: 'pwplus' },
        { n: 1, label: 'Hasty token copy of your creature', targets: [myCr('Copy which creature?')], effect: async (G, item) => { await copyHasteSac(G, item.controller, G.tv(item, 0)); }, ai: 'pwplus2', aiWhen: (G, pid) => G.canSorcery(pid) && G.creatures(pid).some(c => G.power(c) >= 3) },
        { n: -4, label: '8 damage divided among creatures/planeswalkers', targets: [1, 2, 3, 4].map(i => ({ prompt: `Target ${i} (B: done)`, kind: 'crpw', hostile: true, optional: i > 1 })), effect: async (G, item, self) => { const ts = [0, 1, 2, 3].map(i => G.tv(item, i)).filter(Boolean); await G.divideDamage(item.controller, self, 8, ts); }, ai: 'pwminus', aiWhen: (G, pid) => G.creatures(G.opp(pid)).some(c => value2(G, c) >= 5) },
      ],
    },
    'Courageous Goblin': { triggers: [attacks('+1/+0 and menace.', async (G, item, self) => { if (power4(G, item.controller)) G.pump(self, 1, 0, ['menace']); })] },
    'Crackling Cyclops': { triggers: [castNC('Crackling Cyclops gets +3/+0.', async (G, item, self) => { G.pump(self, 3, 0); })] },
    'Dragon Trainer': { triggers: [etb('Create a 4/4 red Dragon with flying.', async (G, item) => { await G.createTokens(item.controller, tok.dragon4); })] },
    Electroduplicate: { flashback: { g: 2, R: 2 }, targets: [myCr('Copy which creature?')], resolve: async (G, item) => { await copyHasteSac(G, item.controller, G.tv(item, 0)); }, ai: { kind: 'copy', haste: true } },
    'Fiery Annihilation': {
      targets: [anyCr('Deal 5 damage to which creature?')],
      resolve: async (G, item, card) => {
        const t = G.tv(item, 0); if (!t) return;
        t.flags.exileIfDies = true;
        const eq = G.battlefield.find(a => a.attachedTo === t && G.hasSub(a, 'Equipment')); if (eq) { await G.move(eq, 'exile'); await G.msg(`${eq.name} is exiled.`); }
        await G.damage(card, t, 5); await G.msg(`Fiery Annihilation deals 5 damage to ${t.name}.`);
      },
      ai: { kind: 'damage', amount: 5 },
    },
    'Goblin Boarders': { asEnters: async (G, c) => { if (G.P(c.controller).attackedThisTurn) await G.addCounters(c, 1); }, ai: { raid: true } },
    'Goblin Negotiation': {
      targets: [anyCr('Deal X damage to which creature?')],
      resolve: async (G, item, card) => { const t = G.tv(item, 0); if (!t) return; const need = Math.max(0, G.toughness(t) - t.damage); const dealt = await G.damage(card, t, item.x); await G.msg(`Goblin Negotiation deals ${dealt} damage to ${t.name}.`); const excess = Math.max(0, dealt - need); if (excess) await G.createTokens(item.controller, tok.goblin, excess); },
      ai: { kind: 'xdamage' },
    },
    'Gorehorn Raider': { triggers: [etb('Raid: deal 2 damage to any target.', async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 2); await G.msg(`Gorehorn Raider deals 2 damage to ${t.name}.`); } }, { cond: (G, self) => raid(G, self), targets: [anyTgt()] })], ai: { raid: true } },
    'Kellan, Planar Trailblazer': {
      cda: (G, c) => (c.flags.kellan === 2 ? { p: 3, t: 2 } : { p: 2, t: 1 }),
      kwIf: (G, c) => c.flags.kellan === 2 ? ['double strike'] : null,
      subIf: (G, c) => c.flags.kellan === 1 ? ['Detective'] : (c.flags.kellan === 2 ? ['Rogue'] : null),
      abilities: [
        { label: 'Become a Detective ({1}{R})', cost: { g: 1, R: 1 }, cond: (G, c) => !c.flags.kellan, effect: async (G, item, self) => { if (!self.flags.kellan) { self.flags.kellan = 1; await G.msg('Kellan becomes a Detective.'); } }, ai: 'kellan' },
        { label: 'Become a 3/2 Rogue with double strike ({2}{R})', cost: { g: 2, R: 1 }, cond: (G, c) => c.flags.kellan === 1, effect: async (G, item, self) => { if (self.flags.kellan === 1) { self.flags.kellan = 2; await G.msg('Kellan becomes a 3/2 Rogue with double strike.'); } }, ai: 'kellan' },
      ],
      triggers: [(G, self, ev) => (self.flags.kellan === 1 && ev.type === 'damage' && ev.source === self && ev.combat && ev.target.life !== undefined) ? T('Exile the top card of your library; you may play it this turn.', async (G2, item) => { await exileTopPlay(G2, item.controller, 1, G2.turn, false); }) : null],
    },
    'Rite of the Dragoncaller': { triggers: [castIS('Create a 5/5 red Dragon with flying.', async (G, item) => { await G.createTokens(item.controller, tok.dragon5); })], ai: { kind: 'artifact', score: 30 } },
    'Searslicer Goblin': { triggers: [endStep('Raid: create a 1/1 Goblin.', async (G, item) => { await G.createTokens(item.controller, tok.goblin); }, raid)] },
    'Slumbering Cerberus': {
      noUntap: true,
      triggers: [on('step', (G, self, ev) => (ev.step === 'end' && morbid(G) && self.tapped) ? T('Morbid: untap Slumbering Cerberus.', async (G2, item, src) => { src.tapped = false; G2.onUpdate(); }) : null)],
    },
    'Sower of Chaos': { abilities: [{ label: "Target creature can't block ({2}{R})", cost: { g: 2, R: 1 }, targets: [oppCr()], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['cantblock']); await G.msg(`${t.name} can't block this turn.`); } }, ai: 'noblock' }] },
    'Strongbox Raider': { triggers: [etb('Raid: exile the top two cards; choose one to play until the end of your next turn.', async (G, item) => { await exileTopPlay(G, item.controller, 2, G.turn + 2, true); }, { cond: (G, self) => raid(G, self) })], ai: { raid: true } },
    'Twinflame Tyrant': { kw: ['flying'], doubleDamage: true },
    Abrade: {
      modes: [
        { label: '3 damage to target creature', targets: [anyCr('Deal 3 damage to which creature?')], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 3); await G.msg(`Abrade deals 3 damage to ${t.name}.`); } } },
        { label: 'Destroy target artifact', targets: [{ prompt: 'Destroy which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } } },
      ],
      ai: { kind: 'damage', amount: 3, modeDamage: 0 },
    },
    "Brass's Bounty": { resolve: async (G, item) => { await G.treasure(item.controller, G.lands(item.controller).length); }, ai: { kind: 'ramp' } },
    'Firebrand Archer': { triggers: [castNC('Deal 1 damage to each opponent.', async (G, item, self) => { await G.damage(self, G.P(G.opp(item.controller)), 1); })] },
    'Flamewake Phoenix': {
      kw: ['flying', 'haste'], mustAttack: true, gyTriggers: true,
      triggers: [(G, self, ev) => (self.zone === 'graveyard' && ev.type === 'step' && ev.step === 'begincombat' && ev.active === self.owner && power4(G, self.owner)) ? T('Ferocious: you may pay {R} to return Flamewake Phoenix.', async (G2) => {
        const plan = G2.planPayment(self.owner, { g: 0, R: 1 });
        if (self.zone === 'graveyard' && plan && await G2.ask(self.owner, { type: 'yesno', prompt: 'Pay {R} to return Flamewake Phoenix to the battlefield?', kind: 'paymana', card: self })) { await G2.payPlan(plan); await G2.move(self, 'battlefield', { controller: self.owner }); await G2.msg('Flamewake Phoenix returns!'); }
      }) : null],
    },
    'Frenzied Goblin': {
      triggers: [attacks("You may pay {R}: target creature can't block this turn.", async (G, item) => { const t = G.tv(item, 0); const plan = G.planPayment(item.controller, { g: 0, R: 1 }); if (t && plan && await G.ask(item.controller, { type: 'yesno', prompt: `Pay {R} so ${t.name} can't block?`, kind: 'paymana', card: t })) { await G.payPlan(plan); G.pump(t, 0, 0, ['cantblock']); await G.msg(`${t.name} can't block this turn.`); } }, { targets: [oppCr("Which creature can't block?")] })],
    },
    'Goblin Surprise': {
      modes: [
        { label: 'Creatures you control get +2/+0', resolve: async (G, item) => { allMine(G, item.controller, c => G.pump(c, 2, 0)); await G.msg('Creatures get +2/+0.'); } },
        { label: 'Create two 1/1 Goblins', resolve: async (G, item) => { await G.createTokens(item.controller, tok.goblin, 2); } },
      ],
      ai: { kind: 'token', mode: 1 },
    },
    'Heartfire Immolator': {
      kw: ['prowess'],
      abilities: [{ label: 'Damage equal to its power ({R}, sac)', cost: { g: 0, R: 1 }, sac: true, targets: [{ prompt: 'Damage which creature or planeswalker?', kind: 'crpw', hostile: true }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, item.lkiPower); await G.msg(`Heartfire Immolator deals ${item.lkiPower} damage to ${t.name}.`); } }, ai: 'immolate' }],
    },
    "Hidetsugu's Second Rite": { targets: [S.opponent()], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t && t.life === 10) { await G.damage(card, t, 10); await G.msg(`${t.name} takes 10 damage!`); } else await G.msg('Nothing happens.'); }, ai: { kind: 'rite' } },
    'Involuntary Employment': {
      targets: [oppCr('Gain control of which creature?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.gainControl(t, item.controller, true); t.tapped = false; t.sick = false; G.pump(t, 0, 0, ['haste']); await G.msg(`${G.P(item.controller).name} gains control of ${t.name} until end of turn.`); } await G.treasure(item.controller); },
      ai: { kind: 'threaten' },
    },
    'Krenko, Mob Boss': { abilities: [{ label: 'Create X Goblins (T)', tap: true, effect: async (G, item) => { const n = G.creatures(item.controller).filter(c => G.hasSub(c, 'Goblin')).length; await G.createTokens(item.controller, tok.goblin, n); }, ai: 'tokenmaker' }] },
    'Seismic Rupture': { resolve: async (G, item, card) => { for (const c of G.creatures()) if (!G.hasKW(c, 'flying')) await G.damage(card, c, 2); await G.msg('Seismic Rupture deals 2 damage to each creature without flying.'); }, ai: { kind: 'sweep', amount: 2, ground: true } },
    Slagstorm: {
      modes: [
        { label: '3 damage to each creature', resolve: async (G, item, card) => { for (const c of G.creatures()) await G.damage(card, c, 3); await G.msg('Slagstorm deals 3 damage to each creature.'); } },
        { label: '3 damage to each player', resolve: async (G, item, card) => { for (const p of G.players) await G.damage(card, p, 3); await G.msg('Slagstorm deals 3 damage to each player.'); } },
      ],
      ai: { kind: 'sweep', amount: 3 },
    },
    'Sure Strike': { targets: [myCr('Which creature?', { filter: null })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 3, 0, ['first strike']); }, ai: { kind: 'pump' } },
    'Thrill of Possibility': { addl: { discard: 1 }, resolve: async (G, item) => { await G.draw(item.controller, 2); }, ai: { kind: 'draw' } },
  });

  // ======================= GREEN =======================
  add({
    'Ambush Wolf': { flash: true, triggers: [etb('Exile up to one target card from a graveyard.', async (G, item) => { const t = G.tv(item, 0); if (t) { G.rawMove(t, 'exile'); await G.msg(`${t.name} is exiled.`); } }, { targets: [{ prompt: 'Exile which card? (optional)', kind: 'gyAny', optional: true, filter: (G, c, pid) => c.owner !== pid }] })] },
    'Apothecary Stomper': {
      kw: ['vigilance'],
      triggers: [etb('Choose: two +1/+1 counters on your creature, or gain 4 life.', async (G, item) => {
        const m = await chooseMode(G, item.controller, 'Apothecary Stomper: choose one', ['TWO +1/+1 COUNTERS', 'GAIN 4 LIFE'], 'stomper');
        if (m === 1) { await G.gainLife(item.controller, 4); await G.msg(`${G.P(item.controller).name} gains 4 life.`); return; }
        const [t] = (await G.chooseTargets([myCr('Put two +1/+1 counters on which creature?')], item.controller, item)) || [];
        if (t && G.stillValid(myCr(), t, item.controller)) await G.addCounters(t.o, 2);
      })],
    },
    'Beast-Kin Ranger': { kw: ['trample'], triggers: [otherEnters(null, 'Beast-Kin Ranger gets +1/+0.', async (G, item, self) => { G.pump(self, 1, 0); })] },
    'Cackling Prowler': { ward: { g: 2 }, triggers: [endStep('Morbid: put a +1/+1 counter on it.', async (G, item, self) => { await G.addCounters(self, 1); }, morbid)] },
    'Eager Trufflesnout': { kw: ['trample'], triggers: [combatToPlayer('Create a Food token.', async (G, item) => { await G.food(item.controller); })] },
    'Elfsworn Giant': { kw: ['reach'], triggers: [landfall('Create a 1/1 Elf Warrior.', async (G, item) => { await G.createTokens(item.controller, tok.elf); })] },
    'Felling Blow': {
      targets: [myCr('Which of your creatures?'), oppCr('Damage which creature?')],
      resolve: async (G, item) => { const a = G.tv(item, 0), b = G.tv(item, 1); if (!a) return; await G.addCounters(a, 1); if (b) { await G.damage(a, b, G.power(a)); await G.msg(`${a.name} deals ${G.power(a)} damage to ${b.name}.`); } },
      ai: { kind: 'bite' },
    },
    'Loot, Exuberant Explorer': {
      extraLand: true,
      abilities: [{ label: 'Look at top 6 for a creature ({4}{G}{G},T)', cost: { g: 4, G: 2 }, tap: true, effect: async (G, item) => { const n = G.lands(item.controller).length; await G.lookPick(item.controller, 6, c => G.isCreature(c) && G.cmc(c) <= n, 'Put a creature onto the battlefield', { toBattlefield: true }); }, ai: 'dig' }],
    },
    'Mossborn Hydra': { kw: ['trample'], entersWith: { p1: 1 }, triggers: [landfall('Double the +1/+1 counters on it.', async (G, item, self) => { if (self.counters > 0) await G.addCounters(self, self.counters); })] },
    'Needletooth Pack': { triggers: [endStep('Morbid: put two +1/+1 counters on target creature you control.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 2); }, morbid, [myCr()])] },
    'Preposterous Proportions': { resolve: async (G, item) => { allMine(G, item.controller, c => G.pump(c, 10, 10, ['vigilance'])); await G.msg('Creatures get +10/+10 and vigilance!'); }, ai: { kind: 'pumpall', big: true } },
    'Quakestrider Ceratops': {},
    'Quilled Greatwurm': {
      kw: ['trample'], gyCast: { removeCounters: 6 },
      triggers: [on('damage', (G, self, ev) => (ev.combat && G.active === self.controller && ev.source.controller === self.controller && G.isCreature(ev.source)) ? T(`Put ${ev.n} +1/+1 counters on ${ev.source.name}.`, async (G2) => { if (ev.source.zone === 'battlefield') await G2.addCounters(ev.source, ev.n); }) : null)],
    },
    'Spinner of Souls': {
      kw: ['reach'],
      triggers: [on('dies', (G, self, ev) => (ev.card !== self && ev.lki.controller === self.controller && !ev.lki.token) ? T('Reveal until a creature card; put it into your hand.', async (G2, item) => {
        if (!await G2.ask(item.controller, { type: 'yesno', prompt: 'Spinner of Souls: reveal cards until a creature card?', kind: 'spinner' })) return;
        const p = G2.P(item.controller); const { hit, rest } = await revealUntil(G2, item.controller, c => G2.isCreature(c), true);
        G2.shuffle(rest); for (const c of rest) { c.zone = 'library'; p.library.push(c); }
        await G2.msg(hit ? `${p.name} reveals ${hit.name} and puts it into their hand.` : 'No creature card found.');
      }) : null)],
    },
    'Sylvan Scavenging': {
      triggers: [endStep('Choose: a +1/+1 counter, or a 3/3 Raccoon.', async (G, item) => {
        const pid = item.controller, canRac = power4(G, pid);
        const m = await chooseMode(G, pid, 'Sylvan Scavenging: choose one', ['+1/+1 COUNTER', canRac ? '3/3 RACCOON' : '3/3 RACCOON (NEEDS POWER 4)'], 'scavenge');
        if (m === 1) { if (canRac) await G.createTokens(pid, tok.raccoon); return; }
        const [t] = (await G.chooseTargets([myCr()], pid, item)) || [];
        if (t && t.o.zone === 'battlefield') await G.addCounters(t.o, 1);
      })],
      ai: { kind: 'artifact', score: 22 },
    },
    'Doubling Season': { doubling: true, ai: { kind: 'artifact', score: 24 } },
    'Dwynen, Gilt-Leaf Daen': {
      kw: ['reach'],
      static: (G, self, c) => (c !== self && c.controller === self.controller && G.isCreature(c) && G.hasSub(c, 'Elf')) ? { p: 1, t: 1 } : null,
      triggers: [attacks('Gain 1 life for each attacking Elf.', async (G, item) => { const n = G.combat ? G.combat.attackers.filter(e => G.hasSub(e.c, 'Elf')).length : 0; await G.gainLife(item.controller, n); })],
    },
    "Dwynen's Elite": { triggers: [etb('Create a 1/1 Elf Warrior.', async (G, item) => { await G.createTokens(item.controller, tok.elf); }, { cond: (G, self) => G.creatures(self.controller).some(c => c !== self && G.hasSub(c, 'Elf')) })] },
    'Elvish Archdruid': {
      static: (G, self, c) => (c !== self && c.controller === self.controller && G.isCreature(c) && G.hasSub(c, 'Elf')) ? { p: 1, t: 1 } : null,
      manaFor: (G, c) => ({ col: 'G', n: G.creatures(c.controller).filter(x => G.hasSub(x, 'Elf')).length, pri: 3 }),
    },
    "Garruk's Uprising": {
      static: (G, self, c) => (c.controller === self.controller && G.isCreature(c)) ? { kw: ['trample'] } : null,
      triggers: [etb('Draw a card (if you control power 4+).', async (G, item) => { await G.draw(item.controller, 1); }, { cond: (G, self) => power4(G, self.controller) }),
        otherEnters((G, s, c) => G.power(c) >= 4, 'Draw a card.', async (G, item) => { await G.draw(item.controller, 1); })],
      ai: { kind: 'artifact', score: 22 },
    },
    'Genesis Wave': {
      resolve: async (G, item) => {
        const pid = item.controller, p = G.P(pid), x = item.x, top = p.library.slice(0, x);
        const put = top.filter(c => isPerm(c) && G.cmc(c) <= x), rest = top.filter(c => !put.includes(c));
        const evs = put.map(c => G.rawMove(c, 'battlefield', { controller: pid })); await G.afterMoves(evs);
        const ev2 = rest.map(c => G.rawMove(c, 'graveyard')); await G.afterMoves(ev2);
        await G.msg(`Genesis Wave puts ${put.length} permanent${put.length === 1 ? '' : 's'} onto the battlefield.`);
      },
      ai: { kind: 'xramp' },
    },
    'Ghalta, Primal Hunger': { kw: ['trample'], selfReduce: (G, pid) => G.creatures(pid).reduce((n, c) => n + Math.max(0, G.power(c)), 0) },
    'Giant Growth': { targets: [anyCr('Which creature?', false)], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 3, 3); }, ai: { kind: 'pump' } },
    'Gnarlid Colony': {
      kicker: { g: 2, G: 1 },
      asEnters: async (G, c) => { if (c.flags.kicked) await G.addCounters(c, 2); },
      static: (G, self, c) => (c.controller === self.controller && G.isCreature(c) && c.counters > 0) ? { kw: ['trample'] } : null,
    },
    'Grow from the Ashes': { kicker: { g: 2 }, resolve: async (G, item) => { await G.searchBasic(item.controller, true, item.kicked ? 2 : 1, true); }, ai: { kind: 'ramp' } },
    'Inspiring Call': { resolve: async (G, item) => { const cs = G.creatures(item.controller).filter(c => c.counters > 0); for (const c of cs) G.pump(c, 0, 0, ['indestructible']); await G.draw(item.controller, cs.length); await G.msg(`${G.P(item.controller).name} draws ${cs.length}.`); }, ai: { kind: 'draw' } },
    'Nessian Hornbeetle': { triggers: [beginCombat('Put a +1/+1 counter on it.', async (G, item, self) => { await G.addCounters(self, 1); }, (G, self) => power4(G, self.controller, self))] },
    Overrun: { resolve: async (G, item) => { allMine(G, item.controller, c => G.pump(c, 3, 3, ['trample'])); await G.msg('Creatures get +3/+3 and trample.'); }, ai: { kind: 'pumpall', big: true } },
    'Reclamation Sage': { triggers: [etb('You may destroy target artifact or enchantment.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, { targets: [{ ...S.artEnch(), optional: true, hostile: true }] })] },
    'Scavenging Ooze': {
      abilities: [{ label: 'Exile a card from a graveyard ({G})', cost: { g: 0, G: 1 }, targets: [{ prompt: 'Exile which card?', kind: 'gyAny' }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (!t) return; const cr = G.isCreature(t); G.rawMove(t, 'exile'); await G.msg(`${t.name} is exiled.`); if (cr && self.zone === 'battlefield') { await G.addCounters(self, 1); await G.gainLife(item.controller, 1); } }, ai: 'ooze' }],
    },
    'Snakeskin Veil': { targets: [myCr()], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.addCounters(t, 1); G.pump(t, 0, 0, ['hexproof']); } }, ai: { kind: 'protect' } },
    'Vivien Reid': {
      loyalty: [
        { n: 1, label: 'Look at top 4 for a creature or land', effect: async (G, item) => { await G.lookPick(item.controller, 4, c => G.isCreature(c) || G.isLand(c), 'Take a creature or land card'); }, ai: 'pwplus' },
        { n: -3, label: 'Destroy artifact, enchantment or flier', targets: [{ prompt: 'Destroy which permanent?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') || (G.isCreature(c) && G.hasKW(c, 'flying')) }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, ai: 'pwminus', aiWhen: (G, pid) => G.perms(G.opp(pid)).some(c => (G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') || (G.isCreature(c) && G.hasKW(c, 'flying'))) && value2(G, c) >= 4) },
        { n: -8, label: 'Emblem: creatures get +2/+2, vigilance, trample, indestructible', effect: async (G, item) => { G.addEmblem(item.controller, 'Vivien emblem', { static: (G2, e, c) => (G2.isCreature(c) && c.controller === e.controller) ? { p: 2, t: 2, kw: ['vigilance', 'trample', 'indestructible'] } : null }); await G.msg("Vivien's emblem is created."); }, ai: 'pwminus', aiWhen: () => true },
      ],
    },
    'Wildwood Scourge': {
      asEnters: async (G, c) => { if (c.flags.x) await G.addCounters(c, c.flags.x); },
      triggers: [on('counters', (G, self, ev) => (ev.card !== self && ev.card.controller === self.controller && G.isCreature(ev.card) && !G.hasSub(ev.card, 'Hydra')) ? T('Put a +1/+1 counter on Wildwood Scourge.', async (G2, item, src) => { await G2.addCounters(src, 1); }) : null)],
      ai: { xCreature: true },
    },
  });

  // ======================= MULTICOLOR =======================
  add({
    'Alesha, Who Laughs at Fate': {
      kw: ['first strike'],
      triggers: [attacks('Put a +1/+1 counter on Alesha.', async (G, item, self) => { await G.addCounters(self, 1); }),
        endStep('Raid: return a creature card with mana value up to Alesha\'s power.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await G.msg(`${t.name} returns to the battlefield.`); } }, raid,
          [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid, ch, ctx) => c.owner === pid && G.isCreature(c) && ctx && ctx.source && G.cmc(c) <= G.power(ctx.source) }])],
    },
    'Anthem of Champions': { static: (G, self, c) => (c.controller === self.controller && G.isCreature(c)) ? { p: 1, t: 1 } : null, ai: { kind: 'artifact', score: 30 } },
    'Ashroot Animist': { kw: ['trample'], triggers: [attacks('Another target creature you control gains trample and +X/+X.', async (G, item, self) => { const t = G.tv(item, 0); if (t) { const x = G.power(self); G.pump(t, x, x, ['trample']); await G.msg(`${t.name} gets +${x}/+${x} and trample.`); } }, { targets: [myCr('Which other creature?', { filter: (G, c, pid, ch, ctx) => c.controller === pid && c !== (ctx && ctx.source) })] })] },
    'Dreadwing Scavenger': {
      kw: ['flying'],
      static: (G, self, c) => (c === self && G.threshold(self.controller)) ? { p: 1, t: 1, kw: ['deathtouch'] } : null,
      triggers: [etb('Draw a card, then discard a card.', async (G, item) => { await G.loot(item.controller); }), attacks('Draw a card, then discard a card.', async (G, item) => { await G.loot(item.controller); })],
    },
    'Elenda, Saint of Dusk': {
      kw: ['lifelink'], hexInstants: true,
      static: (G, self, c) => { if (c !== self) return null; const l = G.P(self.controller).life; if (l >= 30) return { p: 6, t: 6, kw: ['menace'] }; if (l > 20) return { p: 1, t: 1, kw: ['menace'] }; return null; },
    },
    'Fiendish Panda': {
      triggers: [lifeGain(null, 'Put a +1/+1 counter on this creature.', async (G, item, self) => { await G.addCounters(self, 1); }),
        diesSelf('Return another non-Bear creature card with mana value up to its power.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await G.msg(`${t.name} returns to the battlefield.`); } }, null,
          [{ prompt: 'Return which creature card?', kind: 'gy', filter: (G, c, pid, ch, ctx) => c.owner === pid && G.isCreature(c) && !c.def.sub.includes('Bear') && c !== (ctx && ctx.source) && G.cmc(c) <= ((ctx && ctx.data && ctx.data.lki && ctx.data.lki.power) || 0) }])],
    },
    'Koma, World-Eater': {
      uncounterable: true, kw: ['trample'], ward: { g: 4 },
      triggers: [combatToPlayer("Create four 3/3 Koma's Coil tokens.", async (G, item) => { await G.createTokens(item.controller, { name: "Koma's Coil", p: 3, t: 3, colors: ['U'], sub: ['Serpent'] }, 4); })],
    },
    'Kykar, Zephyr Awakener': {
      kw: ['flying'],
      triggers: [castNC('Choose: blink another creature, or create a 1/1 Spirit.', async (G, item, self) => {
        const pid = item.controller, others = G.creatures(pid).filter(c => c !== self);
        const m = others.length ? await chooseMode(G, pid, 'Kykar: choose one', ['1/1 SPIRIT', 'EXILE AND RETURN A CREATURE'], 'kykar') : 0;
        if (m === 0) { await G.createTokens(pid, tok.spirit); return; }
        const [t] = (await G.chooseTargets([myCr('Exile which creature?', { filter: (G2, c, p2) => c.controller === p2 && c !== self })], pid, item)) || [];
        if (!t || t.o.zone !== 'battlefield') return;
        const c = t.o; await G.move(c, 'exile'); await G.msg(`${c.name} is exiled until the next end step.`);
        if (c.isToken) return;
        G.delayed.push({ when: 'end', text: `${c.name} returns.`, source: self, controller: pid, fn: async (G2) => { if (c.zone === 'exile') { await G2.move(c, 'battlefield', { controller: c.owner }); await G2.msg(`${c.name} returns to the battlefield.`); } } });
      })],
    },
    'Niv-Mizzet, Visionary': {
      kw: ['flying'], noMaxHand: true,
      triggers: [on('damage', (G, self, ev) => (!ev.combat && ev.source.controller === self.controller && ev.target.life !== undefined && ev.target.id !== self.controller) ? T(`Draw ${ev.n} card${ev.n === 1 ? '' : 's'}.`, async (G2, item) => { await G2.draw(item.controller, ev.n); }) : null)],
    },
    'Perforating Artist': {
      kw: ['deathtouch'],
      triggers: [endStep('Raid: each opponent loses 3 life unless they sacrifice a nonland permanent or discard a card.', async (G, item) => {
        const o = G.opp(item.controller), p = G.P(o), perms = G.perms(o).filter(c => !G.isLand(c));
        const opts = [...(perms.length ? ['SACRIFICE A PERMANENT'] : []), ...(p.hand.length ? ['DISCARD A CARD'] : []), 'LOSE 3 LIFE'];
        const r = await G.ask(o, { type: 'choice', prompt: 'Perforating Artist: choose', options: opts, kind: 'perforate' });
        if (r === 'SACRIFICE A PERMANENT') { const c = await G.ask(o, { type: 'card', prompt: 'Sacrifice a nonland permanent', options: perms, kind: 'sacCost' }); const pick = perms.includes(c) ? c : perms[0]; await G.sacrifice(pick); await G.msg(`${p.name} sacrifices ${pick.name}.`); }
        else if (r === 'DISCARD A CARD') await G.discard(o, 1);
        else { await G.loseLife(o, 3); await G.msg(`${p.name} loses 3 life.`); }
      }, raid)],
    },
    'Wardens of the Cycle': {
      triggers: [endStep('Morbid: gain 2 life, or draw a card and lose 1 life.', async (G, item) => { const m = await chooseMode(G, item.controller, 'Wardens of the Cycle: choose one', ['GAIN 2 LIFE', 'DRAW A CARD, LOSE 1 LIFE'], 'wardens'); if (m === 0) await G.gainLife(item.controller, 2); else { await G.draw(item.controller, 1); await G.loseLife(item.controller, 1); } }, morbid)],
    },
    'Zimone, Paradox Sculptor': {
      triggers: [beginCombat('Put a +1/+1 counter on each of up to two target creatures you control.', async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) await G.addCounters(t, 1); } }, null, [myCr('First creature (optional)', { optional: true }), myCr('Second creature (optional)', { optional: true })])],
      abilities: [{ label: 'Double counters on up to two ({G}{U},T)', cost: { g: 0, G: 1, U: 1 }, tap: true, targets: [{ prompt: 'First (optional)', kind: 'perm', optional: true, hostile: false, filter: (G, c, pid) => c.controller === pid && (G.isCreature(c) || G.isType(c, 'Artifact')) }, { prompt: 'Second (optional)', kind: 'perm', optional: true, hostile: false, filter: (G, c, pid) => c.controller === pid && (G.isCreature(c) || G.isType(c, 'Artifact')) }],
        effect: async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (!t) continue; if (t.counters) await G.addCounters(t, t.counters); for (const k of Object.keys(t.ctr)) if (t.ctr[k] > 0) G.addCtr(t, k, t.ctr[k]); } await G.msg('Counters are doubled.'); }, ai: 'double' }],
    },
    'Balmor, Battlemage Captain': { kw: ['flying'], triggers: [castIS('Creatures you control get +1/+0 and trample.', async (G, item) => { allMine(G, item.controller, c => G.pump(c, 1, 0, ['trample'])); })] },
    'Consuming Aberration': {
      cda: (G, c) => { const n = G.P(G.opp(c.controller)).graveyard.length; return { p: n, t: n }; },
      triggers: [castBy(() => true, 'Each opponent reveals until a land and mills those cards.', async (G, item) => { const o = G.opp(item.controller); const { hit, rest } = await revealUntil(G, o, c => G.isLand(c), false); const all = rest.concat(hit ? [hit] : []); if (hit) G.removeFromZone(hit); for (const c of all) { c.zone = 'library'; } const evs = all.map(c => G.rawMove(c, 'graveyard')); await G.afterMoves(evs); await G.msg(`${G.P(o).name} mills ${all.length} card${all.length === 1 ? '' : 's'}.`); })],
    },
    'Empyrean Eagle': { kw: ['flying'], static: (G, self, c) => (c !== self && c.controller === self.controller && G.isCreature(c) && G.hasKW(c, 'flying')) ? { p: 1, t: 1 } : null },
    'Good-Fortune Unicorn': { triggers: [otherEnters(null, 'Put a +1/+1 counter on that creature.', async (G, item, self, c) => { await G.addCounters(c, 1); })] },
    'Heroic Reinforcements': { resolve: async (G, item) => { await G.createTokens(item.controller, tok.soldier, 2); allMine(G, item.controller, c => G.pump(c, 1, 1, ['haste'])); await G.msg('Creatures get +1/+1 and haste.'); }, ai: { kind: 'pumpall', precombat: true } },
    'Lathril, Blade of the Elves': {
      kw: ['menace'],
      triggers: [combatToPlayer('Create that many 1/1 Elf Warriors.', async (G, item) => { await G.createTokens(item.controller, tok.elf, item.data.n); })],
      abilities: [{ label: 'Drain 10 (T, tap ten Elves)', tap: true, costs: { tapOthers: { n: 10, filter: (G, x) => G.hasSub(x, 'Elf'), prompt: 'Tap an untapped Elf' } }, effect: async (G, item) => { await G.drain(item.controller, 10, 'Lathril'); }, ai: 'lathril' }],
    },
    'Muldrotha, the Gravetide': { muldrotha: true },
    Progenitus: { kw: ['protall'], shuffleInsteadOfGy: true },
    'Ruby, Daring Tracker': { kw: ['haste'], mana: 'RG', triggers: [attacks('Ruby gets +2/+2.', async (G, item, self) => { if (power4(G, item.controller)) G.pump(self, 2, 2); })] },
    'Swiftblade Vindicator': { kw: ['double strike', 'vigilance', 'trample'] },
    'Tatyova, Benthic Druid': { triggers: [landfall('Gain 1 life and draw a card.', async (G, item) => { await G.gainLife(item.controller, 1); await G.draw(item.controller, 1); })] },
    'Thousand-Year Storm': {
      triggers: [castIS('Copy it for each other instant and sorcery spell cast before it this turn.', async (G, item, self, ev) => { const n = ev.item.isBefore || 0; if (n > 0 && G.stack.includes(ev.item)) await G.stormCopies(item.controller, ev.item, n); })],
      ai: { kind: 'artifact', score: 20 },
    },
  });

  // ======================= ARTIFACTS =======================
  add({
    'Sire of Seven Deaths': { kw: ['first strike', 'vigilance', 'menace', 'trample', 'reach', 'lifelink'], ward: { life: 7 } },
    'Banner of Kinship': {
      asEnters: async (G, c) => { c.flags.type = await chooseType(G, c.controller); G.addCtr(c, 'fellowship', G.creatures(c.controller).filter(x => G.hasSub(x, c.flags.type)).length); await G.msg(`${c.name}: chosen type ${c.flags.type}.`); },
      static: (G, self, c) => (self.flags.type && c.controller === self.controller && G.isCreature(c) && G.hasSub(c, self.flags.type)) ? { p: self.ctr.fellowship || 0, t: self.ctr.fellowship || 0 } : null,
      ai: { kind: 'artifact', score: 22 },
    },
    'Fishing Pole': {
      equip: { g: 2 },
      static: (G, self, c) => self.attachedTo === c ? { abilities: [{ label: 'Bait counter on Fishing Pole ({1},T)', cost: { g: 1 }, tap: true, cond: (G2) => !self.tapped, effect: async (G2) => { self.tapped = true; G2.addCtr(self, 'bait', 1); await G2.msg('A bait counter is put on Fishing Pole.'); }, ai: 'bait' }] } : null,
      triggers: [on('untaps', (G, self, ev) => (ev.card === self.attachedTo && (self.ctr.bait || 0) > 0) ? T('Remove a bait counter: create a 1/1 Fish.', async (G2, item, src) => { if (G2.removeCtr(src, 'bait', 1)) await G2.createTokens(item.controller, tok.fish); }) : null)],
      ai: { kind: 'artifact', score: 12 },
    },
    'Leyline Axe': { openingHand: true, equip: { g: 3 }, static: (G, self, c) => self.attachedTo === c ? { p: 1, t: 1, kw: ['double strike', 'trample'] } : null, ai: { kind: 'artifact', score: 26 } },
    'Quick-Draw Katana': { equip: { g: 2 }, static: (G, self, c) => (self.attachedTo === c && G.active === self.controller) ? { p: 2, kw: ['first strike'] } : null, ai: { kind: 'artifact', score: 20 } },
    'Ravenous Amulet': {
      abilities: [
        { label: 'Draw; soul counter ({1},T, sac a creature)', cost: { g: 1 }, tap: true, sorcery: true, costs: { sac: { filter: (G, x) => G.isCreature(x), prompt: 'Sacrifice a creature' } }, effect: async (G, item, self) => { await G.draw(item.controller, 1); G.addCtr(self, 'soul', 1); }, ai: 'amulet' },
        { label: 'Opponents lose life per soul counter ({4},T, sac)', cost: { g: 4 }, tap: true, sac: true, effect: async (G, item, self) => { const n = self.ctr.soul || 0; await G.loseLife(G.opp(item.controller), n); await G.msg(`Each opponent loses ${n} life.`); }, ai: 'amulet2' },
      ],
      ai: { kind: 'artifact', score: 14 },
    },
    'Scrawling Crawler': {
      triggers: [upkeep('Each player draws a card.', async (G, item) => { for (const p of [item.controller, G.opp(item.controller)]) await G.draw(p, 1); }),
        on('draw', (G, self, ev) => ev.pid !== self.controller ? T(`${G.P(ev.pid).name} loses 1 life.`, async (G2) => { await G2.loseLife(ev.pid, 1); }) : null)],
    },
    'Adventuring Gear': { equip: { g: 1 }, triggers: [landfall('Equipped creature gets +2/+2.', async (G, item, self) => { if (self.attachedTo) G.pump(self.attachedTo, 2, 2); })], ai: { kind: 'artifact', score: 16 } },
    'Burnished Hart': { abilities: [{ label: 'Up to two basic lands ({3}, sac)', cost: { g: 3 }, sac: true, effect: async (G, item) => { await G.searchBasic(item.controller, true, 2); }, ai: 'fetch' }] },
    'Campus Guide': { triggers: [etb('You may put a basic land on top of your library.', async (G, item) => { await G.tutor(item.controller, c => c.def.super.includes('Basic'), 'Choose a basic land to put on top', 'top', { kind: 'basic' }); })] },
    'Gleaming Barrier': { kw: ['defender'], triggers: [diesSelf('Create a Treasure token.', async (G, item) => { await G.treasure(item.controller); })] },
    'Goldvein Pick': {
      equip: { g: 1 },
      static: (G, self, c) => self.attachedTo === c ? { p: 1, t: 1 } : null,
      triggers: [on('damage', (G, self, ev) => (ev.combat && ev.source === self.attachedTo && ev.target.life !== undefined) ? T('Create a Treasure token.', async (G2, item) => { await G2.treasure(item.controller); }) : null)],
      ai: { kind: 'artifact', score: 18 },
    },
    'Heraldic Banner': {
      asEnters: async (G, c) => { c.flags.color = await G.ask(c.controller, { type: 'color', prompt: 'Heraldic Banner: choose a color', kind: 'banner' }) || 'W'; await G.msg(`${c.name}: chosen color ${({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' })[c.flags.color] || c.flags.color}.`); },
      static: (G, self, c) => (self.flags.color && c.controller === self.controller && G.isCreature(c) && G.isColor(c, self.flags.color)) ? { p: 1 } : null,
      manaFor: (G, c) => ({ col: c.flags.color || 'W', pri: 2 }),
      ai: { kind: 'artifact', score: 24 },
    },
    Juggernaut: { mustAttack: true, kw: ['nowalls'] },
    'Meteor Golem': { triggers: [etb('Destroy target nonland permanent an opponent controls.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, { targets: [{ ...S.oppNonland(), hostile: true }] })] },
    'Solemn Simulacrum': {
      triggers: [etb('You may search for a basic land (tapped).', async (G, item) => { await G.searchBasic(item.controller, true, 1); }),
        diesSelf('You may draw a card.', async (G, item) => { await G.draw(item.controller, 1); })],
    },
    'Swiftfoot Boots': { equip: { g: 1 }, static: (G, self, c) => self.attachedTo === c ? { kw: ['hexproof', 'haste'] } : null, ai: { kind: 'artifact', score: 16 } },
  });

  // ======================= LANDS =======================
  const gainLand = (cols) => ({ mana: cols, entersTapped: true, triggers: [etb('You gain 1 life.', async (G, item) => { await G.gainLife(item.controller, 1); })] });
  add({
    'Soulstone Sanctuary': {
      mana: 'C',
      abilities: [{ label: 'Becomes a 3/3 vigilant creature ({4})', cost: { g: 4 }, cond: (G, c) => !c.flags.animated, effect: async (G, item, self) => { self.flags.animated = { p: 3, t: 3, kw: ['vigilance'], sub: ['*'], colors: [] }; await G.msg('Soulstone Sanctuary becomes a 3/3 creature.'); }, ai: 'animate' }],
    },
    'Bloodfell Caves': gainLand('BR'), 'Blossoming Sands': gainLand('GW'), 'Dismal Backwater': gainLand('UB'), 'Jungle Hollow': gainLand('BG'),
    'Rugged Highlands': gainLand('RG'), 'Scoured Barrens': gainLand('WB'), 'Swiftwater Cliffs': gainLand('UR'), 'Thornwood Falls': gainLand('GU'),
    'Tranquil Cove': gainLand('WU'), 'Wind-Scarred Crag': gainLand('RW'),
    'Evolving Wilds': { abilities: [{ label: 'Find a basic land (T, sac)', tap: true, sac: true, effect: async (G, item) => { await G.searchBasic(item.controller, true, 1); }, ai: 'fetch' }] },
    'Secluded Courtyard': {
      asEnters: async (G, c) => { c.flags.type = await chooseType(G, c.controller); await G.msg(`${c.name}: chosen type ${c.flags.type}.`); },
      manaFor: (G, c, forCard) => (forCard && c.flags.type && G.isCreature(forCard) && forCard.def.sub.includes(c.flags.type)) ? { col: 'any', pri: 1 } : { col: 'C', pri: 0 },
    },
  });

  // choose a creature type (AI: the most common type among its creatures)
  async function chooseType(G, pid) {
    const cnt = {};
    const pool = G.creatures(pid).concat(G.P(pid).hand.filter(c => G.isCreature(c)), G.P(pid).library.filter(c => G.isCreature(c)));
    for (const c of pool) for (const s of c.def.sub) cnt[s] = (cnt[s] || 0) + 1;
    const opts = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8);
    if (!opts.length) return 'Human';
    const r = await G.ask(pid, { type: 'choice', prompt: 'Choose a creature type', options: opts.map(o => o.toUpperCase()), kind: 'creaturetype' });
    const i = opts.findIndex(o => o.toUpperCase() === r);
    return opts[i >= 0 ? i : 0];
  }
  function value2(G, c) { const p = G.isCreature(c) ? G.power(c) : 0, t = G.isCreature(c) ? G.toughness(c) : 0; return p * 1.6 + t * 0.8 + G.cmc(c) * 0.5; }
}

if (typeof module !== 'undefined') module.exports = { addFDN3 };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addFDN3(IMPL, { S, etb, attacks });
