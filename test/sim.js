const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
const cols=['white','blue','black','red','green'];const C={white:'W',blue:'U',black:'B',red:'R',green:'G'};
const N=+process.argv[2]||4; const verbose=process.argv[3]==='v';
(async()=>{
 const res={}; let errors=0, draws=0, turns=0, games=0;
 for(const a of cols)for(const b of cols){
  for(let i=0;i<N;i++){
   const seed=1000+i*7+cols.indexOf(a)*31+cols.indexOf(b)*101;
   const G=new Game(data,IMPL,[{list:data.decks[a],color:C[a]},{list:data.decks[b],color:C[b]}],[new AI(),new AI()],{seed,names:[a,b]});
   try{ const w=await G.start(); games++; turns+=G.turn; if(w===null)draws++; else res[[a,b][w]]=(res[[a,b][w]]||0)+1;
     if(verbose&&i==0&&a==='black'&&b==='red') console.log(G.logLines.join('\n'));
   }catch(e){errors++; console.log('ERR',a,b,seed,e.stack.split('\n').slice(0,4).join(' | ')); console.log(G.logLines.slice(-8).join('\n'));}
  }
 }
 console.log({games,errors,draws,avgTurns:(turns/games).toFixed(1),wins:res});
})();
