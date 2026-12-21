// random 2-colour decks from a booster pool: AI vs AI, catches engine/card errors and counts usage
const fs=require('fs');
const {Game,mulberry32}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
const set=process.argv[3]||'fdn', N=+process.argv[2]||20, verbose=process.argv[4];
const pool=data.sets[set].cards.filter(n=>!data.cards[n].super.includes('Basic'));
const BASIC={W:'Plains',U:'Island',B:'Swamp',R:'Mountain',G:'Forest'};
const colorsOf=n=>{const k=data.cards[n].cost||{};return 'WUBRG'.split('').filter(c=>k[c]);};
function mkDeck(rng){
  const cols='WUBRG'.split(''); const a=cols[Math.floor(rng()*5)]; let b=cols[Math.floor(rng()*5)]; if(b===a) b=cols[(cols.indexOf(a)+1)%5];
  const ok=pool.filter(n=>{const c=colorsOf(n); return c.every(x=>x===a||x===b);});
  const list={}; let n=0;
  while(n<36){ const c=ok[Math.floor(rng()*ok.length)]; if((list[c]||0)>=2) continue; list[c]=(list[c]||0)+1; n++; }
  const out=Object.entries(list).map(([k,v])=>[v,k]); out.push([12,BASIC[a]],[12,BASIC[b]]);
  return {list:out,color:a,colors:[a,b]};
}
const used={}, errs={};
const origPerform=Game.prototype.perform;
Game.prototype.perform=async function(pid,a){ if(a.card) used[a.card.name]=(used[a.card.name]||0)+1; return origPerform.call(this,pid,a); };
(async()=>{
  let errors=0, games=0, turns=0, draws=0; const t0=Date.now();
  for(let i=0;i<N;i++){
    const rng=mulberry32(900+i*7);
    const d1=mkDeck(rng), d2=mkDeck(rng);
    const G=new Game(data,IMPL,[d1,d2],[new AI(),new AI()],{seed:1000+i,names:['A','B']});
    try{ const w=await G.start(); games++; turns+=G.turn; if(w===null) draws++; }
    catch(e){ errors++; const k=e.stack.split('\n').slice(0,3).join(' | '); errs[k]=(errs[k]||0)+1; if(verbose){console.log('ERR game',i,e.stack.split('\n').slice(0,6).join('\n')); console.log(G.logLines.slice(-8).join('\n'));} }
  }
  console.log({games,errors,draws,avgTurns:(turns/Math.max(1,games)).toFixed(1),secs:((Date.now()-t0)/1000).toFixed(1)});
  for(const [k,v] of Object.entries(errs)) console.log(v+'x',k);
  const never=pool.filter(n=>!used[n]);
  console.log('cards never used:',never.length); if(verbose) console.log(never.join(', '));
})();
