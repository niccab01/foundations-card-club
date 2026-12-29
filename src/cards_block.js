// ===================== Island 1 cards written by hand =====================
// Nearly all Ice Age ... Scourge cards come from the translator (forge*.js); these few need their own code.
'use strict';
function addBLOCK(IMPL) {
  for (const [t, c] of [['Plains', 'W'], ['Island', 'U'], ['Swamp', 'B'], ['Mountain', 'R'], ['Forest', 'G']]) IMPL['Snow-Covered ' + t] = { mana: c };
  const any = (prompt, hostile, extra = {}) => ({ prompt, kind: 'any', hostile, ...extra });
  Object.assign(IMPL, {
    'Soul Burn': { xHy: 'BR', targets: [any('Soul Burn: any target', true)], ai: { kind: 'xdamage' },
      resolve: async (G, item, card) => {
        const t = G.tv(item, 0); if (!t) return; const cap = t.life !== undefined ? Math.max(0, t.life) : G.toughness(t), n = await G.damage(card, t, item.x || 0), k = Math.min(item.xBlack || 0, n, cap);
        await G.msg(`Soul Burn deals ${n} to ${t.name}.`); if (k > 0) { await G.gainLife(item.controller, k); await G.msg(`${G.P(item.controller).name} gains ${k} life.`); } } },
    "Ertai's Meddling": { castIf: () => true, targets: [{ prompt: 'Which spell?', kind: 'spell', hostile: true, filter: (G, s) => !s.copy }], ai: { kind: 'counterspell', filter: () => true }, minX: 1,
      resolve: async (G, item) => {
        const s = G.tv(item, 0); if (!s) return; const i = G.stack.indexOf(s); if (i < 0) return; const c = s.card, pid = s.controller; G.stack.splice(i, 1); c.zone = null; G.rawMove(c, 'exile'); c.ctr = { delay: Math.max(1, item.x || 0) }; const ver = c.ver;
        await G.msg(`${s.name} is exiled with ${c.ctr.delay} delay counter${c.ctr.delay > 1 ? 's' : ''}.`); let done = false;
        G.watchers.push({ source: c, controller: pid, fn: (G2, ev) => ev.type === 'step' && ev.step === 'upkeep' && ev.active === pid && !done && c.zone === 'exile' && c.ver === ver ? { text: 'Remove a delay counter.', resolve: async (G3) => {
          if (done || c.zone !== 'exile' || c.ver !== ver) return; c.ctr.delay--; await G3.msg(`${c.name}: ${c.ctr.delay} delay counter${c.ctr.delay === 1 ? '' : 's'} left.`); if (c.ctr.delay > 0) return;
          done = true; G3.removeFromZone(c); c.zone = 'stack'; c.ctr = {}; c.ver++; s.id = G3.nextId++; G3.stack.push(s); await G3.msg(`${c.name} goes back onto the stack.`); } } : null });
      } },
    'Liquid Fire': { chooseX: () => 5, chooseXPrompt: 'Damage to the creature (the rest goes to its controller)', targets: [{ prompt: 'Liquid Fire: which creature?', kind: 'creature', hostile: true, dmg: 5 }], ai: { kind: 'damage', amount: 5 },
      resolve: async (G, item, card) => { const t = G.tv(item, 0); if (!t) return; const x = item.x || 0, p = G.P(t.controller); const a = await G.damage(card, t, x), b = await G.damage(card, p, 5 - x); await G.msg(`Liquid Fire deals ${a} to ${t.name} and ${b} to ${p.name}.`); } },
    "Captain's Maneuver": { targets: [any('Next X damage that would be dealt to...', false), any('...is dealt to this instead', true, { distinct: true })], ai: { kind: 'none' },
      resolve: async (G, item) => { const a = G.tv(item, 0), b = G.tv(item, 1); if (!a || !b) return; a.redirect = (a.redirect || []).concat(Array(item.x || 0).fill(b)); await G.msg(`The next ${item.x} damage to ${a.name} is dealt to ${b.name} instead.`); } },
  });
}
if (typeof module !== 'undefined') module.exports = { addBLOCK };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined') addBLOCK(IMPL);
