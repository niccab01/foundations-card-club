// The five cards that used to be simplified, after their Oracle text: node test/unit_gaps.js
const fs=require('fs');const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m);}};
class S extends AI{constructor(o){super();this.o=o||{};}async choose(G,p,r){for(const k in this.o)if(r.kind===k||(r.prompt&&r.prompt.includes(k)))return this.o[k](G,p,r);return super.choose(G,p,r);}}
function mk(a,b){const G=new Game(data,IMPL,[{list:[[40,'Plains']],color:'W'},{list:[[40,'Swamp']],color:'B'}],[new S(a),new S(b)],{seed:1});G.active=0;G.step='main1';G.turn=3;return G;}
const put=async(G,p,n)=>{const c=G.makeCard(n,p);c.zone=null;await G.move(c,'battlefield',{controller:p});c.sick=false;await G.settle();return c;};
const hand=(G,p,n)=>{const c=G.makeCard(n,p);c.zone='hand';G.P(p).hand.push(c);return c;};
const run=async G=>{await G.settle();while(G.stack.length){await G.resolveTop();await G.settle();}};
const castable=(G,p,c)=>G.legalActions(p).some(a=>a.kind==='cast'&&a.card===c);
(async()=>{
 // Kaervek's Torch: a spell that targets it costs {2} more; abilities and untaxed spells don't
 for(const [n,can] of [[2,false],[3,false],[4,true]]){const G=mk({'Choose X':()=>2,'X damage':(G)=>G.P(1)});for(let i=0;i<3;i++)await put(G,0,'Mountain');for(let i=0;i<n;i++)await put(G,1,'Island');
  const t=hand(G,0,'Kaervek\'s Torch');await G.cast(0,t,{from:'hand'});ok(G.stack.length===1,'torch on the stack');
  const cs=hand(G,1,'Counterspell'in data.cards?'Counterspell':'Dissipate');const base=G.spellCost(1,cs,{});const need=G.cmc(cs)+2;ok(castable(G,1,cs)===(n>=need),`${cs.name} with ${n} lands (needs ${need})`);
  if(n>=need){await G.cast(1,cs,{from:'hand'});ok(G.lands(1).filter(l=>l.tapped).length===need,'the tax is paid');await run(G);ok(G.P(1).life===20,'torch countered');}else{await run(G);ok(G.P(1).life===18,'torch resolves');}}
 // Circling Vultures: discard from hand any time you have priority, even on the opponent's turn; no stack use; not under split second
 {const G=mk();G.active=1;G.step='end';const v=hand(G,0,'Circling Vultures');const a=G.legalActions(0).find(x=>x.kind==='discard');ok(!!a,'can discard at the end of the opponent\'s turn');await G.perform(0,a);ok(v.zone==='graveyard'&&!G.stack.length,'in the graveyard, no stack');
  const v2=hand(G,0,'Circling Vultures');G.splitSecondActive=()=>true;ok(!G.legalActions(0).some(x=>x.kind==='discard'),'not under split second');}
 // Goblin Medics: becomes tapped, by any means; entering tapped or being tapped again doesn't count
 {const G=mk({'Goblin Medics':(G)=>G.P(1)});const m=await put(G,0,'Goblin Medics');G.tap(m);await run(G);ok(G.P(1).life===19,'1 damage when it becomes tapped');G.tap(m);await run(G);ok(G.P(1).life===19,'already tapped: nothing');
  const m2=G.makeCard('Goblin Medics',0);m2.zone=null;await G.move(m2,'battlefield',{controller:0,tapped:true});await run(G);ok(m2.tapped&&G.P(1).life===19,'entering tapped is not becoming tapped');
  m.tapped=false;m.regen=1;await G.destroy(m);await run(G);ok(m.zone==='battlefield'&&G.P(1).life===18,'regenerating taps it');}
 // Rayne: you or a permanent of yours, opponents only, "may", one more if enchanted
 {let yes=true;const G=mk({maydraw:()=>yes},{});const r=await put(G,0,'Rayne, Academy Chancellor'),h=()=>G.P(0).hand.length;
  const hit=async(o,by)=>{const n=h();G.emitTargeted({kind:'spell',controller:by,targets:[{o}],card:r});await run(G);return h()-n;};
  ok(await hit(G.P(0),1)===1,'you become the target');ok(await hit(r,1)===1,'your permanent');ok(await hit(G.P(0),0)===0,'your own spell');ok(await hit(G.P(1),1)===0,'the opponent themself');
  const a=G.makeCard('Pacifism',1);a.zone=null;G.rawMove(a,'battlefield',{controller:1});a.attachedTo=r;await G.settle();ok(await hit(r,1)===2,'enchanted: two cards');yes=false;ok(await hit(r,1)===0,'you may decline');}
 // Vision Charm: nonbasic land types too; the changed land loses its own abilities and mana, until end of turn
 {const G=mk({'Lands of which':()=>'Desert','They become':()=>'Forest'});const d=await put(G,1,'Desert'),p=await put(G,0,'Plains');ok(G.abilitiesOf(d).length>0||d.im.triggers,'desert has its ability');
  const m=G.P(0).hand;await put(G,0,'Island');const v=hand(G,0,'Vision Charm');await G.cast(0,v,{from:'hand',mode:1});await run(G);
  ok(G.hasSub(d,'Forest')&&!G.hasSub(d,'Desert')&&G.abilitiesOf(d).length===0,'Desert is just a Forest');ok(G.manaSources(1).some(s=>s.c===d&&s.col==='G'),'taps for {G}');ok(G.hasSub(p,'Plains'),'other lands untouched');
  delete d.flags.turn_landType;ok(G.hasSub(d,'Desert')&&G.manaSources(1).some(s=>s.c===d&&s.col==='C'),'back to normal');}
 console.log(`gap tests: ${pass} passed, ${fail} failed`);
})();
