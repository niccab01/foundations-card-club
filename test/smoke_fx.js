// casts and activates every translated card on a busy board and reports errors: node test/smoke_fx.js [name filter | i/n | @file with names]
const { mk, data, IMPL } = require('./unit_fx.js'); const errs = {}, note = (n, w, e) => { const k = w + ': ' + String(e && e.stack || e).split('\n').slice(0, 3).map(s => s.trim()).join(' | ').slice(0, 330); (errs[k] = errs[k] || []).push(n); };
console.error = (...a) => note(cur, 'AI', a[1] || a[0]); let cur = '';
(async () => {
  const LIST = (process.argv[2] || '')[0] === '@' ? new Set(require('fs').readFileSync(process.argv[2].slice(1), 'utf8').split('\n')) : null;
  const names = LIST ? [...LIST].filter(n => IMPL[n]) : Object.keys(data.cards).filter(n => IMPL[n] && IMPL[n].fxCard && (!process.argv[2] || (/^\d+\/\d+$/.test(process.argv[2]) ? true : n.includes(process.argv[2])))).filter((n, i) => { const m = /^(\d+)\/(\d+)$/.exec(process.argv[2] || ''); return !m || i % +m[2] === +m[1]; }); let done = 0, uncast = [];
  const wd = process.argv[3]; for (const n of names) { cur = n; if (wd) require('fs').writeFileSync(wd, n); try {
    const g = mk(), { G } = g; const race = async () => {
      for (const l of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) { await g.lands(4, l); await g.lands(2, l, 1); }
      for (const [c, p] of [['Muscle Sliver', 0], ['Wind Drake', 0], ['Gravedigger', 0], ['Ramosian Sergeant', 0], ['Goblin Warchief', 0], ['Elvish Warrior', 0], ['Metallic Sliver', 0], ['Wind Drake', 1], ['Trained Armodon', 1], ['Fireslinger', 1], ['Metallic Sliver', 1], ['Pit Imp', 1], ['Glory Seeker', 1], ['Seal of Doom', 1], ['Coastal Piracy', 1]]) await g.put(c, p);
      for (const p of [0, 1]) { for (const c of ['Shock', 'Wind Drake', 'Forest', 'Counterspell', 'Muscle Sliver']) await g.put(c, p, 'hand'); for (const c of ['Shock', 'Wind Drake', 'Forest', 'Trained Armodon', 'Muscle Sliver']) await g.put(c, p, 'graveyard'); }
      const c = await g.put(n, 0, 'hand'); let vs = G.castVariants(0, c, 'hand'); let ok = false; const isL = G.isLand(c);
      if (isL) { await G.move(c, 'battlefield', { controller: 0 }); await g.stack(); c.tapped = false; ok = true; }
      else {
        if (!vs.length) { G.step = 'blockers'; G.combat = { attackers: [{ c: G.creatures(1)[0], blockers: [], target: null }, { c: G.creatures(1)[1], blockers: [G.creatures(0)[0]], blocked: true, target: null }] }; G.active = 1; vs = G.castVariants(0, c, 'hand'); }
        if (!vs.length) { G.active = 0; G.step = 'main1'; G.combat = null; const foe = G.P(1).hand.find(x => x.name === 'Shock'); g.b.on.target = (r) => r.options.find(o => o.controller === 0 && o.def) || r.options[0]; await G.cast(1, foe, { from: 'hand' }); vs = G.castVariants(0, c, 'hand'); }
        for (const v of vs) { if (c.zone !== 'hand') { G.removeFromZone(c); if (c.zone === 'battlefield') G.rawMove(c, 'hand'); else { c.zone = 'hand'; G.P(0).hand.push(c); } } for (const l of G.lands(0)) l.tapped = false; if (await G.cast(0, c, v)) { ok = true; await g.stack(); } if (G.over) return; }
        if (!vs.length) uncast.push(n);
      }
      G.step = 'main1'; G.active = 0; G.combat = null;
      if (c.zone !== 'battlefield' && !['Instant', 'Sorcery'].some(t => c.def.types.includes(t)) && !G.hasSub(c, 'Aura')) { await G.move(c, 'battlefield', { controller: 0 }); await g.stack(); }
      for (const z of ['battlefield', 'graveyard']) { if (c.zone !== z && z === 'graveyard') { if (c.zone === 'battlefield') await G.putIntoGraveyard([c]); await g.stack(); if (c.zone !== 'graveyard') { c.zone && G.zoneArr(c, c.zone) && G.removeFromZone(c); c.zone = 'graveyard'; G.P(0).graveyard.push(c); } }
        const abs = z === 'battlefield' ? G.abilitiesOf(c) : c.im.gyAbilities || []; if (z === 'battlefield') c.sick = false;
        for (const ab of abs) for (const st of ['main1', 'blockers', 'upkeep']) { if (c.zone !== z || G.over) break; G.step = st; c.tapped = false; for (const l of G.lands(0)) if (l !== c) l.tapped = false; if (st === 'blockers') G.combat = { attackers: [{ c: G.creatures(1)[0] || c, blockers: [], target: null }] }; else G.combat = null; if (G.canActivate(0, c, ab)) { new (require('../src/ai.js').AI)().score(G, 0, { kind: 'ability', card: c, ab }); await G.activate(0, c, ab); await g.stack(); break; } }
        G.step = 'main1'; G.combat = null; }
      if (!G.over && c.zone !== 'battlefield' && ['Creature', 'Artifact', 'Enchantment'].some(t => c.def.types.includes(t)) && !G.hasSub(c, 'Aura')) { await G.move(c, 'battlefield', { controller: 0 }); await g.stack(); }
      for (let i = 0; i < 2 && !G.over; i++) { G.active = i ? 0 : 1; await G.takeTurn(false); }
    };
    await Promise.race([race(), new Promise((_, r) => setTimeout(() => r(new Error('TIMEOUT')), 4000))]); done++;
  } catch (e) { note(n, 'RUN', e); } }
  console.log('cards', names.length, 'done', done, 'never castable here', uncast.length, uncast.slice(0, 60).join(', ')); for (const [k, l] of Object.entries(errs).sort((a, b) => b[1].length - a[1].length).slice(0, 45)) console.log(l.length, k, '::', [...new Set(l)].slice(0, 4).join(', '));
  for (const [k, n] of Object.entries(FX.aiErrs).slice(0, 25)) console.log('eval', n, k.slice(0, 260)); process.exit(0);
})();
