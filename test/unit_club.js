// Club economy unit tests: node test/unit_club.js
const fs=require('fs'),vm=require('vm'),path=require('path');const S=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8').replace(/if \(typeof module[^\n]*\n?/g,'');
const {IMPL}=require('../src/cards.js');const {cardReady}=require('../src/auto.js');const DATA=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/carddata.json')));
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m);}};
const g={DATA,IMPL,cardReady,Math,console,DECK_INFO:{}};vm.createContext(g);let saves=0;g.onsave=()=>saves++;
vm.runInContext(`var SAVE={}; function fresh(){Object.assign(SAVE,{coll:{},packs:{},tokens:0,lossTokens:0,floorPaid:{},ownWins:{},beaten:{},custom:[],deck:null,trades:0,save(){onsave();}});} fresh();
var BLOCK_SETS={},TOWERS={mir:{sets:['mir','vis','wth'],block:'Mirage block'}},LEADERS={mir:{deck:'leader_mir',name:'SAFIYA',leader:'mir'}};`+S('blocks_floors.js').replace('const BLOCK_SETS','BLOCK_SETS')+`;`+S('collection.js')+S('club_logic.js')+`;this.X={printIn,fresh,SAVE,poolOf,binderSpreads,spareCount,spareNames,autoPick,rollPrize,doTrade,duelReward,payFloors,floorCleared,owedPacks,buyPacks,openBooster,SET_INFO,FLOORS,TRADERS,BINDERS,tradeTier,collected};`,g);
const X=g.X,SV=X.SAVE;
// pools and binders
const all=X.BINDERS.map(X.poolOf);ok(all.every(l=>l.length>0),'every binder has cards');
ok(X.BINDERS.every(b=>X.poolOf(b).every(n=>DATA.cards[n].rarity)),'every binder card has a rarity');
{const have=new Set(all.flat());const ownable=new Set(Object.entries(DATA.decks).filter(([k])=>!Object.keys(JSON.parse(fs.readFileSync(__dirname+'/../data/future/decks.json'))).includes(k)).map(e=>e[1]).flat().map(e=>e[1]).filter(n=>!/^(Plains|Island|Swamp|Mountain|Forest)$/.test(n)));const lost=[...ownable].filter(n=>!have.has(n));ok(!lost.length,'every deck card has a binder: '+lost);}
const J=JSON.stringify;ok(J(X.binderSpreads(9))==='[[null,0]]','1 page: alone');ok(J(X.binderSpreads(18))==='[[null,0],[1,null]]','2 pages: first alone, last alone');ok(J(X.binderSpreads(27))==='[[null,0],[1,2]]','3 pages');ok(J(X.binderSpreads(65))==='[[null,0],[1,2],[3,4],[5,6],[7,null]]','8 pages: last alone');
{const v=X.printIn('Ovinomancer','vis');ok(v.num>0&&v.rarity!=='S'&&X.printIn('Ovinomancer','tsp').rarity==='S','a reprint has its own number and rarity in each set '+J(v));}
// spares
SV.coll={'Man-o\'-War':6,'Nekrataal':4,'Fireblast':9,'Impulse':1};ok(X.spareCount('Man-o\'-War')===2&&X.spareCount('Nekrataal')===0&&X.spareCount('Plains')===0,'spares are copies beyond 4');
ok(J(X.autoPick([],3))===J(['Fireblast','Fireblast','Fireblast']),'auto-pick takes the most plentiful');ok(X.autoPick([],10).length===7,'auto-pick stops when spares run out');
// trading
ok(X.doTrade('blue','vis',['Nekrataal','Fireblast','Fireblast'])===null&&SV.coll.Nekrataal===4,'never eats a 4th copy');ok(X.doTrade('blue','vis',['Fireblast'])===null,'needs the full price');
{const s0=saves,sum=()=>Object.values(SV.coll).reduce((a,b)=>a+b,0),b=sum(),r=X.doTrade('blue','vis',X.autoPick([],3));ok(r&&sum()===b-2&&X.poolOf('vis').includes(r.name)&&saves===s0+1,'3 in, 1 out, from the set, saved at once');}
// odds, with an empty collection (no rerolls)
SV.coll={};for(const c of ['blue','red']){const n=60000,k={C:0,U:0,R:0};for(let i=0;i<n;i++)k[X.tradeTier(X.rollPrize(c,'mir'),'mir')]++;const o=X.TRADERS[c].odds;ok(['C','U','R'].every(t=>Math.abs(k[t]/n*100-o[t])<0.8),`${c} odds ${J(k)}`);}
// rerolls keep the rarity and favor cards you lack
{const pool=X.poolOf('mir'),R=pool.filter(n=>X.tradeTier(n,'mir')==='R'),half=R.slice(0,R.length>>1);SV.coll=Object.fromEntries(half.map(n=>[n,4]));let r=0,own=0;for(let i=0;i<60000;i++){const n=X.rollPrize('red','mir');if(X.tradeTier(n,'mir')==='R'){r++;if(SV.coll[n])own++;}}
 const f=half.length/R.length,exp=f*0.25+f*0.75*((half.length-1)/(R.length-1));ok(Math.abs(r/600-25)<0.8,'rerolls keep the rarity');ok(Math.abs(own/r-exp)<0.02,`owned rares ${(own/r).toFixed(3)} vs ${exp.toFixed(3)}`);}
// every floor's set can give a prize of every tier or shares it out
for(const b of X.BINDERS.filter(b=>b!=='start'))ok(!!X.rollPrize('red',b),'prize from '+b);
// rewards
const npc={deck:'burningsky',name:'ZAHIR'};X.fresh();
X.FLOORS.push({id:'mir',name:'MIRAGE',npcs:()=>[npc]});X.duelReward(npc,'win',9,true);ok(SV.packs.mir===2,'first win 2 packs');X.duelReward(npc,'win',9,false);ok(SV.packs.mir===3,'rematch 1 pack');
{const b=JSON.stringify(SV.packs),t=SV.tokens,L={deck:'leader_mir',name:'SAFIYA',leader:'mir'};SV.packs={};X.duelReward(L,'win',9,true);ok(['mir','vis','wth'].every(s=>SV.packs[s]===1)&&SV.tokens===t+15,'a leader pays one pack per set and 15 tokens');X.duelReward(L,'win',9,false);ok(['mir','vis','wth'].reduce((n,s)=>n+SV.packs[s],0)===4&&SV.tokens===t+15,'rematch: one pack');SV.packs=JSON.parse(b);SV.tokens=t;}

{const o=X.owedPacks();ok(o&&o.set==='mir'&&o.n===3,'owed packs found');SV.packs.mir=0;ok(X.owedPacks()===null,'nothing owed');SV.tokens=4;ok(!X.buyPacks('vis',1)&&SV.tokens===4&&!SV.packs.vis,'4 tokens buy nothing');SV.tokens=11;ok(X.buyPacks('vis',2)&&SV.tokens===1&&SV.packs.vis===2,'11 tokens buy 2');SV.tokens=0;SV.packs.vis=0;}
for(const s in X.SET_INFO){const p=X.openBooster(s);ok(X.SET_INFO[s].ready&&p.length===X.SET_INFO[s].size&&p.every(c=>DATA.cards[c.name]&&c.rarity),s+' booster complete');}
for(let i=0;i<200;i++){const p=X.openBooster('tsp'),n=r=>p.filter(c=>c.rarity===r).length;if(!(n('C')===10&&n('U')===3&&n('R')===1&&n('S')===1&&new Set(p.map(c=>c.name)).size===15&&p.every(c=>X.poolOf('tsp').includes(c.name)))){ok(false,'tsp booster '+J(p));break;}}
X.duelReward(npc,'lose',4,false);ok(SV.tokens===0,'short loss pays nothing');X.duelReward(npc,'lose',5,false);ok(SV.tokens===2,'5 turns pays 2');X.duelReward(npc,'draw',8,false);ok(SV.tokens===5,'draw pays 3');
X.duelReward(npc,'lose',8,false);ok(SV.tokens===5,'capped at 5');X.duelReward(npc,'win',8,false);X.duelReward(npc,'lose',8,false);ok(SV.tokens===7,'a win resets the cap');
{X.fresh();X.duelReward(npc,'lose',8);X.duelReward(npc,'lose',8);X.duelReward(npc,'lose',8);ok(SV.tokens===5,'2+2+1');}
SV.custom=[{id:'cust1'}];SV.deck='cust1';SV.tokens=0;X.duelReward(npc,'win',8,true);X.duelReward(npc,'win',8,false);ok(SV.tokens===2,'own-deck bonus once');
SV.tokens=0;ok(!X.payFloors().length,'floor not cleared');SV.beaten.burningsky=true;ok(X.payFloors().length===2&&SV.tokens===10,'floor pays 10');ok(!X.payFloors().length&&SV.tokens===10,'only once');
// flavor downloader, against a fake Scryfall
(async()=>{const {fetchFlavor}=require('../electron/flavor.js');const calls=[];
 const post=async(u,b)=>{calls.push(b.identifiers);const data=[];for(const q of b.identifiers){if(q.collector_number==='999')data.push({name:'Wrong Card',flavor_text:'no'});else if(q.collector_number)data.push({name:'Card '+q.collector_number,flavor_text:+q.collector_number%2?'odd "one"':undefined});else if(q.name==='Odd Print'&&q.set)data.push({name:'Odd Print // Back',card_faces:[{name:'Odd Print',flavor_text:'face'},{name:'Back',flavor_text:'back'}]});}return{data,not_found:[]};};
 const cards=[];for(let i=1;i<=160;i++)cards.push({key:'k'+i,name:'Card '+i,set:'xxx',num:i});cards.push({key:'odd',name:'Odd Print',set:'xxx',num:999},{key:'none',name:'Nowhere',set:'xxx',num:999});let merged={};
 const r=await fetchFlavor(cards,post,x=>Object.assign(merged,x));ok(calls.filter(c=>c[0].collector_number).length===3&&calls.every(c=>c.length<=75),'batches of 75');ok(r.k1==='odd "one"'&&r.k2==='','text, or empty when there is none');ok(r.odd==='face','wrong card rejected, then found by name, right face');ok(!('none' in r),'unknown cards are left for next time');ok(J(merged)===J(r),'saved batch by batch');
 console.log(`club tests: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();
