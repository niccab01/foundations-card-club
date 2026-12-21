// ===================== Card implementations: Planar Chaos theme decks =====================
// Endless March, Ixidor's Legacy, Rituals of Rebirth, Unraveling Mind (incl. the Time Spiral
// and timeshifted cards those decks use).
'use strict';
function addPLC(IMPL, H) {
  const { S, etb } = H;
  const add = (o) => Object.assign(IMPL, o);
  // ---------- shared builders ----------
  const leaves = (text, resolve, opts = {}) => (G, self, ev) => (ev.type === 'leaves' && ev.card === self) ? { text, resolve, targets: opts.targets } : null;
  const dies = (text, resolve) => (G, self, ev) => (ev.type === 'dies' && ev.card === self) ? { text, resolve } : null;
  const turnedUp = (text, resolve, opts = {}) => (G, self, ev) => (ev.type === 'turnedup' && ev.card === self) ? { text, resolve, targets: opts.targets } : null;
  const castSelf = (text, resolve) => (G, self, ev) => (ev.type === 'cast' && ev.card === self) ? { text, resolve, data: { item: ev.item } } : null;
  const hitsPlayer = (G, self, ev) => ev.type === 'damage' && ev.source === self && ev.combat && ev.target.life !== undefined;
  const say = (G, s) => G.msg(s);
  const destroyNoRegen = async (G, t) => { if (!t) return; t.flags.noRegenTurn = true; await G.destroy(t, { noRegen: true }); await say(G, `${t.name} is destroyed.`); };
  const bounceOwn = async (G, pid, n, filter, what = 'creature') => {
    for (let i = 0; i < n; i++) {
      const opts = G.perms(pid).filter(c => filter(G, c));
      if (!opts.length) return;
      const c = await G.ask(pid, { type: 'card', prompt: `Return a ${what} you control to its owner's hand (${n - i} left)`, options: opts, kind: 'bounceOwn' });
      const pick = opts.includes(c) ? c : opts[0];
      await G.move(pick, 'hand'); await say(G, `${pick.name} returns to its owner's hand.`);
    }
  };
  const isCr = (G, c) => G.isCreature(c);
  const SHEEP = { name: 'Sheep', p: 0, t: 1, colors: ['G'], sub: ['Sheep'] };
  const APE = { name: 'Ape', p: 3, t: 3, colors: ['G'], sub: ['Ape'] };
  const GOBLIN = { name: 'Goblin', p: 1, t: 1, colors: ['R'], sub: ['Goblin'] };
  const SOLDIER = { name: 'Soldier', p: 1, t: 1, colors: ['W'], sub: ['Soldier'] };
  const SERF = { name: 'Serf', p: 0, t: 1, colors: ['B'], sub: ['Serf'] };
  const CATW = { name: 'Cat Warrior', p: 2, t: 2, colors: ['G'], sub: ['Cat', 'Warrior'], kw: ['forestwalk'] };
  const BKNIGHT = { name: 'Knight', p: 2, t: 2, colors: ['B'], sub: ['Knight'], kw: ['flanking', 'pro:W', 'haste'] };
  const anyCreature = (prompt, extra = {}) => ({ prompt, kind: 'creature', ...extra });
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const tgtSpell = (prompt, filter) => ({ prompt, kind: 'spell', filter });
  const targetsPermOf = (pid) => (G, s) => (s.targets || []).some(t => t && t.o && t.o.life === undefined && t.o.zone === 'battlefield' && t.o.controller === pid);
  const singleTarget = (s) => (s.targets || []).filter(Boolean).length === 1;
  const vanishSac = async (G, c) => { if (c.zone === 'battlefield' && c.im.vanishing && !(c.ctr.time > 0)) { await G.sacrifice(c); await say(G, `${c.name} vanishes.`); } };
  const morphPT = (G, c) => c.flags.choicePT || { p: 0, t: 0 };
  const choosePT = (choices) => async (G, c) => {
    const labels = choices.map(x => x.label);
    const pick = await G.ask(c.controller, { type: 'choice', prompt: `${c.name} becomes:`, options: labels, kind: 'ptchoice', card: c });
    const ch = choices[Math.max(0, labels.indexOf(pick))];
    c.flags.choicePT = { p: ch.p, t: ch.t }; if (ch.kw) c.flags.addKW = (c.flags.addKW || []).concat(ch.kw);
    await say(G, `${c.name} becomes a ${ch.label}.`);
  };
  const discardFor = (label) => ({ discard: 1, prompt: label });

  add({
    // ================= ENDLESS MARCH (W/R vanishing + rescue) =================
    'Avalanche Riders': { triggers: [etb('Destroy target land.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, { targets: [{ prompt: 'Destroy which land?', kind: 'perm', hostile: true, filter: (G, c, pid) => G.isLand(c) && c.controller !== pid }] })] },
    'Aven Riftwatcher': { triggers: [etb('You gain 2 life.', async (G, item) => { await G.gainLife(item.controller, 2); }), leaves('You gain 2 life.', async (G, item) => { await G.gainLife(item.controller, 2); })] },
    'Brute Force': { targets: [S.creature('Which creature gets +3/+3?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 3, 3); await say(G, `${t.name} gets +3/+3.`); } }, ai: { kind: 'pump', p: 3, t: 3 } },
    'Children of Korlis': { abilities: [{ label: 'Gain life you lost this turn (sacrifice)', sac: true, effect: async (G, item) => { const n = G.P(item.controller).lostLifeThisTurn; await G.gainLife(item.controller, n); await say(G, `${G.P(item.controller).name} gains ${n} life.`); }, ai: 'korlis' }] },
    'Dawn Charm': {
      modes: [
        { label: 'Prevent combat damage', targets: [], resolve: async (G) => { G.fogTurn = G.turn; await say(G, 'All combat damage this turn will be prevented.'); } },
        { label: 'Regenerate a creature', targets: [S.myCreature('Regenerate which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.regen++; await say(G, `${t.name} will regenerate.`); } } },
        { label: 'Counter a spell that targets you', targets: [tgtSpell('Counter which spell?', (G, s, pid) => (s.targets || []).some(t => t && t.o && t.o.life !== undefined && t.o.id === pid))], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.counter(t); } },
      ], ai: { kind: 'dawncharm' },
    },
    'Dead // Gone': {
      modes: [
        { label: 'Dead {R}: 2 damage', cost: { g: 0, R: 1 }, targets: [hostileCr('Dead: 2 damage to which creature?', { dmg: 2 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 2); await say(G, `Dead deals 2 damage to ${t.name}.`); } } },
        { label: 'Gone {2}{R}: bounce', cost: { g: 2, R: 1 }, targets: [S.oppCreature('Gone: return which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to its owner's hand.`); } } },
      ], ai: { kind: 'damage', amount: 2, modeDamage: 0 },
    },
    'Dust Elemental': { triggers: [etb('Return three creatures you control to their owner\'s hand.', async (G, item) => { await bounceOwn(G, item.controller, 3, isCr); })] },
    'Fatal Frenzy': {
      targets: [S.myCreature('Which creature goes into a frenzy?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; const x = G.power(t); G.pump(t, x, 0, ['trample']); await say(G, `${t.name} gets +${x}/+0 and trample.`); G.delayed.push({ when: 'end', text: `Sacrifice ${t.name} (Fatal Frenzy).`, source: t, controller: item.controller, fn: async (G2) => { if (t.zone === 'battlefield') { await G2.sacrifice(t); await say(G2, `${t.name} is sacrificed.`); } } }); },
      ai: { kind: 'frenzy' },
    },
    'Keldon Marauders': {
      triggers: [
        etb('1 damage to target player.', async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await say(G, `Keldon Marauders deals 1 damage to ${t.name}.`); } }, { targets: [S.opponent('Damage which player?')] }),
        leaves('1 damage to target player.', async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.loseLife(t.id, 1); await say(G, `Keldon Marauders deals 1 damage to ${t.name}.`); } }, { targets: [S.opponent('Damage which player?')] }),
      ],
    },
    'Lavacore Elemental': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.combat && ev.target.life !== undefined && self.zone === 'battlefield' && ev.source.controller === self.controller && ev.source.zone === 'battlefield' && G.isCreature(ev.source)) ? { text: 'Put a time counter on it.', quiet: true, resolve: async (G2) => { G2.addCtr(self, 'time', 1); G2.log('Lavacore Elemental gets a time counter.'); } } : null] },
    'Mogg War Marshal': { triggers: [etb('Create a 1/1 red Goblin.', async (G, item) => { await G.createTokens(item.controller, GOBLIN); }), dies('Create a 1/1 red Goblin.', async (G, item) => { await G.createTokens(item.controller, GOBLIN); })] },
    'Riftmarked Knight': { onLastTime: async (G, c) => { await say(G, 'Riftmarked Knight: a 2/2 black Knight joins the fight!'); await G.createTokens(c.owner, BKNIGHT); } },
    'Stonecloaker': {
      triggers: [
        etb('Return a creature you control to its owner\'s hand.', async (G, item) => { await bounceOwn(G, item.controller, 1, isCr); }),
        etb('Exile target card from a graveyard.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'exile'); await say(G, `${t.name} is exiled.`); } }, { targets: [{ prompt: 'Exile which card from a graveyard?', kind: 'gyAny', optional: true }] }),
      ],
    },
    'Stormfront Riders': {
      triggers: [
        etb('Return two creatures you control to their owner\'s hand.', async (G, item) => { await bounceOwn(G, item.controller, 2, isCr); }),
        (G, self, ev) => (ev.type === 'leaves' && ev.to === 'hand' && ev.lki && ev.lki.creature && ev.card.owner === self.controller && (self.zone === 'battlefield' || ev.card === self)) ? { text: 'Create a 1/1 white Soldier.', resolve: async (G2) => { await G2.createTokens(self.controller, SOLDIER); } } : null,
      ],
    },
    'Sunlance': { targets: [hostileCr('3 damage to which nonwhite creature?', { dmg: 3, filter: (G, c) => !G.isColor(c, 'W') })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 3); await say(G, `Sunlance deals 3 damage to ${t.name}.`); } }, ai: { kind: 'damage', amount: 3 } },
    'Timecrafting': {
      modes: [
        { label: 'Remove X time counters', targets: [{ prompt: 'Remove time counters from what?', kind: 'permOrSuspended', filter: (G, c) => (c.ctr.time || 0) > 0 }], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; if (t.suspended) { for (let i = 0; i < item.x && t.suspended; i++) await G.removeTimeCounter(t); } else { G.removeCtr(t, 'time', item.x); await say(G, `${t.name}: ${t.ctr.time || 0} time counters left.`); await vanishSac(G, t); } } },
        { label: 'Add X time counters', targets: [{ prompt: 'Add time counters to what?', kind: 'permOrSuspended', filter: (G, c) => (c.ctr.time || 0) > 0 }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.ctr.time = (t.ctr.time || 0) + item.x; G.onUpdate(); await say(G, `${t.name} now has ${t.ctr.time} time counters.`); } } },
      ], ai: { kind: 'timecrafting' },
    },
    'Whitemane Lion': { triggers: [etb('Return a creature you control to its owner\'s hand.', async (G, item) => { await bounceOwn(G, item.controller, 1, isCr); })] },

    // ================= IXIDOR'S LEGACY (mono-U morph) =================
    'Aeon Chronicler': { cda: (G, c) => { const n = G.P(c.controller).hand.length; return { p: n, t: n }; }, suspend: { n: 'X', cost: { g: 3, U: 1 } }, onTimeRemoved: async (G, c) => { await G.draw(c.owner, 1); await say(G, `${G.P(c.owner).name} draws a card (Aeon Chronicler).`); } },
    'Aquamorph Entity': { cda: morphPT, asFaceUp: true, asEnters: choosePT([{ label: '5/1', p: 5, t: 1 }, { label: '1/5', p: 1, t: 5 }]) },
    'Brine Elemental': { triggers: [turnedUp('Each opponent skips their next untap step.', async (G, item) => { const o = G.P(G.opp(item.controller)); o.skipUntap = (o.skipUntap || 0) + 1; await say(G, `${o.name} will skip their next untap step!`); })] },
    'Coral Trickster': { triggers: [turnedUp('You may tap or untap target permanent.', async (G, item) => { const t = G.tv(item, 0); if (!t) return; t.tapped = !t.tapped; await say(G, `${t.name} becomes ${t.tapped ? 'tapped' : 'untapped'}.`); G.onUpdate(); }, { targets: [{ prompt: 'Tap or untap which permanent?', kind: 'perm', optional: true, hostile: true, filter: (G, c, pid) => c.controller !== pid ? !c.tapped : c.tapped }] })] },
    'Crookclaw Transmuter': { triggers: [etb('Switch target creature\'s power and toughness until end of turn.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.mods.push({ switchPT: true }); await say(G, `${t.name}'s power and toughness are switched.`); G.onUpdate(); } }, { targets: [hostileCr('Switch which creature\'s P/T?', { filter: (G, c) => G.power(c) > G.toughness(c) || c.controller !== c.owner || true })] })] },
    'Desert': { mana: 'C', abilities: [{ label: '1 damage to attacking creature (T)', tap: true, cond: (G) => !!G.combat && (G.step === 'damage' || G.step === 'blockers'), targets: [{ prompt: '1 damage to which attacking creature?', kind: 'creature', hostile: true, dmg: 1, filter: (G, c) => G.isAttacking(c) }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await say(G, `Desert deals 1 damage to ${t.name}.`); } }, ai: 'combatping' }] },
    'Dream Stalker': { triggers: [etb('Return a permanent you control to its owner\'s hand.', async (G, item) => { await bounceOwn(G, item.controller, 1, () => true, 'permanent'); })] },
    'Erratic Mutation': {
      targets: [S.creature('Which creature mutates?')],
      resolve: async (G, item) => {
        const t = G.tv(item, 0), p = G.P(item.controller), seen = [];
        let hit = null; while (p.library.length) { const c = p.library.shift(); seen.push(c); if (!G.isLand(c)) { hit = c; break; } }
        for (const c of seen) p.library.push(c);
        const x = hit ? G.cmc(hit) : 0;
        await say(G, `Erratic Mutation reveals ${seen.map(c => c.name).join(', ') || 'nothing'} (X=${x}).`);
        if (t) { G.pump(t, x, -x); await say(G, `${t.name} gets +${x}/-${x}.`); }
      }, ai: { kind: 'damage', amount: 2 },
    },
    'Fathom Seer': {
      morphAlt: { label: '(RETURN 2 ISLANDS)', can: (G, c) => G.perms(c.controller).filter(l => G.hasSub(l, 'Island')).length >= 2, pay: async (G, c) => { await bounceOwn(G, c.controller, 2, (G2, l) => G2.hasSub(l, 'Island'), 'Island'); } },
      triggers: [turnedUp('Draw two cards.', async (G, item) => { await G.draw(item.controller, 2); await say(G, `${G.P(item.controller).name} draws two cards.`); })],
    },
    'Fledgling Mawcor': { abilities: [{ label: '1 damage to any target (T)', tap: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await say(G, `Fledgling Mawcor deals 1 damage to ${t.name}.`); } }, ai: 'ping' }] },
    "Jodah's Avenger": { abilities: [{ label: '-1/-1, gain a keyword ({0})', cost: { g: 0 }, effect: async (G, item, self) => { const o = ['DOUBLE STRIKE', 'PROTECTION FROM RED', 'VIGILANCE', 'SHADOW']; const pick = await G.ask(item.controller, { type: 'choice', prompt: "Jodah's Avenger gains:", options: o, kind: 'jodah' }); const k = { 'DOUBLE STRIKE': 'double strike', 'PROTECTION FROM RED': 'pro:R', VIGILANCE: 'vigilance', SHADOW: 'shadow' }[pick] || 'vigilance'; G.pump(self, -1, -1, [k]); await say(G, `Jodah's Avenger gets -1/-1 and gains ${pick.toLowerCase()}.`); }, ai: 'jodah' }] },
    'Merfolk Thaumaturgist': { abilities: [{ label: 'Switch a creature\'s P/T (T)', tap: true, targets: [S.creature('Switch which creature\'s power and toughness?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.mods.push({ switchPT: true }); await say(G, `${t.name}'s power and toughness are switched.`); G.onUpdate(); } }, ai: 'switchpt' }] },
    'Ovinize': { targets: [hostileCr('Ovinize which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_blank = true; t.mods.push({ base: { p: 0, t: 1 } }); await say(G, `${t.name} becomes a 0/1 with no abilities.`); G.onUpdate(); } }, ai: { kind: 'ovinize' } },
    'Ovinomancer': {
      triggers: [etb('Sacrifice it unless you return three basic lands you control.', async (G, item, self) => {
        if (self.zone !== 'battlefield') return;
        const basics = G.lands(item.controller).filter(l => l.def.super.includes('Basic'));
        if (basics.length >= 3 && await G.ask(item.controller, { type: 'yesno', prompt: 'Return three basic lands to keep Ovinomancer?', kind: 'ovinomancer', card: self })) await bounceOwn(G, item.controller, 3, (G2, l) => G2.isLand(l) && l.def.super.includes('Basic'), 'basic land');
        else { await G.sacrifice(self); await say(G, 'Ovinomancer is sacrificed.'); }
      })],
      abilities: [{ label: 'Destroy a creature, it becomes a Sheep (T, return to hand)', tap: true, targets: [hostileCr('Destroy which creature?')], effect: async (G, item, self) => { if (self.zone === 'battlefield') await G.move(self, 'hand'); const t = G.tv(item, 0); if (t) { const ctl = t.controller; await destroyNoRegen(G, t); await G.createTokens(ctl, SHEEP); } }, ai: 'ovinomancer' }],
    },
    'Piracy Charm': {
      modes: [
        { label: 'Islandwalk', targets: [S.myCreature('Which creature gains islandwalk?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['islandwalk']); } },
        { label: '+2/-1', targets: [S.creature('Which creature gets +2/-1?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 2, -1); await say(G, `${t.name} gets +2/-1.`); } } },
        { label: 'Target player discards', targets: [S.opponent('Who discards?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.discard(t.id, 1); } },
      ], ai: { kind: 'piracy' },
    },
    'Pongify': { targets: [hostileCr('Pongify which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { const ctl = t.controller; await destroyNoRegen(G, t); await G.createTokens(ctl, APE); } }, ai: { kind: 'pongify' } },
    'Primal Plasma': { cda: morphPT, asEnters: choosePT([{ label: '3/3', p: 3, t: 3 }, { label: '2/2 flier', p: 2, t: 2, kw: ['flying'] }, { label: '1/6 defender', p: 1, t: 6, kw: ['defender'] }]) },
    'Riptide Pilferer': { triggers: [(G, self, ev) => hitsPlayer(G, self, ev) ? { text: 'That player discards a card.', resolve: async (G2) => { await G2.discard(ev.target.id, 1); } } : null] },
    'Serendib Sorcerer': { abilities: [{ label: 'Creature becomes 0/2 (T)', tap: true, targets: [hostileCr('Which creature becomes 0/2?', { filter: (G, c, pid, ch, ctx) => !ctx || c !== ctx.self })], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.mods.push({ base: { p: 0, t: 2 } }); await say(G, `${t.name} has base power and toughness 0/2.`); G.onUpdate(); } }, ai: 'serendib' }] },
    'Shaper Parasite': { triggers: [turnedUp('Target creature gets +2/-2 or -2/+2.', async (G, item) => { const t = G.tv(item, 0); if (!t) return; const mine = t.controller === item.controller; const o = ['+2/-2', '-2/+2']; const pick = await G.ask(item.controller, { type: 'choice', prompt: `${t.name} gets:`, options: o, kind: 'parasite', card: t }); const up = pick ? pick === '+2/-2' : !mine; G.pump(t, up ? 2 : -2, up ? -2 : 2); await say(G, `${t.name} gets ${up ? '+2/-2' : '-2/+2'}.`); }, { targets: [hostileCr('Shaper Parasite targets which creature?', { dmg: 2 })] })] },
    'Slipstream Serpent': { attackIf: (G, c) => G.controls(G.opp(c.controller), l => G.hasSub(l, 'Island')), sacIfNo: 'Island' },
    'Tidewalker': { entersWithFn: true, asEnters: async (G, c) => { const n = G.perms(c.controller).filter(l => G.hasSub(l, 'Island')).length; c.ctr.time = n; G.log(`Tidewalker enters with ${n} time counters.`); }, vanishing: 0, cda: (G, c) => ({ p: c.ctr.time || 0, t: c.ctr.time || 0 }) },
    'Unstable Mutation': {
      static: (G, self, c) => self.attachedTo === c ? { p: 3, t: 3 } : null,
      triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && self.zone === 'battlefield' && self.attachedTo && ev.active === self.attachedTo.controller) ? { text: 'Put a -1/-1 counter on the enchanted creature.', resolve: async (G2) => { if (self.attachedTo) { G2.addCtr(self.attachedTo, 'm1', 1); G2.log(`${self.attachedTo.name} gets a -1/-1 counter.`); } } } : null],
      ai: { kind: 'auraGood' },
    },
    'Willbender': { triggers: [turnedUp('Change the target of target spell or ability with a single target.', async (G, item) => {
      const s = G.tv(item, 0); if (!s || !G.stack.includes(s)) return;
      const i = (s.targets || []).findIndex(Boolean); if (i < 0) return;
      const slot = s.slots[i], cur = s.targets[i].o;
      const cands = G.targetCandidates(slot, s.controller, [], s).filter(o => o !== cur);
      if (!cands.length) return;
      const pick = await G.ask(item.controller, { type: 'target', prompt: `New target for ${s.name}`, options: cands, slot: { ...slot, hostile: !(cur.controller === item.controller || cur.id === item.controller) }, ctx: s, chosen: [] });
      if (pick && cands.includes(pick)) { s.targets[i] = G.ref(pick); await say(G, `${s.name} now targets ${pick.name}.`); }
    }, { targets: [tgtSpell('Redirect which spell?', (G, s) => singleTarget(s))] })] },

    // ================= RITUALS OF REBIRTH (G/W/B graveyard) =================
    'Sengir Autocrat': { triggers: [etb('Create three 0/1 black Serfs.', async (G, item) => { await G.createTokens(item.controller, SERF, 3); }), leaves('Exile all Serf tokens.', async (G) => { const serfs = G.battlefield.filter(c => c.isToken && G.hasSub(c, 'Serf')); for (const c of serfs) await G.move(c, 'exile'); if (serfs.length) await say(G, 'The Serfs are exiled.'); })] },
    'Search for Tomorrow': { resolve: async (G, item) => { await G.searchBasic(item.controller, true, 1, true); }, ai: { kind: 'ramp' } },
    'Greenseeker': { abilities: [{ label: 'Find a basic land ({G}, T, discard)', cost: { g: 0, G: 1 }, tap: true, costs: { discard: 1 }, effect: async (G, item) => { await G.searchBasic(item.controller, false, 1); }, ai: 'greenseeker' }] },
    'Twisted Abomination': { typeCycle: 'Swamp', cycling: { g: 2 }, abilities: [{ label: 'Regenerate ({B})', cost: { g: 0, B: 1 }, effect: async (G, item, self) => { self.regen++; await say(G, 'Twisted Abomination will regenerate.'); }, ai: 'regen' }] },
    'Resurrection': { targets: [S.myGyCreature('Return which creature to the battlefield?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'battlefield', { controller: item.controller }); await say(G, `${t.name} returns to the battlefield.`); } }, ai: { kind: 'reanimate' } },
    'Spike Feeder': {
      entersWith: { p1: 2 },
      abilities: [
        { label: 'Move a +1/+1 counter ({2})', cost: { g: 2 }, costs: { removeCtr: { type: 'p1', n: 1 } }, targets: [S.myCreature('Put a +1/+1 counter on which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.addCounters(t, 1); }, ai: 'spikemove' },
        { label: 'Gain 2 life (remove a counter)', costs: { removeCtr: { type: 'p1', n: 1 } }, effect: async (G, item) => { await G.gainLife(item.controller, 2); }, ai: 'spikelife' },
      ],
    },
    "Jedit's Dragoons": { triggers: [etb('You gain 4 life.', async (G, item) => { await G.gainLife(item.controller, 4); })] },
    'Rebuff the Wicked': { targets: [tgtSpell('Counter which spell?', (G, s, pid) => s.controller !== pid && targetsPermOf(pid)(G, s))], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.counter(t); }, ai: { kind: 'counterspell', filter: () => true } },
    'Bog Serpent': { attackIf: (G, c) => G.controls(G.opp(c.controller), l => G.hasSub(l, 'Swamp')), sacIfNo: 'Swamp' },
    'Harmonize': { resolve: async (G, item) => { await G.draw(item.controller, 3); await say(G, `${G.P(item.controller).name} draws three cards.`); }, ai: { kind: 'draw' } },
    "Fa'adiyah Seer": { abilities: [{ label: 'Draw; discard it unless a land (T)', tap: true, effect: async (G, item) => { const p = G.P(item.controller); await G.draw(item.controller, 1); const c = p.hand[p.hand.length - 1]; if (!c) return; await say(G, `${p.name} reveals ${c.name}.`); if (!G.isLand(c)) await G.discardCard(item.controller, c); }, ai: 'draw' }] },
    'Essence Warden': { triggers: [(G, self, ev) => (ev.type === 'etb' && ev.card !== self && self.zone === 'battlefield' && G.isCreature(ev.card)) ? { text: 'You gain 1 life.', quiet: true, resolve: async (G2) => { await G2.gainLife(self.controller, 1); } } : null] },
    'Evolution Charm': {
      modes: [
        { label: 'Find a basic land', targets: [], resolve: async (G, item) => { await G.searchBasic(item.controller, false, 1); } },
        { label: 'Regrow a creature', targets: [S.myGyCreature('Return which creature card to your hand?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to hand.`); } } },
        { label: 'Give flying', targets: [S.myCreature('Which creature gains flying?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['flying']); } },
      ], ai: { kind: 'evocharm' },
    },
    'Teneb, the Harvester': { triggers: [(G, self, ev) => hitsPlayer(G, self, ev) ? { text: 'You may pay {2}{B} to reanimate a creature card from a graveyard.', targets: [{ prompt: 'Reanimate which creature card?', kind: 'gy', optional: true, filter: (G2, c) => G2.isCreature(c) }], resolve: async (G2, item) => {
      const t = G2.tv(item, 0); if (!t) return; const plan = G2.planPayment(self.controller, { g: 2, B: 1 });
      if (plan && await G2.ask(self.controller, { type: 'yesno', prompt: `Pay {2}{B} to put ${t.name} onto the battlefield?`, kind: 'paymana', card: t })) { await G2.payPlan(plan); await G2.move(t, 'battlefield', { controller: self.controller }); await say(G2, `${t.name} rises under ${G2.P(self.controller).name}'s control.`); }
    } } : null] },
    'Jedit Ojanen of Efrava': { triggers: [(G, self, ev) => ((ev.type === 'attacks' && ev.card === self) || (ev.type === 'blocks' && ev.card === self)) ? { text: 'Create a 2/2 green Cat Warrior with forestwalk.', resolve: async (G2) => { await G2.createTokens(self.controller, CATW); } } : null] },
    'Phantasmagorian': {
      triggers: [castSelf('Any player may discard three cards to counter it.', async (G, item) => {
        const sp = item.data.item, opp = G.opp(sp.controller), p = G.P(opp);
        if (!G.stack.includes(sp) || p.hand.length < 3) return;
        if (await G.ask(opp, { type: 'yesno', prompt: 'Discard three cards to counter Phantasmagorian?', kind: 'discard3', card: sp.card })) { for (let i = 0; i < 3; i++) await G.discard(opp, 1, 'Discard a card (Phantasmagorian)'); await G.counter(sp); }
      })],
      gyAbilities: [{ label: 'Return to hand (discard three cards)', costs: { discard: 3 }, effect: async (G, item, self) => { if (self.zone === 'graveyard') { await G.move(self, 'hand'); await say(G, 'Phantasmagorian returns to hand.'); } }, ai: 'phantasm' }],
    },

    // ================= UNRAVELING MIND (B/R madness) =================
    'Big Game Hunter': { triggers: [etb('Destroy target creature with power 4 or greater.', async (G, item) => { await destroyNoRegen(G, G.tv(item, 0)); }, { targets: [hostileCr('Destroy which creature (power 4+)?', { filter: (G, c) => G.power(c) >= 4 })] })] },
    'Brain Gorgers': { triggers: [castSelf('Any player may sacrifice a creature to counter it.', async (G, item) => {
      const sp = item.data.item, opp = G.opp(sp.controller);
      if (!G.stack.includes(sp) || !G.creatures(opp).length) return;
      if (await G.ask(opp, { type: 'yesno', prompt: 'Sacrifice a creature to counter Brain Gorgers?', kind: 'sacCounter', card: sp.card })) { const cs = G.creatures(opp); const c = await G.ask(opp, { type: 'card', prompt: 'Sacrifice a creature', options: cs, kind: 'sacCost' }); await G.sacrifice(cs.includes(c) ? c : cs[0]); await G.counter(sp); }
    })] },
    'Browbeat': { targets: [S.player('Who draws three cards?')], resolve: async (G, item, card) => {
      const opp = G.opp(item.controller);
      if (G.P(opp).life > 5 && await G.ask(opp, { type: 'yesno', prompt: 'Take 5 damage from Browbeat so no one draws?', kind: 'browbeat', card })) { await G.damage(card, G.P(opp), 5); await say(G, `${G.P(opp).name} takes 5 damage from Browbeat.`); return; }
      const t = G.tv(item, 0); if (t) { await G.draw(t.id, 3); await say(G, `${t.name} draws three cards.`); }
    }, ai: { kind: 'browbeat' } },
    'Dark Withering': { targets: [hostileCr('Destroy which nonblack creature?', { filter: (G, c) => !G.isColor(c, 'B') })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Dauthi Slayer': { mustAttack: true },
    'Disintegrate': { targets: [{ prompt: 'X damage to what?', kind: 'any', hostile: true }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (!t) return; if (t.life === undefined) { t.flags.noRegenTurn = true; t.flags.exileIfDies = true; } await G.damage(card, t, item.x); await say(G, `Disintegrate deals ${item.x} damage to ${t.name}.`); }, ai: { kind: 'xdamage' } },
    'Fiery Temper': { targets: [{ prompt: '3 damage to what?', kind: 'any', hostile: true, dmg: 3 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 3); await say(G, `Fiery Temper deals 3 damage to ${t.name}.`); } }, ai: { kind: 'burn', amount: 3 } },
    'Gorgon Recluse': { triggers: [(G, self, ev) => {
      let foes = [];
      if (ev.type === 'blocks' && ev.card === self) foes = [ev.attacker];
      else if (ev.type === 'blocked' && ev.card === self) foes = ev.blockers;
      foes = foes.filter(f => !G.isColor(f, 'B'));
      if (!foes.length) return null;
      return { text: 'Destroy that creature at end of combat.', quiet: true, resolve: async (G2) => { G2.endCombatFns = G2.endCombatFns || []; G2.endCombatFns.push(async (G3) => { for (const f of foes) if (f.zone === 'battlefield') { await G3.destroy(f); await say(G3, `Gorgon Recluse's gaze destroys ${f.name}.`); } }); } };
    }] },
    'Kor Dirge': { targets: [S.myCreature('Protect which creature?'), { prompt: 'Redirect the damage to which creature?', kind: 'creature', hostile: true }], resolve: async (G, item) => {
      const a = G.tv(item, 0), b = G.tv(item, 1); if (!a || !b || a === b) return;
      const srcs = G.battlefield.filter(c => c.controller !== item.controller && G.isCreature(c));
      if (!srcs.length) return;
      const src = await G.ask(item.controller, { type: 'card', prompt: 'Choose the damage source', options: srcs, kind: 'dirgeSource' });
      a.flags.turn_redirect = { from: srcs.includes(src) ? src : srcs[0], to: b };
      await say(G, `Damage from ${a.flags.turn_redirect.from.name} to ${a.name} will be dealt to ${b.name} instead.`);
    }, ai: { kind: 'kordirge' } },
    'Lightning Axe': {
      modes: [
        { label: 'Discard a card', cost: { g: 0, R: 1 }, addl: { discard: 1 }, targets: [hostileCr('5 damage to which creature?', { dmg: 5 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 5); await say(G, `Lightning Axe deals 5 damage to ${t.name}.`); } } },
        { label: 'Pay {5}', cost: { g: 5, R: 1 }, targets: [hostileCr('5 damage to which creature?', { dmg: 5 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 5); await say(G, `Lightning Axe deals 5 damage to ${t.name}.`); } } },
      ], ai: { kind: 'damage', amount: 5 },
    },
    'Magus of the Arena': { abilities: [{ label: 'Make two creatures fight ({3}, T)', cost: { g: 3 }, tap: true, targets: [S.myCreature('Which of your creatures fights?')], effect: async (G, item) => {
      const a = G.tv(item, 0), opp = G.opp(item.controller), cs = G.creatures(opp).filter(c => !G.hexproofFrom(c, item.controller));
      if (!a || !cs.length) return;
      const b = await G.ask(opp, { type: 'card', prompt: 'Choose your creature to fight', options: cs, kind: 'arenaPick' });
      const pick = cs.includes(b) ? b : cs[0]; a.tapped = true; pick.tapped = true; await G.fight(a, pick);
    }, ai: 'arena' }] },
    'Mindlash Sliver': { static: (G, self, c) => (G.isCreature(c) && G.hasSub(c, 'Sliver')) ? { abilities: [{ label: 'Each player discards ({1}, sac)', cost: { g: 1 }, sac: true, effect: async (G2) => { for (const pid of [G2.active, G2.opp(G2.active)]) await G2.discard(pid, 1); }, ai: 'mindlash' }] } : null },
    'Mirri the Cursed': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.combat && ev.target.life === undefined) ? { text: 'Put a +1/+1 counter on Mirri.', quiet: true, resolve: async (G2) => { await G2.addCounters(self, 1); } } : null] },
    'Muck Drubb': { triggers: [etb('Change the target of target spell that targets only a single creature to Muck Drubb.', async (G, item, self) => {
      const s = G.tv(item, 0); if (!s || !G.stack.includes(s) || self.zone !== 'battlefield') return;
      const i = (s.targets || []).findIndex(t => t && t.o && t.o.life === undefined); if (i < 0) return;
      if (G.stillValid(s.slots[i], G.ref(self), s.controller, s)) { s.targets[i] = G.ref(self); await say(G, `${s.name} now targets Muck Drubb.`); }
    }, { targets: [tgtSpell('Redirect which spell?', (G, s) => singleTarget(s) && s.targets.some(t => t && t.o && t.o.life === undefined && G.isCreature(t.o)))] })] },
    'Nightshade Assassin': { triggers: [etb('Reveal X black cards: target creature gets -X/-X.', async (G, item) => {
      const t = G.tv(item, 0), n = G.P(item.controller).hand.filter(c => G.isColor(c, 'B')).length; if (!t || !n) return;
      const x = Math.min(n, Math.max(0, (await G.ask(item.controller, { type: 'number', prompt: 'Reveal how many black cards (X)?', min: 0, max: n })) | 0));
      if (x) { G.pump(t, -x, -x); await say(G, `${t.name} gets -${x}/-${x}.`); }
    }, { targets: [hostileCr('Which creature gets -X/-X?', { optional: true })] })] },
    'Ridged Kusite': { abilities: [{ label: '+1/+0 and first strike ({1}{B}, T, discard)', cost: { g: 1, B: 1 }, tap: true, costs: { discard: 1 }, targets: [S.myCreature('Which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 0, ['first strike']); }, ai: 'kusite' }] },
    'Treacherous Urge': { targets: [S.opponent('Whose hand?')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const p = G.P(t.id);
      await say(G, `${p.name} reveals: ${p.hand.map(c => c.name).join(', ') || 'nothing'}.`);
      const cs = p.hand.filter(c => G.isCreature(c)); if (!cs.length) return;
      const pick = await G.ask(item.controller, { type: 'card', prompt: 'Put which creature onto the battlefield?', options: cs, optional: true, kind: 'urge' });
      if (!pick || !cs.includes(pick)) return;
      await G.move(pick, 'battlefield', { controller: item.controller }); pick.mods.push({ kw: ['haste'] }); pick.flags.addKW = (pick.flags.addKW || []).concat(['haste']);
      await say(G, `${pick.name} joins ${G.P(item.controller).name} with haste!`);
      G.delayed.push({ when: 'end', text: `Sacrifice ${pick.name} (Treacherous Urge).`, source: pick, controller: item.controller, fn: async (G2) => { if (pick.zone === 'battlefield') { await G2.sacrifice(pick); await say(G2, `${pick.name} is sacrificed.`); } } });
    }, ai: { kind: 'urge' } },
    'Trespasser il-Vec': { abilities: [{ label: 'Gain shadow (discard a card)', costs: { discard: 1 }, effect: async (G, item, self) => { G.pump(self, 0, 0, ['shadow']); await say(G, 'Trespasser il-Vec gains shadow.'); }, ai: 'trespasser' }] },
    'Undertaker': { abilities: [{ label: 'Regrow a creature ({B}, T, discard)', cost: { g: 0, B: 1 }, tap: true, costs: { discard: 1 }, targets: [S.myGyCreature('Return which creature card?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to hand.`); } }, ai: 'undertaker' }] },
  });
}
if (typeof module !== 'undefined') module.exports = { addPLC };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addPLC(IMPL, { S, etb, attacks });
// ===================== Planar Chaos booster cards =====================
function addPLC2(IMPL, H) {
  const { S, etb } = H;
  const costText = (typeof window !== 'undefined' && window.costText) || require('./engine.js').costText;
  const add = (o) => Object.assign(IMPL, o);
  const say = (G, s) => G.msg(s);
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const leaves = (text, resolve, opts = {}) => (G, self, ev) => (ev.type === 'leaves' && ev.card === self) ? { text, resolve, targets: opts.targets } : null;
  const dies = (text, resolve, cond) => (G, self, ev) => (ev.type === 'dies' && ev.card === self && (!cond || cond(G, self, ev))) ? { text, resolve } : null;
  const upkeep = (text, resolve) => (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text, resolve, quiet: true } : null;
  const SAP = { name: 'Saproling', p: 1, t: 1, colors: ['G'], sub: ['Saproling'] };
  const spore = [upkeep('Put a spore counter on it.', async (G, item, self) => { G.addCtr(self, 'spore', 1); })];
  const sporeTok = { label: 'Saproling (remove 3 spores)', costs: { removeCtr: { type: 'spore', n: 3 } }, effect: async (G, item) => { await G.createTokens(item.controller, SAP); }, ai: 'token' };
  const sacSap = { sac: { prompt: 'Sacrifice a Saproling', filter: (G, x) => G.isCreature(x) && G.hasSub(x, 'Saproling') } };
  const regen = (cost) => ({ label: `Regenerate (${costText(cost)})`, cost, effect: async (G, item, self) => { self.regen++; await say(G, `${self.name} will regenerate.`); }, ai: 'regen' });
  const pumpSelf = (cost, p, t) => ({ label: `+${p}/+${t} (${costText(cost)})`, cost, effect: async (G, item, self) => { G.pump(self, p, t); }, ai: 'firebreath' });
  const sliverAll = (fx) => ({ static: (G, self, c) => (G.isCreature(c) && G.hasSub(c, 'Sliver')) ? fx : null });
  const dmgAny = (n, label) => ({ label, tap: true, targets: [{ prompt: `${n} damage to what?`, kind: 'any', hostile: true, dmg: n }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, n); await say(G, `${self.name} deals ${n} damage to ${t.name}.`); } }, ai: 'ping' });
  const dragonHit = (cost, text, fn, targets) => (G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.combat && ev.target.life !== undefined) ? { text, targets, resolve: async (G2, item) => { const plan = G2.planPayment(self.controller, cost); if (plan && await G2.ask(self.controller, { type: 'yesno', prompt: `Pay ${costText(cost)}? (${text})`, kind: 'paymana', card: self })) { await G2.payPlan(plan); await fn(G2, item, self); } } } : null;
  const countSub = (G, pid, sub) => G.perms(pid).filter(c => G.hasSub(c, sub)).length;
  const wumpus = etb('Any player may sacrifice a land to put it on top of its owner\'s library.', async (G, item, self) => {
    const opp = G.opp(item.controller); if (self.zone !== 'battlefield' || !G.lands(opp).length) return;
    if (await G.ask(opp, { type: 'yesno', prompt: `Sacrifice a land to put ${self.name} on top of its owner's library?`, kind: 'wurmland', card: self })) { const ls = G.lands(opp); const l = await G.ask(opp, { type: 'card', prompt: 'Sacrifice a land', options: ls, kind: 'sacCost' }); await G.sacrifice(ls.includes(l) ? l : ls[0]); if (self.zone === 'battlefield') { await G.move(self, 'library'); await say(G, `${self.name} goes back on top of the library.`); } }
  });
  add({
    'Crovax, Ascendant Hero': { static: (G, self, c) => !G.isCreature(c) || c === self ? null : (G.isColor(c, 'W') ? { p: 1, t: 1 } : { p: -1, t: -1 }), abilities: [{ label: 'Return to hand (pay 2 life)', cond: (G, c) => G.P(c.controller).life > 2, effect: async (G, item, self) => { if (self.zone === 'battlefield') { await G.move(self, 'hand'); await say(G, 'Crovax returns to hand.'); } }, costs: {}, payLife: 2, ai: 'crovax' }] },
    'Ghost Tactician': { abilities: [{ label: 'Your creatures +1/+0 ({W}, T, discard)', cost: { g: 0, W: 1 }, tap: true, costs: { discard: 1 }, effect: async (G, item) => { for (const c of G.creatures(item.controller)) G.pump(c, 1, 0); }, ai: 'kusite' }] },
    'Heroes Remembered': { resolve: async (G, item) => { await G.gainLife(item.controller, 20); await say(G, `${G.P(item.controller).name} gains 20 life.`); }, ai: { kind: 'draw' } },
    'Mantle of Leadership': { triggers: [(G, self, ev) => (ev.type === 'etb' && G.isCreature(ev.card) && self.zone === 'battlefield' && self.attachedTo) ? { text: 'Enchanted creature gets +2/+2.', quiet: true, resolve: async (G2) => { if (self.attachedTo) G2.pump(self.attachedTo, 2, 2); } } : null], ai: { kind: 'auraBuff' } },
    'Pallid Mycoderm': { triggers: spore, abilities: [sporeTok, { label: 'Fungi and Saprolings +1/+1 (sac a Saproling)', costs: sacSap, effect: async (G, item) => { for (const c of G.creatures(item.controller)) if (G.hasSub(c, 'Fungus') || G.hasSub(c, 'Saproling')) G.pump(c, 1, 1); }, ai: 'sappump' }] },
    'Poultice Sliver': sliverAll({ abilities: [{ label: 'Regenerate a Sliver ({2}, T)', cost: { g: 2 }, tap: true, targets: [{ prompt: 'Regenerate which Sliver?', kind: 'creature', filter: (G, c) => G.hasSub(c, 'Sliver') }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) t.regen++; }, ai: 'regen' }] }),
    'Saltblast': { targets: [{ prompt: 'Destroy which nonwhite permanent?', kind: 'perm', hostile: true, filter: (G, c) => !G.isColor(c, 'W') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Saltfield Recluse': { abilities: [{ label: 'Creature gets -2/-0 (T)', tap: true, targets: [hostileCr('Which creature gets -2/-0?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, -2, 0); }, ai: 'combatping' }] },
    "Serra's Boon": { static: (G, self, c) => self.attachedTo === c ? (G.isColor(c, 'W') ? { p: 1, t: 2 } : { p: -2, t: -1 }) : null, ai: { kind: 'auraBuff' } },
    'Shade of Trokair': { abilities: [pumpSelf({ g: 0, W: 1 }, 1, 1)] },
    'Malach of the Dawn': { abilities: [regen({ g: 0, W: 3 })] },
    'Mana Tithe': { targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s, pid) => s.controller !== pid }], resolve: async (G, item) => { const s = G.tv(item, 0); if (!s) return; const plan = G.planPayment(s.controller, { g: 1 }); if (plan && await G.ask(s.controller, { type: 'yesno', prompt: `Pay {1} or ${s.name} is countered?`, kind: 'paymana' })) { await G.payPlan(plan); return; } await G.counter(s); }, ai: { kind: 'counterspell', filter: () => true } },
    'Mesa Enchantress': { triggers: [(G, self, ev) => (ev.type === 'cast' && ev.controller === self.controller && self.zone === 'battlefield' && G.isType(ev.card, 'Enchantment')) ? { text: 'Draw a card.', resolve: async (G2) => { await G2.draw(self.controller, 1); } } : null] },
    'Mycologist': { triggers: spore, abilities: [sporeTok, { label: 'Gain 2 life (sac a Saproling)', costs: sacSap, effect: async (G, item) => { await G.gainLife(item.controller, 2); }, ai: 'lifetap' }] },
    'Revered Dead': { abilities: [regen({ g: 0, W: 1 })] },
    'Sinew Sliver': sliverAll({ p: 1, t: 1 }),
    'Auramancer\'s Guise': { static: (G, self, c) => self.attachedTo === c ? { p: 2 * G.battlefield.filter(a => a.attachedTo === c && G.hasSub(a, 'Aura')).length, t: 2 * G.battlefield.filter(a => a.attachedTo === c && G.hasSub(a, 'Aura')).length, kw: ['vigilance'] } : null, ai: { kind: 'auraBuff' } },
    'Chronozoa': { triggers: [dies('Create two token copies of it.', async (G, item, self) => { await G.createCopies(item.controller, self, 2); }, (G, self, ev) => !(ev.lki.ctr.time > 0))] },
    'Dismal Failure': { targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s, pid) => s.controller !== pid }], resolve: async (G, item) => { const s = G.tv(item, 0); if (s && await G.counter(s)) await G.discard(s.controller, 1); }, ai: { kind: 'counterspell', filter: () => true } },
    'Magus of the Bazaar': { abilities: [{ label: 'Draw two, discard three (T)', tap: true, effect: async (G, item) => { await G.draw(item.controller, 2); await G.discard(item.controller, 3); }, ai: 'bazaar' }] },
    'Reality Acid': { enchantPerm: true, auraTarget: { prompt: 'Enchant which permanent?', kind: 'perm', hostile: true, filter: (G, c, pid) => c.controller !== pid }, triggers: [leaves('Its controller sacrifices the enchanted permanent.', async (G, item, self) => { const t = self._acidOn; if (t && t.zone === 'battlefield') { await G.sacrifice(t); await say(G, `${t.name} is sacrificed.`); } }), etb('', async () => {}, {})], asEnters: async (G, c) => { c._acidOn = c.attachedTo; }, ai: { kind: 'auraBad' } },
    'Synchronous Sliver': sliverAll({ kw: ['vigilance'] }),
    'Timebender': { triggers: [(G, self, ev) => (ev.type === 'turnedup' && ev.card === self) ? { text: 'Remove two time counters from target permanent or suspended card.', targets: [{ prompt: 'Remove time counters from what?', kind: 'permOrSuspended', filter: (G2, c) => (c.ctr.time || 0) > 0 }], resolve: async (G2, item) => { const t = G2.tv(item, 0); if (!t) return; if (t.suspended) { for (let i = 0; i < 2 && t.suspended; i++) await G2.removeTimeCounter(t); } else { G2.removeCtr(t, 'time', 2); if (t.im.vanishing !== undefined && !(t.ctr.time > 0)) await G2.sacrifice(t); } } } : null] },
    'Veiling Oddity': { onLastTime: async (G) => { for (const c of G.battlefield) if (G.isCreature(c)) c.mods.push({ kw: ['unblockable'] }); G.watchers.push({ untilEOT: true, source: null, controller: 0, fn: () => null }); await say(G, 'Veiling Oddity: creatures can\'t be blocked this turn!'); } },
    'Venarian Glimmer': { targets: [S.opponent('Whose hand?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; const p = G.P(t.id); await say(G, `${p.name} reveals: ${p.hand.map(c => c.name).join(', ') || 'nothing'}.`); const opts = p.hand.filter(c => !G.isLand(c) && G.cmc(c) <= item.x); if (!opts.length) return; const c = await G.ask(item.controller, { type: 'card', prompt: 'Choose a card to discard', options: opts, kind: 'keep' }); const pick = opts.includes(c) ? c : opts[0]; await G.discardCard(t.id, pick); }, ai: { kind: 'discard' } },
    'Wistful Thinking': { targets: [S.player('Who draws two and discards four?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; await G.draw(t.id, 2); await G.discard(t.id, 4); }, ai: { kind: 'discard' } },
    'Gossamer Phantasm': { triggers: [(G, self, ev) => null], targetedSac: true },
    'Blightspeaker': { abilities: [{ label: 'Target player loses 1 life (T)', tap: true, targets: [S.opponent('Who loses 1 life?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.loseLife(t.id, 1); }, ai: 'drain' }] },
    'Cradle to Grave': { targets: [hostileCr('Destroy which nonblack creature that entered this turn?', { filter: (G, c) => !G.isColor(c, 'B') && c.sick })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Deadly Grub': { triggers: [dies('Create a 6/1 green Insect with shroud.', async (G, item) => { await G.createTokens(item.controller, { name: 'Insect', p: 6, t: 1, colors: ['G'], sub: ['Insect'], kw: ['shroud'] }); }, (G, self, ev) => !(ev.lki.ctr.time > 0))] },
    'Enslave': { auraTarget: hostileCr('Enslave which creature?'), triggers: [etb('Gain control of the enchanted creature.', async (G, item, self) => { const t = self.attachedTo; if (t) { self._stolen = t; await G.gainControl(t, self.controller); await say(G, `${G.P(self.controller).name} gains control of ${t.name}.`); } }), leaves('Return control.', async (G, item, self) => { const t = self._stolen; if (t && t.zone === 'battlefield') { t.controller = t.owner; G.onUpdate(); } }), (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield' && self.attachedTo) ? { text: 'Enchanted creature deals 1 damage to its owner.', resolve: async (G2) => { const t = self.attachedTo; if (t) await G2.damage(t, G2.P(t.owner), 1); } } : null], ai: { kind: 'auraBad', steal: true } },
    'Midnight Charm': { modes: [
      { label: '1 damage, gain 1 life', targets: [hostileCr('1 damage to which creature?', { dmg: 1 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) await G.damage(card, t, 1); await G.gainLife(item.controller, 1); } },
      { label: 'First strike', targets: [S.myCreature('Which creature gains first strike?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['first strike']); } },
      { label: 'Tap a creature', targets: [hostileCr('Tap which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; G.onUpdate(); } } },
    ], ai: { kind: 'damage', amount: 1, modeDamage: 0 } },
    'Spitting Sliver': sliverAll({ kw: ['first strike'] }),
    'Damnation': { resolve: async (G) => { const cs = G.creatures(); for (const c of cs) c.flags.noRegenTurn = true; await G.putIntoGraveyard(cs, { reason: 'DESTROYED' }); await say(G, 'Damnation destroys all creatures.'); }, ai: { kind: 'wrath' } },
    'Dunerider Outlaw': { triggers: [(G, self, ev) => (ev.type === 'damage' && ev.source === self && ev.target.life !== undefined && ev.target.id !== self.controller) ? { text: '', quiet: true, immediate: true, resolve: async () => { self.flags.turn_hitOpp = true; } } : null, (G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield' && self.flags.turn_hitOpp) ? { text: 'Put a +1/+1 counter on it.', resolve: async (G2) => { await G2.addCounters(self, 1); } } : null] },
    'Melancholy': { triggers: [etb('Tap the enchanted creature.', async (G, item, self) => { if (self.attachedTo) self.attachedTo.tapped = true; }), (G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text: 'Pay {B} or sacrifice Melancholy.', resolve: async (G2) => { const plan = G2.planPayment(self.controller, { g: 0, B: 1 }); if (plan && await G2.ask(self.controller, { type: 'yesno', prompt: 'Pay {B} to keep Melancholy?', kind: 'paymana' })) await G2.payPlan(plan); else await G2.sacrifice(self); } } : null], lockUntap: true, ai: { kind: 'auraBad' } },
    'Rathi Trapper': { abilities: [{ label: 'Tap a creature ({B}, T)', cost: { g: 0, B: 1 }, tap: true, targets: [hostileCr('Tap which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; G.onUpdate(); } }, ai: 'tapdown' }] },
    'Vampiric Link': { triggers: [(G, self, ev) => (self.zone === 'battlefield' && self.attachedTo && ev.type === 'damage' && ev.source === self.attachedTo) ? { text: `You gain ${ev.n} life.`, quiet: true, resolve: async (G2) => { await G2.gainLife(self.controller, ev.n); } } : null], ai: { kind: 'auraBuff' } },
    'Aether Membrane': { triggers: [(G, self, ev) => (ev.type === 'blocks' && ev.card === self) ? { text: 'Return that creature to its owner\'s hand at end of combat.', quiet: true, resolve: async (G2) => { const a = ev.attacker; G2.endCombatFns = G2.endCombatFns || []; G2.endCombatFns.push(async (G3) => { if (a.zone === 'battlefield') { await G3.move(a, 'hand'); await say(G3, `${a.name} returns to its owner's hand.`); } }); } } : null] },
    'Akroma, Angel of Fury': { uncounterable: true, abilities: [pumpSelf({ g: 0, R: 1 }, 1, 0)] },
    'Battering Sliver': sliverAll({ kw: ['trample'] }),
    'Dust Corona': { static: (G, self, c) => self.attachedTo === c ? { p: 2, t: 0 } : null, ai: { kind: 'auraBuff' } },
    'Fury Charm': { modes: [
      { label: 'Destroy an artifact', targets: [{ prompt: 'Destroy which artifact?', kind: 'perm', hostile: true, filter: (G, c) => G.isType(c, 'Artifact') }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.destroy(t); } },
      { label: '+1/+1 and trample', targets: [S.creature('Which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 1, 1, ['trample']); } },
      { label: 'Remove two time counters', targets: [{ prompt: 'From what?', kind: 'permOrSuspended', filter: (G, c) => (c.ctr.time || 0) > 0 }], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; if (t.suspended) { for (let i = 0; i < 2 && t.suspended; i++) await G.removeTimeCounter(t); } else G.removeCtr(t, 'time', 2); } },
    ], ai: { kind: 'pump', p: 1, t: 1 } },
    'Hammerheim Deadeye': { triggers: [etb('Destroy target creature with flying.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `${t.name} is destroyed.`); } }, { targets: [hostileCr('Destroy which flier?', { optional: true, filter: (G, c) => G.hasKW(c, 'flying') })] })] },
    'Shivan Meteor': { targets: [hostileCr('13 damage to which creature?', { dmg: 13 })], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { await G.damage(card, t, 13); await say(G, `Shivan Meteor deals 13 damage to ${t.name}.`); } }, ai: { kind: 'damage', amount: 13 } },
    'Stingscourger': { triggers: [etb('Return target creature an opponent controls to its owner\'s hand.', async (G, item) => { const t = G.tv(item, 0); if (t) { await G.move(t, 'hand'); await say(G, `${t.name} returns to its owner's hand.`); } }, { targets: [S.oppCreature('Bounce which creature?')] })] },
    'Sulfur Elemental': { static: (G, self, c) => (G.isCreature(c) && G.isColor(c, 'W')) ? { p: 1, t: -1 } : null },
    'Boom // Bust': { modes: [
      { label: 'Boom {1}{R}', cost: { g: 1, R: 1 }, targets: [{ prompt: 'Destroy which land you control?', kind: 'perm', filter: (G, c, pid) => G.isLand(c) && c.controller === pid }, { prompt: 'Destroy which land you don\'t control?', kind: 'perm', hostile: true, filter: (G, c, pid) => G.isLand(c) && c.controller !== pid }], resolve: async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) await G.destroy(t); } await say(G, 'Boom! Two lands are destroyed.'); } },
      { label: 'Bust {4}{R}', cost: { g: 4, R: 1 }, targets: [], resolve: async (G) => { await G.putIntoGraveyard(G.battlefield.filter(c => G.isLand(c)), { reason: 'DESTROYED' }); await say(G, 'Bust! All lands are destroyed.'); } },
    ], ai: { kind: 'boombust' } },
    'Rough // Tumble': { modes: [
      { label: 'Rough {1}{R}: 2 to ground', cost: { g: 1, R: 1 }, targets: [], resolve: async (G, item, card) => { for (const c of G.creatures()) if (!G.hasKW(c, 'flying')) await G.damage(card, c, 2); } },
      { label: 'Tumble {5}{R}: 6 to fliers', cost: { g: 5, R: 1 }, targets: [], resolve: async (G, item, card) => { for (const c of G.creatures()) if (G.hasKW(c, 'flying')) await G.damage(card, c, 6); } },
    ], ai: { kind: 'sweep', amount: 2, ground: true } },
    'Prodigal Pyromancer': { abilities: [dmgAny(1, '1 damage to any target (T)')] },
    'Pyrohemia': { abilities: [{ label: '1 damage to each creature and player ({R})', cost: { g: 0, R: 1 }, effect: async (G, item, self) => { for (const c of G.creatures()) await G.damage(self, c, 1); for (const p of G.players) await G.damage(self, p, 1); }, ai: 'pestilence' }], triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield' && !G.creatures().length) ? { text: 'No creatures: sacrifice it.', resolve: async (G2) => { if (!G2.creatures().length) await G2.sacrifice(self); } } : null], ai: { kind: 'artifact', score: 22 } },
    'Shivan Wumpus': { triggers: [wumpus] },
    'Skirk Shaman': { blockableIf: (G, a, b) => G.isType(b, 'Artifact') || G.isColor(b, 'R') },
    'Citanul Woodreaders': { triggers: [etb('Draw two cards (kicked).', async (G, item, self) => { if (self.flags.kicked) await G.draw(item.controller, 2); }, { cond: (G, self) => !!self.flags.kicked })] },
    'Deadwood Treefolk': { triggers: [etb('Return another creature card from your graveyard to your hand.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.move(t, 'hand'); }, { targets: [S.myGyCreature('Return which creature card?')].map(s => ({ ...s, optional: true })) }), leaves('Return another creature card from your graveyard to your hand.', async (G, item) => { const t = G.tv(item, 0); if (t) await G.move(t, 'hand'); }, { targets: [{ ...S.myGyCreature('Return which creature card?'), optional: true, filter: (G, c, pid, ch, ctx) => c.owner === pid && G.isCreature(c) && c !== (ctx && ctx.source) }] })] },
    'Kavu Predator': { triggers: [(G, self, ev) => (ev.type === 'lifegain' && self.zone === 'battlefield' && ev.pid !== self.controller) ? { text: 'Put +1/+1 counters on it.', quiet: true, resolve: async (G2) => { await G2.addCounters(self, ev.n || 1); } } : null] },
    'Magus of the Library': { mana: 'C', abilities: [{ label: 'Draw a card (T, exactly 7 in hand)', tap: true, cond: (G, c) => G.P(c.controller).hand.length === 7, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'draw' }] },
    'Mire Boa': { abilities: [regen({ g: 0, G: 1 })] },
    'Pouncing Wurm': { asEnters: async (G, c) => { if (c.flags.kicked || (G.stack.length === 0 && false)) {} } },
    'Psychotrope Thallid': { triggers: spore, abilities: [sporeTok, { label: 'Draw a card ({1}, sac a Saproling)', cost: { g: 1 }, costs: sacSap, effect: async (G, item) => { await G.draw(item.controller, 1); }, ai: 'draw' }] },
    'Reflex Sliver': sliverAll({ kw: ['haste'] }),
    'Sophic Centaur': { abilities: [{ label: 'Gain 2 life per card in hand ({2}{G}{G}, T, discard)', cost: { g: 2, G: 2 }, tap: true, costs: { discard: 1 }, effect: async (G, item) => { await G.gainLife(item.controller, 2 * G.P(item.controller).hand.length); }, ai: 'lifetap' }] },
    'Timbermare': { triggers: [etb('Tap all other creatures.', async (G, item, self) => { for (const c of G.creatures()) if (c !== self) c.tapped = true; G.onUpdate(); })] },
    'Utopia Vow': { static: (G, self, c) => self.attachedTo === c ? { kw: ['pacified'] } : null, ai: { kind: 'auraBad' } },
    'Vitaspore Thallid': { triggers: spore, abilities: [sporeTok, { label: 'Give haste (sac a Saproling)', costs: sacSap, targets: [S.myCreature('Which creature gains haste?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) G.pump(t, 0, 0, ['haste']); }, ai: 'haste' }] },
    "Gaea's Anthem": { static: (G, self, c) => (G.isCreature(c) && c.controller === self.controller) ? { p: 1, t: 1 } : null, ai: { kind: 'artifact', score: 30 } },
    'Groundbreaker': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'end' && self.zone === 'battlefield') ? { text: 'Sacrifice Groundbreaker.', resolve: async (G2) => { await G2.sacrifice(self); } } : null] },
    'Healing Leaves': { modes: [
      { label: 'Gain 3 life', targets: [S.player('Who gains 3 life?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) await G.gainLife(t.id, 3); } },
      { label: 'Prevent 3 damage', targets: [{ prompt: 'Protect what?', kind: 'any' }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) t.prevent = (t.prevent || 0) + 3; } },
    ], ai: { kind: 'draw' } },
    'Hedge Troll': { static: (G, self, c) => (c === self && G.controls(self.controller, l => G.hasSub(l, 'Plains'))) ? { p: 1, t: 1 } : null, abilities: [regen({ g: 0, W: 1 })] },
    'Keen Sense': { triggers: [(G, self, ev) => (self.zone === 'battlefield' && self.attachedTo && ev.type === 'damage' && ev.source === self.attachedTo && ev.target.life !== undefined && ev.target.id !== self.controller) ? { text: 'Draw a card.', resolve: async (G2) => { await G2.draw(self.controller, 1); } } : null], ai: { kind: 'auraBuff' } },
    'Seal of Primordium': { abilities: [{ label: 'Destroy an artifact or enchantment (sacrifice)', sac: true, targets: [{ prompt: 'Destroy which artifact or enchantment?', kind: 'perm', hostile: true, filter: (G, c, pid) => (G.isType(c, 'Artifact') || G.isType(c, 'Enchantment')) && c.controller !== pid }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.destroy(t); }, ai: 'seal' }], ai: { kind: 'artifact', score: 15 } },
    'Cautery Sliver': sliverAll({ abilities: [{ label: '1 damage to any target ({1}, sac)', cost: { g: 1 }, sac: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) await G.damage(self, t, 1); }, ai: 'cautery' }] }),
    'Darkheart Sliver': sliverAll({ abilities: [{ label: 'Gain 3 life (sacrifice)', sac: true, effect: async (G, item) => { await G.gainLife(item.controller, 3); }, ai: 'spikelife' }] }),
    'Necrotic Sliver': sliverAll({ abilities: [{ label: 'Destroy a permanent ({3}, sac)', cost: { g: 3 }, sac: true, targets: [{ prompt: 'Destroy which permanent?', kind: 'perm', hostile: true, filter: (G, c, pid) => c.controller !== pid }], effect: async (G, item) => { const t = G.tv(item, 0); if (t) await G.destroy(t); }, ai: 'necrotic' }] }),
    'Numot, the Devastator': { triggers: [dragonHit({ g: 2, R: 1 }, 'destroy up to two lands', async (G, item) => { for (const i of [0, 1]) { const t = G.tv(item, i); if (t) await G.destroy(t); } }, [{ prompt: 'Destroy which land?', kind: 'perm', hostile: true, optional: true, filter: (G, c, pid) => G.isLand(c) && c.controller !== pid }, { prompt: 'Second land?', kind: 'perm', hostile: true, optional: true, filter: (G, c, pid) => G.isLand(c) && c.controller !== pid }])] },
    'Oros, the Avenger': { triggers: [dragonHit({ g: 2, W: 1 }, '3 damage to each nonwhite creature', async (G, item, self) => { for (const c of G.creatures()) if (!G.isColor(c, 'W')) await G.damage(self, c, 3); })] },
    'Vorosh, the Hunter': { triggers: [dragonHit({ g: 2, G: 1 }, 'six +1/+1 counters', async (G, item, self) => { await G.addCounters(self, 6); })] },
    'Radha, Heir to Keld': { mana: 'G', triggers: [(G, self, ev) => (ev.type === 'attacks' && ev.card === self) ? { text: 'Add {R}{R}.', quiet: true, resolve: async (G2) => { G2.addPool(self.controller, 'R', 2); } } : null] },
    'Dormant Sliver': sliverAll({ kw: ['defender'] }),
  });
  // kicker effects that need engine hooks
  IMPL['Pouncing Wurm'] = { asEnters: async (G, c) => { if (c.flags.kicked) { await G.addCounters(c, 3); c.flags.addKW = (c.flags.addKW || []).concat(['haste']); } } };
  // Dormant Sliver also gives "draw a card when it enters" to Slivers
  IMPL['Dormant Sliver'].triggers = [(G, self, ev) => (ev.type === 'etb' && self.zone === 'battlefield' && G.hasSub(ev.card, 'Sliver') && G.isCreature(ev.card)) ? { text: 'Draw a card.', resolve: async (G2) => { await G2.draw(ev.card.controller, 1); } } : null];
  IMPL['Reality Acid'].triggers = [IMPL['Reality Acid'].triggers[0]];
  delete IMPL['Gossamer Phantasm'];
}
if (typeof module !== 'undefined') module.exports.addPLC2 = addPLC2;
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addPLC2(IMPL, { S, etb, attacks });
