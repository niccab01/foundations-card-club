// Prints (JSON) every card in the data that the game can't play yet. Used by tools/forge_fill.py.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(R + '/data/carddata.json')), { IMPL } = require(R + '/src/cards.js'), { FX } = require(R + '/src/forge_load.js'), { cardReady } = require(R + '/src/auto.js');
FX.init(IMPL, data);
console.log(JSON.stringify(Object.keys(data.cards).filter(n => !data.cards[n].super.includes('Basic') && !cardReady(IMPL, data, n))));
