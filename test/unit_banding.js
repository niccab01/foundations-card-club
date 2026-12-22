// Banding (CR 702.22) tests: node test/unit_banding.js
const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
let pass=0, fail=0;
const ok=(cond,msg)=>{ if(cond){pass++;} else {fail++; console.log('FAIL:',msg);} };
// answers by request type or kind (or prompt text); anything else goes to the normal AI
class Scripted extends AI { constructor(over){super(); this.over=over||{}; this.asked=[];} async choose(G,pid,req){ this.asked.push(req.kind||req.type); for(const k in this.over){ if(req.type===k||req.kind===k||(req.prompt&&req.prompt.includes(k))) return this.over[k](G,pid,req);} return super.choose(G,pid,req);} }
function mk(over0,over1){
  const G=new Game(data,IMPL,[{list:[[40,'Plains']],color:'W'},{list:[[40,'Swamp']],color:'B'}],[new Scripted(over0),new Scripted(over1)],{seed:1});
  G.active=0; G.step='main1'; G.turn=3; return G;
}
async function put(G,pid,name){ const c=G.makeCard(name,pid); c.zone=null; await G.move(c,'battlefield',{controller:pid}); c.sick=false; await G.settle(); return c; }
const names=(l)=>l.map(c=>c.name).sort().join(',');
const pass_=()=>({kind:'pass'});
(async()=>{
 // 1 a band of a flyer (banding) and a ground creature: a ground blocker of the ground one blocks the flyer too (702.22h)
 { const G=mk({attackers:(G,p,r)=>r.candidates, bandLead:(G,p,r)=>r.options.find(c=>c.name==='Teremko Griffin'), bandMember:(G,p,r)=>r.options.find(c=>c.name==='Mtenda Herder')||null, priority:pass_},
             {blockers:(G,p,r)=>[[r.candidates[0], r.attackers.find(a=>a.name==='Mtenda Herder')]], priority:pass_});
   const t=await put(G,0,'Teremko Griffin'), h=await put(G,0,'Mtenda Herder'), w=await put(G,1,'Wall of Corpses');
   ok(!G.canBlockThis(w,t),'the wall cannot block the flyer on its own');
   let seen=null; const orig=G.combatDamage.bind(G); G.combatDamage=async(fs)=>{ seen=G.combat.attackers.map(e=>[e.c.name,e.blockers.map(b=>b.name).join('+'),e.band]); return orig(fs); };
   await G.combatPhase();
   ok(seen&&seen.every(x=>x[1]==='Wall of Corpses')&&seen[0][2]===seen[1][2]&&seen[0][2]!==undefined,'blocking one member blocks the whole band: '+JSON.stringify(seen));
   ok(G.P(1).life===20,'no band damage gets through');
 }
 // 2 forming bands: at most one creature without banding per band
 { const G=mk({attackers:(G,p,r)=>r.candidates, priority:pass_}); const t=await put(G,0,'Teremko Griffin'); const a=await put(G,0,'Mtenda Herder'); const b=await put(G,0,'Femeref Knight');
   G.combat={attackers:[t,a,b].map(c=>({c,blockers:[],target:null}))};
   let opts=null; G.agents[0].over.bandLead=(G,p,r)=>t; G.agents[0].over.bandMember=(G,p,r)=>{ if(!opts){opts=r.options.slice(); return a;} opts2=r.options.slice(); return null; }; let opts2=null;
   await G.formBands(0);
   ok(names(opts)==='Femeref Knight,Mtenda Herder','either non-bander can join first'); ok(opts2===null,'once one non-bander joins, the other cannot (no second question)');
   ok(G.combat.attackers[0].band===G.combat.attackers[1].band&&G.combat.attackers[2].band===undefined,'band recorded'); }
 // 3 two creatures with banding plus one without is a legal band
 { const G=mk(); const t1=await put(G,0,'Teremko Griffin'), t2=await put(G,0,'Teremko Griffin'), h=await put(G,0,'Mtenda Herder');
   G.combat={attackers:[t1,t2,h].map(c=>({c,blockers:[],target:null}))};
   G.agents[0].over.bandLead=(G,p,r)=>t1; let n=0; G.agents[0].over.bandMember=(G,p,r)=>{ n++; return n===1?t2:(n===2?h:null); };
   await G.formBands(0); ok(new Set(G.combat.attackers.map(e=>e.band)).size===1&&G.combat.attackers[0].band!==undefined,'banders + one non-bander band together'); }
 // 4 702.22k: a blocker of a band has its damage assigned by the attacking player (onto the toughest member)
 { const G=mk({priority:pass_},{priority:pass_}); const t=await put(G,0,'Teremko Griffin'), e=await put(G,0,'Iron Tusk Elephant'), b=await put(G,1,'Bay Falcon'); // falcon 1/1 flying
   const big=await put(G,1,'Feral Shadow'); // 2/1 flyer
   G.combat={attackers:[{c:t,blockers:[big],band:0,blocked:true},{c:e,blockers:[big],band:0,blocked:true}]};
   await G.combatDamage(false); await G.settle();
   ok(t.zone==='battlefield'&&e.zone==='battlefield'&&t.damage+e.damage===2,'attacker splits the blocker\'s 2 damage so the griffin survives');
   ok(big.zone==='graveyard','the band kills the blocker'); }
 // 5 702.22j: attacker blocked by a creature with banding: the defender divides its damage among the blockers
 { const G=mk({priority:pass_},{priority:pass_}); const a=await put(G,0,'Talruum Minotaur'); // 3/3
   const t=await put(G,1,'Teremko Griffin'), e=await put(G,1,'Iron Tusk Elephant');
   G.combat={attackers:[{c:a,blockers:[t,e],blocked:true}]}; await G.combatDamage(false); await G.settle();
   ok(t.zone==='battlefield'&&e.zone==='battlefield','defender splits 3 damage so neither blocker dies ('+t.damage+'+'+e.damage+')'); ok(a.zone==='graveyard','minotaur dies to 5 damage'); }
 // 6 banding stops trample: Spirit of the Night blocked by Teremko Griffin deals nothing to the player
 { const G=mk({priority:pass_},{priority:pass_}); const s=await put(G,0,'Spirit of the Night'); const t=await put(G,1,'Teremko Griffin');
   G.combat={attackers:[{c:s,blockers:[t],blocked:true}]}; await G.combatDamage(false); await G.settle();
   ok(G.P(1).life===20&&t.zone==='graveyard','all trample damage goes to the banding blocker'); }
 // 7 without banding, trample still goes through
 { const G=mk({priority:pass_},{priority:pass_}); const s=await put(G,0,'Spirit of the Night'); const f=await put(G,1,'Bay Falcon');
   G.combat={attackers:[{c:s,blockers:[f],blocked:true}]}; await G.combatDamage(false); await G.settle(); ok(G.P(1).life===15,'ordinary block: 5 tramples over'); }
 // 8 a human-style chooser is asked for the split, in order, and the last creature gets the rest
 { const G=mk({priority:pass_},{priority:pass_, bandDamage:(G,p,r)=>r.target.name==='Teremko Griffin'?1:0}); const a=await put(G,0,'Talruum Minotaur');
   const t=await put(G,1,'Teremko Griffin'), e=await put(G,1,'Iron Tusk Elephant');
   G.combat={attackers:[{c:a,blockers:[t,e],blocked:true}]}; await G.combatDamage(false); await G.settle();
   ok(t.damage===1&&e.damage===2,'scripted split 1/2 respected'); ok(G.agents[1].asked.filter(k=>k==='bandDamage').length===1,'asked once for two blockers'); }
 // 9 removed from combat -> out of the band (702.22f)
 { const G=mk(); const t=await put(G,0,'Teremko Griffin'), h=await put(G,0,'Mtenda Herder');
   G.combat={attackers:[{c:t,blockers:[],band:0},{c:h,blockers:[],band:0}]}; ok(G.bandMates(t).length===2,'two in the band');
   await G.phaseOut(h,true); ok(G.bandMates(t).length===1&&G.bandsOf().length===0,'phased-out member leaves the band'); }
 // 10 the defending AI blocks a band only when it survives the whole band's damage
 { const G=mk(); const t=await put(G,0,'Teremko Griffin'), h=await put(G,0,'Mtenda Herder'); const w=await put(G,1,'Blistering Barrier'); // 5/2 wall
   G.combat={attackers:[{c:t,blockers:[],band:0},{c:h,blockers:[],band:0}]};
   const res=new AI().blockers(G,1,[t,h],[w]); ok(res.length===1&&res[0][1]===h,'AI declares one block on the band (on the member it can block)');
   const G2=mk(); const t2=await put(G2,0,'Teremko Griffin'), e2=await put(G2,0,'Iron Tusk Elephant'); const b2=await put(G2,1,'Breathstealer'); // 2/2
   G2.combat={attackers:[{c:t2,blockers:[],band:0},{c:e2,blockers:[],band:0}]};
   const r2=new AI().blockers(G2,1,[t2,e2],[b2]); ok(r2.length===0,'AI does not throw a 2/2 in front of a 2/2 + 3/3 band'); }
 // 11 the attacking AI bands the griffin with a tougher partner when a blocker could kill only the griffin
 { const G=mk(); const t=await put(G,0,'Teremko Griffin'), z=await put(G,0,'Ekundu Griffin'); const f=await put(G,1,'Feral Shadow');
   G.combat={attackers:[{c:t,blockers:[],target:null},{c:z,blockers:[],target:null}]}; await G.formBands(0);
   ok(G.combat.attackers.every(e=>e.band===undefined),'two 2/2 flyers vs a 2/1 flyer: no reason to band');
   const G2=mk(); const t2=await put(G2,0,'Teremko Griffin'), m2=await put(G2,0,'Melesse Spirit'); await put(G2,1,'Feral Shadow');
   G2.combat={attackers:[{c:t2,blockers:[],target:null},{c:m2,blockers:[],target:null}]}; await G2.formBands(0);
   ok(G2.combat.attackers.every(e=>e.band===0),'griffin bands with the 3/3 angel against a 2-power flyer'); }
 // 12 full games with the Jungle Jam deck (two Teremko Griffins) run clean is covered by test/sim_new.js
 console.log(`banding tests: ${pass} passed, ${fail} failed`);
})().catch(e=>{console.error(e); process.exit(1);});
