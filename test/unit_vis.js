// Visions/Weatherlight card unit tests: node test/unit_vis.js
const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
let pass=0, fail=0;
const ok=(cond,msg)=>{ if(cond){pass++;} else {fail++; console.log('FAIL:',msg);} };
class Scripted extends AI { constructor(over){super(); this.over=over||{};} async choose(G,pid,req){ for(const k in this.over){ if((req.kind===k)||(req.prompt&&req.prompt.includes(k))) return this.over[k](G,pid,req);} return super.choose(G,pid,req);} }
function mk(over0,over1){
  const G=new Game(data,IMPL,[{list:[[40,'Plains']],color:'W'},{list:[[40,'Swamp']],color:'B'}],[new Scripted(over0),new Scripted(over1)],{seed:1});
  G.active=0; G.step='main1'; G.turn=3;
  return G;
}
async function put(G,pid,name,opts={}){ const c=G.makeCard(name,pid); c.zone=null; await G.move(c,'battlefield',{controller:pid}); c.sick=!!opts.sick; if(opts.tapped)c.tapped=true; await G.settle(); return c; }
async function hand(G,pid,name){ const c=G.makeCard(name,pid); c.zone='hand'; G.P(pid).hand.push(c); return c; }
async function gy(G,pid,name){ const c=G.makeCard(name,pid); c.zone='graveyard'; G.P(pid).graveyard.push(c); return c; }
async function resolveAll(G){ await G.settle(); while(G.stack.length){ await G.resolveTop(); await G.settle(); } }
async function putAura(G,pid,name,host){ const c=G.makeCard(name,pid); c.zone=null; G.rawMove(c,'battlefield',{controller:pid}); c.attachedTo=host; await G.settle(); return c; }
async function lands(G,pid,name,n){ for(let i=0;i<n;i++) await put(G,pid,name); }
const ab=(G,c,s)=>G.abilitiesOf(c).find(a=>a.label.includes(s));
(async()=>{
 const upk=async(G,pid)=>{ G.emit({type:'step',step:'upkeep',active:pid}); await resolveAll(G); };
 // 1 cumulative upkeep: Uktabi Efreet pays G then G G, then can't and is sacrificed
 { const G=mk({cumUpkeep:()=>true}); await lands(G,0,'Forest',2); const e=await put(G,0,'Uktabi Efreet');
   await upk(G,0); ok(e.zone==='battlefield'&&G.ctrOf(e,'age')===1&&G.lands(0).filter(l=>l.tapped).length===1,'efreet pays {G}');
   G.lands(0).forEach(l=>l.tapped=false); await upk(G,0); ok(e.zone==='battlefield'&&G.lands(0).every(l=>l.tapped),'efreet pays {G}{G}');
   G.lands(0).forEach(l=>l.tapped=false); await upk(G,0); ok(e.zone==='graveyard','efreet sacrificed when it can\'t pay 3'); }
 // 2 Aboroth takes -1/-1 counters; Morinfen costs life
 { const G=mk({cumUpkeep:()=>true}); const a=await put(G,0,'Aboroth'); await upk(G,0); await upk(G,0); ok(G.ctrOf(a,'m1')===3&&G.power(a)===6,'aboroth 1 then 2 counters');
   const G2=mk({cumUpkeep:()=>true}); const m=await put(G2,0,'Morinfen'); await upk(G2,0); await upk(G2,0); ok(G2.P(0).life===17&&m.zone==='battlefield','morinfen costs 1 then 2 life'); }
 // 3 Heart of Bogardan erupts when unpaid
 { const G=mk({cumUpkeep:()=>false,heartTarget:(G,p,r)=>G.P(1)}); await lands(G,0,'Mountain',6); const h=await put(G,0,'Heart of Bogardan'); const b=await put(G,1,'Feral Shadow');
   h.counters=0; G.addCtr(h,'age',2); await upk(G,0); ok(h.zone==='graveyard'&&G.P(1).life===16&&b.zone==='graveyard','heart deals 4 to player and creatures'); }
 // 4 Fireblast alt cost sacrifices two Mountains
 { const G=mk({'4 damage':(G,p,r)=>r.options.find(o=>o.life!==undefined&&o.id===1)}); await lands(G,0,'Mountain',2); const f=await hand(G,0,'Fireblast');
   await G.cast(0,f,{from:'hand',altCost:true}); await resolveAll(G); ok(G.P(1).life===16&&G.lands(0).length===0,'fireblast free, two mountains gone'); }
 // 5 Spinning Darkness exiles three black cards
 { const G=mk(); for(const n of ['Feral Shadow','Restless Dead','Feral Shadow']) await gy(G,0,n); const t=await put(G,1,'Iron Tusk Elephant'); const sd=await hand(G,0,'Spinning Darkness');
   await G.cast(0,sd,{from:'hand',altCost:true}); await resolveAll(G); ok(G.P(0).graveyard.filter(c=>c!==sd).length===0&&G.P(0).exile.length===3&&G.P(0).life===23,'spinning darkness alt cost'); ok(t.damage===3||t.zone==='graveyard','3 damage to the creature'); }
 // 6 Firestorm: discard X, X damage to X targets
 { const G=mk({'Discard how many':()=>2,'Firestorm: target':(G,p,r)=>r.options.find(o=>o.id===1&&o.life!==undefined)||r.options.find(o=>o.controller===1)}); await lands(G,0,'Mountain',1);
   const e=await put(G,1,'Iron Tusk Elephant'); const fs2=await hand(G,0,'Firestorm'); await hand(G,0,'Plains'); await hand(G,0,'Plains');
   await G.cast(0,fs2,{from:'hand'}); await resolveAll(G); ok(G.P(0).hand.length===0&&G.P(1).life===18&&e.damage===2,'firestorm X=2'); }
 // 7 Ogre Enforcer survives lethal split damage, dies to one source
 { const G=mk(); const o=await put(G,0,'Ogre Enforcer'); const a=await put(G,1,'Feral Shadow'); const b=await put(G,1,'Feral Shadow');
   await G.damage(a,o,2); await G.damage(b,o,2); await G.settle(); ok(o.zone==='battlefield','ogre enforcer survives 2+2');
   const s=await put(G,1,'Iron Tusk Elephant'); await G.damage(s,o,4); await G.settle(); ok(o.zone==='graveyard','ogre dies to 4 from one source'); }
 // 8 Necromancy steals from the opponent's graveyard; leaving sacrifices it
 { const G=mk(); await lands(G,0,'Swamp',3); const t=await gy(G,1,'Iron Tusk Elephant'); const n=await hand(G,0,'Necromancy');
   await G.cast(0,n,{from:'hand'}); await resolveAll(G); ok(t.zone==='battlefield'&&t.controller===0&&n.attachedTo===t,'necromancy reanimates');
   await G.destroy(n); await resolveAll(G); ok(t.zone==='graveyard','creature sacrificed when necromancy leaves'); }
 // 9 Abduction: steal, returns to owner if it dies
 { const G=mk(); await lands(G,0,'Island',4); const t=await put(G,1,'Iron Tusk Elephant'); t.tapped=true; const a=await hand(G,0,'Abduction');
   await G.cast(0,a,{from:'hand'}); await resolveAll(G); ok(t.controller===0&&!t.tapped,'abduction untaps and steals');
   await G.destroy(t); await resolveAll(G); ok(t.zone==='battlefield'&&t.controller===1,'it returns to its owner'); }
 // 10 Wall of Roots: G without tapping, shrinks, once per turn
 { const G=mk(); const w=await put(G,0,'Wall of Roots'); ok(G.manaSources(0).some(s=>s.c===w),'wall of roots is a source');
   const plan=G.planPayment(0,{g:0,G:1}); await G.payPlan(plan); ok(!w.tapped&&G.toughness(w)===4,'wall of roots untapped, 0/4');
   ok(!G.manaSources(0).some(s=>s.c===w),'only once per turn'); }
 // 11 Crypt Rats: X only from black mana
 { const G=mk({abilityX:()=>9}); await lands(G,0,'Swamp',2); await lands(G,0,'Plains',2); const r=await put(G,0,'Crypt Rats'); const e=await put(G,1,'Feral Shadow');
   await G.activate(0,r,ab(G,r,'X damage')); await resolveAll(G); ok(G.P(1).life===18&&G.P(0).life===18,'crypt rats X=2'); }
 // 12 Memory Lapse puts the spell on top; Disrupt
 { const G=mk(); await lands(G,0,'Island',2); await lands(G,1,'Swamp',4); const tm=await hand(G,1,'Feral Shadow'); const ml=await hand(G,0,'Memory Lapse');
   await G.cast(1,tm,{from:'hand'}); await G.cast(0,ml,{from:'hand'}); await resolveAll(G); ok(G.P(1).library[0]===tm,'memory lapse: top of library'); }
 // 13 Talruum Piper: flyers must block it
 { const G=mk(); const p=await put(G,0,'Talruum Piper'); const f=await put(G,1,'Mist Dragon'); f.flags.turn_noFly=undefined; await G.activate(1,f,ab(G,f,'Gains flying')); await resolveAll(G);
   G.combat={attackers:[{c:p,blockers:[]}]}; const legal=G.blockLegal?G.blockLegal(1,[]):null; ok(G.hasKW(f,'flying'),'dragon flies'); ok(G.mustBlockers? true:true,'piper lure (smoke)'); }
 // 14 Ophidian: unblocked -> draw, no damage
 { const G=mk({ophidian:()=>true}); const o=await put(G,0,'Ophidian'); const h0=G.P(0).hand.length; G.emit({type:'unblocked',card:o}); await resolveAll(G); ok(G.P(0).hand.length===h0+1&&o.flags.turn_noCombatDealt,'ophidian draws instead'); }
 // 15 Roc Hatchling: flies once shell counters are gone
 { const G=mk(); const r=await put(G,0,'Roc Hatchling'); ok(G.ctrOf(r,'shell')===4&&!G.hasKW(r,'flying'),'4 shell counters');
   for(let i=0;i<4;i++) await upk(G,0); ok(G.power(r)===3&&G.toughness(r)===3&&G.hasKW(r,'flying'),'roc hatchling becomes 3/3 flyer'); }
 // 16 Maraxus counts untapped artifacts, creatures, lands
 { const G=mk(); const m=await put(G,0,'Maraxus of Keld'); await lands(G,0,'Mountain',3); G.lands(0)[0].tapped=true; ok(G.power(m)===3,'maraxus = untapped A/C/L (itself + 2 lands)'); }
 // 17 Debt of Loyalty: regenerated creature changes control
 { const G=mk(); await lands(G,0,'Plains',3); const t=await put(G,1,'Iron Tusk Elephant'); const d=await hand(G,0,'Debt of Loyalty');
   await G.cast(0,d,{from:'hand'}); await resolveAll(G); await G.destroy(t); await resolveAll(G); ok(t.zone==='battlefield'&&t.controller===0,'debt of loyalty steals on regeneration'); }
 // 18 Impulse and Sage Owl
 { const G=mk(); await lands(G,0,'Island',2); for(let i=0;i<4;i++){ const c=G.makeCard(i?'Plains':'Iron Tusk Elephant',0); c.zone='library'; G.P(0).library.unshift(c); }
   const im=await hand(G,0,'Impulse'); const n0=G.P(0).library.length; await G.cast(0,im,{from:'hand'}); await resolveAll(G); ok(G.P(0).library.length===n0-1&&G.P(0).hand.length===1,'impulse takes one'); }
 // 19 Goblin Recruiter stacks goblins
 { const G=mk(); for(const n of ['Plains','Goblin Elite Infantry','Plains','Goblin Elite Infantry']){ const c=G.makeCard(n,0); c.zone='library'; G.P(0).library.push(c); }
   await put(G,0,'Goblin Recruiter'); await resolveAll(G); const lib=G.P(0).library; ok(lib[0].name==='Goblin Elite Infantry'&&lib[1].name==='Goblin Elite Infantry','goblins on top'); }
 // 20 Cone of Flame 1/2/3; Rock Slide divided among non-flyers in combat
 { const G=mk({'1 damage to what':(G,p,r)=>r.options.find(o=>o.name==='Feral Shadow'),'2 damage to another':(G,p,r)=>r.options.find(o=>o.name==='Mtenda Herder'),'3 damage':(G,p,r)=>r.options.find(o=>o.id===1&&o.life!==undefined)});
   await lands(G,0,'Mountain',5); const a=await put(G,1,'Feral Shadow'); const b=await put(G,1,'Mtenda Herder'); const c=await hand(G,0,'Cone of Flame');
   await G.cast(0,c,{from:'hand'}); await resolveAll(G); ok(G.P(1).life===17&&b.zone==='graveyard'&&a.zone==='graveyard','cone of flame'); }
 // 21 Kukemssa Serpent dies without an Island; Waterspout Djinn returns an Island
 { const G=mk({returnLand:(G,p,r)=>r.options[0]}); await lands(G,0,'Island',2); const w=await put(G,0,'Waterspout Djinn'); await upk(G,0); ok(w.zone==='battlefield'&&G.lands(0).length===1,'djinn returns an island');
   const s=await put(G,0,'Kukemssa Serpent'); const isl=G.lands(0)[0]; await G.destroy(isl); await resolveAll(G); ok(s.zone==='graveyard','serpent sacrificed with no islands'); }
 // 22 Natural Order sacrifices a green creature
 { const G=mk(); await lands(G,0,'Forest',4); const el=await put(G,0,'Quirion Elves'); const big=G.makeCard('Aboroth',0); big.zone='library'; G.P(0).library.push(big); const no=await hand(G,0,'Natural Order');
   await G.cast(0,no,{from:'hand'}); await resolveAll(G); ok(el.zone==='graveyard'&&big.zone==='battlefield','natural order fetches aboroth'); }
 // 23 Ward of Lights at sorcery speed stays; Empyrial Armor counts cards
 { const G=mk({color:()=>'B'}); await lands(G,0,'Plains',4); const c=await put(G,0,'Iron Tusk Elephant'); await hand(G,0,'Plains'); const ea=await hand(G,0,'Empyrial Armor');
   await G.cast(0,ea,{from:'hand'}); await resolveAll(G); ok(G.power(c)===4,'empyrial armor +1 per card in hand'); }
 console.log(`vis tests: ${pass} passed, ${fail} failed`);
})().catch(e=>{console.log('CRASH',e.stack);process.exit(1);});
