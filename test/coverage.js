const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
const cols=['white','blue','black','red','green'];const C={white:'W',blue:'U',black:'B',red:'R',green:'G'};
(async()=>{
 let all=[];let errs=0;
 for(let i=0;i<8;i++)for(const a of cols)for(const b of cols){
   const G=new Game(data,IMPL,[{list:data.decks[a],color:C[a]},{list:data.decks[b],color:C[b]}],[new AI(),new AI()],{seed:i*977+cols.indexOf(a)*13+cols.indexOf(b),names:[a,b]});
   try{await G.start();}catch(e){errs++;console.log('ERR',e.stack.split('\n').slice(0,3).join('|'));}
   all.push(...G.logLines);
 }
 const txt=all.join('\n');
 console.log('errors',errs);
 const names=Object.keys(data.cards);
 const notCast=[];
 for(const n of names){ if(['Plains','Island','Swamp','Mountain','Forest'].includes(n))continue;
   const casts=(txt.match(new RegExp('casts '+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length;
   const acts=(txt.match(new RegExp('activates '+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length;
   const plays=(txt.match(new RegExp('plays '+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))||[]).length;
   if(casts+plays===0) notCast.push(n);
   if(IMPL[n].abilities && acts===0) console.log('ability never used:',n);
 }
 console.log('never cast:',notCast);
 for(const k of ['fizzles','is countered','returns to the battlefield','Etali exiles','fights','Aetherize returns','Werewolf','double strike','for free','Kalastria','pays 2 life','surveils']) console.log(k, (txt.match(new RegExp(k,'g'))||[]).length);
})();
