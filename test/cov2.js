const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
const META={white:['W'],blue:['U'],black:['B'],red:['R'],green:['G'],fungus:['G','B'],crusaders:['W'],fracture:['U','R'],slivers:['W','R','G']};
const decks=['fungus','crusaders','fracture','slivers','white','blue','black','red','green'];
(async()=>{
 let all=[];
 for(let i=0;i<6;i++)for(const a of decks.slice(0,4))for(const b of decks){
   const G=new Game(data,IMPL,[{list:data.decks[a],color:META[a][0],colors:META[a]},{list:data.decks[b],color:META[b][0],colors:META[b]}],[new AI(),new AI()],{seed:i*991+decks.indexOf(a)*17+decks.indexOf(b),names:[a,b]});
   try{await G.start();}catch(e){console.log('ERR',e.stack.split('\n').slice(0,3).join('|'));}
   all.push(...G.logLines);
 }
 const txt=all.join('\n');
 const tsp=new Set(); for(const k of ['fungus','crusaders','fracture','slivers']) for(const [q,n] of data.decks[k]) tsp.add(n);
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const never=[], noAb=[];
 for(const n of tsp){ if(['Plains','Island','Swamp','Mountain','Forest'].includes(n)) continue;
   const c=(txt.match(new RegExp('(casts|plays|suspends) '+esc(n),'g'))||[]).length; if(!c) never.push(n);
   if(IMPL[n].abilities && !(txt.match(new RegExp('activates '+esc(n),'g'))||[]).length) noAb.push(n); }
 console.log('never cast/played:',never); console.log('abilities never used:',noAb);
 for(const k of ['suspends','time counter','for free \\(suspend\\)','Storm!','copy\\) resolves','Flanking','regenerates','Saproling token','Goblin token','Citizen token','spore counter','fizzles','top of its owner','returns to its owner\'s hand','is countered','escapes combat','-1/-1 counter','storage','mining','Coal Stoker adds','trapped','becomes a 2/2','Pulmonic','Spined','can\'t block','reveals','reorders','prevented']) console.log(k.padEnd(28), (txt.match(new RegExp(k,'g'))||[]).length);
})();
