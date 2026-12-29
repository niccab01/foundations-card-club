// ===================== Automatic keywords from Forge "K:" lines =====================
// Every card entry may carry `fk` (Forge keyword lines). This fills in the simple keywords so
// hand-written implementations only need the real rules text. Entries created here are marked
// `_auto` so the booster code can tell implemented cards apart.
'use strict';
function forgeCost(s) {
  const cost = { g: 0 };
  for (const tok of String(s).trim().split(/\s+/)) {
    if (!tok) continue;
    if (/^\d+$/.test(tok)) cost.g += +tok;
    else if (tok === 'X') cost.X = (cost.X || 0) + 1;
    else if ('WUBRGC'.includes(tok)) cost[tok] = (cost[tok] || 0) + 1;
  }
  return cost;
}
const AUTO_KW = { 'Flying': 'flying', 'Trample': 'trample', 'Haste': 'haste', 'First Strike': 'first strike', 'Double Strike': 'double strike', 'Defender': 'defender',
  'Vigilance': 'vigilance', 'Reach': 'reach', 'Shroud': 'shroud', 'Fear': 'fear', 'Shadow': 'shadow', 'Menace': 'menace', 'Flanking': 'flanking', 'Banding': 'banding', 'Deathtouch': 'deathtouch',
  'Lifelink': 'lifelink', 'Hexproof': 'hexproof', 'Indestructible': 'indestructible' };
const PRO = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
function autoImpl(IMPL, data) {
  for (const [name, def] of Object.entries(data.cards)) {
    if (!def.fk && !def.mana && !def.etbTapped) continue;
    let im = IMPL[name]; if (im && im.fxCard) continue;
    if (!im) { im = IMPL[name] = { _auto: true }; }
    if (def.mana && im.mana === undefined && !im.manaFor) im.mana = def.mana;
    if (def.etbTapped && im.entersTapped === undefined) im.entersTapped = true;
    if (!def.fk) continue;
    const kw = im.kw ? im.kw.slice() : [];
    const addKw = (k) => { if (!kw.includes(k)) kw.push(k); };
    for (const line of def.fk) {
      const [k, ...rest] = line.split(':');
      if (AUTO_KW[k]) addKw(AUTO_KW[k]);
      else if (/^Protection from (white|blue|black|red|green)$/.test(k)) addKw('pro:' + PRO[k.slice(16)]);
      else if (k === 'Protection from artifacts') addKw('pro:artifact');
      else if (k === 'Landwalk') addKw(rest[0].toLowerCase() + 'walk');
      else if (k === 'Flash') im.flash = true;
      else if (k === 'Split second') im.splitSecond = true;
      else if (k === 'Cycling' && !im.cycling) im.cycling = forgeCost(rest[0]);
      else if (k === 'Echo' && !im.echo) im.echo = forgeCost(rest[0]);
      else if (k === 'Vanishing' && im.vanishing === undefined) im.vanishing = +(rest[0] || 0);
      else if (k === 'Madness' && !im.madness) im.madness = forgeCost(rest[0]);
      else if (k === 'Morph' && !im.morph) im.morph = forgeCost(rest[0]);
      else if (k === 'Suspend' && !im.suspend) im.suspend = { n: +rest[0], cost: forgeCost(rest[1]) };
      else if (k === 'Flashback' && !im.flashback && !im.flashbackSac) im.flashback = forgeCost(rest[0]);
      else if (k === 'Buyback' && !im.buyback) im.buyback = forgeCost(rest[0]);
      else if (k === 'Kicker' && !im.kicker) im.kicker = forgeCost(rest[0]);
    }
    if (kw.length) im.kw = kw;
  }
}
// a card counts as playable when it has a hand-written implementation, or has no rules text
// beyond keywords (data flag `simple` computed when the data was built)
function cardReady(IMPL, data, name) { const im = IMPL[name], d = data.cards[name]; if (!d) return false; if (d.simple) return true; return !!im && !im._auto; }
if (typeof module !== 'undefined') module.exports = { autoImpl, cardReady, forgeCost };
if (typeof window !== 'undefined' && typeof IMPL !== 'undefined' && window.CARD_DATA) autoImpl(IMPL, window.CARD_DATA);
