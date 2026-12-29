// Node only: the six translator files share one scope (in the game build.py wraps them the same way)
const fs = require('fs'), vm = require('vm');
const src = ['forge', 'forge_fx', 'forge_chain', 'forge_card', 'forge_more', 'forge_scripts'].map(f => fs.readFileSync(__dirname + '/' + f + '.js', 'utf8')).join('\n');
const m = { exports: {} };
vm.runInThisContext('(function(require,module){' + src + '\nreturn FX;})', { filename: 'forge_all.js' })(require, m);
module.exports = { FX: global.FX };
