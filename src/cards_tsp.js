// ===================== Card implementations: Time Spiral theme decks =====================
'use strict';
function addTSP(IMPL, H) {
  const { S, etb, attacks } = H;
  const SAP = { name: 'Saproling', p: 1, t: 1, colors: ['G'], sub: ['Saproling'] };
  const TOKENS = {
    'white Citizen': { name: 'Citizen', p: 1, t: 1, colors: ['W'], sub: ['Citizen'] },
    'blue Camarid': { name: 'Camarid', p: 1, t: 1, colors: ['U'], sub: ['Camarid'] },
    'black Thrull': { name: 'Thrull', p: 1, t: 1, colors: ['B'], sub: ['Thrull'] },
    'red Goblin': { name: 'Goblin', p: 1, t: 1, colors: ['R'], sub: ['Goblin'] },
    'green Saproling': SAP,
  };
  const isSliver = (G, c) => G.isCreature(c) && G.hasSub(c, 'Sliver');
  const slivers = (fx) => (G, self, c) => isSliver(G, c) ? fx : null;
  const sacSap = { sac: { filter: (G, x) => G.isCreature(x) && G.hasSub(x, 'Saproling'), prompt: 'Sacrifice a Saproling' } };
  const sporeUpkeep = () => (G, self, ev) => {
    if (ev.type !== 'step' || ev.step !== 'upkeep' || ev.active !== self.controller || self.zone !== 'battlefield') return null;
    return { text: 'Put a spore counter on it.', immediate: true, quiet: true, resolve: async (G2) => { G2.addCtr(self, 'spore', 1); G2.log(`${self.name} gets a spore counter (${self.ctr.spore}).`); } };
  };
  const sporeToken = { label: 'Saproling (remove 3 spores)', costs: { removeCtr: { type: 'spore', n: 3 } }, effect: async (G, item) => { await G.createTokens(item.controller, SAP); }, ai: 'token' };
  const suspendOf = (n, cost) => ({ n, cost });
  const pumpAb = (label, cost, p, t) => ({ label, cost, effect: async (G, item, self) => { G.pump(self, p, t); }, ai: 'firebreath' });
  const returnToHand = (G, self, ev) => (ev.type === 'leaves' && ev.card === self && ev.to === 'graveyard') ? { text: 'Return it to its owner\'s hand.', resolve: async (G2) => { if (self.zone === 'graveyard') { G2.rawMove(self, 'hand'); await G2.msg(`${self.name} returns to its owner's hand.`); } } } : null;
  const artEnch = (prompt) => ({ prompt: prompt || 'Choose an artifact or enchantment', kind: 'perm', filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') });
  const inCombat = (prompt) => ({ prompt: prompt || 'Choose an attacking or blocking creature', kind: 'creature', filter: (G, c) => G.isAttacking(c) || G.isBlocking(c) });
  const ping1 = (label, extra = {}) => ({ label, tap: true, targets: [inCombat()], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await G.msg(`${self.name} deals 1 damage to ${t.name}.`); } }, ai: 'combatping', ...extra });
  const opponentCasts = (fn) => (G, self, ev) => (ev.type === 'cast' && self.zone === 'exile' && self.suspended && ev.controller !== self.owner) ? fn(G, self, ev) : null;
  const add = (o) => Object.assign(IMPL, o);

  add({
    // ---------------- FUN WITH FUNGUS ----------------
    'Assassinate': { targets: [{ prompt: 'Destroy which tapped creature?', kind: 'creature', filter: (G, c) => c.tapped }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Claws of Gix': { ai: { kind: 'artifact', score: 4 }, abilities: [{ label: 'Gain 1 life ({1}, sac a permanent)', cost: { g: 1 }, costs: { sac: { prompt: 'Sacrifice a permanent' } }, effect: async (G, item) => { await G.gainLife(item.controller, 1); }, ai: 'claws' }] },
    'Deathspore Thallid': {
      triggers: [sporeUpkeep()],
      abilities: [sporeToken, { label: 'Target creature -1/-1 (sac a Saproling)', costs: sacSap, targets: [S.creature('Give -1/-1 to which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, -1, -1); }, ai: 'shrink' }],
    },
    'Dread Return': { flashbackSac: 3, targets: [S.myGyCreature('Return which creature to the battlefield?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.move(t, 'battlefield', { controller: item.controller }); }, ai: { kind: 'reanimate' } },
    'Fallen Ideal': {
      static: (G, self, c) => self.attachedTo === c ? { kw: ['flying'], abilities: [{ label: '+2/+1 (sac a creature)', costs: { sac: { prompt: 'Sacrifice a creature', filter: (G2, x) => G2.isCreature(x) } }, effect: async (G2, item, s) => { G2.pump(s, 2, 1); }, ai: 'fallenideal' }] } : null,
      triggers: [returnToHand], ai: { kind: 'auraGood' },
    },
    'Feebleness': { flash: true, static: (G, self, c) => self.attachedTo === c ? { p: -2, t: -1 } : null, ai: { kind: 'auraBad', shrink: 1 } },
    'Herd Gnarr': { triggers: [(G, self, ev) => (ev.type === 'etb' && ev.card !== self && self.zone === 'battlefield' && G.isCreature(ev.card) && ev.card.controller === self.controller) ? { text: '+2/+2 until end of turn.', resolve: async (G2) => { G2.pump(self, 2, 2); } } : null] },
    'Krosan Grip': { splitSecond: true, targets: [artEnch('Destroy which artifact or enchantment?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, ai: { kind: 'brokenwings' } },
    'Might of Old Krosa': { targets: [S.creature('Pump which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); const n = item.inMain ? 4 : 2; if (t) { G.pump(t, n, n); await G.msg(`${t.name} gets +${n}/+${n}.`); } }, ai: { kind: 'pump', p: 2, t: 2 } },
    'Pendelhaven': { mana: 'G', abilities: [{ label: '1/1 creature +1/+2 (T)', tap: true, targets: [{ prompt: 'Which 1/1 creature?', kind: 'creature', filter: (G, c) => G.power(c) === 1 && G.toughness(c) === 1 }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 2); }, ai: 'pendel' }] },
    'Pendelhaven Elder': { abilities: [{ label: 'Your 1/1s get +1/+2 (T)', tap: true, effect: async (G, item) => { for (const c of G.creatures(item.controller)) if (G.power(c) === 1 && G.toughness(c) === 1) G.pump(c, 1, 2); }, ai: 'elder' }] },
    'Savage Thallid': {
      triggers: [sporeUpkeep()],
      abilities: [sporeToken, { label: 'Regenerate a Fungus (sac a Saproling)', costs: sacSap, targets: [{ prompt: 'Regenerate which Fungus?', kind: 'creature', filter: (G, c) => G.hasSub(c, 'Fungus') }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) t.regen++; }, ai: 'regen' }],
    },
    'Sporesower Thallid': {
      triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text: 'Spore counter on each Fungus you control.', immediate: true, quiet: true, resolve: async (G2) => { for (const c of G2.creatures(self.controller)) if (G2.hasSub(c, 'Fungus')) G2.addCtr(c, 'spore', 1); G2.log('Sporesower Thallid spreads spores.'); } } : null],
      abilities: [sporeToken],
    },
    'Sprout': { resolve: async (G, item) => { await G.createTokens(item.controller, SAP); }, ai: { kind: 'token' } },
    'Strength in Numbers': {
      targets: [S.creature('Which creature gets +X/+X and trample?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); const x = G.combat ? G.combat.attackers.length : 0; if (t) { G.pump(t, x, x, ['trample']); await G.msg(`${t.name} gets +${x}/+${x} and trample.`); } },
      ai: { kind: 'sin' },
    },
    'Sudden Death': { splitSecond: true, targets: [S.creature('Give -4/-4 to which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, -4, -4); await G.msg(`${t.name} gets -4/-4.`); } }, ai: { kind: 'damage', amount: 4 } },
    'Thallid': { triggers: [sporeUpkeep()], abilities: [sporeToken] },
    'Thallid Germinator': {
      triggers: [sporeUpkeep()],
      abilities: [sporeToken, { label: 'Target creature +1/+1 (sac a Saproling)', costs: sacSap, targets: [S.creature('Give +1/+1 to which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); }, ai: 'sappump' }],
    },
    'Thallid Shell-Dweller': { kw: ['defender'], triggers: [sporeUpkeep()], abilities: [sporeToken] },
    'Thelon of Havenwood': {
      static: (G, self, c) => (G.isCreature(c) && G.hasSub(c, 'Fungus') && (c.ctr.spore || 0) > 0) ? { p: c.ctr.spore, t: c.ctr.spore } : null,
      abilities: [{ label: 'Spore on each Fungus ({B}{G}, exile a Fungus card)', cost: { g: 0, B: 1, G: 1 }, costs: { exileGy: { filter: (G, x) => G.hasSub(x, 'Fungus'), prompt: 'Exile a Fungus card from a graveyard' } }, effect: async (G) => { for (const c of G.battlefield) if (G.isCreature(c) && G.hasSub(c, 'Fungus')) G.addCtr(c, 'spore', 1); await G.msg('Every Fungus gets a spore counter.'); }, ai: 'thelon' }],
    },
    'Verdant Embrace': {
      static: (G, self, c) => self.attachedTo === c ? { p: 3, t: 3, triggers: [(G2, cr, ev) => (ev.type === 'step' && ev.step === 'upkeep' && cr.zone === 'battlefield') ? { text: 'Create a Saproling.', controller: cr.controller, resolve: async (G3) => { await G3.createTokens(cr.controller, SAP); } } : null] } : null,
      ai: { kind: 'auraGood', big: true },
    },
    'Wormwood Dryad': {
      abilities: [
        { label: 'Forestwalk, 1 dmg to you ({G})', cost: { g: 0, G: 1 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['forestwalk']); await G.damage(self, G.P(item.controller), 1); }, ai: 'walk' },
        { label: 'Swampwalk, 1 dmg to you ({B})', cost: { g: 0, B: 1 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['swampwalk']); await G.damage(self, G.P(item.controller), 1); }, ai: 'walk' },
      ],
    },

    // ---------------- HOPE'S CRUSADERS ----------------
    'Benalish Cavalry': { kw: ['flanking'] },
    'Brass Gnat': {
      kw: ['flying'], noUntap: true,
      triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && self.tapped) ? {
        text: 'You may pay {1} to untap it.', resolve: async (G2, item) => {
          const plan = G2.planPayment(item.controller, { g: 1 }); if (!plan) return;
          if (await G2.ask(item.controller, { type: 'yesno', prompt: 'Pay {1} to untap Brass Gnat?', kind: 'paymana' })) { await G2.payPlan(plan); self.tapped = false; }
        } } : null],
    },
    'Cavalry Master': {
      kw: ['flanking'],
      static: (G, self, c) => (c !== self && c.controller === self.controller && G.isCreature(c) && ((c.im.kw || []).includes('flanking') || (G.hasSub(c, 'Sliver') && G.battlefield.some(s => s.name === 'Sidewinder Sliver')))) ? { kw: ['flanking'] } : null,
    },
    'Celestial Crusader': { flash: true, splitSecond: true, kw: ['flying'], static: (G, self, c) => (c !== self && G.isCreature(c) && G.isColor(c, 'W')) ? { p: 1, t: 1 } : null },
    'Cloudchaser Kestrel': {
      kw: ['flying'],
      triggers: [etb('Destroy target enchantment.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, { targets: [{ prompt: 'Destroy which enchantment?', kind: 'perm', filter: (G, c) => G.isType(c, 'Enchantment') }] })],
      abilities: [{ label: 'Target permanent becomes white ({W})', cost: { g: 0, W: 1 }, targets: [{ prompt: 'Which permanent becomes white?', kind: 'perm' }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.mods.push({ color: 'W' }); await G.msg(`${t.name} becomes white.`); } }, ai: 'none' }],
    },
    "D'Avenant Healer": {
      abilities: [ping1('1 damage to attacker/blocker (T)'), { label: 'Prevent next 1 damage (T)', tap: true, targets: [S.anyTarget('Prevent the next 1 damage to?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) t.prevent = (t.prevent || 0) + 1; }, ai: 'none' }],
    },
    'Divine Congregation': {
      targets: [S.player('Count the creatures of which player?')], suspend: suspendOf(5, { g: 1, W: 1 }),
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { const n = G.creatures(t.id).length; await G.gainLife(item.controller, 2 * n); await G.msg(`${G.P(item.controller).name} gains ${2 * n} life.`); } },
      ai: { kind: 'congregation' },
    },
    'Errant Doomsayers': { abilities: [{ label: 'Tap creature with toughness 2 or less (T)', tap: true, targets: [{ prompt: 'Tap which creature?', kind: 'creature', filter: (G, c) => G.toughness(c) <= 2 && !c.tapped }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; await G.msg(`${t.name} is tapped.`); } }, ai: 'tapdown' }] },
    'Foriysian Interceptor': { flash: true, kw: ['defender'], extraBlock: 1 },
    'Fortify': {
      modes: [
        { label: '+2/+0 to your creatures', targets: [], resolve: async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 2, 0); await G.msg('Your creatures get +2/+0.'); } },
        { label: '+0/+2 to your creatures', targets: [], resolve: async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 0, 2); await G.msg('Your creatures get +0/+2.'); } },
      ], ai: { kind: 'fortify' },
    },
    'Gaze of Justice': { addl: { tapWhite: 3 }, flashback: { g: 5, W: 1 }, targets: [S.creature('Exile which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.exile(t); await G.msg(`${t.name} is exiled.`); } }, ai: { kind: 'removal' } },
    'Gustcloak Cavalier': {
      kw: ['flanking'],
      triggers: [
        attacks('You may tap target creature.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; await G.msg(`${t.name} is tapped.`); } }, { targets: [{ ...S.creature('Tap which creature? (B = none)'), optional: true }] }),
        (G, self, ev) => (ev.type === 'blocked' && ev.card === self) ? { text: 'You may untap it and remove it from combat.', resolve: async (G2, item) => {
          if (self.zone !== 'battlefield') return;
          if (await G2.ask(item.controller, { type: 'yesno', prompt: 'Untap Gustcloak Cavalier and remove it from combat?', kind: 'gustcloak', card: self, blockers: ev.blockers })) {
            self.tapped = false; if (G2.combat) G2.combat.attackers = G2.combat.attackers.filter(a => a.c !== self); await G2.msg('Gustcloak Cavalier escapes combat.');
          } } } : null,
      ],
    },
    'Icatian Crier': { abilities: [{ label: 'Two 1/1 Citizens ({1}{W},T, discard)', cost: { g: 1, W: 1 }, tap: true, costs: { discard: 1 }, effect: async (G, item) => { await G.createTokens(item.controller, TOKENS['white Citizen'], 2); }, ai: 'crier' }] },
    'Icatian Javelineers': { entersWith: { javelin: 1 }, abilities: [{ label: '1 damage (T, remove javelin)', tap: true, costs: { removeCtr: { type: 'javelin', n: 1 } }, targets: [S.anyTarget('Javelin: 1 damage to?')], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await G.msg(`Icatian Javelineers deals 1 damage to ${t.name}.`); } }, ai: 'ping' }] },
    'Ivory Giant': {
      suspend: suspendOf(5, { g: 0, W: 1 }),
      triggers: [etb('Tap all nonwhite creatures.', async (G) => { for (const c of G.creatures()) if (!G.isColor(c, 'W')) c.tapped = true; await G.msg('All nonwhite creatures are tapped.'); })],
    },
    'Knight of the Holy Nimbus': {
      kw: ['flanking'], alwaysRegen: true,
      abilities: [{ label: "Can't be regenerated this turn ({2}, opponents only)", oppOnly: true, cost: { g: 2 }, cond: (G, c) => !c.flags.noRegenTurn, effect: async (G, item, self) => { self.flags.noRegenTurn = true; await G.msg("Knight of the Holy Nimbus can't be regenerated this turn."); }, ai: 'noregen' }],
    },
    'Outrider en-Kor': {
      kw: ['flanking'],
      abilities: [{ label: 'Redirect next 1 damage ({0})', targets: [{ prompt: 'Redirect to which of your creatures?', kind: 'creature', filter: (G, c, pid, ch, ctx) => c.controller === pid && c !== (ctx && (ctx.source || ctx.self)) }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield') self.redirect.push(t); }, ai: 'none' }],
    },
    'Pentarch Paladin': {
      kw: ['flanking'],
      asEnters: async (G, self) => { const col = await G.ask(self.controller, { type: 'color', prompt: 'Pentarch Paladin: choose a color', kind: 'paladin' }); self.flags.color = col || 'B'; await G.msg(`Pentarch Paladin: chosen color ${self.flags.color}.`); },
      abilities: [{ label: 'Destroy permanent of the chosen color ({W}{W},T)', cost: { g: 0, W: 2 }, tap: true, targets: [{ prompt: 'Destroy which permanent?', kind: 'perm', filter: (G, c, pid, ch, ctx) => { const src = ctx && (ctx.source || ctx.self); const col = src && src.flags && src.flags.color; return !!col && G.isColor(c, col); } }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } }, ai: 'paladin' }],
    },
    'Sarpadian Empires, Vol. VII': {
      ai: { kind: 'artifact', score: 28 },
      asEnters: async (G, self) => { const opts = Object.keys(TOKENS); const pick = await G.ask(self.controller, { type: 'choice', prompt: 'Sarpadian Empires: choose a token type', options: opts, kind: 'sarpadian' }); self.flags.tokenType = opts.includes(pick) ? pick : 'white Citizen'; await G.msg(`Sarpadian Empires: ${self.flags.tokenType}.`); },
      abilities: [{ label: 'Create a 1/1 token ({3},T)', cost: { g: 3 }, tap: true, effect: async (G, item, self) => { await G.createTokens(item.controller, TOKENS[self.flags.tokenType || 'white Citizen']); }, ai: 'tokenmaker' }],
    },
    'Thunder Totem': {
      mana: 'W', ai: { kind: 'artifact', score: 30 },
      abilities: [{ label: 'Becomes 2/2 flying first strike ({1}{W}{W})', cost: { g: 1, W: 2 }, cond: (G, c) => !c.flags.animated, effect: async (G, item, self) => { self.flags.animated = { p: 2, t: 2, kw: ['flying', 'first strike'], colors: ['W'], sub: ['Spirit'] }; await G.msg('Thunder Totem becomes a 2/2 flying, first strike Spirit.'); }, ai: 'animate' }],
    },
    'Zhalfirin Commander': { kw: ['flanking'], abilities: [{ label: 'Target Knight +1/+1 ({1}{W}{W})', cost: { g: 1, W: 2 }, targets: [{ prompt: 'Pump which Knight?', kind: 'creature', filter: (G, c) => G.hasSub(c, 'Knight') }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1); }, ai: 'knightpump' }] },

    // ---------------- REALITY FRACTURE ----------------
    'Careful Consideration': {
      targets: [S.player('Which player draws?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; await G.draw(t.id, 4); await G.discard(t.id, item.inMain ? 2 : 3); },
      ai: { kind: 'draw' },
    },
    'Clockspinning': {
      buyback: { g: 3 },
      targets: [{ prompt: 'Choose a permanent or suspended card with counters', kind: 'permOrSuspended', filter: (G, c) => c.counters > 0 || Object.values(c.ctr || {}).some(v => v > 0) }],
      resolve: async (G, item) => {
        const t = G.tv(item, 0); if (!t) return;
        const types = Object.entries(t.ctr || {}).filter(([k, v]) => v > 0).map(([k]) => k); if (t.counters > 0) types.push('p1');
        if (!types.length) return;
        const label = (k) => k === 'p1' ? '+1/+1' : k === 'm1' ? '-1/-1' : k;
        const kind = types.length === 1 ? types[0] : (await G.ask(item.controller, { type: 'choice', prompt: 'Which counter?', options: types.map(label), kind: 'clockType' })) || label(types[0]);
        const k = types.find(x => label(x) === kind) || types[0];
        const dir = await G.ask(item.controller, { type: 'choice', prompt: `Remove or add a ${label(k)} counter on ${t.name}?`, options: ['REMOVE', 'ADD'], kind: 'clockDir', card: t, ctrType: k });
        if (dir === 'ADD') { G.addCtr(t, k, 1); await G.msg(`${t.name} gets another ${label(k)} counter.`); }
        else if (k === 'time' && t.suspended) await G.removeTimeCounter(t);
        else { G.removeCtr(t, k, 1); await G.msg(`A ${label(k)} counter is removed from ${t.name}.`); }
      },
      ai: { kind: 'clockspin' },
    },
    'Clockwork Hydra': {
      entersWith: { p1: 4 },
      triggers: [(G, self, ev) => ((ev.type === 'attacks' || ev.type === 'blocks') && ev.card === self) ? {
        text: 'Remove a +1/+1 counter: 1 damage to any target.', targets: [S.anyTarget('Clockwork Hydra: 1 damage to?')],
        resolve: async (G2, item) => { if (self.counters > 0) { self.counters--; const t = G2.tv(item, 0); if (t) { await G2.damage(self, t, 1); await G2.msg(`Clockwork Hydra deals 1 damage to ${t.name}.`); } } },
      } : null],
      abilities: [{ label: 'Put a +1/+1 counter on it (T)', tap: true, effect: async (G, item, self) => { await G.addCounters(self, 1); }, ai: 'hydra' }],
    },
    'Coal Stoker': { triggers: [etb('Add {R}{R}{R}.', async (G, item) => { G.addPool(item.controller, 'R', 3); await G.msg('Coal Stoker adds {R}{R}{R}.'); }, { cond: (G, self) => self.flags.castFromHand })] },
    'Deep-Sea Kraken': {
      kw: ['unblockable'], suspend: suspendOf(9, { g: 2, U: 1 }),
      triggers: [opponentCasts((G, self) => ({ text: 'Remove a time counter.', controller: self.owner, resolve: async (G2) => { await G2.removeTimeCounter(self); } }))],
    },
    'Dreadship Reef': { mana: 'C', storage: true, abilities: [{ label: 'Store a counter ({1},T)', cost: { g: 1 }, tap: true, effect: async (G, item, self) => { G.addCtr(self, 'storage', 1); await G.msg(`Dreadship Reef has ${self.ctr.storage} storage counter(s).`); }, ai: 'store' }] },
    'Empty the Warrens': { storm: true, resolve: async (G, item) => { await G.createTokens(item.controller, TOKENS['red Goblin'], 2); }, ai: { kind: 'warrens' } },
    'Errant Ephemeron': { kw: ['flying'], suspend: suspendOf(4, { g: 1, U: 1 }) },
    'Giant Oyster': {
      mayStayTapped: true,
      abilities: [{ label: 'Lock a tapped creature (T)', tap: true, targets: [{ prompt: 'Which tapped creature?', kind: 'creature', filter: (G, c, pid, ch, ctx) => c.tapped && c !== (ctx && (ctx.source || ctx.self)) }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield') { t.flags.lockedBy = self; self.flags.locking = t; await G.msg(`${t.name} is trapped by the Giant Oyster.`); } }, ai: 'oyster' }],
      triggers: [
        (G, self, ev) => { const t = self.flags.locking; return (ev.type === 'step' && ev.step === 'draw' && ev.active === self.controller && self.zone === 'battlefield' && self.tapped && t && t.zone === 'battlefield' && t.flags.lockedBy === self) ? { text: 'Put a -1/-1 counter on the trapped creature.', resolve: async (G2) => { if (t.zone === 'battlefield') G2.addCtr(t, 'm1', 1); } } : null; },
        (G, self, ev) => (ev.type === 'leaves' && ev.card === self) ? { text: 'Release the trapped creature.', immediate: true, quiet: true, resolve: async (G2) => { for (const c of G2.battlefield) if (c.flags.lockedBy === self) { c.ctr.m1 = 0; delete c.flags.lockedBy; } } } : null,
      ],
    },
    'Grapeshot': { storm: true, targets: [S.anyTarget('Grapeshot: 1 damage to?')], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 1); await G.msg(`Grapeshot deals 1 damage to ${t.name}.`); } }, ai: { kind: 'grapeshot' } },
    'Ground Rift': { storm: true, targets: [{ prompt: "Which creature without flying can't block?", kind: 'creature', filter: (G, c) => !G.hasKW(c, 'flying') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['cantblock']); await G.msg(`${t.name} can't block this turn.`); } }, ai: { kind: 'groundrift' } },
    'Ignite Memories': {
      storm: true, targets: [S.opponent('Which player reveals a card?')],
      resolve: async (G, item, card) => { const t = G.tv(item, 0); if (!t) return; const h = G.P(t.id).hand; if (!h.length) { await G.msg(`${t.name} has no cards in hand.`); return; } const c = h[Math.floor(G.rng() * h.length)]; const n = G.cmc(c); await G.msg(`${t.name} reveals ${c.name}.`); await G.damage(card, t, n); await G.msg(`Ignite Memories deals ${n} damage to ${t.name}.`); },
      ai: { kind: 'ignite' },
    },
    "Jhoira's Timebug": {
      abilities: [{ label: 'Add or remove a time counter (T)', tap: true, targets: [{ prompt: 'Choose your permanent or suspended card', kind: 'permOrSuspended', filter: (G, c, pid) => (c.zone === 'battlefield' ? c.controller === pid : c.owner === pid) && (c.ctr.time || 0) > 0 }],
        effect: async (G, item) => {
          const t = G.tv(item, 0); if (!t || !(t.ctr.time > 0)) return;
          const dir = await G.ask(item.controller, { type: 'choice', prompt: `Remove or add a time counter on ${t.name}?`, options: ['REMOVE', 'ADD'], kind: 'clockDir', card: t, ctrType: 'time' });
          if (dir === 'ADD') { G.addCtr(t, 'time', 1); await G.msg(`${t.name} gets a time counter.`); } else if (t.suspended) await G.removeTimeCounter(t); else G.removeCtr(t, 'time', 1);
        }, ai: 'timebug' }],
    },
    'Keldon Halberdier': { kw: ['first strike'], suspend: suspendOf(4, { g: 0, R: 1 }) },
    'Pardic Dragon': {
      kw: ['flying'], suspend: suspendOf(2, { g: 0, R: 2 }),
      abilities: [pumpAb('+1/+0 ({R})', { g: 0, R: 1 }, 1, 0)],
      triggers: [opponentCasts((G, self, ev) => ({
        text: 'Its opponent may add a time counter.', controller: ev.controller,
        resolve: async (G2, item) => { if (await G2.ask(item.controller, { type: 'yesno', prompt: `Put a time counter on the suspended Pardic Dragon?`, kind: 'pardic', card: self })) { G2.addCtr(self, 'time', 1); await G2.msg(`Pardic Dragon gets a time counter (${self.ctr.time}).`); } },
      }))],
    },
    'Rift Bolt': { suspend: suspendOf(1, { g: 0, R: 1 }), targets: [S.anyTarget('Rift Bolt: 3 damage to?')], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 3); await G.msg(`Rift Bolt deals 3 damage to ${t.name}.`); } }, ai: { kind: 'burn', amount: 3 } },
    'Riftwing Cloudskate': {
      kw: ['flying'], suspend: suspendOf(3, { g: 1, U: 1 }),
      triggers: [etb("Return target permanent to its owner's hand.", async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await G.msg(`${t.name} returns to its owner's hand.`); } }, { targets: [{ prompt: 'Bounce which permanent?', kind: 'perm' }] })],
    },
    'Sage of Epityr': {
      triggers: [etb('Look at the top four cards and reorder them.', async (G, item) => {
        const p = G.P(item.controller); const top = p.library.slice(0, 4); if (!top.length) return;
        const order = await G.chooseN(item.controller, top, top.length, 'Choose the next card from the top', 'sageorder');
        p.library.splice(0, top.length, ...order);
        await G.msg(`${p.name} reorders the top ${top.length} cards.`);
      })],
    },
    'Serrated Arrows': {
      entersWith: { arrowhead: 3 }, ai: { kind: 'artifact', score: 34 },
      triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && !(self.ctr.arrowhead > 0)) ? { text: 'Sacrifice it (no arrowheads).', resolve: async (G2) => { await G2.sacrifice(self); } } : null],
      abilities: [{ label: '-1/-1 counter (T, remove arrowhead)', tap: true, costs: { removeCtr: { type: 'arrowhead', n: 1 } }, targets: [S.creature('Put a -1/-1 counter on?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.addCtr(t, 'm1', 1); await G.msg(`${t.name} gets a -1/-1 counter.`); } }, ai: 'arrows' }],
    },
    'Viscerid Deepwalker': { suspend: suspendOf(4, { g: 0, U: 1 }), abilities: [pumpAb('+1/+0 ({U})', { g: 0, U: 1 }, 1, 0)] },
    'Whispers of the Muse': { buyback: { g: 5 }, resolve: async (G, item) => { await G.draw(item.controller, 1); }, ai: { kind: 'draw', buyback: true } },

    // ---------------- SLIVER EVOLUTION ----------------
    'Avoid Fate': {
      targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s, pid) => !s.uncounterable && (G.isType(s.card, 'Instant') || G.hasSub(s.card, 'Aura')) && (s.targets || []).some(t => t && t.o && t.o.zone === 'battlefield' && t.o.controller === pid) }],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.counter(t); }, ai: { kind: 'avoidfate' },
    },
    'Bonesplitter Sliver': { static: slivers({ p: 2 }) },
    'Fungus Sliver': { static: slivers({ triggers: [(G, s, ev) => (ev.type === 'damage' && ev.target === s && s.zone === 'battlefield') ? { text: 'Put a +1/+1 counter on it.', resolve: async (G2) => { if (s.zone === 'battlefield') await G2.addCounters(s, 1); } } : null] }) },
    'Fury Sliver': { static: slivers({ kw: ['double strike'] }) },
    'Gemhide Sliver': { static: slivers({ mana: 'any' }) },
    'Gemstone Mine': { mana: 'any', mining: true, entersWith: { mining: 3 } },
    'Harmonic Sliver': { static: slivers({ triggers: [(G, s, ev) => (ev.type === 'etb' && ev.card === s) ? { text: 'Destroy target artifact or enchantment.', aiName: 'Harmonic Sliver', targets: [artEnch('Harmonic: destroy which artifact or enchantment?')], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (t) { await G2.destroy(t); await G2.msg(`${t.name} is destroyed.`); } } } : null] }) },
    'Might Sliver': { static: slivers({ p: 2, t: 2 }) },
    'Molder': {
      targets: [{ prompt: 'Destroy which artifact or enchantment (mana value X)?', kind: 'perm', filter: (G, c, pid, ch, ctx) => (G.isType(c, 'Artifact') || G.isType(c, 'Enchantment')) && (!ctx || ctx.x === undefined || G.cmc(c) === ctx.x) }],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t, { noRegen: true }); await G.msg(`${t.name} is destroyed.`); } await G.gainLife(item.controller, item.x); },
      ai: { kind: 'molder' },
    },
    'Pulmonic Sliver': { pulmonic: true, static: slivers({ kw: ['flying'] }) },
    'Quilled Sliver': { static: slivers({ abilities: [ping1('1 damage to attacker/blocker (T)', { aiName: 'Quilled Sliver' })] }) },
    'Sidewinder Sliver': { static: slivers({ kw: ['flanking'] }) },
    'Spined Sliver': { triggers: [(G, self, ev) => (ev.type === 'blocked' && self.zone === 'battlefield' && G.hasSub(ev.card, 'Sliver')) ? { text: `${ev.card.name} gets +1/+1 for each blocker.`, resolve: async (G2) => { const n = ev.blockers.length; G2.pump(ev.card, n, n); } } : null] },
    'Spirit Loop': {
      enchantOwn: true, auraTarget: { prompt: 'Enchant which creature you control?', kind: 'creature', filter: (G, c, pid) => c.controller === pid },
      triggers: [
        (G, self, ev) => (ev.type === 'damage' && self.zone === 'battlefield' && self.attachedTo && ev.source === self.attachedTo && ev.n > 0) ? { text: `You gain ${ev.n} life.`, resolve: async (G2, item) => { await G2.gainLife(item.controller, ev.n); } } : null,
        returnToHand,
      ], ai: { kind: 'auraGood' },
    },
    'Terramorphic Expanse': { abilities: [{ label: 'Fetch a basic land (T, sacrifice)', tap: true, sac: true, effect: async (G, item) => { await G.searchBasic(item.controller, true, 1); }, ai: 'fetch' }] },
    'Two-Headed Sliver': { static: slivers({ kw: ['menace'] }) },
    "Venser's Sliver": {},
    'Watcher Sliver': { static: slivers({ t: 2 }) },
  });
}
if (typeof module !== 'undefined') module.exports = { addTSP };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addTSP(IMPL, { S, etb, attacks });
