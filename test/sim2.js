const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
const META={white:['W'],blue:['U'],black:['B'],red:['R'],green:['G'],fungus:['G','B'],crusaders:['W'],fracture:['U','R'],slivers:['W','R','G']};
const decks=(process.argv[3]||'fungus,crusaders,fracture,slivers,white,blue,black,red,green').split(',');
const N=+process.argv[2]||2; const dump=process.argv[4];
(async()=>{
 const res={}; let errors=0, draws=0, turns=0, games=0; const t0=Date.now();
 for(const a of decks)for(const b of decks){
  for(let i=0;i<N;i++){
   const seed=7000+i*13+decks.indexOf(a)*31+decks.indexOf(b)*101;
   const G=new Game(data,IMPL,[{list:data.decks[a],color:META[a][0],colors:META[a]},{list:data.decks[b],color:META[b][0],colors:META[b]}],[new AI(),new AI()],{seed,names:[a,b]});
   try{ const w=await G.start(); games++; turns+=G.turn; if(w===null)draws++; else res[[a,b][w]]=(res[[a,b][w]]||0)+1;
     if(dump && a+'-'+b===dump && i===0) console.log(G.logLines.join('\n'));
   }catch(e){errors++; console.log('ERR',a,b,seed,e.stack.split('\n').slice(0,5).join(' | ')); console.log(G.logLines.slice(-6).join('\n'));}
  }
 }
 console.log({games,errors,draws,avgTurns:(turns/games).toFixed(1),secs:((Date.now()-t0)/1000).toFixed(1),wins:res});
})();
