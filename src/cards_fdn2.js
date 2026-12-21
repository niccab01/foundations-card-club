// ===================== Foundations main set (booster cards) part 1: helpers, white, blue, black =====================
'use strict';

function fdnHelpers(H) {
  const { S, etb, attacks } = H;
  const myCr = (prompt = 'Choose a creature you control', extra = {}) => ({ prompt, kind: 'creature', filter: (G, c, pid) => c.controller === pid, hostile: false, ...extra });
  const oppCr = (prompt = 'Choose a creature an opponent controls', extra = {}) => ({ prompt, kind: 'creature', filter: (G, c, pid) => c.controller !== pid, hostile: true, ...extra });
  const anyCr = (prompt = 'Choose a creature', hostile = true, extra = {}) => ({ prompt, kind: 'creature', hostile, ...extra });
  const on = (type, fn) => (G, self, ev, ctl) => (ev.type === type && self.zone === 'battlefield') ? fn(G, self, ev, ctl) : null;
  const T = (text, resolve, targets, data) => ({ text, resolve, targets, data });
  const landfall = (text, resolve, targets) => on('etb', (G, self, ev) => (G.isLand(ev.card) && ev.card.controller === self.controller) ? T(text, resolve, targets) : null);
  const castBy = (pred, text, resolve, targets) => on('cast', (G, self, ev) => (ev.controller === self.controller && pred(G, self, ev)) ? T(text, (G2, item, src) => resolve(G2, item, src, ev), targets, { ev }) : null);
  const castIS = (text, resolve, targets) => castBy((G, s, ev) => ev.isIS, text, resolve, targets);
  const castNC = (text, resolve, targets) => castBy((G, s, ev) => ev.noncreature, text, resolve, targets);
  const myStep = (step, text, resolve, cond, targets) => on('step', (G, self, ev) => (ev.step === step && ev.active === self.controller && (!cond || cond(G, self))) ? T(text, resolve, targets) : null);
  const endStep = (text, resolve, cond, targets) => myStep('end', text, resolve, cond, targets);
  const upkeep = (text, resolve, cond, targets) => myStep('upkeep', text, resolve, cond, targets);
  const beginCombat = (text, resolve, cond, targets) => myStep('begincombat', text, resolve, cond, targets);
  const raid = (G, self) => G.P(self.controller).attackedThisTurn;
  const morbid = (G) => G.diedThisTurn > 0;
  const diesSelf = (text, resolve, cond, targets) => (G, self, ev) => (ev.type === 'dies' && ev.card === self && (!cond || cond(G, self, ev))) ? T(text, resolve, targets, { lki: ev.lki }) : null;
  const combatToPlayer = (text, resolve) => (G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.combat && ev.target.life !== undefined && self.zone === 'battlefield') ? T(text, resolve, null, { n: ev.n }) : null;
  const drawNth = (n, text, resolve) => on('draw', (G, self, ev) => (ev.pid === self.controller && ev.nth === n) ? T(text, resolve) : null);
  const youAttack = (text, resolve, cond, targets) => on('attack', (G, self, ev) => (ev.pid === self.controller && (!cond || cond(G, self, ev))) ? T(text, resolve, targets, { attackers: ev.attackers }) : null);
  const otherEnters = (pred, text, resolve) => on('etb', (G, self, ev) => (ev.card !== self && G.isCreature(ev.card) && ev.card.controller === self.controller && (!pred || pred(G, self, ev.card))) ? T(text, (G2, item, src) => resolve(G2, item, src, ev.card), null, { card: ev.card }) : null);
  const lifeGain = (pred, text, resolve) => on('lifegain', (G, self, ev) => (ev.pid === self.controller && (!pred || pred(G, self, ev))) ? T(text, resolve, null, { amount: ev.amount }) : null);
  const power4 = (G, pid, except) => G.creatures(pid).some(c => c !== except && G.power(c) >= 4);
  const tok = {
    cat: { name: 'Cat', p: 1, t: 1, colors: ['W'], sub: ['Cat'] },
    soldier: { name: 'Soldier', p: 1, t: 1, colors: ['W'], sub: ['Soldier'] },
    knight: { name: 'Knight', p: 3, t: 3, colors: ['W'], sub: ['Knight'] },
    rabbit: { name: 'Rabbit', p: 1, t: 1, colors: ['W'], sub: ['Rabbit'] },
    human: { name: 'Human', p: 1, t: 1, colors: ['W'], sub: ['Human'] },
    spirit: { name: 'Spirit', p: 1, t: 1, colors: ['W'], sub: ['Spirit'], kw: ['flying'] },
    faerie: { name: 'Faerie', p: 1, t: 1, colors: ['U'], sub: ['Faerie'], kw: ['flying'] },
    drake: { name: 'Drake', p: 2, t: 2, colors: ['U'], sub: ['Drake'], kw: ['flying'] },
    ninja: { name: 'Ninja', p: 2, t: 1, colors: ['U'], sub: ['Ninja'] },
    fish: { name: 'Fish', p: 1, t: 1, colors: ['U'], sub: ['Fish'] },
    zombie: { name: 'Zombie', p: 2, t: 2, colors: ['B'], sub: ['Zombie'] },
    rat: { name: 'Rat', p: 1, t: 1, colors: ['B'], sub: ['Rat'] },
    insect: { name: 'Insect', p: 1, t: 1, colors: ['B', 'G'], sub: ['Insect'], kw: ['flying'] },
    goblin: { name: 'Goblin', p: 1, t: 1, colors: ['R'], sub: ['Goblin'] },
    dragon4: { name: 'Dragon', p: 4, t: 4, colors: ['R'], sub: ['Dragon'], kw: ['flying'] },
    dragon5: { name: 'Dragon', p: 5, t: 5, colors: ['R'], sub: ['Dragon'], kw: ['flying'] },
    elf: { name: 'Elf Warrior', p: 1, t: 1, colors: ['G'], sub: ['Elf', 'Warrior'] },
    raccoon: { name: 'Raccoon', p: 3, t: 3, colors: ['G'], sub: ['Raccoon'] },
  };
  // card helpers
  const permTypes = ['Creature', 'Artifact', 'Enchantment', 'Planeswalker', 'Land'];
  const isPerm = (c) => permTypes.some(t => c.def.types.includes(t));
  const allMine = (G, pid, fn) => { for (const c of G.creatures(pid)) fn(c); };
  const chooseMode = async (G, pid, prompt, options, kind) => { const r = await G.ask(pid, { type: 'choice', prompt, options, kind }); return Math.max(0, options.indexOf(r)); };
  const exileTopPlay = async (G, pid, n, until, choose) => {
    const p = G.P(pid), top = p.library.slice(0, n);
    if (!top.length) return;
    for (const c of top) G.rawMove(c, 'exile');
    let pick = top;
    if (choose && top.length > 1) { const c = await G.ask(pid, { type: 'card', prompt: 'Choose the card you may play', options: top, kind: 'playpick' }); pick = [top.includes(c) ? c : top[0]]; }
    for (const c of pick) { c.playUntil = until; c.playBy = pid; }
    await G.msg(`${p.name} exiles ${top.map(c => c.name).join(', ')}${choose ? ` and may play ${pick[0].name}` : ''}.`);
    G.onUpdate();
  };
  const revealUntil = async (G, pid, pred, toHand) => {
    const p = G.P(pid), seen = [];
    while (p.library.length) { const c = p.library[0]; G.removeFromZone(c); c.zone = null; seen.push(c); if (pred(c)) break; }
    const hit = seen.length && pred(seen[seen.length - 1]) ? seen.pop() : null;
    if (hit) { p.library.unshift(hit); hit.zone = 'library'; if (toHand) G.rawMove(hit, 'hand'); }
    return { hit, rest: seen };
  };
  return { S, etb, attacks, myCr, oppCr, anyCr, on, T, landfall, castBy, castIS, castNC, myStep, endStep, upkeep, beginCombat, raid, morbid, diesSelf, combatToPlayer, drawNth, youAttack, otherEnters, lifeGain, power4, tok, isPerm, allMine, chooseMode, exileTopPlay, revealUntil };
}

function addFDN2(IMPL, H0) {
  const H = fdnHelpers(H0);
  const { S, etb, attacks, myCr, oppCr, anyCr, on, T, landfall, castIS, castNC, castBy, endStep, upkeep, beginCombat, raid, morbid, diesSelf, combatToPlayer, drawNth, youAttack, otherEnters, lifeGain, power4, tok, isPerm, allMine, chooseMode } = H;
  const add = (o) => Object.assign(IMPL, o);

  // ---- token rules ----
  add({
    Treasure: { mana: 'any', sacOnMana: true },
    Food: { abilities: [{ label: 'Gain 3 life ({2},T,sac)', cost: { g: 2 }, tap: true, sac: true, effect: async (G, item) => { await G.gainLife(item.controller, 3); await G.msg(`${G.P(item.controller).name} gains 3 life.`); }, ai: 'food' }] },
  });

  // ======================= WHITE =======================
  add({
    'Arahbo, the First Fang': {
      static: (G, self, c) => (c !== self && c.controller === self.controller && G.isCreature(c) && G.hasSub(c, 'Cat')) ? { p: 1, t: 1 } : null,
      triggers: [on('etb', (G, self, ev) => (ev.card.controller === self.controller && (ev.card === self || (G.hasSub(ev.card, 'Cat') && !ev.card.isToken && G.isCreature(ev.card)))) ? T('Create a 1/1 white Cat token.', async (G2, item) => { await G2.createTokens(item.controller, tok.cat); }) : null)],
    },
    'Armasaur Guide': {
      kw: ['vigilance'],
      triggers: [youAttack('Put a +1/+1 counter on target creature you control.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, (G, s, ev) => ev.attackers.length >= 3, [myCr()])],
    },
    'Cat Collector': {
      triggers: [etb('Create a Food token.', async (G, item) => { await G.food(item.controller); }),
        lifeGain((G, s, ev) => ev.first && G.active === s.controller, 'Create a 1/1 white Cat token.', async (G, item) => { await G.createTokens(item.controller, tok.cat); })],
    },
    'Celestial Armor': {
      flash: true, equip: { g: 3, W: 1 },
      static: (G, self, c) => self.attachedTo === c ? { p: 2, kw: ['flying'] } : null,
      triggers: [etb('Attach it to target creature you control; hexproof and indestructible until end of turn.', async (G, item, self) => { const t = G.tv(item, 0); if (t && self.zone === 'battlefield') { self.attachedTo = t; G.pump(t, 0, 0, ['hexproof', 'indestructible']); await G.msg(`${self.name} is attached to ${t.name}.`); } }, { targets: [myCr()] })],
      ai: { kind: 'artifact', score: 30 },
    },
    'Claws Out': {
      selfReduce: (G, pid) => G.creatures(pid).filter(c => G.hasSub(c, 'Cat')).length,
      resolve: async (G, item) => { allMine(G, item.controller, c => G.pump(c, 2, 2)); await G.msg('Creatures get +2/+2 until end of turn.'); },
      ai: { kind: 'pumpall' },
    },
    'Crystal Barricade': { kw: ['defender'], playerHexproof: true, preventNoncombatOthers: true },
    'Divine Resilience': {
      kicker: { g: 2, W: 1 },
      targets: [myCr('Which creature gains indestructible?')],
      resolve: async (G, item) => {
        const list = item.kicked ? G.creatures(item.controller) : [G.tv(item, 0)].filter(Boolean);
        for (const c of list) G.pump(c, 0, 0, ['indestructible']);
        await G.msg(`${list.map(c => c.name).join(', ') || 'Nothing'} gain${list.length === 1 ? 's' : ''} indestructible.`);
      },
      ai: { kind: 'protect' },
    },
    'Felidar Savior': {
      kw: ['lifelink'],
      triggers: [etb('Put a +1/+1 counter on each of up to two other target creatures you control.', async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) await G.addCounters(t, 1); } },
        { targets: [myCr('First creature (optional)', { optional: true, filter: (G, c, pid, ch, ctx) => c.controller === pid && c !== (ctx && ctx.source) }), myCr('Second creature (optional)', { optional: true, filter: (G, c, pid, ch, ctx) => c.controller === pid && c !== (ctx && ctx.source) })] })],
    },
    'Fleeting Flight': {
      targets: [anyCr('Choose a creature', false)],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; await G.addCounters(t, 1); G.pump(t, 0, 0, ['flying']); t.flags.turn_noCombatDmg = true; await G.msg(`${t.name} gets a +1/+1 counter and flies; combat damage to it is prevented.`); },
      ai: { kind: 'pump' },
    },
    'Guarded Heir': { kw: ['lifelink'], triggers: [etb('Create two 3/3 white Knight tokens.', async (G, item) => { await G.createTokens(item.controller, tok.knight, 2); })] },
    'Hare Apparent': {
      anyNumber: true,
      triggers: [etb('Create a 1/1 Rabbit for each other Hare Apparent you control.', async (G, item, self) => { const n = G.creatures(item.controller).filter(c => c !== self && c.name === 'Hare Apparent').length; if (n) await G.createTokens(item.controller, tok.rabbit, n); else await G.msg('No other Hare Apparent.'); })],
    },
    'Herald of Eternal Dawn': { flash: true, kw: ['flying'], cantLose: true },
    'Inspiring Paladin': {
      kwIf: (G, c) => G.active === c.controller ? ['first strike'] : null,
      static: (G, self, c) => (G.active === self.controller && c.controller === self.controller && G.isCreature(c) && c.counters > 0) ? { kw: ['first strike'] } : null,
    },
    'Luminous Rebuke': {
      selfReduce: (G, pid, card, v) => { const ts = v && v._targets; if (ts) return ts[0] && ts[0].o.tapped ? 3 : 0; return G.creatures().some(c => c.tapped && c.controller !== pid && !G.hexproofFrom(c, pid)) ? 3 : 0; },
      targets: [anyCr('Destroy which creature?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } },
      ai: { kind: 'removal' },
    },
    'Prideful Parent': { kw: ['vigilance'], triggers: [etb('Create a 1/1 white Cat token.', async (G, item) => { await G.createTokens(item.controller, tok.cat); })] },
    'Raise the Past': {
      resolve: async (G, item) => {
        const p = G.P(item.controller), list = p.graveyard.filter(c => G.isCreature(c) && G.cmc(c) <= 2);
        const evs = list.map(c => G.rawMove(c, 'battlefield', { controller: item.controller })); await G.afterMoves(evs);
        await G.msg(list.length ? `${list.map(c => c.name).join(', ')} return${list.length === 1 ? 's' : ''} to the battlefield.` : 'Nothing returns.');
      },
      ai: { kind: 'massreanimate', small: true },
    },
    'Skyknight Squire': {
      kwIf: (G, c) => c.counters >= 3 ? ['flying'] : null,
      subIf: (G, c) => c.counters >= 3 ? ['Knight'] : null,
      triggers: [otherEnters(null, 'Put a +1/+1 counter on this creature.', async (G, item, self) => { await G.addCounters(self, 1); })],
    },
    'Squad Rallier': {
      abilities: [{ label: 'Look at top 4 for a small creature ({2}{W})', cost: { g: 2, W: 1 }, effect: async (G, item) => { await G.lookPick(item.controller, 4, c => G.isCreature(c) && (typeof c.def.p === 'number' ? c.def.p : 0) <= 2, 'Reveal a creature with power 2 or less'); }, ai: 'dig' }],
    },
    'Sun-Blessed Healer': {
      kicker: { g: 1, W: 1 }, kw: ['lifelink'],
      triggers: [etb('Return target nonland permanent card with mana value 2 or less from your graveyard to the battlefield.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await G.msg(`${t.name} returns to the battlefield.`); } },
        { cond: (G, self) => self.flags.kicked, targets: [{ prompt: 'Return which card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && isPerm(c) && !G.isLand(c) && G.cmc(c) <= 2 }] })],
    },
    'Twinblade Blessing': { flash: true, static: (G, self, c) => self.attachedTo === c ? { kw: ['double strike'] } : null, auraTarget: { prompt: 'Enchant which creature?', kind: 'creature', hostile: false }, ai: { kind: 'auraBuff' } },
    "Valkyrie's Call": {
      triggers: [on('dies', (G, self, ev) => (ev.lki.controller === self.controller && !ev.lki.token && !ev.lki.sub.includes('Angel') && ev.card !== self) ? T(`Return ${ev.card.name} as an Angel with a +1/+1 counter.`, async (G2, item) => {
        const c = ev.card; if (c.zone !== 'graveyard') return;
        await G2.move(c, 'battlefield', { controller: c.owner }); c.flags.addKW = ['flying']; c.flags.addSub = ['Angel']; await G2.addCounters(c, 1);
        await G2.msg(`${c.name} returns as an Angel.`);
      }) : null)],
      ai: { kind: 'artifact', score: 25 },
    },
    'Vanguard Seraph': { kw: ['flying'], triggers: [lifeGain((G, s, ev) => ev.first, 'Surveil 1.', async (G, item) => { await G.surveil(item.controller, 1); })] },
    'Ajani, Caller of the Pride': {
      loyalty: [
        { n: 1, label: '+1/+1 counter on up to one creature', targets: [myCr('Put a +1/+1 counter on (optional)', { optional: true, filter: null })], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, ai: 'pwplus' },
        { n: -3, label: 'Flying and double strike until end of turn', targets: [myCr('Which creature?', { filter: null })], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['flying', 'double strike']); await G.msg(`${t.name} gains flying and double strike.`); } }, ai: 'pwminus', aiWhen: (G, pid) => G.canSorcery(pid) && G.creatures(pid).some(c => G.canAttack(c) && G.power(c) >= 3) },
        { n: -8, label: 'Create X 2/2 Cats (X = your life)', effect: async (G, item) => { await G.createTokens(item.controller, { ...tok.cat, p: 2, t: 2 }, G.P(item.controller).life); }, ai: 'pwminus', aiWhen: () => true },
      ],
    },
    'Angel of Finality': {
      kw: ['flying'],
      triggers: [etb("Exile target player's graveyard.", async (G, item) => { const t = G.tv(item, 0); if (!t) return; const n = t.graveyard.length; for (const c of t.graveyard.slice()) G.rawMove(c, 'exile'); await G.msg(`${t.name}'s graveyard (${n}) is exiled.`); }, { targets: [{ prompt: "Exile whose graveyard?", kind: 'player', hostile: true }] })],
    },
    'Authority of the Consuls': {
      oppCreaturesTapped: true,
      triggers: [on('etb', (G, self, ev) => (G.isCreature(ev.card) && ev.card.controller !== self.controller) ? T('You gain 1 life.', async (G2, item) => { await G2.gainLife(item.controller, 1); }) : null)],
      ai: { kind: 'artifact', score: 22 },
    },
    'Day of Judgment': { resolve: async (G) => { const all = G.creatures(); for (const c of all) await G.destroy(c); await G.msg('All creatures are destroyed.'); }, ai: { kind: 'wrath' } },
    'Giada, Font of Hope': {
      kw: ['flying', 'vigilance'],
      manaFor: (G, c, forCard) => (forCard && G.isCreature(forCard) && G.hasSub(forCard, 'Angel')) ? { col: 'W', pri: 0 } : null,
      triggers: [on('etb', (G, self, ev) => (ev.card !== self && G.isCreature(ev.card) && ev.card.controller === self.controller && G.hasSub(ev.card, 'Angel')) ? { text: 'Enters with extra +1/+1 counters.', immediate: true, resolve: async (G2) => { const n = G2.creatures(self.controller).filter(c => c !== ev.card && G2.hasSub(c, 'Angel')).length; if (n) await G2.addCounters(ev.card, n); } } : null)],
    },
    'Make Your Move': {
      targets: [{ prompt: 'Destroy which permanent?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') || G.isType(c, 'Enchantment') || (G.isCreature(c) && G.power(c) >= 4) }],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } },
      ai: { kind: 'removal', minPower: 4 },
    },
    'Mischievous Pup': {
      flash: true,
      triggers: [etb('Return up to one other target permanent you control to its owner\'s hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await G.msg(`${t.name} returns to its owner's hand.`); } },
        { targets: [{ prompt: 'Return which permanent? (optional)', kind: 'perm', optional: true, hostile: false, filter: (G, c, pid, ch, ctx) => c.controller === pid && c !== (ctx && ctx.source) && !G.isLand(c) && !!(c.im.triggers) }] })],
    },
    'Resolute Reinforcements': { flash: true, triggers: [etb('Create a 1/1 white Soldier token.', async (G, item) => { await G.createTokens(item.controller, tok.soldier); })] },
    'Savannah Lions': {},
    'Stroke of Midnight': {
      targets: [{ prompt: 'Destroy which nonland permanent?', kind: 'perm', hostile: true, filter: (G, c) => !G.isLand(c) }],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; const ctl = t.controller; await G.destroy(t); await G.msg(`${t.name} is destroyed.`); await G.createTokens(ctl, tok.human); },
      ai: { kind: 'exile' },
    },
    'Youthful Valkyrie': { kw: ['flying'], triggers: [otherEnters((G, s, c) => G.hasSub(c, 'Angel'), 'Put a +1/+1 counter on Youthful Valkyrie.', async (G, item, self) => { await G.addCounters(self, 1); })] },
  });

  // ======================= BLUE =======================
  const counterSpell = (filter, after) => ({
    targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => filter(G, s.card) }],
    resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t)) { const ctl = t.controller; if (await G.counter(t) && after) await after(G, ctl); } },
    ai: { kind: 'counterspell', filter },
  });
  add({
    'Arcane Epiphany': { selfReduce: (G, pid) => G.creatures(pid).some(c => G.hasSub(c, 'Wizard')) ? 1 : 0, resolve: async (G, item) => { await G.draw(item.controller, 3); await G.msg(`${G.P(item.controller).name} draws three cards.`); }, ai: { kind: 'draw' } },
    'Archmage of Runes': {
      reduce: (G, s, card) => (card.controller === s.controller || card.owner === s.controller) && (G.isType(card, 'Instant') || G.isType(card, 'Sorcery')) ? 1 : 0,
      triggers: [castIS('Draw a card.', async (G, item) => { await G.draw(item.controller, 1); })],
    },
    'Cephalid Inkmage': { triggers: [etb('Surveil 3.', async (G, item) => { await G.surveil(item.controller, 3); })], unblockableIf: (G, c) => G.threshold(c.controller) },
    'Clinquant Skymage': { kw: ['flying'], triggers: [on('draw', (G, self, ev) => ev.pid === self.controller ? T('Put a +1/+1 counter on Clinquant Skymage.', async (G2, item, src) => { await G2.addCounters(src, 1); }) : null)] },
    'Curator of Destinies': {
      uncounterable: true, kw: ['flying'],
      triggers: [etb('Look at the top five cards and make two piles; an opponent chooses one for your hand.', async (G, item) => {
        const pid = item.controller, opp = G.opp(pid), top = G.P(pid).library.slice(0, 5);
        if (!top.length) return;
        const down = [], up = [];
        for (const c of top) (await G.ask(pid, { type: 'yesno', prompt: `Put ${c.name} in the face-down pile?`, card: c, kind: 'pileDown' }) ? down : up).push(c);
        const pick = await G.ask(opp, { type: 'choice', prompt: `Which pile goes to ${G.P(pid).name}'s hand? Face-up: ${up.map(c => c.name).join(', ') || 'none'}`, options: [`FACE-DOWN (${down.length})`, `FACE-UP (${up.length})`], kind: 'curatorPile', piles: [down, up], owner: pid });
        const toHand = String(pick).startsWith('FACE-DOWN') ? down : up, toGy = toHand === down ? up : down;
        for (const c of toHand) G.rawMove(c, 'hand');
        const evs = toGy.map(c => G.rawMove(c, 'graveyard')); await G.afterMoves(evs);
        await G.msg(`${G.P(pid).name} puts ${toHand.length} card${toHand.length === 1 ? '' : 's'} into their hand and ${toGy.length} into the graveyard.`);
      })],
    },
    'Drake Hatcher': {
      kw: ['vigilance', 'prowess'],
      triggers: [combatToPlayer('Put that many incubation counters on it.', async (G, item, self) => { G.addCtr(self, 'incubation', item.data.n); })],
      abilities: [{ label: 'Create a 2/2 Drake (remove 3 incubation)', costs: { removeCtr: { type: 'incubation', n: 3 } }, effect: async (G, item) => { await G.createTokens(item.controller, tok.drake); }, ai: 'token' }],
    },
    'Elementalist Adept': { flash: true, kw: ['prowess'] },
    'Erudite Wizard': { triggers: [drawNth(2, 'Put a +1/+1 counter on Erudite Wizard.', async (G, item, self) => { await G.addCounters(self, 1); })] },
    'Faebloom Trick': {
      targets: [oppCr('Tap which creature? (optional)', { optional: true })],
      resolve: async (G, item) => { await G.createTokens(item.controller, tok.faerie, 2); const t = G.tv(item, 0); if (t) { t.tapped = true; await G.msg(`${t.name} is tapped.`); } },
      ai: { kind: 'token' },
    },
    'Grappling Kraken': { triggers: [landfall('Tap target creature an opponent controls and put a stun counter on it.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; G.addCtr(t, 'stun', 1); await G.msg(`${t.name} is tapped and stunned.`); } }, [oppCr()])] },
    'High Fae Trickster': { flash: true, kw: ['flying'], flashAll: true },
    'Homunculus Horde': { triggers: [drawNth(2, 'Create a token copy of this creature.', async (G, item, self) => { if (self.zone === 'battlefield') await G.createCopies(item.controller, self, 1); })] },
    'Inspiration from Beyond': {
      flashback: { g: 5, U: 2 },
      resolve: async (G, item) => {
        const pid = item.controller; await G.mill(pid, 3);
        const opts = G.P(pid).graveyard.filter(c => G.isType(c, 'Instant') || G.isType(c, 'Sorcery'));
        if (!opts.length) return;
        const c = await G.ask(pid, { type: 'card', prompt: 'Return an instant or sorcery to your hand', options: opts, kind: 'regrow' });
        const pick = opts.includes(c) ? c : opts[0]; G.rawMove(pick, 'hand'); await G.msg(`${pick.name} returns to ${G.P(pid).name}'s hand.`);
      },
      ai: { kind: 'draw' },
    },
    'Kaito, Cunning Infiltrator': {
      triggers: [on('damage', (G, self, ev) => (ev.combat && ev.target.life !== undefined && ev.source.controller === self.controller && G.isCreature(ev.source)) ? T('Put a loyalty counter on Kaito.', async (G2, item, src) => { G2.addCtr(src, 'loyalty', 1); }) : null)],
      loyalty: [
        { n: 1, label: "Creature can't be blocked; loot", targets: [myCr('Make which creature unblockable? (optional)', { optional: true })], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['unblockable']); await G.loot(item.controller); }, ai: 'pwplus' },
        { n: -2, label: 'Create a 2/1 Ninja', effect: async (G, item) => { await G.createTokens(item.controller, tok.ninja); }, ai: 'pwminus', aiWhen: (G, pid, c) => (c.ctr.loyalty || 0) >= 4 || !G.creatures(pid).length },
        { n: -9, label: 'Emblem: Ninja whenever a player casts a spell', effect: async (G, item) => { G.addEmblem(item.controller, 'Kaito emblem', { triggers: [(G2, e, ev) => ev.type === 'cast' ? { text: 'Create a 2/1 Ninja.', resolve: async (G3) => { await G3.createTokens(e.controller, tok.ninja); } } : null] }); await G.msg('Kaito\'s emblem is created.'); }, ai: 'pwminus', aiWhen: () => true },
      ],
    },
    'Kiora, the Rising Tide': {
      triggers: [etb('Draw two cards, then discard two cards.', async (G, item) => { await G.draw(item.controller, 2); await G.discard(item.controller, 2); }),
        attacks('Create Scion of the Deep, a legendary 8/8 Octopus.', async (G, item) => { if (G.threshold(item.controller)) { const [t] = await G.createTokens(item.controller, { name: 'Scion of the Deep', p: 8, t: 8, colors: ['U'], sub: ['Octopus'] }); if (t) t.def.super = ['Legendary']; } })],
    },
    'Lunar Insight': { resolve: async (G, item) => { const n = new Set(G.perms(item.controller).filter(c => !G.isLand(c)).map(c => G.cmc(c))).size; await G.draw(item.controller, n); await G.msg(`${G.P(item.controller).name} draws ${n} card${n === 1 ? '' : 's'}.`); }, ai: { kind: 'draw' } },
    'Mischievous Mystic': { kw: ['flying'], triggers: [drawNth(2, 'Create a 1/1 Faerie with flying.', async (G, item) => { await G.createTokens(item.controller, tok.faerie); })] },
    'Skyship Buccaneer': { kw: ['flying'], triggers: [etb('Raid: draw a card.', async (G, item) => { await G.draw(item.controller, 1); }, { cond: (G, self) => raid(G, self) })], ai: { raid: true } },
    'Sphinx of Forgotten Lore': {
      flash: true, kw: ['flying'],
      triggers: [attacks('Target instant or sorcery card in your graveyard gains flashback this turn.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.fbTurn = G.turn; await G.msg(`${t.name} gains flashback this turn.`); } }, { targets: [{ prompt: 'Which card gains flashback?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && (G.isType(c, 'Instant') || G.isType(c, 'Sorcery')) }] })],
    },
    'Brineborn Cutthroat': { flash: true, triggers: [castBy((G, s) => G.active !== s.controller, 'Put a +1/+1 counter on Brineborn Cutthroat.', async (G, item, self) => { await G.addCounters(self, 1); })] },
    'Essence Scatter': counterSpell((G, c) => G.isCreature(c)),
    'Extravagant Replication': {
      triggers: [upkeep('Create a token copy of another target nonland permanent you control.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.createCopies(item.controller, t, 1); }, null,
        [{ prompt: 'Copy which permanent?', kind: 'perm', hostile: false, filter: (G, c, pid, ch, ctx) => c.controller === pid && !G.isLand(c) && c !== (ctx && ctx.source) }])],
      ai: { kind: 'artifact', score: 24 },
    },
    'Fleeting Distraction': {
      targets: [anyCr('Give which creature -1/-0?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, -1, 0); await G.draw(item.controller, 1); },
      ai: { kind: 'draw' },
    },
    'Imprisoned in the Moon': {
      overrideTo: 'land', enchantAny: true,
      auraTarget: { prompt: 'Enchant which creature, land or planeswalker?', kind: 'perm', hostile: true, filter: (G, c) => G.isCreature(c) || G.isLand(c) || G.isPW(c) },
      ai: { kind: 'auraBad' },
    },
    'Lightshell Duo': { kw: ['prowess'], triggers: [etb('Surveil 2.', async (G, item) => { await G.surveil(item.controller, 2); })] },
    Micromancer: { triggers: [etb('Search for an instant or sorcery with mana value 1.', async (G, item) => { await G.tutor(item.controller, c => (G.isType(c, 'Instant') || G.isType(c, 'Sorcery')) && G.cmc(c) === 1, 'Find an instant or sorcery with mana value 1'); })] },
    "An Offer You Can't Refuse": counterSpell((G, c) => !G.isCreature(c), async (G, ctl) => { await G.treasure(ctl, 2); }),
    Omniscience: { omniscience: true, ai: { kind: 'artifact', score: 40 } },
    'Run Away Together': {
      targets: [anyCr('First creature', false), { prompt: 'Second creature (other player)', kind: 'creature', hostile: true, filter: (G, c, pid, chosen) => !chosen[0] || c.controller !== chosen[0].o.controller }],
      resolve: async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) { await G.bounce(t); await G.msg(`${t.name} returns to its owner's hand.`); } } },
      ai: { kind: 'bounceTrade' },
    },
    'Self-Reflection': {
      flashback: { g: 3, U: 1 },
      targets: [myCr('Copy which creature?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.createCopies(item.controller, t, 1); },
      ai: { kind: 'copy' },
    },
    'Time Stop': {
      resolve: async (G, item, card) => {
        G.rawMove(card, 'exile');
        for (const it of G.stack.slice()) if (it.kind === 'spell' && !it.copy) { it.card.zone = null; G.rawMove(it.card, 'exile'); }
        G.stack.length = 0; G.endTurn = true; G.combat = null;
        await G.msg('Time stops: the turn ends.');
      },
      ai: { kind: 'timestop' },
    },
    'Tolarian Terror': { ward: { g: 2 }, selfReduce: (G, pid) => G.P(pid).graveyard.filter(c => G.isType(c, 'Instant') || G.isType(c, 'Sorcery')).length },
    'Witness Protection': { overrideTo: 'citizen', auraTarget: { prompt: 'Enchant which creature?', kind: 'creature', hostile: true }, ai: { kind: 'auraBad' } },
  });

  // ======================= BLACK =======================
  add({
    'Abyssal Harvester': {
      abilities: [{ label: 'Copy a creature that died this turn (T)', tap: true,
        targets: [{ prompt: 'Exile which creature card?', kind: 'gyAny', filter: (G, c) => G.isCreature(c) && c.gyTurn === G.turn }],
        effect: async (G, item, self) => {
          const t = G.tv(item, 0); if (!t) return;
          G.rawMove(t, 'exile'); await G.msg(`${t.name} is exiled.`);
          const [copy] = await G.createCopies(item.controller, t, 1, { addSub: ['Nightmare'] });
          for (const o of G.perms(item.controller).filter(x => x.isToken && G.hasSub(x, 'Nightmare') && x !== copy)) await G.move(o, 'exile');
        }, ai: 'harvest' }],
    },
    'Arbiter of Woe': {
      addl: { sac: 1 }, kw: ['flying'],
      triggers: [etb('Each opponent discards a card and loses 2 life; you draw a card and gain 2 life.', async (G, item) => { const o = G.opp(item.controller); await G.discard(o, 1); await G.loseLife(o, 2); await G.draw(item.controller, 1); await G.gainLife(item.controller, 2); })],
      ai: { sacFodder: true },
    },
    'Billowing Shriekmass': { kw: ['flying'], static: (G, self, c) => (c === self && G.threshold(self.controller)) ? { p: 2, t: 1 } : null, triggers: [etb('Mill three cards.', async (G, item) => { await G.mill(item.controller, 3); })] },
    'Blasphemous Edict': {
      altCost: { cond: (G) => G.creatures().length >= 13, cost: { g: 0, B: 1 } },
      resolve: async (G) => {
        for (const pid of [G.active, G.opp(G.active)]) {
          const cs = G.creatures(pid); const picks = cs.length <= 13 ? cs : await G.chooseN(pid, cs, 13, 'Sacrifice a creature', 'sacCost');
          await G.putIntoGraveyard(picks);
        }
        await G.msg('Each player sacrifices thirteen creatures.');
      },
      ai: { kind: 'wrath' },
    },
    'Bloodthirsty Conqueror': { kw: ['flying', 'deathtouch'], triggers: [on('lifeloss', (G, self, ev) => ev.pid !== self.controller ? T(`You gain ${ev.amount} life.`, async (G2, item) => { await G2.gainLife(item.controller, ev.amount); }) : null)] },
    'Crypt Feaster': { kw: ['menace'], triggers: [attacks('Threshold: +2/+0 until end of turn.', async (G, item, self) => { if (G.threshold(item.controller)) G.pump(self, 2, 0); })] },
    'High-Society Hunter': {
      kw: ['flying'],
      triggers: [attacks('You may sacrifice another creature for a +1/+1 counter.', async (G, item, self) => {
        const opts = G.creatures(item.controller).filter(c => c !== self); if (!opts.length) return;
        const c = await G.ask(item.controller, { type: 'card', prompt: 'Sacrifice another creature? (B: no)', options: opts, optional: true, kind: 'optSac' });
        if (c && opts.includes(c)) { await G.sacrifice(c); await G.msg(`${G.P(item.controller).name} sacrifices ${c.name}.`); await G.addCounters(self, 1); }
      }),
        on('dies', (G, self, ev) => (ev.card !== self && !ev.lki.token) ? T('Draw a card.', async (G2, item) => { await G2.draw(item.controller, 1); }) : null)],
    },
    'Hungry Ghoul': { abilities: [{ label: '+1/+1 counter ({1}, sac another creature)', cost: { g: 1 }, costs: { sac: { notSelf: true, filter: (G, x) => G.isCreature(x), prompt: 'Sacrifice another creature' } }, effect: async (G, item, self) => { await G.addCounters(self, 1); }, ai: 'sacgrow' }] },
    'Infernal Vessel': {
      triggers: [diesSelf('Return it as a Demon with two +1/+1 counters.', async (G, item, self) => { if (self.zone !== 'graveyard') return; await G.move(self, 'battlefield', { controller: self.owner }); self.flags.addSub = ['Demon']; await G.addCounters(self, 2); await G.msg(`${self.name} returns as a Demon.`); }, (G, s, ev) => !ev.lki.sub.includes('Demon'))],
    },
    'Infestation Sage': { triggers: [diesSelf('Create a 1/1 black and green Insect with flying.', async (G, item) => { await G.createTokens(item.controller, tok.insect); })] },
    'Midnight Snack': {
      triggers: [endStep('Raid: create a Food token.', async (G, item) => { await G.food(item.controller); }, raid)],
      abilities: [{ label: 'Opponent loses life gained this turn ({2}{B}, sac)', cost: { g: 2, B: 1 }, sac: true, targets: [S.opponent()], effect: async (G, item) => { const t = G.tv(item, 0); const n = G.P(item.controller).gainedThisTurn; if (t && n) { await G.loseLife(t.id, n); await G.msg(`${t.name} loses ${n} life.`); } }, ai: 'snack' }],
      ai: { kind: 'artifact', score: 18 },
    },
    'Nine-Lives Familiar': {
      asEnters: async (G, c) => { if (c.flags.wasCast) G.addCtr(c, 'revival', 8); },
      triggers: [diesSelf('Return it at the beginning of the next end step.', async (G, item, self) => {
        const n = (item.data.lki.ctr.revival || 0) - 1, ver = self.ver;
        G.delayed.push({ when: 'end', text: 'Nine-Lives Familiar returns.', source: self, controller: item.controller, fn: async (G2) => { if (self.zone === 'graveyard' && self.ver === ver) { await G2.move(self, 'battlefield', { controller: self.owner }); if (n > 0) G2.addCtr(self, 'revival', n); await G2.msg(`${self.name} returns (${n} revival counter${n === 1 ? '' : 's'}).`); } } });
      }, (G, s, ev) => (ev.lki.ctr.revival || 0) > 0)],
    },
    'Revenge of the Rats': {
      flashback: { g: 2, B: 2 },
      resolve: async (G, item) => { const n = G.P(item.controller).graveyard.filter(c => G.isCreature(c)).length; if (n) await G.createTokens(item.controller, tok.rat, n, { tapped: true }); else await G.msg('No creature cards in the graveyard.'); },
      ai: { kind: 'ratTokens' },
    },
    "Seeker's Folly": {
      modes: [
        { label: 'Opponent discards two cards', targets: [S.opponent()], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.discard(t.id, 2); } },
        { label: "Opponents' creatures get -1/-1", resolve: async (G, item) => { for (const c of G.creatures(G.opp(item.controller))) G.pump(c, -1, -1); await G.msg('Opposing creatures get -1/-1.'); } },
      ],
      ai: { kind: 'folly' },
    },
    'Soul-Shackled Zombie': {
      triggers: [etb('Exile up to two cards from a single graveyard; if a creature was exiled, drain 2.', async (G, item) => {
        let creature = false;
        for (const i of [0, 1]) { const t = G.tv(item, i); if (t) { if (G.isCreature(t)) creature = true; G.rawMove(t, 'exile'); } }
        if (creature) { await G.loseLife(G.opp(item.controller), 2); await G.gainLife(item.controller, 2); await G.msg('Opponent loses 2 life; you gain 2.'); } else G.onUpdate();
      }, { targets: [{ prompt: 'Exile a card (optional)', kind: 'gyAny', optional: true, filter: (G, c, pid) => c.owner !== pid || G.isCreature(c) }, { prompt: 'Exile another card from the same graveyard (optional)', kind: 'gyAny', optional: true, filter: (G, c, pid, chosen) => !chosen[0] || c.owner === chosen[0].o.owner }] })],
    },
    Stab: { targets: [anyCr('Give which creature -2/-2?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, -2, -2); await G.msg(`${t.name} gets -2/-2.`); } }, ai: { kind: 'damage', amount: 2 } },
    'Tinybones, Bauble Burglar': {
      tinybones: true,
      triggers: [on('discard', (G, self, ev) => ev.pid !== self.controller ? T(`Exile ${ev.card.name} with a stash counter.`, async (G2) => { const c = ev.card; if (c.zone === 'graveyard') { G2.rawMove(c, 'exile'); c.stash = true; c.ctr = { stash: 1 }; await G2.msg(`${c.name} is stashed.`); } }) : null)],
      abilities: [{ label: 'Each opponent discards ({3}{B},T)', cost: { g: 3, B: 1 }, tap: true, sorcery: true, effect: async (G, item) => { await G.discard(G.opp(item.controller), 1); }, ai: 'discard' }],
    },
    'Tragic Banshee': {
      triggers: [etb('Target creature an opponent controls gets -1/-1 (morbid: -13/-13).', async (G, item) => { const t = G.tv(item, 0); if (!t) return; const n = morbid(G) ? 13 : 1; G.pump(t, -n, -n); await G.msg(`${t.name} gets -${n}/-${n}.`); }, { targets: [oppCr()] })],
    },
    'Zul Ashur, Lich Lord': {
      ward: { life: 2 },
      abilities: [{ label: 'Cast a Zombie from your graveyard this turn (T)', tap: true, targets: [{ prompt: 'Which Zombie card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) && G.hasSub(c, 'Zombie') }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.mayCastTurn = G.turn; await G.msg(`${t.name} may be cast from the graveyard this turn.`); } }, ai: 'zul' }],
    },
    'Bake into a Pie': { targets: [anyCr('Destroy which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await G.msg(`${t.name} is destroyed.`); } await G.food(item.controller); }, ai: { kind: 'removal' } },
    'Burglar Rat': { triggers: [etb('Each opponent discards a card.', async (G, item) => { await G.discard(G.opp(item.controller), 1); })] },
    'Diregraf Ghoul': { entersTapped: true },
    Exsanguinate: { resolve: async (G, item) => { const x = item.x, o = G.opp(item.controller); await G.loseLife(o, x); await G.gainLife(item.controller, x); await G.msg(`${G.P(o).name} loses ${x}; ${G.P(item.controller).name} gains ${x}.`); }, ai: { kind: 'xdrain' } },
    'Fake Your Own Death': {
      targets: [anyCr('Which creature?', false)],
      resolve: async (G, item) => {
        const t = G.tv(item, 0); if (!t) return; G.pump(t, 2, 0);
        const ver = t.ver, pid = item.controller;
        G.watchers.push({ untilEOT: true, source: t, controller: pid, fn: (G2, ev) => (ev.type === 'dies' && ev.card === t && ev.lki.ver === ver) ? { text: `${t.name} returns tapped; create a Treasure.`, resolve: async (G3) => { if (t.zone === 'graveyard') await G3.move(t, 'battlefield', { controller: t.owner, tapped: true }); await G3.treasure(pid); } } : null });
        await G.msg(`${t.name} gets +2/+0 and will return if it dies this turn.`);
      },
      ai: { kind: 'pump' },
    },
    'Liliana, Dreadhorde General': {
      triggers: [on('dies', (G, self, ev) => ev.lki.controller === self.controller ? T('Draw a card.', async (G2, item) => { await G2.draw(item.controller, 1); }) : null)],
      loyalty: [
        { n: 1, label: 'Create a 2/2 Zombie', effect: async (G, item) => { await G.createTokens(item.controller, tok.zombie); }, ai: 'pwplus' },
        { n: -4, label: 'Each player sacrifices two creatures', effect: async (G) => { for (const pid of [G.active, G.opp(G.active)]) { const cs = G.creatures(pid); const picks = cs.length <= 2 ? cs : await G.chooseN(pid, cs, 2, 'Sacrifice a creature', 'sacCost'); await G.putIntoGraveyard(picks); } await G.msg('Each player sacrifices two creatures.'); }, ai: 'pwminus', aiWhen: (G, pid) => G.creatures(G.opp(pid)).length >= 1 && G.creatures(G.opp(pid)).length >= G.creatures(pid).length },
        { n: -9, label: 'Opponents keep one permanent of each type', effect: async (G, item) => {
          const o = G.opp(item.controller), keep = new Set();
          for (const t of ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker']) { const opts = G.perms(o).filter(c => G.isType(c, t)); if (!opts.length) continue; if ([...keep].some(k => G.isType(k, t))) continue; const c = await G.ask(o, { type: 'card', prompt: `Keep which ${t.toLowerCase()}?`, options: opts, kind: 'keep' }); keep.add(opts.includes(c) ? c : opts[0]); }
          await G.putIntoGraveyard(G.perms(o).filter(c => !keep.has(c))); await G.msg(`${G.P(o).name} sacrifices the rest.`);
        }, ai: 'pwminus', aiWhen: () => true },
      ],
    },
    'Marauding Blight-Priest': { triggers: [lifeGain(null, 'Each opponent loses 1 life.', async (G, item) => { await G.loseLife(G.opp(item.controller), 1); })] },
    'Painful Quandary': {
      triggers: [on('cast', (G, self, ev) => ev.controller !== self.controller ? T('That player loses 5 life unless they discard a card.', async (G2) => {
        const o = ev.controller, p = G2.P(o);
        if (p.hand.length && await G2.ask(o, { type: 'yesno', prompt: 'Painful Quandary: discard a card? (otherwise lose 5 life)', kind: 'quandary' })) await G2.discard(o, 1);
        else { await G2.loseLife(o, 5); await G2.msg(`${p.name} loses 5 life.`); }
      }) : null)],
      ai: { kind: 'artifact', score: 26 },
    },
    'Phyrexian Arena': { triggers: [upkeep('Draw a card and lose 1 life.', async (G, item) => { await G.draw(item.controller, 1); await G.loseLife(item.controller, 1); })], ai: { kind: 'artifact', score: 26 } },
    Pilfer: {
      targets: [S.opponent()],
      resolve: async (G, item) => {
        const t = G.tv(item, 0); if (!t) return;
        await G.msg(`${t.name} reveals: ${t.hand.map(c => c.name).join(', ') || 'nothing'}.`);
        const opts = t.hand.filter(c => !G.isLand(c)); if (!opts.length) return;
        const c = await G.ask(item.controller, { type: 'card', prompt: 'Choose a nonland card to discard', options: opts, kind: 'pilfer' });
        const pick = opts.includes(c) ? c : opts[0]; await G.move(pick, 'graveyard'); await G.msg(`${t.name} discards ${pick.name}.`); G.emit({ type: 'discard', pid: t.id, card: pick });
      },
      ai: { kind: 'discard' },
    },
    'Reassembling Skeleton': {
      gyAbilities: [{ label: 'Return to the battlefield tapped ({1}{B})', cost: { g: 1, B: 1 }, effect: async (G, item, self) => { if (self.zone === 'graveyard') { await G.move(self, 'battlefield', { controller: self.owner, tapped: true }); await G.msg(`${self.name} reassembles.`); } }, ai: 'reassemble' }],
    },
    'Rise of the Dark Realms': {
      resolve: async (G, item) => { const all = []; for (const p of G.players) all.push(...p.graveyard.filter(c => G.isCreature(c))); const evs = all.map(c => G.rawMove(c, 'battlefield', { controller: item.controller })); await G.afterMoves(evs); await G.msg(`${all.length} creature${all.length === 1 ? '' : 's'} rise under ${G.P(item.controller).name}'s control.`); },
      ai: { kind: 'massreanimate' },
    },
    'Rune-Scarred Demon': { kw: ['flying'], triggers: [etb('Search your library for a card.', async (G, item) => { await G.tutor(item.controller, () => true, 'Search for any card', 'hand', { hidden: true }); })] },
  });
}

if (typeof module !== 'undefined') module.exports = { addFDN2, fdnHelpers };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addFDN2(IMPL, { S, etb, attacks });
