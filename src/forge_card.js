// ===================== Forge script translator, part 4: whole cards =====================
'use strict';
const cxOf = (G, self, pid, extra = {}) => (FX.G = G, { G, self, pid: pid === undefined ? self.controller : pid, x: self.flags && self.flags.x !== undefined ? self.flags.x : self.x || 0, ...extra });
const only_ = (what, p, keys) => only(what, p, keys);
const only = (what, p, keys) => { for (const k in p) if (!keys.has(k)) uns(`${what} parameter ${k}`); };
const setOf = (s) => new Set(s.split(' '));
const shortText = (s, c) => { const t = FX.clean(s, c); return t.length > 88 ? t.slice(0, 85).replace(/\s\S*$/, '') + '...' : t; };

// ---------------- activated abilities ----------------
const PHASES = { Cleanup: ['end'], Upkeep: ['upkeep'], Draw: ['draw'], Main1: ['main1'], BeginCombat: ['begincombat'], 'Declare Attackers': ['attackers'], 'Declare Blockers': ['blockers'], EndCombat: ['endcombat'], Main2: ['main2'], 'End of Turn': ['end'] };
const STEPS = ['upkeep', 'draw', 'main1', 'begincombat', 'attackers', 'blockers', 'fsdamage', 'damage', 'endcombat', 'main2', 'end'];
const phaseTest = (s) => { const set = new Set(); for (const r of s.split(',')) { const [a, b] = r.split('->').map(x => x.trim()); if (!PHASES[a] || (b && !PHASES[b])) uns('phases ' + s); if (!b) PHASES[a].forEach(x => set.add(x)); else for (let i = STEPS.indexOf(PHASES[a][0]); i <= STEPS.indexOf(PHASES[b][0]); i++) set.add(STEPS[i]); } return (G) => set.has(G.step); };
FX.addAbility = (raw, ab, im) => {
  const p = typeof raw === 'string' ? FX.parse(raw) : raw; if (!p.AB) uns('not an activated ability'); const cost = FX.cost(p.Cost || '0', ab); if (p.XColor) cost.xCol = FXCOL[p.XColor.toLowerCase()] || uns('x colour');
  if (p.AB === 'Mana' || p.AB === 'ManaReflected') return FX.addMana(p, cost, ab, im);
  if (p.AB === 'Charm') { // one ability per mode
    if (p.CharmNum && p.CharmNum !== '1' || p.Chooser || p.Random) uns('charm variant'); for (const m of p.Choices.split(',')) { const q = FX.parse(ab.sv[m.trim()] || uns('svar ' + m)); const r = { ...q, AB: q.DB, Cost: p.Cost, __act: '1' }; delete r.DB; for (const k of ['SorcerySpeed', 'ActivationLimit', 'ActivationPhases', 'IsPresent', 'PresentCompare', 'CheckSVar', 'SVarCompare', 'Activation', 'Activator']) if (p[k]) r[k] = p[k]; FX.addAbility(r, ab, im); } return;
  }
  const root = FX.chain({ ...p, __act: '1' }, ab), cond = FX.presence(p, ab, false), ph = p.ActivationPhases ? phaseTest(p.ActivationPhases) : null, lim = p.ActivationLimit ? FX.count(p.ActivationLimit, ab) : null, zone = p.ActivationZone || 'Battlefield';
  if (p.Activator && !['Player', 'You', 'Opponent', 'Player.Active', 'You.!Active', 'Player.!Active'].includes(p.Activator)) uns('activator ' + p.Activator);
  const key = 'fxn' + ((im.fxCount = (im.fxCount || 0) + 1)), a = { fx: true, root, fcost: cost, key, zone: zone.toLowerCase(), any: /^Player/.test(p.Activator || ''), oppOnly: p.Activator === 'Opponent', turn: /!Active/.test(p.Activator || '') ? 'not' : /\.Active/.test(p.Activator || '') ? 'own' : null, sorcery: p.SorcerySpeed === 'True', tap: cost.tap, cost: cost.mana, cond, ph, lim, text: p.SpellDescription || '', abm: p };
  if (p.Mana === 'True') { a.isManaAbility = true; a.mana = (cx) => X.js[p.Do](cx); a.root = null; } if (p.GameActivationLimit) a.once = true;
  a.labelFor = (c) => shortText(`${FX.costText(cost)}: ${a.text || p.AB}`, c); a.label = a.labelFor(ab.def);
  if (!['battlefield', 'graveyard', 'hand'].includes(a.zone)) uns('ability zone ' + zone);
  (im[a.zone === 'battlefield' ? 'abilities' : a.zone === 'graveyard' ? 'gyAbilities' : 'handAbilities'] ||= []).push(a);
};
FX.abCx = (G, pid, c, x) => cxOf(G, c, pid, { x: x === undefined ? (c.flags.x || 0) : x, paid: FX.paid() });
// mana part of an ability's cost after the effects that raise or lower it
FX.abMana = (G, pid, c, a, cx) => { const m = FX.manaOf(a.fcost, cx); for (const [s, r] of FX.rules(G, 'AbCost')) { const d = r.amount(G, s, c, pid); if (d < 0) { const tot = () => Object.values(m).reduce((x, y) => x + y, 0); let k = -d; while (k > 0 && m.g > 0 && tot() > (r.min || 0)) { m.g--; k--; } } else m.g += d; } return m; };
// an ability's cost with what other cards add to it (Drought, Brutal Suppression)
FX.abCost = (G, c, a) => { const l = FX.addCosts(G, c, 'Ability', a.fcost.mana); return l.length ? { ...a.fcost, parts: a.fcost.parts.concat(...l.map(k => k.parts)) } : a.fcost; };
FX.canActivate = (G, pid, c, a) => {
  if (a.once && c.flags['used_' + a.key]) return false; if (a.sorcery && !G.canSorcery(pid)) return false; if (a.turn && (G.active === pid) !== (a.turn === 'own')) return false; if (a.ph && !a.ph(G)) return false;
  if (a.fcost.tap && (c.tapped || (G.isCreature(c) && c.sick && !G.hasKW(c, 'haste')))) return false; if (a.fcost.untap && (!c.tapped || (G.isCreature(c) && c.sick && !G.hasKW(c, 'haste')))) return false;
  if (a.lim && (c.flags['turn_' + a.key] || 0) >= a.lim(FX.abCx(G, pid, c))) return false;
  const cx = FX.abCx(G, pid, c, a.fcost.x ? a.fcost.xmin : undefined); if (a.cond && !a.cond(cx)) return false;
  for (const [s, r] of FX.rules(G, 'NoActivate')) if (r.test(G, s, c, a, pid)) return false;
  if (!FX.canPay(FX.abCost(G, c, a), cx, pid, { mana: FX.abMana(G, pid, c, a, cx) })) return false;
  if (a.mana) return true; if (!a.fcost.x) return G.canChooseTargets(FX.slots(a.root, cx), pid, { self: c, data: { x: cx.x } });
  for (let x = Math.max(1, FX.maxX(G, pid, c, a)); x >= Math.min(1, a.fcost.xmin); x--) { const cx2 = { ...cx, x }; if (G.canChooseTargets(FX.slots(a.root, cx2), pid, { self: c, data: { x } })) return true; } // some X must have a target ("with mana value X")
  return false;
};
FX.maxX = (G, pid, c, a) => { const cx = FX.abCx(G, pid, c, 0); let mx = 40; for (const q of a.fcost.parts) if (q.isX) mx = Math.min(mx, q.max(cx, pid)); if (a.fcost.manaX) { const base = FX.abMana(G, pid, c, a, cx); let k = 0; while (k < mx && G.planPayment(pid, a.fcost.xCol ? { ...base, [a.fcost.xCol]: (base[a.fcost.xCol] || 0) + (k + 1) * (a.fcost.xn || 1) } : { ...base, g: base.g + (k + 1) * (a.fcost.xn || 1) }, { exclude: a.fcost.tap ? c.id : null })) k++; mx = k; } return mx; };
FX.activate = async (G, pid, c, a) => {
  const cx = FX.abCx(G, pid, c); let x = c.flags.x || 0;
  if (a.fcost.x) { const mx = FX.maxX(G, pid, c, a); if (mx < a.fcost.xmin) return false; x = await G.ask(pid, { type: 'number', prompt: `Choose X for ${c.name}`, min: a.fcost.xmin, max: mx, card: c, kind: 'fxX', fxEval: (k) => { const r = a.mana ? { value: k } : FX.evalPlan(a.root, { ...cx, x: k }); return r ? r.value - k * (a.fcost.manaX ? 0.05 : 1) - FX.xPain([a.fcost], k, G, pid, true) : -1; } }); x = Math.max(a.fcost.xmin, Math.min(mx, x | 0)); cx.x = x; }
  const item = { kind: 'ability', id: G.nextId++, source: c, controller: pid, name: c.name, text: a.label, slots: a.mana ? [] : FX.slots(a.root, cx), data: { x, paid: cx.paid } };
  if (item.slots.length) { const t = await G.chooseTargets(item.slots, pid, item); if (!t) return false; item.targets = t; }
  item.lkiPower = c.zone === 'battlefield' ? G.power(c) : 0; const mana = FX.abMana(G, pid, c, a, cx); if (a.fcost.manaX) { if (a.fcost.xCol) mana[a.fcost.xCol] = (mana[a.fcost.xCol] || 0) + x * (a.fcost.xn || 1); else mana.g += x * (a.fcost.xn || 1); }
  if (!await FX.pay(FX.abCost(G, c, a), cx, pid, { mana })) return false; x = item.data.x = cx.x;
  if (a.lim || a.fcost.free) c.flags['turn_' + a.key] = (c.flags['turn_' + a.key] || 0) + 1; c.flags.turn_fxuse = (c.flags.turn_fxuse || 0) + 1;
  if (a.once) c.flags['used_' + a.key] = true;
  await G.msg(`${G.P(pid).name}: ${c.name} - ${a.label}`);
  if (a.mana) { await a.mana({ ...cx, item }); return true; }
  if (item.targets) G.emitTargeted(item); FX.arm(G, item, a.root, cx); G.stack.push(item); await G.wardCheck(pid, item); return true;
};
// give a stack item its resolution (and tell the AI how much damage it would do)
FX.arm = (G, item, root, cx) => {
  item.resolve = async (G2, it) => { const c2 = { ...cx, G: G2, item: it, x: it.data && it.data.x !== undefined ? it.data.x : cx.x, bound: FX.bind(G2, it) }; await FX.run(root, c2); };
  let d = null; for (let n = root; n; n = n.sub) if (n.dmg && !d) d = n; if (d) item.fxDmg = () => { try { return d.dmg({ ...cx, G, item, targeted: (item.targets || []).filter(Boolean).map(t => t.o), own: [] }); } catch (e) { return 0; } };
};

// ---------------- mana abilities ----------------
FX.addMana = (p, cost, ab, im) => {
  only_('Mana', p, setOf('RestrictValid InstantSpeed Manual AB Cost Produced Amount SpellDescription AILogic IsPresent PresentCompare PresentZone CheckSVar SVarCompare Activation SubAbility AINoRecursiveCheck AIManaPref ActivationLimit ActivationZone ColorOrType Valid ReflectProperty SorcerySpeed ActivationPhases Activator PrecostDesc StackDescription PresentDefined AIActivateLast References CostDesc'));
  const cond = FX.presence(p, ab, false), sub = p.SubAbility ? FX.chain(ab.sv[p.SubAbility] || uns('svar'), ab) : null, amt = p.Amount ? FX.count(p.Amount, ab) : () => 1; if (sub && FX.hasTgt(sub)) uns('mana with targets'); if (p.ActivationPhases || (p.Activator && p.Activator !== 'You')) uns('mana timing');
  const simplePart = (q) => q.k === 'SubCounter' && q.ctr && !q.isX && q.n, auto = cost.tap && !p.Manual && !cost.x && !cost.dyn && !Object.values(cost.mana).some(v => v) && cost.parts.every(simplePart) && !p.ActivationLimit && !/xPaid/.test(ab.sv[p.Amount] || '');
  let cols; // the colors one mana may be, as the engine writes them: 'W', 'WU', 'any'
  if (p.AB === 'ManaReflected') { if (p.ReflectProperty && !['Produce', 'Is'].includes(p.ReflectProperty)) uns('mana reflected'); const v = FX.valid(p.Valid, ab), is = p.ReflectProperty === 'Is'; cols = (G, c) => { const s = new Set(); for (const o of G.battlefield) if (o !== c && v(G, o, cxOf(G, c))) { if (is) { for (const k of G.colorsOf(o)) s.add(k); continue; } const m = o.im.mana; if (m === 'any') return 'any'; for (const k of typeof m === 'string' ? m : '') if (k !== 'C') s.add(k); } return [...s].join(''); }; }
  else if (/^Combo (?!Any)/.test(p.Produced)) { const l = p.Produced.slice(6).split(' '); if (l.some(x => !/^[WUBRGC]$/.test(x))) uns('mana ' + p.Produced); cols = () => l.join(''); } else if (/Any/.test(p.Produced)) cols = () => 'any'; else if (p.Produced === 'Chosen') cols = (G, c) => FX.mem(c).color || ''; else { const l = p.Produced.split(' '); if (l.some(x => !/^[WUBRGC]$/.test(x))) uns('mana ' + p.Produced); cols = () => l; }
  if (auto) {
    (im.fxMana ||= []).push({ cols, amt, cond, sub, parts: cost.parts, only: p.RestrictValid ? FX.manaOnly(p.RestrictValid, ab) : null }); im.manaFor = FX.manaFor; im.onMana = FX.onMana; if (!im.mana && !cond && !cost.parts.length && !sub && !p.Amount) { try { const k = cols(null, null); im.mana = typeof k === 'string' ? k : k.length === 1 ? k[0] : undefined; } catch (e) { /* depends on the board */ } } return;
  }
  const only = p.RestrictValid ? FX.manaOnly(p.RestrictValid, ab) : null, mz = (p.ActivationZone || 'Battlefield').toLowerCase(); if (!['battlefield', 'hand'].includes(mz)) uns('mana zone');
  const f = p.AB === 'ManaReflected' ? uns('reflected mana with a cost') : FX.manaChoice(p.Produced), key = 'fxn' + ((im.fxCount = (im.fxCount || 0) + 1));
  const a = { fx: true, fcost: cost, key, zone: mz, tap: cost.tap, cost: cost.mana, cond, lim: p.ActivationLimit ? FX.count(p.ActivationLimit, ab) : null, isManaAbility: true, abm: p, root: null,
    mana: async (cx) => { const G = cx.G; let t = ''; for (let i = 0, n = amt(cx); i < n; i++) for (const k of await f(cx, cx.pid)) { if (only) FX.addRestricted(G, cx.pid, k, only); else G.addPool(cx.pid, FX.landMana(G, cx.self, k, cx.pid), 1); t += `{${k}}`; } await G.msg(`${G.P(cx.pid).name} adds ${t || 'no mana'}.`); if (sub) await FX.run(sub, cx); } };
  a.label = shortText(`${FX.costText(cost)}: ${p.SpellDescription || 'Add mana.'}`, ab.def); (im[mz === 'hand' ? 'handAbilities' : 'abilities'] ||= []).push(a);
};
// the engine asks a mana source what it can give right now; several "T: add" abilities become alternatives
FX.manaFor = (G, c, list, extra) => {
  const out = Array.isArray(extra) ? extra.slice() : []; for (const m of Array.isArray(list) ? list : c.im.fxMana) { const cx = cxOf(G, c); if (m.cond && !m.cond(cx)) continue; if (!m.parts.every(q => q.can(cx, c.controller))) continue; const k = m.cols(G, c), n = Math.max(0, m.amt(cx)); if (!k || !k.length || !n) continue; const units = Array.isArray(k) ? [].concat(...Array(n).fill(k)) : Array(n).fill(k); out.push({ m, units }); }
  return out.length ? { alts: out } : null;
};
FX.onMana = async (G, c, s) => { const m = s && s.alt ? s.alt.m : c.im.fxMana[0], cx = cxOf(G, c, c.controller, { paid: FX.paid() }); G.tap(c); for (const q of m.parts) await q.pay(cx, c.controller); if (m.sub) await FX.run(m.sub, cx); };

// ---------------- triggers ----------------
FX.trigItem = (G, self, pid, root, data, text, optional) => {
  const cx = cxOf(G, self, pid, { t: data.t, delRem: data.delRem, paid: data.paid || FX.paid(), ...(data.x !== undefined ? { x: data.x } : {}) }), src = self.host || self;
  return { source: src, controller: pid, text: shortText(text || src.name, src), targets: root ? FX.slots(root, cx) : [], data: { t: data.t, x: cx.x, paid: cx.paid }, fxSelf: self,
    resolve: async (G2, item) => {
      const c = { ...cx, G: G2, item, bound: FX.bind(G2, item) }; if (data.again && !data.again(c)) return;
      if (optional) { const q = optional === true || optional === 'True' || optional === 'You' ? G2.P(pid) : FX.toPlayers(c, FX.defined(optional)(c))[0]; if (!q || !await G2.ask(q.id, { type: 'yesno', prompt: `${src.name}: ${shortText(text, src)}`, kind: 'fxopt', card: src, worth: FX.evalBound(root, c) * (q.id === pid ? 1 : -1) })) return; }
      if (root) await FX.run(root, c);
    } };
};
FX.evalBound = (root, cx) => { let t = 0, last = cx.targeted || []; for (let n = root; n; n = n.sub) { const own = n.tgt ? (cx.bound && cx.bound.get(n)) || [] : null; if (own) last = own; const c = { ...cx, own, targeted: last, parentTarget: last }; let w = FX.evalNode(n, c); if (n.unless && n.unless.sw) { const can = FX.canPay(n.unless.cost, { ...c, paid: FX.paid() }, cx.pid); w = can ? Math.max(0, w - FX.price(n.unless.cost, c, cx.pid)) : 0; } t += w; } return t; };
const SELFLESS = new Set(['cast', 'draw', 'discard', 'zone', 'cycle']);
const TKEYS = 'Mode Execute TriggerDescription TriggerZones OptionalDecider Secondary Static IsPresent PresentCompare PresentZone PresentPlayer OneOff PresentDefined CheckSVar SVarCompare Condition PlayerTurn OpponentTurn ActivationLimit AILogic NoResolvingCheck References LifeTotal LifeAmount IsPresent2 PresentCompare2 ';
// Mode -> [extra parameters, make(p, ab) -> (G, s, ev, cx) => trigger info or null]
const vOpt = (p, k, ab) => p[k] ? FX.valid(p[k], ab) : null, okV = (v, G, o, cx) => !v || (!!o && v(G, o, cx));
const TM = {
  ChangesZone: ['Origin Destination ValidCard ExcludedDestinations ValidCause', (p, ab) => {
    if (p.ValidCause) { const vc = FX.valid(p.ValidCause, ab), f = TM.ChangesZone[1]({ ...p, ValidCause: undefined }, ab); return (G, s, ev, cx) => G.resolving && vc(G, G.resolving, cx) ? f(G, s, ev, cx) : null; }
    const o = (p.Origin || 'Any').split(',').map(s => s.trim().toLowerCase()), d = (p.Destination || 'Any').split(',').map(s => s.trim().toLowerCase()), v = vOpt(p, 'ValidCard', ab), ex = p.ExcludedDestinations ? p.ExcludedDestinations.toLowerCase().split(',') : []; if ([...o, ...d].some(z => !['any', 'battlefield', 'graveyard', 'hand', 'library', 'exile', 'stack'].includes(z))) uns('trigger zones');
    const type = d.includes('battlefield') ? 'etb' : o.includes('battlefield') || (o[0] === 'any' && d[0] === 'any') ? 'leaves' : 'zone';
    return (G, s, ev, cx) => { if (ev.type !== type || !ev.card) return null; if (type === 'etb') { if (!o.includes('any') && !o.includes(ev.from)) return null; } else { if (!d.includes('any') && !d.includes(ev.to)) return null; if (type === 'zone' && !o.includes('any') && !o.includes(ev.from)) return null; } if (ex.includes(ev.to)) return null; return okV(v, G, ev.card, cx) ? { card: ev.card, player: G.P(FX.ctl(ev.card)), amount: ev.lki ? ev.lki.power : 0 } : null; };
  }],
  Phase: ['Phase ValidPlayer', (p, ab) => { const st = p.Phase.split(',').map(x => STEP[x.trim()] || uns('phase ' + p.Phase)), v = p.ValidPlayer ? FX.valid(p.ValidPlayer, ab) : null; if (st.includes('cleanup') || st.includes('untap')) uns('phase ' + p.Phase); return (G, s, ev, cx) => ev.type === 'step' && st.includes(ev.step) && okV(v, G, G.P(ev.active), cx) ? { player: G.P(ev.active) } : null; }],
  DamageDone: ['ValidSource ValidTarget CombatDamage DamageAmount', (p, ab) => { const vs = vOpt(p, 'ValidSource', ab), vt = vOpt(p, 'ValidTarget', ab), cb = p.CombatDamage, am = p.DamageAmount ? FX.compare(p.DamageAmount, ab) : null; return (G, s, ev, cx) => ev.type === 'damage' && (cb === undefined || (cb === 'True') === !!ev.combat) && okV(vs, G, ev.source, cx) && okV(vt, G, ev.target, cx) && (!am || am(ev.n, cx)) ? { source: ev.source, target: ev.target, amount: ev.n, card: ev.source, player: isP(ev.target) ? ev.target : undefined } : null; }],
  SpellCast: ['ValidCard ValidActivatingPlayer ValidSA TargetsValid', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vp = vOpt(p, 'ValidActivatingPlayer', ab), sa = vOpt(p, 'ValidSA', ab), tv = vOpt(p, 'TargetsValid', ab); return (G, s, ev, cx) => ev.type === 'cast' && okV(v, G, ev.card, cx) && okV(vp, G, G.P(ev.controller), cx) && okV(sa, G, ev.item, cx) && (!tv || (ev.item.targets || []).some(t => t && tv(G, t.o, cx))) ? { card: ev.card, player: G.P(ev.controller), spell: ev.item } : null; }],
  PayCumulativeUpkeep: ['ValidCard Paid', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), w = p.Paid === undefined ? null : p.Paid === 'True'; return (G, s, ev, cx) => ev.type === 'cumpaid' && okV(v, G, ev.card, cx) && (w === null || w === ev.paid) ? { card: ev.card } : null; }],
  Attacks: ['ValidCard Alone Attacked', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), va = vOpt(p, 'Attacked', ab); return (G, s, ev, cx) => ev.type === 'attacks' && okV(v, G, ev.card, cx) && (!va || va(G, G.P(G.opp(ev.card.controller)), cx)) && (!p.Alone || (G.combat && G.combat.attackers.length === 1)) ? { card: ev.card, attacker: ev.card, player: G.P(ev.card.controller), target: G.P(G.opp(ev.card.controller)) } : null; }],
  AttackersDeclared: ['AttackedTarget AttackingPlayer ValidAttackers ValidAttackersAmount', (p, ab) => { const at = vOpt(p, 'AttackedTarget', ab), vp = vOpt(p, 'AttackingPlayer', ab), va = vOpt(p, 'ValidAttackers', ab), n = FX.compare(p.ValidAttackersAmount || 'GE1', ab); return (G, s, ev, cx) => ev.type === 'attack' && okV(at, G, G.P(G.opp(ev.pid)), cx) && okV(vp, G, G.P(ev.pid), cx) && n(ev.attackers.filter(c => okV(va, G, c, cx)).length, cx) ? { player: G.P(ev.pid), amount: ev.attackers.length } : null; }],
  AttackerBlocked: ['ValidCard ValidBlocker ValidBlockerAmount', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vb = vOpt(p, 'ValidBlocker', ab); if (p.ValidBlockerAmount) uns('blocker amount'); return (G, s, ev, cx) => { if (ev.type !== 'blocked' || !okV(v, G, ev.card, cx)) return null; const b = ev.blockers.filter(x => okV(vb, G, x, cx)); return b.length ? { card: ev.card, attacker: ev.card, blocker: b[0], blockers: b, amount: ev.blockers.length } : null; }; }],
  AttackerBlockedByCreature: ['ValidCard ValidBlocker', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vb = vOpt(p, 'ValidBlocker', ab); return (G, s, ev, cx) => ev.type === 'blocks' && okV(v, G, ev.attacker, cx) && okV(vb, G, ev.card, cx) ? { card: ev.attacker, attacker: ev.attacker, blocker: ev.card } : null; }],
  Blocks: ['ValidCard ValidBlocked', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vb = vOpt(p, 'ValidBlocked', ab); return (G, s, ev, cx) => ev.type === 'blocks' && okV(v, G, ev.card, cx) && okV(vb, G, ev.attacker, cx) ? { card: ev.card, attacker: ev.attacker, blocker: ev.card } : null; }],
  PhaseIn: ['ValidCard', (p, ab) => { const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'phasedIn' && okV(v, G, ev.card, cx) ? { card: ev.card } : null; }],
  AttackerUnblocked: ['ValidCard', (p, ab) => { const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'unblocked' && okV(v, G, ev.card, cx) ? { card: ev.card, attacker: ev.card, target: G.P(G.opp(ev.card.controller)), player: G.P(ev.card.controller) } : null; }],
  TurnFaceUp: ['ValidCard', (p, ab) => { const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'turnedup' && okV(v, G, ev.card, cx) ? { card: ev.card, player: G.P(ev.card.controller) } : null; }],
  Cycled: ['ValidCard ValidPlayer', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vp = vOpt(p, 'ValidPlayer', ab); return (G, s, ev, cx) => ev.type === 'cycle' && okV(v, G, ev.card, cx) && okV(vp, G, G.P(ev.pid), cx) ? { card: ev.card, player: G.P(ev.pid) } : null; }],
  BecomesTarget: ['ValidTarget ValidSource FirstTime', (p, ab) => { if (p.FirstTime) uns('first time'); const v = vOpt(p, 'ValidTarget', ab), vs = vOpt(p, 'ValidSource', ab); return (G, s, ev, cx) => { const o = ev.type === 'targeted' ? ev.card : ev.type === 'targetedPlayer' ? G.P(ev.pid) : null; return o && okV(v, G, o, cx) && okV(vs, G, ev.item, cx) ? { target: o, card: isP(o) ? undefined : o, spell: ev.item, source: ev.item.card || ev.item.source, player: G.P(ev.item.controller) } : null; }; }],
  Taps: ['ValidCard Attacker', (p, ab) => { if (p.Attacker) uns('taps attacker'); const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'tapped' && okV(v, G, ev.card, cx) ? { card: ev.card, player: G.P(ev.card.controller) } : null; }],
  Untaps: ['ValidCard', (p, ab) => { const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'untaps' && okV(v, G, ev.card, cx) ? { card: ev.card, player: G.P(ev.card.controller) } : null; }],
  Discarded: ['ValidCard ValidPlayer ValidCause', (p, ab) => { const vcz = vOpt(p, 'ValidCause', ab), v = vOpt(p, 'ValidCard', ab), vp = vOpt(p, 'ValidPlayer', ab); return (G, s, ev, cx) => ev.type === 'discard' && (!vcz || (!!ev.cause && vcz(G, ev.cause, cx))) && okV(v, G, ev.card, cx) && okV(vp, G, G.P(ev.pid), cx) ? { card: ev.card, player: G.P(ev.pid) } : null; }],
  Drawn: ['ValidCard ValidPlayer Number', (p, ab) => { const v = vOpt(p, 'ValidCard', ab), vp = vOpt(p, 'ValidPlayer', ab); return (G, s, ev, cx) => ev.type === 'draw' && okV(v, G, ev.card, cx) && okV(vp, G, G.P(ev.pid), cx) && (!p.Number || ev.nth === +p.Number) ? { card: ev.card, player: G.P(ev.pid) } : null; }],
  LandPlayed: ['ValidCard', (p, ab) => { const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'landplayed' && okV(v, G, ev.card, cx) ? { card: ev.card, player: G.P(ev.card.controller) } : null; }],
  LifeLost: ['ValidPlayer', (p, ab) => { const vp = vOpt(p, 'ValidPlayer', ab); return (G, s, ev, cx) => ev.type === 'lifeloss' && okV(vp, G, G.P(ev.pid), cx) ? { player: G.P(ev.pid), amount: ev.amount } : null; }],
  LifeGained: ['ValidPlayer', (p, ab) => { const vp = vOpt(p, 'ValidPlayer', ab); return (G, s, ev, cx) => ev.type === 'lifegain' && okV(vp, G, G.P(ev.pid), cx) ? { player: G.P(ev.pid), amount: ev.amount } : null; }],
  ChangesController: ['ValidCard ValidOriginalController', (p, ab) => { if (p.ValidOriginalController) uns('original controller'); const v = vOpt(p, 'ValidCard', ab); return (G, s, ev, cx) => ev.type === 'control' && okV(v, G, ev.card, cx) ? { card: ev.card } : null; }],
  TapsForMana: ['ValidCard Activator Player Produced', (p, ab) => { if (p.Produced) uns('taps for specific mana'); const v = vOpt(p, 'ValidCard', ab), vp = vOpt(p, p.Activator ? 'Activator' : 'Player', ab); return (G, s, ev, cx) => ev.type === 'tapmana' && okV(v, G, ev.card, cx) && okV(vp, G, G.P(ev.pid), cx) ? { card: ev.card, player: G.P(ev.pid), mana: ev.col, spent: ev.spent } : null; }],
};
TM.DamageDoneOnce = TM.DamageDealtOnce = TM.DamageDone;
FX.addTrigger = (raw, ab, im, isEffect) => {
  if (typeof raw === 'string' && /^KW\$/.test(raw)) return FX.addKeyword(raw.slice(3).trim(), ab, im);
  const p = typeof raw === 'string' ? FX.parse(raw) : raw, text = p.TriggerDescription || '';
  if (p.Mode === 'Always') { // state triggers: "when you control no Islands, sacrifice it"
    only('trigger Always', p, setOf(TKEYS + 'ResolvingCheck')); const cond = FX.presence(p, ab, false) || uns('state trigger without a condition'), root = FX.chain(ab.sv[p.Execute], ab); const re = p.ResolvingCheck ? FX.presence({ IsPresent: p[p.ResolvingCheck] || uns('resolving check') }, ab, false) : null; (im.always ||= []).push({ cond, root, text, re }); return;
  }
  const M = TM[p.Mode]; if (!M) uns('trigger ' + p.Mode); only('trigger ' + p.Mode, p, setOf(TKEYS + M[0] + (p.Mode.startsWith('Damage') ? ' ValidSource ValidTarget CombatDamage' : '')));
  if (!p.Execute) uns('trigger without effect'); const match = M[1](p, ab), root = FX.chain(p.Execute === 'x' ? '' : ab.sv[p.Execute], ab), cond = FX.presence(p, ab, false), zone = (p.TriggerZones || '').split(',').map(s => s.trim()), gy = zone.includes('Graveyard'), once = p.Mode === 'DamageDoneOnce' || p.Mode === 'DamageDealtOnce', idx = (im.fxTrigs = (im.fxTrigs || 0) + 1);
  if (zone.some(z => z && !['Battlefield', 'Graveyard', 'Command', 'Exile'].includes(z))) uns('trigger zone ' + p.TriggerZones); if (gy) im.gyTriggers = true; const lim = p.ActivationLimit ? +p.ActivationLimit : 0, manaTrig = p.Mode === 'TapsForMana';
  if (manaTrig) { let ok = true; FX.each(root, n => { if (n.tgt) ok = false; }); if (!ok) uns('mana trigger targets'); }
  (im.triggers ||= []).push((G, s, ev, ctl) => {
    const own = ev.card === s; if (s.zone === 'graveyard' && !own && !gy) return null; if (gy && !zone.includes('Battlefield') && s.zone !== 'graveyard') return null; if (s.zone !== 'battlefield' && s.zone !== 'graveyard' && s.zone !== 'command' && !(s.zone === 'exile' && zone.includes('Exile')) && !own && !(s.lk && s.lk.at === G.moveSeq)) return null;
    if (own && !gy && SELFLESS.has(ev.type) && !['battlefield', 'command'].includes(s.zone) && ev.from !== 'battlefield' && !/Self/.test(p.ValidCard || '')) return null; // an ability that works on the battlefield doesn't see its own card being cast, drawn, discarded or milled
    const pid = isEffect ? s.controller : ctl === undefined ? FX.ctl(s) : ctl, cx = cxOf(G, s, pid), t = match(G, s, ev, cx); if (!t) return null; cx.t = t;
    if (once) { const k = 'fxonce' + idx, prev = s[k]; if (prev && prev.batch === G.dmgBatch && (p.Mode === 'DamageDealtOnce' || (prev.t.source === t.source && prev.t.target === t.target))) { prev.t.amount += t.amount; return null; } s[k] = { batch: G.dmgBatch, t }; }
    if (manaTrig) { t.src = s; t.idx = idx; } if (cond && !cond(cx)) return null; if (lim) { const k = 'turn_fxt' + idx; if ((s.flags[k] || 0) >= lim) return null; s.flags[k] = (s.flags[k] || 0) + 1; }
    const it = FX.trigItem(G, s, pid, root, { t, again: p.NoResolvingCheck ? null : cond }, text, p.OptionalDecider); if (p.Static === 'True' || manaTrig) it.immediate = true; return it;
  });
  // what this trigger would add if that land were tapped for that mana, so that payments can count on it
  if (manaTrig) im.triggers[im.triggers.length - 1].adds = (G, s, land, pid, col, ctl) => {
    const cx = cxOf(G, s, isEffect ? s.controller : ctl), t = match(G, s, { type: 'tapmana', card: land, pid, col }, cx); if (!t) return []; cx.t = t; if (cond && !cond(cx)) return []; const out = [];
    for (let n = root; n; n = n.sub) if (n.units && !(n.cond && !n.cond(cx)) && !n.unless && n.to(cx).some(q => q.id === pid)) n.units(cx).forEach((u, i) => out.push({ col: u, tag: { src: s, idx, node: n, i } }));
    return out;
  };
};

// ---------------- static abilities ----------------
const SCOMMON = 'Mode Description Secondary IsPresent PresentCompare PresentZone PresentDefined CheckSVar SVarCompare CheckSecondSVar Condition PlayerTurn EffectZone AILogic References ';
const RU = {
  CantAttack: ['ValidCard Target DefenderKeyword UnlessDefender UnlessDefenderControls', (p, ab) => { if (p.DefenderKeyword) uns('defender keyword'); const v = FX.valid(p.ValidCard || 'Creature', ab), tv = p.Target ? FX.valid(p.Target, ab) : null, ud = p.UnlessDefender || p.UnlessDefenderControls; let un = null; if (ud) { if (p.UnlessDefender) { const w0 = FX.valid('Player.' + p.UnlessDefender, ab); un = (G, cx, d) => w0(G, G.P(d), cx); } else { const w = FX.valid(ud, ab); un = (G, cx, d) => G.battlefield.some(c => c.controller === d && w(G, c, { ...cx, pid: d })); } } return { test: (G, s, c, cx) => { const d = G.opp(c.controller); return v(G, c, cx) && (!tv || tv(G, G.P(d), cx)) && !(un && un(G, cx, d)); } }; }],
  CantBlock: ['ValidCard', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  CantBlockBy: ['ValidAttacker ValidBlocker ValidBlockerRelative ValidAttackerRelative', (p, ab) => { const a = p.ValidAttacker ? FX.valid(p.ValidAttacker, ab) : null, b = p.ValidBlocker ? FX.valid(p.ValidBlocker, ab) : null; if (p.ValidBlockerRelative || p.ValidAttackerRelative) { const rb = p.ValidBlockerRelative ? FX.valid(p.ValidBlockerRelative, ab) : null, ra = p.ValidAttackerRelative ? FX.valid(p.ValidAttackerRelative, ab) : null; return { test: (G, s, at, bl, cx) => (!a || a(G, at, cx)) && (!b || b(G, bl, cx)) && (!rb || rb(G, bl, { ...cx, self: at, pid: at.controller })) && (!ra || ra(G, at, { ...cx, self: bl, pid: bl.controller })) }; } return { test: (G, s, at, bl, cx) => (!a || a(G, at, cx)) && (!b || b(G, bl, cx)) }; }],
  MustAttack: ['ValidCreature ValidCard MustAttack', (p, ab) => { if (p.MustAttack && !/^(You|Player|Opponent)$/.test(p.MustAttack)) uns('must attack'); const v = FX.valid(p.ValidCreature || p.ValidCard || 'Creature', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  MustBlock: ['ValidCreature ValidCard', (p, ab) => { const v = FX.valid(p.ValidCreature || p.ValidCard || 'Creature', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  CantTarget: ['ValidCard ValidTarget ValidSA ValidSource Activator ValidPlayer Hexproof', (p, ab) => { if (p.ValidPlayer) { const v = FX.valid(p.ValidPlayer, ab), a = p.Activator ? FX.valid(p.Activator, ab) : null, sa = p.ValidSA ? FX.valid(p.ValidSA, ab) : null; if (sa) uns('player shroud from some'); return { player: true, test: (G, s, q, it, pid, cx) => isP(q) && v(G, q, cx) && (!a || a(G, G.P(pid), cx)) }; } const v = FX.valid(p.ValidTarget || p.ValidCard || 'Card', ab), sa = p.ValidSA ? FX.valid(p.ValidSA, ab) : null, src = p.ValidSource ? FX.valid(p.ValidSource, ab) : null, a = p.Activator ? FX.valid(p.Activator, ab) : null; return { test: (G, s, c, it, pid, cx) => !isP(c) && v(G, c, cx) && (!a || a(G, G.P(pid), cx)) && (!src || (it && src(G, it.card || it.source || it.self, cx))) && (!sa || (it && sa(G, it.kind ? it : { kind: it.v ? 'spell' : 'ability', card: it.self, source: it.self, controller: pid }, cx))) }; }],
  CantBeCast: ['ValidCard Caster Origin OnlySorcerySpeed NumLimitEachTurn Affected', (p, ab) => { if (p.Origin && p.Origin !== 'Hand' || p.Affected) uns('cant be cast variant'); const v = FX.valid(p.ValidCard || 'Card', ab), who = p.Caster ? FX.valid(p.Caster, ab) : null, lim = p.NumLimitEachTurn ? +p.NumLimitEachTurn : 0; return { test: (G, s, c, pid, cx) => v(G, c, cx) && (!who || who(G, G.P(pid), cx)) && (!p.OnlySorcerySpeed || !G.canSorcery(pid)) && (!lim || (G.P(pid).castThisTurn || 0) >= lim) }; }],
  CantPlayLand: ['ValidCard Player Origin', (p, ab) => { if (p.Origin) uns('cant play land'); const v = FX.valid(p.ValidCard || 'Land', ab), who = p.Player ? FX.valid(p.Player, ab) : null; return { test: (G, s, c, pid, cx) => v(G, c, cx) && (!who || who(G, G.P(pid), cx)) }; }],
  CastWithFlash: ['ValidCard Caster ValidSA', (p, ab) => { if (p.ValidSA && p.ValidSA !== 'Spell') uns('flash for some'); const v = FX.valid(p.ValidCard || 'Card', ab), who = p.Caster ? FX.valid(p.Caster, ab) : null; return { test: (G, s, c, pid, cx) => v(G, c, cx) && (!who || who(G, G.P(pid), cx)) }; }],
  CantAttackUnless: ['ValidCard Cost Target', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab), cost = FX.cost(p.Cost, ab), tv = p.Target ? FX.valid(p.Target, ab) : null; return { cost, test: (G, s, c, cx) => v(G, c, cx) && (!tv || tv(G, G.P(G.opp(c.controller)), cx)) }; }],
  CantBlockUnless: ['ValidCard Cost', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab), cost = FX.cost(p.Cost, ab); return { cost, test: (G, s, c, cx) => v(G, c, cx) }; }],
  MinMaxBlocker: ['ValidCard Min Max', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab), mn = p.Min ? FX.count(p.Min, ab) : null, mx = p.Max ? FX.count(p.Max, ab) : null; return { min: mn, max: mx, test: (G, s, c, cx) => v(G, c, cx) }; }],
  AssignNoCombatDamage: ['ValidCard', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  CantRegenerate: ['ValidCard', (p, ab) => { const v = FX.valid(p.ValidCard || 'Card', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  CanAttackDefender: ['ValidCard', (p, ab) => { const v = FX.valid(p.ValidCard || 'Creature', ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
  AssignCombatDamageAsUnblocked: ['ValidCard Optional', (p, ab) => { const v = FX.valid(p.ValidCard, ab); return { test: (G, s, c, cx) => v(G, c, cx) }; }],
};
FX.rules = (G, mode) => { const out = []; for (const s of G.srcs().rules) for (const r of s.im.rules) if (r.mode === mode && !(s.zone === 'battlefield' && G.blanked(s))) out.push([s, r]); if (G.modRules) for (const s of G.battlefield) for (const m of s.mods) if (m.rules) for (const r of m.rules) if (r.mode === mode) out.push([s, r]); return out; };
FX.ruleHit = (G, mode, ...a) => { for (const [s, r] of FX.rules(G, mode)) { const cx = cxOf(G, s); if (r.on && !r.on(cx)) continue; if (r.test(G, s, ...a, cx)) return r; } return null; };
const costRule = (p, ab, sign) => {
  only('cost', p, setOf(SCOMMON + 'With ValidCard ValidSpell Type Activator Amount Cost MinMana AffectedZone Color ValidTarget UnlessValidTarget Relative IgnoreGeneric EachTarget')); if (p.Color || p.ValidTarget || p.UnlessValidTarget || p.Relative || p.ValidSpell || p.EachTarget || p.AffectedAmount) uns('cost variant');
  const v = p.ValidCard ? FX.valid(p.ValidCard, ab) : null, who = p.Activator ? FX.valid(p.Activator.replace(/^You$/, 'You'), ab) : null, on = FX.presence(p, ab, false), n = p.Amount ? FX.count(p.Amount, ab) : () => 1;
  return { v, who, on, n, sign, min: p.MinMana ? +p.MinMana : 0 };
};
FX.addStatic = (raw, ab, im, isEffect) => {
  const p = typeof raw === 'string' ? FX.parse(raw) : raw, mode = p.Mode; if (FX.X.stat[mode] && FX.X.stat[mode](p, ab, im, isEffect)) return;
  if (mode.includes(',')) { for (const m of mode.split(',')) FX.addStatic({ ...p, Mode: m.trim() }, ab, im, isEffect); return; }
  if (mode === 'Continuous') return FX.addContinuous(p, ab, im, isEffect);
  if (mode === 'CantBeCast' && p.EffectZone === 'All' && p.ValidCard === 'Card.Self') { const c = FX.presence(p, ab, false) || uns('cant be cast'), f = im.castIf; im.castIf = (G, pid, card) => (!f || f(G, pid, card)) && !c(cxOf(G, card, pid)); return; }
  if (mode === 'ReduceCost' || mode === 'RaiseCost') {
    const self = /^Card\.Self/.test(p.ValidCard || '') && p.EffectZone === 'All';
    if (p.Cost && !self && mode === 'RaiseCost' && /^[WUBRG0-9 ]+$/.test(p.Cost) && (p.Type || 'Spell') === 'Spell') { const r = costRule({ ...p, Cost: undefined }, ab, 1), k = FX.cost(p.Cost, ab); (im.rules ||= []).push({ mode: 'SpellColor', mana: k.mana, test: (G, s, card, pid, cx) => (!r.v || r.v(G, card, cx)) && (!r.who || r.who(G, G.P(pid), cx)) && (!r.on || r.on(cx)) }); return; }
    if (p.Cost) { if (!self || mode !== 'RaiseCost') uns('raise cost with a cost'); only('cost', p, setOf(SCOMMON + 'ValidCard ValidSpell Type Activator Cost AffectedZone')); const c = FX.cost(p.Cost, ab); c.raise = true; if (c.manaX) uns('raise cost X'); (im.fxAdd ||= []).push(c); return; }
    const r = costRule(p, ab, mode === 'RaiseCost' ? 1 : -1), t = p.Type || 'Spell'; if (!['Spell', 'Ability'].includes(t)) uns('cost type ' + t);
    if (self) { const f = im.selfReduce; im.selfReduce = (G, pid, card, v) => { const cx = cxOf(G, card, pid, { x: (v && v.x) || 0, item: { kind: 'spell', kicked: v && v.kicked, v: v || {} }, targeted: ((v && v._targets) || []).filter(Boolean).map(t2 => t2.o) }); return (f ? f(G, pid, card, v) : 0) + (!r.on || r.on(cx) ? -r.sign * r.n(cx) : 0); }; return; }
    if (t === 'Ability') { (im.rules ||= []).push({ mode: 'AbCost', min: r.min, amount: (G, s, c, pid) => { const cx = cxOf(G, s); return (!r.v || r.v(G, c, cx)) && (!r.who || r.who(G, G.P(pid), cx)) && (!r.on || r.on(cx)) ? r.sign * r.n(cx) : 0; } }); return; }
    (im.rules ||= []).push({ mode: 'SpellCost', amount: (G, s, card, pid, v) => { const cx = cxOf(G, s); return (!p.With || (p.With === 'Flashback' ? !!v.flashback : p.With === 'Buyback' ? !!v.buyback : !!v.morph)) && (!r.v || r.v(G, card, cx)) && (!r.who || r.who(G, G.P(pid), cx)) && (!r.on || r.on(cx)) ? r.sign * r.n(cx) : 0; } }); return;
  }
  if (mode === 'AlternativeCost') {
    only('alternative cost', p, setOf(SCOMMON + 'ValidSA ValidCard ValidPlayer Cost Announce ValidSpell')); if (!/^Card\.Self/.test(p.ValidCard || 'Card.Self') || (p.ValidPlayer && !/^You$/.test(p.ValidPlayer) && p.ValidPlayer !== 'Player')) uns('alternative cost for others'); const c = FX.cost(p.Cost, ab), on = FX.presence(p, ab, false); if (c.x || c.tap) uns('alternative cost variant'); if (im.altCost) uns('two alternative costs');
    im.altCost = { cost: c.mana, fx: c, cond: (G, pid, card) => { const s = card || {}, cx = cxOf(G, { flags: {}, ...s, id: s.id, controller: pid }, pid, { paid: FX.paid() }); cx.self = card; return (!on || on(cx)) && c.parts.every(q => q.can(cx, pid)); } }; return;
  }
  if (mode === 'CantBeActivated') { only('cant activate', p, setOf(SCOMMON + 'ValidCard ValidSA Activator AffectedZone')); const v = p.ValidCard ? FX.valid(p.ValidCard, ab) : null, who = p.Activator ? FX.valid(p.Activator, ab) : null, on = FX.presence(p, ab, false), tapOnly = /hasTapCost/.test(p.ValidSA || ''); if (p.ValidSA && !/^Activated(\.(nonManaAbility|!ManaAbility|hasTapCost))?$/.test(p.ValidSA)) uns('cant activate ' + p.ValidSA); (im.rules ||= []).push({ mode: 'NoActivate', test: (G, s, c, a, pid) => { const cx = cxOf(G, s); return !(a.isManaAbility && /ManaAbility/.test(p.ValidSA || '')) && (!tapOnly || a.tap) && (!v || v(G, c, cx)) && (!who || who(G, G.P(pid), cx)) && (!on || on(cx)); } }); return; }
  const R = RU[mode]; if (!R) uns('static ' + mode); only('static ' + mode, p, setOf(SCOMMON + R[0])); const on = FX.presence(p, ab, false); (im.rules ||= []).push({ mode, on, ...R[1](p, ab) });
};
const BADKW = ['cantblock', 'cantattack', 'pacified', 'nodmgby', 'nocombatby', 'defender'];
const AFFECTED = 'RemoveType Affected AffectedDefined AffectedZone AddPower AddToughness AddKeyword AddHiddenKeyword RemoveKeyword AddAbility AddTrigger AddReplacementEffect AddStaticAbility AddSVar SetPower SetToughness CharacteristicDefining AddType RemoveCreatureTypes RemoveLandTypes RemoveCardTypes RemoveAllAbilities SetColor AddColor GainControl SetMaxHandSize AdjustLandPlays SharedKeywordsZone SVarNames RaiseMaxHandSize CanBlockAny CanBlockAmount MayLookAt MayPlay MayPlayPlayer MayPlayWithoutManaCost MayPlayWithFlash MayPlayDontGrantZonePermissions ExileAfter';
FX.addContinuous = (p, ab, im) => {
  only('static', p, setOf(SCOMMON + AFFECTED)); if (p.AddKeyword && /(^| & )(Cumulative upkeep|Provoke)/.test(p.AddKeyword)) { const l = p.AddKeyword.split(' & '), g = l.filter(k => /^(Cumulative upkeep|Provoke)/.test(k)), rest = l.filter(k => !g.includes(k)); p = { ...p, AddKeyword: rest.join(' & ') || undefined }; if (!p.AddKeyword) delete p.AddKeyword; ab = { ...ab, sv: { ...ab.sv } }; g.forEach((k, i) => { ab.sv['kwt' + i] = 'KW$ ' + k; p.AddTrigger = (p.AddTrigger ? p.AddTrigger + ' & ' : '') + 'kwt' + i; }); }
  { const m = /^CARDNAME count as (.+)\.$/.exec(p.AddHiddenKeyword || ''); if (m) { im.countsAs = m[1]; return; } }
  if (p.EffectZone === 'Graveyard') { if ( p.GainControl || p.AddType || p.SetPower) uns('static zone Graveyard'); im.gyStatic = true; } if (p.EffectZone === 'Stack') im.stackStatic = true;
  if (p.MayPlay || p.MayLookAt) {
    const z = (p.AffectedZone || 'Battlefield').split(',').map(x => x.trim().toLowerCase()), v = FX.valid(p.Affected, ab), on0 = FX.presence(p, ab, false); if (p.MayLookAt && !p.MayPlay) { (im.rules ||= []).push({ mode: 'Look', zones: z, test: (G, s, c, cx) => v(G, c, cx) }); return; }
    if (p.MayPlayPlayer && !['You', 'Player'].includes(p.MayPlayPlayer) || z.includes('battlefield')) uns('may play variant');
    (im.rules ||= []).push({ mode: 'MayPlay', on: on0, zones: p.MayPlayDontGrantZonePermissions ? ['hand'] : z, all: p.MayPlayPlayer === 'Player', free: !!p.MayPlayWithoutManaCost, exileAfter: !!p.ExileAfter, flash: !!p.MayPlayWithFlash, test: (G, s, c, pid, cx) => (p.MayPlayPlayer === 'Player' || s.controller === pid) && v(G, c, cx) }); return;
  }
  if (p.EffectZone && !['Battlefield', 'All', 'Graveyard', 'Stack'].includes(p.EffectZone) || p.SharedKeywordsZone) uns('static zone ' + p.EffectZone);
  const on = FX.presence(p, ab, false);
  if (p.CharacteristicDefining) { if (im.cda || p.AddType || p.SetColor || !(p.SetPower || p.SetToughness)) uns('defining ability'); const a = FX.count(p.SetPower || String(+ab.def.p || 0), ab), b = FX.count(p.SetToughness || String(+ab.def.t || 0), ab); im.cda = (G, c) => { const cx = cxOf(G, c, c.zone === 'battlefield' ? c.controller : c.owner); return { p: a(cx), t: b(cx) }; }; return; }
  if (/^(You|Player|Opponent)$/.test(p.Affected || '') && p.AddKeyword) {
    const v = FX.valid(p.Affected, ab), m = /^UntapAdjust:(\w+):(\d)$/.exec(p.AddKeyword); if (m) { const w = FX.valid(m[1], ab); (im.rules ||= []).push({ mode: 'UntapMax', n: +m[2], hits: (G, s, q, c) => v(G, q, cxOf(G, s)) && w(G, c, cxOf(G, s)), test: () => false }); return; }
    if (!['Shroud', 'Hexproof'].includes(p.AddKeyword)) uns('player keyword ' + p.AddKeyword); (im.rules ||= []).push({ mode: 'CantTarget', on, test: (G, s, q, it, pid, cx) => isP(q) && v(G, q, cx) && (p.AddKeyword === 'Shroud' || pid !== q.id) }); return;
  }
  if (p.CanBlockAny || p.CanBlockAmount) { const v = p.Affected ? FX.valid(p.Affected, ab) : null, d = p.AffectedDefined ? FX.defined(p.AffectedDefined, ab) : null; (im.rules ||= []).push({ mode: 'BlockMore', on, n: p.CanBlockAny ? 99 : +p.CanBlockAmount, test: (G, s, c, cx) => (!v || v(G, c, cx)) && (!d || d(cx).includes(c)) }); return; }
  if (p.RaiseMaxHandSize || (p.SetMaxHandSize && /^\d+$/.test(p.SetMaxHandSize))) { const v = FX.valid(p.Affected || 'You', ab), n = +(p.SetMaxHandSize || p.RaiseMaxHandSize); if (!Number.isFinite(n)) uns('hand size'); (im.rules ||= []).push({ mode: 'MaxHand', on, set: p.SetMaxHandSize ? n : null, add: p.SetMaxHandSize ? 0 : n, test: (G, s, q, cx) => v(G, q, cx) }); return; }
  if (p.SetMaxHandSize || p.AdjustLandPlays) { if (p.Affected && !['You', 'Player'].includes(p.Affected)) uns('player static'); if (p.AdjustLandPlays) { if (p.AdjustLandPlays !== '1' || p.Affected !== 'You' || on) uns('land plays'); im.extraLand = true; } if (p.SetMaxHandSize) { if (p.SetMaxHandSize !== 'Unlimited' || p.Affected !== 'You') uns('hand size'); im.noMaxHand = true; } return; }
  if (p.AffectedZone && p.AffectedZone !== 'Battlefield') uns('affected zone ' + p.AffectedZone); if (/^(You|Player|Opponent)/.test(p.Affected || '')) uns('player static ' + p.Affected);
  const dd = p.AffectedDefined ? FX.defined(p.AffectedDefined, ab) : null, v = p.Affected ? FX.valid(p.Affected, ab) : null; if (!dd && !v) uns('static without affected');
  const hits = (G, s, c, cx) => c.zone === 'battlefield' && (!dd || dd(cx).includes(c)) && (!v || v(G, c, cx));
  if (p.GainControl) { if (p.GainControl !== 'You' || !/^(Enchanted|AttachedBy Self)$/.test(p.AffectedDefined || '')) uns('gain control static'); im.steals = true; }
  // affected creatures can be counted relative to themselves ("AffectedX")
  const num = (s) => { if (s === undefined) return null; const own = /Affected/.test(s); const f = FX.count(s, ab); return (cx, c) => f(own ? { ...cx, self: c } : cx); };
  const a = num(p.AddPower), b = num(p.AddToughness), kws = [...(p.AddKeyword ? p.AddKeyword.split(' & ') : []), ...(p.AddHiddenKeyword ? p.AddHiddenKeyword.split(' & ') : [])].map(k => FX.kw(k)), sub = {}, each = (k, f) => { for (const n of p[k] ? p[k].split(/ & |,/) : []) f(ab.sv[n.trim()] || uns('svar ' + n), ab, sub); };
  each('AddAbility', FX.addAbility); each('AddTrigger', FX.addTrigger); if (p.AddStaticAbility || p.AddReplacementEffect) uns('static gives statics'); if (sub.fxMana) for (const m of sub.fxMana) m.granted = true; FX.finish(sub);
  const layered = p.SetPower !== undefined || p.AddType || p.SetColor || p.AddColor || p.RemoveKeyword || p.RemoveAllAbilities || p.RemoveCreatureTypes || p.RemoveLandTypes || p.RemoveType;
  if (a || b || kws.length || sub.abilities || sub.triggers || sub.fxMana) (im._st ||= []).push((G, s, c) => {
    const cx = cxOf(G, s); if (!hits(G, s, c, cx) || (on && !on(cx))) return null; const r = {}; if (a) r.p = a(cx, c); if (b) r.t = b(cx, c); if (kws.length) r.kw = FX.kws(kws, s); if (sub.abilities) r.abilities = sub.abilities; if (sub.triggers) r.triggers = sub.triggers; if (sub.fxMana) r.fxMana = sub.fxMana; return r;
  });
  if (layered) {
    const sp = p.SetPower !== undefined ? num(p.SetPower) : null, st = p.SetToughness !== undefined ? num(p.SetToughness) : null, ty = p.AddType ? p.AddType.split(' & ').map(s => s.trim()) : [], cols = (p.SetColor || p.AddColor || '').split(',').map(s => s.trim()).filter(Boolean), noKw = p.RemoveKeyword ? p.RemoveKeyword.split(' & ').map(FX.kw) : null;
    for (const t of ty) if (!['ChosenType', 'ChosenType2'].includes(t) && !FXTYPES.includes(t) && !FX.subs.has(t) && !SUPERT.includes(t)) uns('type ' + t); for (const c of cols) if (!['ChosenColor', 'Colorless', 'All'].includes(c) && !FXCOL[c.toLowerCase()]) uns('color ' + c); 
    if (p.RemoveLandTypes || p.RemoveAllAbilities) im.layOver = true;
    (im._ly ||= []).push((G, s, c) => {
      const cx = cxOf(G, s); if (!hits(G, s, c, cx) || (on && !on(cx))) return null; const m = FX.mem(s), T = ty.map(t => t === 'ChosenType' ? m.type : t === 'ChosenType2' ? m.type2 : t).filter(Boolean), r = {}, land = T.filter(t => LANDT.includes(t));
      if (sp || st) r.base = { p: sp ? sp(cx, c) : undefined, t: st ? st(cx, c) : undefined }; if (cols.length) { r.colors = cols.includes('Colorless') ? [] : cols.includes('All') ? COLORS_FX.slice() : cols.map(x => x === 'ChosenColor' ? m.color : FXCOL[x.toLowerCase()]).filter(Boolean); r.addColors = !p.SetColor; }
      if (land.length && p.RemoveLandTypes) r.landType = land[0]; const at = T.filter(t => FXTYPES.includes(t)); if (at.length) { r.addTypes = at; if (p.RemoveCardTypes) r.onlyTypes = true; } const as = T.filter(t => !FXTYPES.includes(t) && !SUPERT.includes(t) && !(land.length && p.RemoveLandTypes && LANDT.includes(t))); if (as.length || p.RemoveCreatureTypes) { r.addSub = as; if (p.RemoveCreatureTypes) r.noSubs = true; }
      if (noKw) r.noKw = noKw; if (T.includes('Snow')) r.snow = true; if (p.RemoveType === 'Snow') r.noSnow = true; if (p.RemoveAllAbilities) r.blank = true; return r;
    });
  }
  if (kws.some(k => BADKW.includes(k)) || (p.AddPower || '').startsWith('-') || (p.AddToughness || '').startsWith('-')) im.fxNeg = true;
};
FX.merge = (rs) => { let out = null; for (const r of rs) { if (!r) continue; if (!out) { out = { p: r.p || 0, t: r.t || 0, kw: (r.kw || []).slice(), abilities: (r.abilities || []).slice(), triggers: (r.triggers || []).slice(), mana: r.mana, fxMana: (r.fxMana || []).slice() }; continue; } out.p += r.p || 0; out.t += r.t || 0; out.kw.push(...(r.kw || [])); out.abilities.push(...(r.abilities || [])); out.triggers.push(...(r.triggers || [])); out.mana = out.mana || r.mana; out.fxMana.push(...(r.fxMana || [])); } return out; };
FX.finish = (im) => { if (im._st) { const l = im._st; im.static = l.length === 1 ? l[0] : (G, s, c) => FX.merge(l.map(f => f(G, s, c))); delete im._st; } if (im._ly) { const l = im._ly; im.layer = (G, s, c) => l.map(f => f(G, s, c)).filter(Boolean); delete im._ly; } return im; };

// ---------------- replacement effects ----------------
const repOnly = (nm, keys, make) => def(nm, keys, make);
repOnly('ReplaceDamage', 'Amount DivideShield', (p, ab) => { const n = FX.count(p.Amount || '1', ab); if (p.DivideShield) uns('divided shield'); return { run: async (cx) => { const b = cx.box, k = Math.min(b.n, n(cx)); b.n -= k; b.prevented = (b.prevented || 0) + k; }, gv: () => 0 }; });
repOnly('ReplaceEffect', 'VarName VarValue VarType', (p, ab) => { if (p.VarName === 'DamageAmount' || p.VarName === 'Amount') { const n = FX.count(p.VarValue, ab); return { run: async (cx) => { cx.box.n = Math.max(0, n(cx)); }, gv: () => 0 }; } if (p.VarName === 'Affected' || p.VarName === 'Target') { const d = FX.defined(p.VarValue, ab); return { run: async (cx) => { const o = d(cx)[0]; if (o && (isP(o) || onBF(o))) cx.box.target = o; }, gv: () => 0 }; } return uns('replace ' + p.VarName); });
repOnly('ReplaceSplitDamage', 'DamageTarget VarName', (p, ab) => { const d = FX.defined(p.DamageTarget, ab), n = p.VarName ? FX.count(p.VarName, ab) : () => 1; return { run: async (cx) => { const o = d(cx)[0], b = cx.box; if (!o || !(isP(o) || onBF(o))) return; const k = Math.min(b.n, n(cx)); if (k <= 0) return; b.n -= k; (b.extra ||= []).push([o, k]); if (p.VarName && FX.mem(cx.self).sv && cx.shield) cx.shield(k); }, gv: () => 0 }; });
FX.addRepl = (raw, ab, im, isEffect) => {
  const p = typeof raw === 'string' ? FX.parse(raw) : raw, base = 'Event Description ActiveZones Secondary Layer ReplacementResult ReplaceWith AILogic IsPresent PresentCompare PresentZone CheckSVar SVarCompare Condition PresentDefined PlayerTurn ', cond = FX.presence(p, ab, false), rep = p.ReplaceWith ? FX.chain(ab.sv[p.ReplaceWith], ab) : null; if (rep && FX.hasTgt(rep)) uns('replacement targets');
  const zones = p.ActiveZones ? p.ActiveZones.split(',') : []; if (zones.some(z => !['Battlefield', 'Command', 'All', 'Stack', 'Hand'].includes(z.trim()))) uns('replacement zone ' + p.ActiveZones);
  if (FX.X.repl[p.Event] && FX.X.repl[p.Event](p, ab, im, { rep, cond, isEffect })) return;
  switch (p.Event) {
    case 'DamageDone': {
      only('damage replacement', p, setOf(base + 'ValidSource ValidTarget DamageAmount IsCombat Prevent PreventionEffect ExecuteMode CauseIsSource DamageTarget AlwaysReplace')); const vs = vOpt(p, 'ValidSource', ab), vt = vOpt(p, 'ValidTarget', ab), am = p.DamageAmount ? FX.compare(p.DamageAmount, ab) : null, prevents = p.Prevent === 'True' || p.PreventionEffect === 'True', shape = rep && ['ReplaceDamage', 'ReplaceEffect', 'ReplaceSplitDamage'].includes(rep.api);
      (im.repl ||= []).push({ ev: 'damage', prevents: prevents || (rep && rep.api === 'ReplaceDamage'), run: async (G, s, box, combat) => {
        const cx = cxOf(G, s, s.controller, { repSource: box.source, repTarget: box.target, repAmount: box.n, box, t: { source: box.source, target: box.target, amount: box.n } }); if ((p.IsCombat === 'True' && !combat) || (p.IsCombat === 'False' && combat)) return; if (!okV(vs, G, box.source, cx) || !okV(vt, G, box.target, cx) || (am && !am(box.n, cx)) || (cond && !cond(cx))) return;
        const n0 = box.n; if (shape) { await FX.run(rep, cx); if (box.n < n0 && !box.target0) G.log(`${(s.host || s).name} changes the damage from ${box.source.name}.`); return; }
        box.n = 0; await G.msg(`${(s.host || s).name}: ${n0} damage from ${box.source.name} is ${prevents || !rep ? 'prevented' : 'replaced'}.`); if (rep) await FX.run(rep, cx);
      } }); return;
    }
    case 'Untap': { only('untap replacement', p, setOf(base + 'ValidCard ValidStepTurnToController')); if (p.Layer !== 'CantHappen') uns('untap replacement'); const v = FX.valid(p.ValidCard || 'Card', ab); (im.rules ||= []).push({ mode: 'NoUntap', on: cond, test: (G, s, c, cx) => v(G, c, cx) }); return; }
    case 'Counter': { only('counter replacement', p, setOf(base + 'ValidSA ValidCard ValidCause')); if (p.Layer !== 'CantHappen' || p.ValidCause) uns('counter replacement'); if (/^Spell\.Self$|^Card\.Self$/.test(p.ValidSA || p.ValidCard || '')) { im.uncounterable = true; return; } const v = FX.valid(p.ValidSA || p.ValidCard, ab); (im.rules ||= []).push({ mode: 'NoCounter', on: cond, test: (G, s, item, cx) => v(G, item, cx) }); return; }
    case 'Moved': {
      only('zone replacement', p, setOf(base + 'ValidCard Origin Destination Prevent ExcludeDestination ValidLKI ValidCause Discard')); if (p.Prevent || p.ExcludeDestination || p.ValidCause || p.Discard) uns('zone replacement variant'); const vc = p.ValidCard || p.ValidLKI || 'Card', v = FX.valid(vc, ab), self = /^(Card|Creature|Permanent)\.Self/.test(vc);
      if (p.Destination === 'Battlefield') { if (!rep) uns('enters replacement'); (im.repl ||= []).push({ ev: 'etb', self, run: async (G, s, c) => { const cx = cxOf(G, s, self ? c.controller : s.controller, { replaced: c }); if (self && s !== c) return; if (!v(G, c, cx) || (cond && !cond(cx))) return; await FX.run(rep, cx); } }); return; }
      if (!rep || rep.api !== 'ChangeZone' || rep.sub && rep.sub.api !== 'Cleanup' || !/^(ReplacedCard|Self)?$/.test(rep.p.Defined || '')) uns('zone replacement effect'); const o = (p.Origin || 'Any').toLowerCase(), d = (p.Destination || 'Any').toLowerCase(), to = rep.p.Destination.toLowerCase(), bottom = rep.p.LibraryPosition === '-1', shuf = rep.p.Shuffle === 'True'; if (!['exile', 'library', 'hand', 'graveyard'].includes(to)) uns('zone replacement to ' + to);
      (im.repl ||= []).push({ ev: 'moved', self, test: (G, s, c, from, dest) => { if (self && s !== c) return null; if ((o !== 'any' && o !== from) || (d !== 'any' && d !== dest)) return null; const cx = cxOf(G, s, s.controller, { replaced: c }); return v(G, c, cx) && (!cond || cond(cx)) ? { to, bottom, shuf } : null; } }); return;
    }
    case 'GainLife': { only('life replacement', p, setOf(base + 'ValidPlayer ValidSource Prevent')); const v = FX.valid(p.ValidPlayer || 'Player', ab), none = p.Layer === 'CantHappen' || p.Prevent === 'True'; if (!none && !(rep && rep.api === 'ReplaceEffect')) uns('life replacement'); (im.repl ||= []).push({ ev: 'life', run: async (G, s, q, box) => { const cx = cxOf(G, s, s.controller, { repAmount: box.n, box }); if (!v(G, q, cx) || (cond && !cond(cx))) return; if (none) box.n = 0; else await FX.run(rep, cx); } }); return; }
    case 'Draw': { only('draw replacement', p, setOf(base + 'ValidPlayer Prevent Optional OptionalDecider')); const v = FX.valid(p.ValidPlayer || 'Player', ab), none = p.Layer === 'CantHappen' || p.Prevent === 'True'; if (!none && !rep) uns('draw replacement'); (im.repl ||= []).push({ ev: 'draw', run: async (G, s, q) => { if (s.fxDrawing) return false; const cx = cxOf(G, s, s.controller, { repPlayer: q }); if (!v(G, q, cx) || (cond && !cond(cx))) return false; if (none) return true; if (p.Optional && !await G.ask(s.controller, { type: 'yesno', prompt: `${s.name}: use it instead of drawing?`, kind: 'fxopt', card: s, worth: FX.mem(s).rem.length ? 1 : -1 })) return false; s.fxDrawing = true; try { await FX.run(rep, cx); } finally { s.fxDrawing = false; } return true; } }); return; }
    case 'BeginPhase': { only('step replacement', p, setOf(base + 'ValidPlayer Phase Skip')); if (!(p.Skip === 'True' || p.Layer === 'CantHappen' || !rep) || !['Draw', 'Upkeep', 'Untap'].includes(p.Phase)) uns('step replacement'); const v = FX.valid(p.ValidPlayer || 'You', ab); (im.rules ||= []).push({ mode: 'Skip' + p.Phase, on: cond, test: (G, s, q, cx) => v(G, q, cx) }); return; }
  }
  return uns('replacement ' + p.Event);
};
FX.repls = (G, ev, also) => { const out = [], seen = new Set(); const src = G.srcs().repl; for (const s of also && also.im.repl && !src.includes(also) ? [also, ...src] : src) { if (seen.has(s)) continue; seen.add(s); for (const r of s.im.repl) if (r.ev === ev && !(s.zone === 'battlefield' && G.blanked(s))) out.push([s, r]); } if (G.modRules) for (const s of G.battlefield) for (const m of s.mods) if (m.repl) for (const r of m.repl) if (r.ev === ev) out.push([s, r]); return out; };

// ---------------- keyword lines ----------------
const cumText = (c) => FX.costText(c);
FX.addKeyword = (line, ab, im) => {
  const parts = line.split(':'), k = parts[0], rest = parts.slice(1); let m;
  if (FXKW[line] || /^Protection from |^Landwalk:|^Protection:/.test(line)) { const e = FX.kw(line); if (typeof e === 'function') { const f = im.kwIf; im.kwIf = (G, c) => (f ? f(G, c) || [] : []).concat(FX.kws([e], c)); } else (im.kw ||= []).push(...[].concat(e)); return; }
  if (FX.X.line[k] && FX.X.line[k](rest, ab, im, line)) return;
  const cost = (s) => FX.cost(s, ab), plain = (c) => !c.parts.length && !c.x && !c.dyn;
  if (/^Spend only colored mana on X/.test(line)) { im.xDistinct = true; return; }
  switch (k) {
    case 'Enchant': { const v = FX.valid(rest[0], ab), kinds = [...v.kinds], cr = kinds.length === 1 && kinds[0] === 'creature'; im.auraTarget = { prompt: `Enchant which ${(rest[1] || rest[0].split('.')[0]).toLowerCase()}?`, kind: cr ? 'creature' : kinds[0] === 'player' ? uns('enchant player') : 'fxany', zones: ['battlefield'], filter: (G, o, pid, chosen, ctx) => v(G, o, { G, self: (ctx && (ctx.card || ctx.self)) || {}, pid, x: 0 }) }; im.enchantFx = (G, o, c) => v(G, o, cxOf(G, c)); im.enchantPerm = !cr; return; }
    case 'Flash': im.flash = true; return;
    case 'Split second': im.splitSecond = true; return;
    case 'Storm': im.storm = true; return;
    case 'Cycling': { const c = cost(rest[0]); if (plain(c)) im.cycling = c.mana; else { im.cycling = c.mana; im.cyclingFx = c; } return; }
    case 'TypeCycling': { const c = cost(rest[1]); if (!plain(c)) uns('typecycling cost'); im.cycling = c.mana; im.typeCycle = rest[0]; if (rest[0].includes(' ') || (!FX.subs.has(rest[0]))) uns('typecycling ' + rest[0]); return; }
    case 'Morph': { const c = cost(rest[0]); if (plain(c)) im.morph = c.mana; else { if (c.x && !c.manaX) uns('morph cost'); im.morph = c.mana; im.morphFx = c; } return; }
    case 'Echo': { const c = cost(rest[0]); if (!plain(c)) uns('echo cost'); im.echo = c.mana; return; }
    case 'Madness': { const c = cost(rest[0]); if (!plain(c)) uns('madness cost'); im.madness = c.mana; return; }
    case 'Suspend': { const c = cost(rest[1]); if (!plain(c) || !/^\d+$/.test(rest[0])) uns('suspend cost'); im.suspend = { n: +rest[0], cost: c.mana }; return; }
    case 'Vanishing': im.vanishing = +(rest[0] || 0); return;
    case 'Flashback': { const c = cost(rest[0] || uns('flashback without a cost')); im.flashback = c.mana; if (!plain(c)) im.flashbackFx = c; return; }
    case 'Buyback': { const c = cost(rest[0]); if (c.x) uns('buyback X'); im.buyback = c.mana; if (!plain(c)) im.buybackFx = c; return; }
    case 'Kicker': { const l = rest.map(cost); if (l.some(c => c.parts.some(q => q.isX))) uns('kicker X'); im.kickers = l; if (l.length === 1) im.kicker = l[0].mana; return; }
    case 'MayFlashCost': { const c = cost(rest[0]); if (!plain(c)) uns('flash cost'); im.flashFor = c.mana; return; }
    case 'Fading': case 'Cumulative upkeep': {
      if (k === 'Fading') { im.fading = true; (im.repl ||= []).push({ ev: 'etb', self: true, run: async (G, s, c) => { if (s === c) G.addCtr(c, 'fade', +rest[0]); } }); (im.triggers ||= []).push((G, s, ev, ctl) => ev.type === 'step' && ev.step === 'upkeep' && ev.active === s.controller && s.zone === 'battlefield' ? { text: 'Fading: remove a fade counter.', resolve: async (G2) => { if (s.zone !== 'battlefield') return; if ((s.ctr.fade || 0) > 0) { G2.removeCtr(s, 'fade', 1); await G2.msg(`${s.name}: ${s.ctr.fade} fade counter${s.ctr.fade === 1 ? '' : 's'} left.`); } else { await G2.sacrifice(s); await G2.msg(`${s.name} fades away (sacrificed).`); } } } : null); return; }
      const c = cost(rest[0]); if (c.x || c.tap || c.dyn || c.parts.some(q => !['PayLife', 'Sac', 'AddCounter', 'DamageYou', 'Draw', 'AddMana', 'FlipCoin', 'GainControl', 'Discard', 'Mill', 'ExileFromTop', 'GainLife', 'PutCardToLibFromSameGrave'].includes(q.k))) uns('cumulative upkeep ' + rest[0]); im.cumUpkeep = c;
      (im.triggers ||= []).push((G, s, ev) => ev.type === 'step' && ev.step === 'upkeep' && ev.active === s.controller && s.zone === 'battlefield' ? { text: `Cumulative upkeep ${cumText(c)}.`, resolve: async (G2) => {
        if (s.zone !== 'battlefield') return; const pid = s.controller; G2.addCtr(s, 'age', 1); const n = G2.ctrOf(s, 'age'), mana = {}; for (const q in c.mana) mana[q] = q === 'hy' ? [].concat(...Array(n).fill(c.mana.hy)) : c.mana[q] * n; const big = { ...c, mana, parts: [].concat(...Array(n).fill(c.parts)) }, cx = cxOf(G2, s, pid, { paid: FX.paid() });
        const can = FX.canPay({ ...c, mana, parts: [] }, cx, pid, { why: 'cum' }) && c.parts.every(q => q.list ? q.list(cx, pid).length >= q.n(cx) * n : q.k === 'PayLife' ? G2.P(pid).life >= q.n(cx) * n : q.can(cx, pid)), price = FX.price(big, cx, pid);
        if (can && await G2.ask(pid, { type: 'yesno', prompt: `Cumulative upkeep for ${s.name}: ${cumText(c)}, ${n} time${n > 1 ? 's' : ''}? (otherwise sacrifice it)`, kind: 'fxunless', card: s, worth: FXV(G2, s) + 0.5, price: price * 0.8 })) { await FX.pay(big, cx, pid, { why: 'cum' }); await G2.msg(`${G2.P(pid).name} pays the upkeep of ${s.name}.`); G2.emit({ type: 'cumpaid', card: s, paid: true }); } else { await G2.sacrifice(s); await G2.msg(`${s.name} is sacrificed (cumulative upkeep).`); G2.emit({ type: 'cumpaid', card: s, paid: false }); }
      } } : null); return;
    }
    case 'etbCounter': { const key = FX.ctrKey(rest[0]), n = FX.count(rest[1], ab), cp = rest[2] && rest[2] !== 'no Condition' && rest[2] !== 'no condition' ? FX.parse(rest[2]) : null; if (cp) only('enters with counters', cp, setOf('CheckSVar SVarCompare IsPresent PresentCompare ValidCard Condition')); const cond = cp ? FX.presence(cp, ab, false) : null, v = cp && cp.ValidCard ? FX.valid(cp.ValidCard, ab) : null; (im.repl ||= []).push({ ev: 'etb', self: true, run: async (G, s, c) => { if (s !== c) return; const cx = cxOf(G, c); if ((cond && !cond(cx)) || (v && !v(G, c, cx))) return; const q = n(cx); if (q > 0) { if (key === 'p1') c.counters += q * G.counterMult(c); else G.addCtr(c, key, q); } } }); return; }
    case 'ETBReplacement': { const root = FX.chain(ab.sv[rest[1]], ab), opt = rest[2] === 'Optional', v = rest[4] ? FX.valid(rest[4], ab) : null; if (FX.hasTgt(root)) uns('enters replacement targets'); if (rest[2] && !['Optional', 'Mandatory', ''].includes(rest[2]) || (rest[3] && rest[3] !== 'Battlefield')) uns('enters replacement ' + rest.slice(2).join(':')); (im.repl ||= []).push({ ev: 'etb', self: true, run: async (G, s, c) => { if (s !== c) return; const cx = cxOf(G, c, c.controller, { replaced: c }); if (v && !v(G, c, cx)) return; if (opt && !await G.ask(c.controller, { type: 'yesno', prompt: `${c.name}: ${FX.clean(root.p.SpellDescription || 'use its effect as it enters', c)}`, kind: 'fxopt', card: c, worth: FX.evalChain(root, cx) })) return; await FX.run(root, cx); } }); return; }
    case 'You may choose not to untap CARDNAME during your untap step.': im.mayStay = true; return;
    case 'Provoke': FX.addTrigger('Mode$ Attacks | ValidCard$ Card.Self | OptionalDecider$ You | Execute$ FxProvoke | TriggerDescription$ Provoke: untap target creature defending player controls; it blocks if able.', { ...ab, sv: { ...ab.sv, FxProvoke: 'DB$ Untap | ValidTgts$ Creature.DefenderCtrl | TgtPrompt$ Provoke which creature? | SubAbility$ FxProvoke2', FxProvoke2: 'DB$ MustBlock | Defined$ Targeted' } }, im); return;
    case 'Amplify': { const n = +rest[0]; (im.repl ||= []).push({ ev: 'etb', self: true, run: async (G, s, c) => { if (s !== c) return; const l = G.P(c.controller).hand.filter(x => x !== c && G.isType(x, 'Creature') && FX.shareType(G, x, c)); if (!l.length) return; c.counters += l.length * n; await G.msg(`Amplify: ${G.P(c.controller).name} reveals ${names(l)}. ${c.name} gets ${l.length * n} +1/+1 counter${l.length * n > 1 ? 's' : ''}.`); } }); return; }
    case 'Rampage': { const n = +rest[0]; (im.triggers ||= []).push((G, s, ev) => ev.type === 'blocked' && ev.card === s && ev.blockers.length > 1 ? { text: `Rampage ${n}`, resolve: async (G2) => { const q = n * (ev.blockers.length - 1); G2.pump(s, q, q); await G2.msg(`${s.name} gets +${q}/+${q}.`); } } : null); return; }
    case 'Recover': { const c = cost(rest[0]); im.gyTriggers = true; (im.triggers ||= []).push((G, s, ev) => ev.type === 'dies' && ev.card !== s && ev.card.owner === s.owner && s.zone === 'graveyard' ? { controller: s.owner, text: `Recover ${FX.costText(c)}.`, resolve: async (G2) => { if (s.zone !== 'graveyard') return; const cx = cxOf(G2, s, s.owner, { paid: FX.paid() }); if (FX.canPay(c, cx, s.owner) && await G2.ask(s.owner, { type: 'yesno', prompt: `Recover ${s.name}: ${FX.costText(c)}? (otherwise exile it)`, kind: 'fxunless', card: s, worth: 2.6, price: FX.price(c, cx, s.owner) }) && await FX.pay(c, cx, s.owner)) { await G2.move(s, 'hand'); await G2.msg(`${s.name} returns to hand (recover).`); } else { await G2.move(s, 'exile'); await G2.msg(`${s.name} is exiled (recover).`); } } } : null); return; }
    case 'Ripple': { const n = +rest[0]; im.ripple = n; return; }
    case 'Convoke': im.convoke = true; return;
    case 'Delve': im.delve = true; return;
    case "CARDNAME can't attack or block alone.": im.notAlone = true; return;
    case "CARDNAME can't attack unless at least two other creatures attack.": im.needOthers = 2; return;
    case "CARDNAME can't block unless at least two other creatures block.": im.needBlockers = 2; return;
  }
  return uns('keyword ' + line.slice(0, 60));
};

// ---------------- a whole card ----------------
FX.half = (def, sp) => {
  if (FX.X.script[def.name]) def = FX.X.script[def.name](def);
  const sv = {}, im = {}, ab = { sv, def }, A = [], T = [], S = [], R = [];
  for (const l of def.fs || []) { const i = l.indexOf(':'), k = l.slice(0, i), v = l.slice(i + 1); if (k === 'SVar') { const j = v.indexOf(':'); sv[v.slice(0, j)] = v.slice(j + 1); } else (k === 'A' ? A : k === 'T' ? T : k === 'S' ? S : R).push(v); }
  for (const k of def.fk || []) FX.addKeyword(k, ab, im);
  for (const l of S) FX.addStatic(l, ab, im); for (const l of R) FX.addRepl(l, ab, im);
  for (const l of T) FX.addTrigger(l, ab, im);
  for (const l of A) {
    const p = FX.parse(l); if (p.AB) { FX.addAbility(p, ab, im); continue; } if (!p.SP) uns('ability kind ' + l.slice(0, 20));
    if (/^Permanent/.test(p.SP)) { only('permanent spell', p, setOf('SP Cost SpellDescription AILogic')); const c = FX.cost(p.Cost, ab); if (c.x) uns('permanent X cost'); (im.fxAdd ||= []).push(c); continue; }
    if (im.root || im.modes) uns('two spell abilities');
    if (p.SP === 'Charm') { if ((p.CharmNum && p.CharmNum !== '1') || p.Chooser || p.Random || p.MinCharmNum) uns('charm variant'); im.modes = p.Choices.split(',').map(m => { const q = FX.parse(ab.sv[m.trim()] || uns('svar ' + m)), root = FX.chain(q, ab); return { label: shortText(q.SpellDescription || q.DB, def), root }; }); if (p.Cost && FX.cost(p.Cost, ab).parts.length) (im.fxAdd ||= []).push(FX.cost(p.Cost, ab)); continue; }
    im.root = FX.chain(p, ab); if (p.XPer) im.xPer = FX.cost(p.XPer, ab).mana; if (p.XMax) { const f = FX.count(p.XMax, ab); im.capX = (G, pid, card) => f(cxOf(G, card, pid)); } if (p.Cost) { const c = FX.cost(p.Cost, ab); if (c.parts.length || c.dyn) (im.fxAdd ||= []).push(c); } const on = FX.presence(p, ab, false); if (on) im.castIf = (G, pid, card) => on(cxOf(G, card, pid)); if (p.ActivationPhases) { const ph = phaseTest(p.ActivationPhases), f = im.castIf; im.onlyWhen = true; im.castIf = (G, pid, card) => ph(G) && (!f || f(G, pid, card)); } if (p.ActivationLimit || p.Activator) uns('spell limit');
  }
  FX.finish(im);
  const X = def.cost && def.cost.X; if (X && X > 1) im.xMult = X; const add = im.fxAdd || []; for (const c of add) for (const q of c.parts) if (q.isX && !X) im.chooseX = (G, pid, card) => q.max(cxOf(G, card, pid, { paid: FX.paid() }), pid);
  const spellCx = (G, item, card) => cxOf(G, card, item.controller, { x: item.x || 0, item, paid: (item.data && item.data.paid) || FX.paid(), bound: FX.bind(G, item) });
  const wire = (o, root) => { o.resolve = async (G, item, card) => { FX.fresh(card); await FX.run(root, spellCx(G, item, card)); }; FX.each(root, n => { n.sorc = def.types.includes('Sorcery'); }); };
  if (im.root) { wire(im, im.root); im.slotsFor = (G, v) => FX.slots(im.root, { G, self: v._card || { flags: {}, name: def.name, im }, pid: v._pid === undefined ? G.active : v._pid, x: v.x || 0, item: { kind: 'spell', v, kicked: v.kicked } }, v); }
  if (im.modes) for (const m of im.modes) { wire(m, m.root); Object.defineProperty(m, 'targets', { enumerable: true, get: () => FX.slots(m.root, { self: { flags: {}, name: def.name, im }, x: 0 }, null) }); }
  im.ai = { kind: 'fx', fxBad: sv.AttachAILogic ? !/^(Pump|SpecificCard|Animate|InstantReequip|Curiosity)/.test(sv.AttachAILogic) : !!im.fxNeg || R.some(r => /Event\$ ?Untap.*EnchantedBy/.test(r)) };
  return im;
};
FX.compile = (def) => { const im = FX.compile0(def); if (FX.X.post[def.name]) FX.X.post[def.name](im, def); return im; };
FX.compile0 = (def) => {
  if (!def.split) return FX.half(def);
  const hs = def.split.map(h => [h, FX.half(h)]); for (const [h, im] of hs) if (!im.root || im.modes || im.fxAdd) uns('split card half ' + h.name);
  return { modes: hs.map(([h, im]) => ({ label: `${h.name} ${costTextFX(h.cost)}`, cost: h.cost, sorcery: h.types.includes('Sorcery'), root: im.root, resolve: im.resolve, targets: [], slotsFor: im.slotsFor })), ai: { kind: 'fx' }, splitFx: true };
};
// compile every card that carries a script and has no hand-written implementation
FX.init = (IMPL, data) => {
  FX.data = data; FX.subs = new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Aura', 'Equipment', 'Wall', 'Human', 'Coward', 'Nightmare', 'Citizen']); for (const c of Object.values(data.cards)) for (const s of c.sub || []) FX.subs.add(s); for (const c of Object.values(data.tokens || {})) for (const s of c.sub || []) FX.subs.add(s);
  FX.report = {}; let ok = 0;
  for (const [name, def] of Object.entries(data.cards)) {
    if (IMPL[name] || !(def.fs || def.split || (def.fk && data.sets && FX.isNew(def)))) continue;
    try { const im = FX.compile(def); im.fxCard = true; IMPL[name] = im; ok++; } catch (e) { if (!(e instanceof Unsup)) e.message = 'BUG ' + e.message; FX.report[name] = e.message; IMPL[name] = { _auto: true, _unsup: e.message }; }
  }
  return ok;
};
FX.NEWSETS = new Set(['ice', 'all', 'csp', 'tmp', 'sth', 'exo', 'mmq', 'nem', 'pcy', 'inv', 'pls', 'apc', 'ody', 'tor', 'jud', 'ons', 'lgn', 'scg', 'fut']);
FX.isNew = (d) => FX.NEWSETS.has(d.set);

// ---------------- hooks the engine calls ----------------
// zone changes, state checks and timing; see the FX.* calls in engine.js
FX.onEnter = async (G, c) => { if (c.faceDown) return; for (const [s, r] of FX.repls(G, 'etb', c)) await r.run(G, s, c); };
FX.damage = async (G, source, target, n, opts) => {
  const box = { source, target, n };
  for (const [s, r] of FX.repls(G, 'damage')) { if (box.n <= 0) break; if (opts.unpreventable && r.prevents) continue; const t0 = box.target; await r.run(G, s, box, !!opts.combat); if (box.target !== t0) await G.msg(`The damage from ${source.name} is dealt to ${box.target.name} instead.`); }
  for (const [o, k] of box.extra || []) await G.damage(source, o, k, { ...opts, fxSplit: true });
  return box;
};
FX.sba = async (G) => {
  let again = false;
  for (const c of G.battlefield) if (c.mods.some(m => m.until && !m.until(G))) { c.mods = c.mods.filter(m => !m.until || m.until(G)); again = true; }
  if (G.emblems.some(e => e.ok && !e.ok(G))) { G.emblems = G.emblems.filter(e => !e.ok || e.ok(G)); again = true; }
  for (const a of G.battlefield) if (a.im.steals && a.attachedTo && a.attachedTo.zone === 'battlefield' && a.attachedTo.controller !== a.controller && !G.blanked(a)) { const h = a.attachedTo, v = a.ver; await FX.takeControl(G, h, a.controller, () => a.zone === 'battlefield' && a.ver === v && a.attachedTo === h); await G.msg(`${G.P(a.controller).name} takes control of ${h.name}.`); again = true; }
  if (G.ctlFx && G.ctlFx.length) for (const e of G.ctlFx.slice()) { const gone = e.c.zone !== 'battlefield' || e.c.ver !== e.ver; if (gone || !e.ok()) { G.ctlFx.splice(G.ctlFx.indexOf(e), 1); if (!gone && e.c.controller === e.pid) { await G.gainControl(e.c, e.prev); await G.msg(`${G.P(e.prev).name} regains control of ${e.c.name}.`); } again = true; } }
  for (const s of G.battlefield) if (s.im.always && !G.blanked(s)) s.im.always.forEach((a, i) => { const k = 'fxalw' + i, cx = cxOf(G, s); if (!a.cond(cx)) return; if (s.flags[k] && (G.stack.some(x => x.fxState === k && x.source === s) || G.pending.some(x => x.fxState === k && x.source === s))) return; s.flags[k] = true; const it = FX.trigItem(G, s, s.controller, a.root, { again: a.re }, a.text); it.fxState = k; G.pending.push(it); });
  return again;
};
FX.onStep = (G, step) => { const l = G.fxDelayed || []; if (!l.length) return; const due = l.filter(d => d.step === step && d.ok(G)); G.fxDelayed = l.filter(d => !due.includes(d) && !(d.turn && d.turn < G.turn)); for (const d of due) G.pending.push(d.make()); };
// "can't attack or block unless its controller pays"
FX.combatTax = async (G, pid, list, mode) => {
  const out = [];
  for (const c of list) {
    let ok = true;
    for (const [s, r] of FX.rules(G, mode)) {
      const cx = cxOf(G, s, s.controller); if (r.on && !r.on(cx) || !r.test(G, s, c, cx)) continue;
      const pc = { ...cx, self: s, pid, paid: FX.paid() }; if (!FX.canPay(r.cost, pc, pid) || !await G.ask(pid, { type: 'yesno', prompt: `${s.name}: ${FX.costText(r.cost)} so ${c.name} can ${/Attack/.test(mode) ? 'attack' : 'block'}?`, kind: 'fxunless', card: c, worth: Math.max(1, G.power(c) * 0.7), price: FX.price(r.cost, pc, pid) }) || !await FX.pay(r.cost, pc, pid)) { ok = false; break; }
    }
    if (ok) out.push(c);
  }
  return out;
};
// forced, forbidden and taxed blocks, after the defending player has chosen
FX.fixBlocks = async (G, dp, bc, used) => {
  const at = G.combat.attackers, blocking = () => [...new Set(at.flatMap(e => e.blockers))], drop = (b) => { for (const e of at) e.blockers = e.blockers.filter(x => x !== b); used.delete(b); }, put = (b, e) => { drop(b); used.set(b, 1); e.blockers.push(b); };
  for (const b of bc) if (b.flags.turn_mustBlock) { const e = at.find(x => x.c === b.flags.turn_mustBlock); if (e && !e.blockers.includes(b) && G.canBlockThis(b, e.c)) put(b, e); }
  for (const e of at) if (G.hasKW(e.c, 'lure')) for (const b of bc) { const cur = at.find(x => x.blockers.includes(b)); if (cur === e || (cur && G.hasKW(cur.c, 'lure')) || !G.canBlockThis(b, e.c)) continue; put(b, e); }
  for (const b of bc) if (!blocking().includes(b) && G.hit('MustBlock', b)) { const e = at.find(x => G.canBlockThis(b, x.c)); if (e) put(b, e); }
  const ok = await FX.combatTax(G, dp, blocking(), 'CantBlockUnless'); for (const b of blocking()) if (!ok.includes(b)) drop(b);
  for (const [s, r] of FX.rules(G, 'MinMaxBlocker')) { const cx = cxOf(G, s); if (r.on && !r.on(cx)) continue; for (const e of at) if (e.blockers.length && r.test(G, s, e.c, cx)) { if (r.min && e.blockers.length < r.min(cx)) for (const b of e.blockers.slice()) drop(b); if (r.max) while (e.blockers.length > r.max(cx)) drop(e.blockers[e.blockers.length - 1]); } }
  { const l = blocking(); for (const b of l) if ((b.im.notAlone && l.length === 1) || (b.im.needBlockers && l.length <= b.im.needBlockers)) drop(b); }
};
FX.cleanup = (G) => { G.emblems = G.emblems.filter(e => !e.eot); };
