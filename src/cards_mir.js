// ===================== Mirage: cards of the four Mirage theme decks (MTGO, 2005) =====================
// Burning Sky (U/R), Jungle Jam (W/G/r), Night Terrors (B), Ride Like the Wind (R/W).
// Simplified: banding (Teremko Griffin) is shown but has no rules effect yet; Kaervek's Torch doesn't tax
// spells that target it.
'use strict';
function addMIR(IMPL, H) {
  const { S, etb, attacks } = H;
  const add = (o) => Object.assign(IMPL, o);
  const say = (G, s) => G.msg(s);
  const hostileCr = (prompt, extra = {}) => ({ prompt, kind: 'creature', hostile: true, ...extra });
  const aura = (fx, extra = {}) => ({ static: (G, self, c) => self.attachedTo === c ? (typeof fx === 'function' ? fx(G, self, c) : fx) : null, ...extra });
  const pumpSelf = (cost, p, t, extra = {}) => ({ label: `+${p}/+${t}`, cost, effect: async (G, item, self) => { G.pump(self, p, t); }, ai: 'firebreath', ...extra });
  const gainKwSelf = (cost, kw, label) => ({ label: label || `Gains ${kw}`, cost, effect: async (G, item, self) => { G.pump(self, 0, 0, [kw]); await say(G, `${self.name} gains ${kw}.`); }, ai: kw === 'first strike' ? 'knightpump' : 'firebreath' });
  const regenSelf = (cost) => ({ label: 'Regenerate', cost, effect: async (G, item, self) => { self.regen++; await say(G, `${self.name} will regenerate.`); }, ai: 'regen' });
  // "Draw a card at the beginning of the next turn's upkeep."
  const drawNextUpkeep = (G, pid, src) => G.delayed.push({ when: 'upkeep', turn: G.turn, text: 'Draw a card.', source: src, controller: pid, fn: async (G2) => { await G2.draw(pid, 1); await say(G2, `${G2.P(pid).name} draws a card.`); } });
  const atNextEnd = (G, pid, src, text, fn) => G.delayed.push({ when: 'end', text, source: src, controller: pid, fn });
  const fetchLand = (subs) => ({ entersTapped: true, abilities: [{ label: `Search for a ${subs.join(' or ')}`, tap: true, sac: true,
    effect: async (G, item) => { await G.tutor(item.controller, (c) => G.isLand(c) && subs.some(s => G.hasSub(c, s)), `Search for a ${subs.join(' or ')} card`, 'battlefield'); }, ai: 'fetch' }] });
  const griffins = (G, c) => G.isCreature(c) && G.hasSub(c, 'Griffin');
  const nonblack = (G, c) => !G.isColor(c, 'B');
  const destroyBlocked = (G, self) => G.combat && G.combat.attackers.filter(e => e.blockers.includes(self)).map(e => e.c);
  add({
    // ---------------- white ----------------
    'Afterlife': { targets: [hostileCr('Destroy which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (!t) return; const ctl = t.controller; t.flags.noRegenTurn = true; await G.destroy(t, { noRegen: true }); await say(G, `${t.name} is destroyed.`); await G.createTokens(ctl, { name: 'Spirit', p: 1, t: 1, colors: ['W'], sub: ['Spirit'], kw: ['flying'] }); }, ai: { kind: 'removal' } },
    'Alarum': { targets: [{ prompt: 'Untap which nonattacking creature?', kind: 'creature', filter: (G, c, pid) => c.controller === pid && !G.isAttacking(c) }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = false; G.pump(t, 1, 3); await say(G, `${t.name} untaps and gets +1/+3.`); } }, ai: { kind: 'pump' } },
    'Benevolent Unicorn': { spellDamageMinus1: true },
    'Ekundu Griffin': {}, 'Iron Tusk Elephant': {}, 'Melesse Spirit': {}, 'Mtenda Herder': {},
    'Favorable Destiny': aura((G, self, c) => ({ p: G.isColor(c, 'W') ? 1 : 0, t: G.isColor(c, 'W') ? 2 : 0, kw: G.creatures(c.controller).some(x => x !== c) ? ['shroud'] : [] }), { ai: { kind: 'auraGood' } }),
    'Femeref Knight': { abilities: [gainKwSelf({ g: 0, W: 1 }, 'vigilance')] },
    'Ivory Charm': { modes: [
      { label: 'All creatures get -2/-0', resolve: async (G) => { for (const c of G.creatures()) G.pump(c, -2, 0); await say(G, 'All creatures get -2/-0.'); } },
      { label: 'Tap target creature', targets: [hostileCr('Tap which creature?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; G.onUpdate(); await say(G, `${t.name} is tapped.`); } } },
      { label: 'Prevent the next 1 damage', targets: [S.anyTarget('Prevent the next 1 damage to what?')], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.prevent = (t.prevent || 0) + 1; await say(G, `The next 1 damage to ${t.name} is prevented.`); } } },
    ], ai: { kind: 'tapdown' } },
    'Mtenda Griffin': { abilities: [{ label: 'Return it and a Griffin from your graveyard', cost: { g: 0, W: 1 }, tap: true, cond: (G, c) => G.step === 'upkeep' && G.active === c.controller,
      targets: [{ prompt: 'Return which Griffin card?', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.hasSub(c, 'Griffin') }],
      effect: async (G, item, self) => { if (self.zone === 'battlefield') await G.move(self, 'hand'); const t = G.tv(item, 0); if (t) await G.move(t, 'hand'); await say(G, `${self.name} returns to hand${t ? ' with ' + t.name : ''}.`); }, ai: 'regrowth' }] },
    'Ritual of Steel': { ...aura({ t: 2 }), triggers: [etb('Draw a card at the beginning of the next upkeep.', async (G, item, self) => { drawNextUpkeep(G, self.controller, self); })], ai: { kind: 'auraGood' } },
    'Shadowbane': { targets: [{ prompt: 'Prevent the next damage from which source?', kind: 'perm', filter: (G, c, pid) => c.controller !== pid }],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.turn_shadowbane = item.controller; await say(G, `The next damage ${t.name} would deal to ${G.P(item.controller).name} or their creatures is prevented.`); } }, ai: { kind: 'save' } },
    'Sidar Jabari': { triggers: [attacks('Tap target creature defending player controls.', async (G, item) => { const t = G.tv(item, 0); if (t) { t.tapped = true; G.onUpdate(); await say(G, `${t.name} is tapped.`); } }, { targets: [{ prompt: 'Tap which creature?', kind: 'creature', hostile: true, filter: (G, c, pid) => c.controller !== pid }] })] },
    'Teremko Griffin': { kw: ['banding'] },
    'Unyaro Griffin': { abilities: [{ label: 'Counter a red instant or sorcery (sac)', sac: true, targets: [{ prompt: 'Counter which red spell?', kind: 'spell', filter: (G, s) => G.isColor(s.card, 'R') && (G.isType(s.card, 'Instant') || G.isType(s.card, 'Sorcery')) && !s.uncounterable }],
      effect: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t)) await G.counter(t); }, ai: 'counter' }] },
    'Vigilant Martyr': { abilities: [
      { label: 'Regenerate target creature (sac)', sac: true, targets: [S.myCreature('Regenerate which creature?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { t.regen++; await say(G, `${t.name} will regenerate.`); } }, ai: 'save' },
      { label: 'Counter a spell that targets an enchantment', cost: { g: 0, W: 2 }, tap: true, sac: true, targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => !s.uncounterable && (s.targets || []).some(t => t && t.o && t.o.def && G.isType(t.o, 'Enchantment')) }],
        effect: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t)) await G.counter(t); }, ai: 'counter' },
    ] },
    'Zhalfirin Knight': { abilities: [gainKwSelf({ g: 0, W: 2 }, 'first strike')] },
    'Zuberi, Golden Feather': { static: (G, self, c) => c !== self && griffins(G, c) ? { p: 1, t: 1 } : null },
    'Vitalizing Cascade': { resolve: async (G, item) => { const n = (item.x || 0) + 3; await G.gainLife(item.controller, n); await say(G, `${G.P(item.controller).name} gains ${n} life.`); }, ai: { kind: 'lifetap' } },
    // ---------------- blue ----------------
    'Azimaet Drake': { abilities: [pumpSelf({ g: 0, U: 1 }, 1, 0, { once: true })], onceEachTurn: true },
    'Bay Falcon': {},
    'Boomerang': { targets: [{ prompt: 'Return which permanent to its owner\'s hand?', kind: 'perm', hostile: true }], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.bounce(t); await say(G, `${t.name} returns to its owner's hand.`); } }, ai: { kind: 'bounce' } },
    'Dissipate': { targets: [{ prompt: 'Counter which spell?', kind: 'spell', filter: (G, s) => !s.uncounterable }],
      resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t) && await G.counter(t) && t.kind === 'spell' && !t.copy && t.card.zone === 'graveyard') { G.rawMove(t.card, 'exile'); await say(G, `${t.name} is exiled.`); } }, ai: { kind: 'counterspell', filter: () => true } },
    'Dream Cache': { resolve: async (G, item) => {
      const pid = item.controller, p = G.P(pid);
      await G.draw(pid, 3);
      const picks = await G.chooseN(pid, p.hand.slice(), Math.min(2, p.hand.length), 'Put two cards from your hand back', 'pileDown');
      const bottom = picks.length && await G.ask(pid, { type: 'yesno', prompt: 'Put them on the BOTTOM of your library? (No = on top)', kind: 'dreamcache' });
      for (const c of picks) G.rawMove(c, 'library', { bottom });
      await say(G, `${p.name} draws three cards and puts two back on the ${bottom ? 'bottom' : 'top'} of their library.`);
    }, ai: { kind: 'draw' } },
    'Dream Fighter': { triggers: [(G, self, ev) => {
      const foe = ev.type === 'blocks' && ev.card === self ? ev.attacker : ev.type === 'blocked' && ev.card === self ? ev.blockers[0] : null;
      if (!foe) return null;
      return { text: `Dream Fighter and ${foe.name} phase out.`, resolve: async (G2) => { await G2.phaseOut(self); if (foe.zone === 'battlefield') await G2.phaseOut(foe); } };
    }] },
    'Harmattan Efreet': { abilities: [{ label: 'Target creature gains flying', cost: { g: 1, U: 2 }, targets: [S.myCreature('Which creature gains flying?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 0, 0, ['flying']); await say(G, `${t.name} gains flying.`); } }, ai: 'unblockable' }] },
    'Meddle': { targets: [{ prompt: 'Redirect which spell?', kind: 'spell', filter: (G, s) => (s.slots || []).length === 1 && s.targets && s.targets[0] && s.targets[0].o && s.targets[0].o.def && G.isCreature(s.targets[0].o) }],
      resolve: async (G, item) => {
        const t = item.targets[0] && item.targets[0].o; if (!t || !G.stack.includes(t)) return;
        const cur = t.targets[0].o, slot = t.slots[0];
        const opts = G.creatures().filter(c => c !== cur && !G.hexproofFrom(c, t.controller, t) && (!slot.filter || slot.filter(G, c, t.controller, [], t)));
        if (!opts.length) { await say(G, 'Meddle finds no other creature to target.'); return; }
        const pick = await G.ask(item.controller, { type: 'card', prompt: `Change ${t.name}'s target to which creature?`, options: opts, kind: 'meddle' });
        const nt = opts.includes(pick) ? pick : opts[0];
        t.targets[0] = G.ref(nt); await say(G, `${t.name} now targets ${nt.name}.`);
      }, ai: { kind: 'counter' } },
    'Mist Dragon': { abilities: [
      { label: 'Gains flying ({0})', cost: { g: 0 }, cond: (G, c) => !G.hasKW(c, 'flying'), effect: async (G, item, self) => { self.flags.mistFly = true; G.onUpdate(); await say(G, 'Mist Dragon gains flying.'); }, ai: 'mistfly' },
      { label: 'Loses flying ({0})', cost: { g: 0 }, cond: (G, c) => G.hasKW(c, 'flying'), effect: async (G, item, self) => { self.flags.mistFly = false; G.onUpdate(); await say(G, 'Mist Dragon loses flying.'); }, ai: 'mistland' },
      { label: 'Phase out ({3}{U}{U})', cost: { g: 3, U: 2 }, effect: async (G, item, self) => { await G.phaseOut(self); }, ai: 'save' },
    ], kwIf: (G, c) => c.flags.mistFly ? ['flying'] : [] },
    'Mystical Tutor': { resolve: async (G, item) => { await G.tutor(item.controller, (c) => G.isType(c, 'Instant') || G.isType(c, 'Sorcery'), 'Search for an instant or sorcery (it goes on top)', 'top'); }, ai: { kind: 'draw' } },
    'Suq\'Ata Firewalker': { untargetableBy: (G, src) => !!src && !!src.def && G.isColor(src, 'R'),
      abilities: [{ label: '1 damage to any target', tap: true, targets: [{ prompt: '1 damage to what?', kind: 'any', hostile: true, dmg: 1 }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await say(G, `Suq'Ata Firewalker deals 1 damage to ${t.name}.`); } }, ai: 'ping' }] },
    'Teferi\'s Drake': { kw: ['flying', 'phasing'] },
    'Vaporous Djinn': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text: 'Pay {U}{U} or Vaporous Djinn phases out.', resolve: async (G2) => {
      if (self.zone !== 'battlefield') return;
      const plan = G2.planPayment(self.controller, { g: 0, U: 2 });
      if (plan && await G2.ask(self.controller, { type: 'yesno', prompt: 'Pay {U}{U} to keep Vaporous Djinn? (otherwise it phases out)', kind: 'echo', card: self })) { await G2.payPlan(plan); await say(G2, `${G2.P(self.controller).name} pays {U}{U} for Vaporous Djinn.`); }
      else await G2.phaseOut(self);
    } } : null] },
    // ---------------- black ----------------
    'Blighted Shaman': { abilities: [
      { label: '+1/+1 (T, sac a Swamp)', tap: true, costs: { sac: { prompt: 'Sacrifice a Swamp', filter: (G, x) => G.isLand(x) && G.hasSub(x, 'Swamp') } }, targets: [S.myCreature('Which creature gets +1/+1?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 1, 1); await say(G, `${t.name} gets +1/+1.`); } }, ai: 'save' },
      { label: '+2/+2 (T, sac a creature)', tap: true, costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, targets: [S.myCreature('Which creature gets +2/+2?')], effect: async (G, item) => { const t = G.tv(item, 0); if (t) { G.pump(t, 2, 2); await say(G, `${t.name} gets +2/+2.`); } }, ai: 'save' },
    ] },
    'Bone Harvest': { targets: [{ prompt: 'Put which creature card on top of your library? (more can follow)', kind: 'gy', filter: (G, c, pid) => c.owner === pid && G.isCreature(c) }],
      resolve: async (G, item) => {
        const pid = item.controller, first = G.tv(item, 0), rest = G.P(pid).graveyard.filter(c => G.isCreature(c) && c !== first);
        const more = rest.length ? await G.chooseN(pid, rest, rest.length, 'Also put these on top (any number)', 'regrow') : [];
        const all = (first ? [first] : []).concat(more.filter(c => c.zone === 'graveyard'));
        for (const c of all) G.rawMove(c, 'library');
        if (all.length) await say(G, `${G.P(pid).name} puts ${all.map(c => c.name).join(', ')} on top of their library.`);
        drawNextUpkeep(G, pid, item.card);
      }, ai: { kind: 'regrowth' } },
    'Breathstealer': { abilities: [pumpSelf({ g: 0, B: 1 }, 1, -1, { label: '+1/-1' })] },
    'Charcoal Diamond': { mana: 'B', entersTapped: true, ai: { kind: 'artifact', score: 30 } },
    'Dark Banishing': { targets: [hostileCr('Destroy which nonblack creature?', { filter: nonblack })], resolve: async (G, item) => { const t = G.tv(item, 0); if (t) { t.flags.noRegenTurn = true; await G.destroy(t, { noRegen: true }); await say(G, `${t.name} is destroyed.`); } }, ai: { kind: 'removal' } },
    'Drain Life': { xColor: 'B', targets: [{ prompt: 'Drain how much from what?', kind: 'any', hostile: true }],
      resolve: async (G, item, card) => {
        const t = G.tv(item, 0), x = item.x || 0; if (!t || !x) return;
        const cap = t.life !== undefined ? t.life : G.isPW(t) ? (t.ctr.loyalty || 0) : G.toughness(t) - t.damage;
        const dealt = await G.damage(card, t, x);
        await say(G, `Drain Life deals ${x} damage to ${t.name}.`);
        const gain = Math.min(dealt || 0, Math.max(0, cap)); if (gain > 0) await G.gainLife(item.controller, gain);
      }, ai: { kind: 'xdamage' } },
    'Dread Specter': { triggers: [(G, self, ev) => {
      const foes = ev.type === 'blocks' && ev.card === self ? [ev.attacker] : ev.type === 'blocked' && ev.card === self ? ev.blockers : [];
      const hit = foes.filter(f => nonblack(G, f));
      if (!hit.length) return null;
      return { text: 'Destroy that creature at end of combat.', quiet: true, resolve: async (G2) => { G2.endCombatFns = G2.endCombatFns || []; G2.endCombatFns.push(async (G3) => { for (const f of hit) if (f.zone === 'battlefield') { await G3.destroy(f); await say(G3, `Dread Specter destroys ${f.name}.`); } }); } };
    }] },
    'Feral Shadow': {},
    'Fetid Horror': { abilities: [pumpSelf({ g: 0, B: 1 }, 1, 1)] },
    'Gravebane Zombie': { topInsteadOfDying: true },
    'Kaervek\'s Hex': { resolve: async (G, item, card) => { for (const c of G.creatures().filter(x => nonblack(G, x))) await G.damage(card, c, G.isColor(c, 'G') ? 2 : 1); await say(G, 'Kaervek\'s Hex damages every nonblack creature.'); }, ai: { kind: 'sweep', amount: 1 } },
    'Nocturnal Raid': { resolve: async (G) => { for (const c of G.creatures().filter(x => G.isColor(x, 'B'))) G.pump(c, 2, 0); await say(G, 'Black creatures get +2/+0.'); }, ai: { kind: 'combatpump' } },
    'Phyrexian Vault': { abilities: [{ label: 'Draw a card ({2}, T, sac a creature)', cost: { g: 2 }, tap: true, costs: { sac: { prompt: 'Sacrifice a creature', filter: (G, x) => G.isCreature(x) } }, effect: async (G, item) => { await G.draw(item.controller, 1); await say(G, `${G.P(item.controller).name} draws a card.`); }, ai: 'save' }], ai: { kind: 'artifact', score: 8 } },
    'Ravenous Vampire': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text: 'Sacrifice a nonartifact creature, or tap Ravenous Vampire.', resolve: async (G2) => {
      if (self.zone !== 'battlefield') return;
      const pid = self.controller, opts = G2.creatures(pid).filter(x => x !== self && !G2.isType(x, 'Artifact'));
      const pick = opts.length ? await G2.ask(pid, { type: 'card', prompt: 'Sacrifice a nonartifact creature to feed Ravenous Vampire? (or skip to tap it)', options: opts, optional: true, kind: 'optSac' }) : null;
      if (pick && opts.includes(pick)) { await G2.sacrifice(pick); await G2.addCounters(self, 1); await say(G2, `Ravenous Vampire feeds on ${pick.name}.`); }
      else { self.tapped = true; G2.onUpdate(); await say(G2, 'Ravenous Vampire goes hungry and is tapped.'); }
    } } : null] },
    'Restless Dead': { abilities: [regenSelf({ g: 0, B: 1 })] },
    'Shallow Grave': { resolve: async (G, item) => {
      const pid = item.controller, gy = G.P(pid).graveyard, top = gy.slice().reverse().find(c => G.isCreature(c));
      if (!top) { await say(G, 'There is no creature card in the graveyard.'); return; }
      await G.move(top, 'battlefield', { controller: pid }); G.pump(top, 0, 0, ['haste']);
      await say(G, `${top.name} returns with haste.`);
      atNextEnd(G, pid, top, `Exile ${top.name} (Shallow Grave).`, async (G2) => { if (top.zone === 'battlefield') { await G2.move(top, 'exile'); await say(G2, `${top.name} is exiled.`); } });
    }, ai: { kind: 'reanimate' } },
    'Skulking Ghost': { triggers: [(G, self, ev) => (ev.type === 'targeted' && ev.card === self && self.zone === 'battlefield') ? { text: 'Skulking Ghost is targeted: sacrifice it.', resolve: async (G2) => { await G2.sacrifice(self); await say(G2, 'Skulking Ghost vanishes.'); } } : null] },
    'Soulshriek': { targets: [S.myCreature('Which creature gets +X/+0?')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const x = G.P(item.controller).graveyard.filter(c => G.isCreature(c)).length;
      G.pump(t, x, 0); await say(G, `${t.name} gets +${x}/+0.`);
      atNextEnd(G, item.controller, t, `Sacrifice ${t.name} (Soulshriek).`, async (G2) => { if (t.zone === 'battlefield') { await G2.sacrifice(t); await say(G2, `${t.name} is sacrificed.`); } });
    }, ai: { kind: 'combatpump' } },
    'Spirit of the Night': { kw: ['flying', 'trample', 'haste', 'pro:B'], kwIf: (G, c) => G.isAttacking(c) ? ['first strike'] : [] },
    'Stupor': { targets: [S.opponent('Which opponent discards?')], resolve: async (G, item) => {
      const t = G.tv(item, 0); if (!t) return; const p = G.P(t.id);
      if (p.hand.length) { const r = p.hand[Math.floor(Math.random() * p.hand.length)]; await G.discardCard(t.id, r); await say(G, `${p.name} discards ${r.name} at random.`); }
      await G.discard(t.id, 1);
    }, ai: { kind: 'discard' } },
    'Urborg Panther': { abilities: [
      { label: 'Destroy a creature blocking it ({B}, sac)', cost: { g: 0, B: 1 }, sac: true, cond: (G, c) => G.isAttacking(c) && G.combat.attackers.some(e => e.c === c && e.blockers.length),
        targets: [{ prompt: 'Destroy which blocker?', kind: 'creature', hostile: true, filter: (G, x, pid, ch, ctx) => G.combat && G.combat.attackers.some(e => e.c === (ctx && ctx.self) && e.blockers.includes(x)) }],
        effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `Urborg Panther takes ${t.name} down with it.`); } }, ai: 'combatping' },
      { label: 'Summon Spirit of the Night (sac the three)', cond: (G, c) => ['Feral Shadow', 'Breathstealer'].every(n => G.creatures(c.controller).some(x => x.name === n)),
        effect: async (G, item, self) => {
          const pid = item.controller;
          for (const n of ['Feral Shadow', 'Breathstealer']) { const x = G.creatures(pid).find(y => y.name === n); if (x) await G.sacrifice(x); }
          await G.sacrifice(self);
          await G.tutor(pid, (c) => c.name === 'Spirit of the Night', 'Search for Spirit of the Night', 'battlefield');
        }, ai: 'spiritnight' },
    ] },
    'Wall of Corpses': { abilities: [{ label: 'Destroy the creature it blocks ({B}, sac)', cost: { g: 0, B: 1 }, sac: true, cond: (G, c) => G.isBlocking(c),
      targets: [{ prompt: 'Destroy which attacker?', kind: 'creature', hostile: true, filter: (G, x, pid, ch, ctx) => (destroyBlocked(G, ctx && ctx.self) || []).includes(x) }],
      effect: async (G, item) => { const t = G.tv(item, 0); if (t) { await G.destroy(t); await say(G, `Wall of Corpses destroys ${t.name}.`); } }, ai: 'combatping' }] },
    'Withering Boon': { addl: { payLife: 3 }, castIf: (G, pid) => G.P(pid).life >= 3, targets: [{ prompt: 'Counter which creature spell?', kind: 'spell', filter: (G, s) => G.isCreature(s.card) && !s.uncounterable }],
      resolve: async (G, item) => { const t = item.targets[0] && item.targets[0].o; if (t && G.stack.includes(t)) await G.counter(t); }, ai: { kind: 'counterspell', filter: (G, c) => G.isCreature(c) } },
    // ---------------- red ----------------
    'Agility': aura({ p: 1, t: 1, kw: ['flanking'] }, { ai: { kind: 'auraGood' } }),
    'Aleatory': { castIf: (G) => !!G.combat && (G.step === 'blockers' || G.step === 'fsdamage' || G.step === 'damage'), targets: [S.creature('Which creature might get +1/+1?')],
      resolve: async (G, item) => { const t = G.tv(item, 0); if (t && await G.flipCoin(item.controller)) { G.pump(t, 1, 1); await say(G, `${t.name} gets +1/+1.`); } drawNextUpkeep(G, item.controller, item.card); }, ai: { kind: 'pump' } },
    'Blistering Barrier': {},
    'Burning Palm Efreet': { abilities: [{ label: '2 damage to a flyer; it loses flying', cost: { g: 1, R: 2 }, targets: [hostileCr('Which flying creature?', { filter: (G, c) => G.hasKW(c, 'flying') })],
      effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 2); if (t.zone === 'battlefield') t.flags.turn_noFly = true; G.onUpdate(); await say(G, `Burning Palm Efreet burns ${t.name} out of the sky.`); } }, ai: 'ping' }] },
    'Burning Shield Askari': { abilities: [gainKwSelf({ g: 0, R: 2 }, 'first strike')] },
    'Crimson Roc': { triggers: [(G, self, ev) => (ev.type === 'blocks' && ev.card === self && !G.hasKW(ev.attacker, 'flying')) ? { text: '+1/+0 and first strike.', quiet: true, resolve: async (G2) => { G2.pump(self, 1, 0, ['first strike']); } } : null] },
    'Flame Elemental': { abilities: [{ label: 'Damage equal to its power (R, T, sac)', cost: { g: 0, R: 1 }, tap: true, sac: true, capture: (G, c) => ({ pw: G.power(c) }), targets: [hostileCr('Damage which creature?')],
      effect: async (G, item, self) => { const t = G.tv(item, 0), n = (item.data && item.data.pw) || 3; if (t) { await G.damage(self, t, n); await say(G, `Flame Elemental deals ${n} damage to ${t.name}.`); } }, ai: 'flameel' }] },
    'Goblin Scouts': { resolve: async (G, item) => { await G.createTokens(item.controller, { name: 'Goblin Scout', p: 1, t: 1, colors: ['R'], sub: ['Goblin', 'Scout'], kw: ['mountainwalk'] }, 3); await say(G, 'Three Goblin Scouts appear.'); }, ai: { kind: 'token' } },
    'Incinerate': { targets: [{ prompt: '3 damage to what?', kind: 'any', hostile: true, dmg: 3 }], resolve: async (G, item, card) => { const t = G.tv(item, 0); if (t) { if (t.def) t.flags.noRegenTurn = true; await G.damage(card, t, 3); await say(G, `Incinerate deals 3 damage to ${t.name}.`); } }, ai: { kind: 'burn', amount: 3 } },
    'Kaervek\'s Torch': { targets: [{ prompt: 'X damage to what?', kind: 'any', hostile: true }], resolve: async (G, item, card) => { const t = G.tv(item, 0), x = item.x || 0; if (t && x) { await G.damage(card, t, x); await say(G, `Kaervek's Torch deals ${x} damage to ${t.name}.`); } }, ai: { kind: 'xdamage' } },
    'Pyric Salamander': { abilities: [pumpSelf({ g: 0, R: 1 }, 1, 0, { effect: async (G, item, self) => { G.pump(self, 1, 0); if (!self.flags.turn_pyric) { self.flags.turn_pyric = true; atNextEnd(G, self.controller, self, 'Sacrifice Pyric Salamander.', async (G2) => { if (self.zone === 'battlefield') { await G2.sacrifice(self); await say(G2, 'Pyric Salamander burns out.'); } }); } } })] },
    'Sawback Manticore': { abilities: [
      gainKwSelf({ g: 4 }, 'flying'),
      { label: '2 damage to an attacker or blocker', cost: { g: 1 }, once: true, cond: (G, c) => G.isAttacking(c) || G.isBlocking(c), targets: [hostileCr('Damage which creature in combat?', { filter: (G, x) => G.isAttacking(x) || G.isBlocking(x) })],
        effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 2); await say(G, `Sawback Manticore deals 2 damage to ${t.name}.`); } }, ai: 'combatping' },
    ], onceEachTurn: true },
    'Searing Spear Askari': { abilities: [gainKwSelf({ g: 1, R: 1 }, 'menace')] },
    'Spitting Earth': { targets: [hostileCr('Damage which creature?')], resolve: async (G, item, card) => { const t = G.tv(item, 0), n = G.lands(item.controller).filter(l => G.hasSub(l, 'Mountain')).length; if (t && n) { await G.damage(card, t, n); await say(G, `Spitting Earth deals ${n} damage to ${t.name}.`); } }, ai: { kind: 'spitting' } },
    'Subterranean Spirit': { kw: ['pro:R'], abilities: [{ label: '1 damage to each creature without flying', tap: true, effect: async (G, item, self) => { for (const c of G.creatures().filter(x => !G.hasKW(x, 'flying'))) await G.damage(self, c, 1); await say(G, 'Subterranean Spirit shakes the ground.'); }, ai: 'quake' }] },
    'Talruum Minotaur': {},
    'Telim\'Tor': { triggers: [attacks('Attacking creatures with flanking get +1/+1.', async (G) => { for (const e of (G.combat ? G.combat.attackers : [])) if (G.hasKW(e.c, 'flanking')) G.pump(e.c, 1, 1); })] },
    'Telim\'Tor\'s Darts': { abilities: [{ label: '1 damage to a player ({2}, T)', cost: { g: 2 }, tap: true, targets: [{ prompt: 'Which player?', kind: 'player', hostile: true }], effect: async (G, item, self) => { const t = G.tv(item, 0); if (t) { await G.damage(self, t, 1); await say(G, `Telim'Tor's Darts deal 1 damage to ${t.name}.`); } }, ai: 'darts' }], ai: { kind: 'artifact', score: 10 } },
    'Wildfire Emissary': { kw: ['pro:W'], abilities: [pumpSelf({ g: 1, R: 1 }, 1, 0)] },
    // ---------------- green ----------------
    'Armor of Thorns': { flash: true, ...aura({ p: 2, t: 2 }),
      auraTarget: { prompt: 'Enchant which nonblack creature?', kind: 'creature', filter: (G, c) => !G.isColor(c, 'B') },
      triggers: [(G, self, ev) => (ev.type === 'etb' && ev.card === self && !self.flags.castAsSorcery) ? { text: 'Armor of Thorns will be sacrificed in the cleanup step.', quiet: true, resolve: async () => { self.flags.cleanupSac = true; } } : null],
      ai: { kind: 'auraGood' } },
    'Foratog': { abilities: [{ label: '+2/+2 (G, sac a Forest)', cost: { g: 0, G: 1 }, costs: { sac: { prompt: 'Sacrifice a Forest', filter: (G, x) => G.isLand(x) && G.hasSub(x, 'Forest') } }, effect: async (G, item, self) => { G.pump(self, 2, 2); }, ai: 'save' }] },
    'Gibbering Hyenas': { cantBlockIf: (G, self, attacker) => G.isColor(attacker, 'B') },
    'Jolrael\'s Centaur': {},
    'Nettletooth Djinn': { triggers: [(G, self, ev) => (ev.type === 'step' && ev.step === 'upkeep' && ev.active === self.controller && self.zone === 'battlefield') ? { text: 'Nettletooth Djinn deals 1 damage to you.', resolve: async (G2) => { await G2.damage(self, G2.P(self.controller), 1); } } : null] },
    'Quirion Elves': { asEnters: async (G, self) => { const col = await G.ask(self.controller, { type: 'color', prompt: 'Quirion Elves: choose a color' }); self.flags.color = col || 'G'; await say(G, `Quirion Elves: chosen color ${self.flags.color}.`); },
      manaFor: (G, c) => ({ col: c.flags.color && c.flags.color !== 'G' ? 'G' + c.flags.color : 'G', pri: 3 }) },
    'Rampant Growth': { resolve: async (G, item) => { await G.searchBasic(item.controller, true, 1); }, ai: { kind: 'ramp' } },
    'Worldly Tutor': { resolve: async (G, item) => { await G.tutor(item.controller, (c) => G.isCreature(c), 'Search for a creature (it goes on top)', 'top'); }, ai: { kind: 'draw' } },
    // ---------------- lands ----------------
    'Grasslands': fetchLand(['Forest', 'Plains']),
    'Mountain Valley': fetchLand(['Mountain', 'Forest']),
  });
}
if (typeof module !== 'undefined') module.exports = { addMIR };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addMIR(IMPL, { S, etb, attacks });
