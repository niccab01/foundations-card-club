// Flavor text: looked up on Scryfall in batches of 75 and kept in <game>/art/flavor.json, next to the card art.
// Like the art, it stays on this computer and is never committed.
'use strict';
const URL_ = 'https://api.scryfall.com/cards/collection';
const lower = (s) => String(s || '').toLowerCase();
const namesOf = (j) => [j.name].concat((j.card_faces || []).map(f => f.name)).map(lower);
const flavorOf = (j, name) => { const f = (j.card_faces || []).find(x => lower(x.name) === lower(name)); return (f && f.flavor_text) || j.flavor_text || ''; };
// cards: [{ key, name, set, num }]. post(url, body) -> parsed JSON. Returns { key: text } ('' = the card has none);
// cards nobody could match are left out, so they're tried again next time.
async function fetchFlavor(cards, post, onBatch) {
  const out = {};
  const ways = [
    (c) => c.num != null ? { set: c.set, collector_number: String(c.num) } : null, // the exact printing
    (c) => ({ name: c.name, set: c.set }),
    (c) => ({ name: c.name }),                                                      // any printing, as a last resort
  ];
  let left = cards.slice();
  for (const way of ways) {
    const todo = left.filter(c => way(c)); 
    for (let i = 0; i < todo.length; i += 75) {
      const part = todo.slice(i, i + 75), r = await post(URL_, { identifiers: part.map(way) }), got = {};
      for (const j of r.data || []) for (const c of part) if (out[c.key] === undefined && namesOf(j).includes(lower(c.name))) out[c.key] = got[c.key] = flavorOf(j, c.name);
      if (onBatch && Object.keys(got).length) onBatch(got);
    }
    left = left.filter(c => out[c.key] === undefined); if (!left.length) break;
  }
  return out;
}
module.exports = { fetchFlavor };
