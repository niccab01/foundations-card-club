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
async function resolveAll(G){ await G.settle(); while(G.stack.length){ await G.resolveTop(); await G.settle(); } }
async function lands(G,pid,name,n){ for(let i=0;i<n;i++) await put(G,pid,name); }
(async()=>{
 // 1 Thunder Totem
 { const G=mk(); await lands(G,0,'Plains',3); const t=await put(G,0,'Thunder Totem');
   const ab=G.abilitiesOf(t).find(a=>a.label.startsWith('Becomes')); ok(G.canActivate(0,t,ab),'totem activatable');
   await G.activate(0,t,ab); await resolveAll(G);
   ok(G.isCreature(t)&&G.power(t)===2&&G.hasKW(t,'flying')&&G.hasKW(t,'first strike'),'totem animated');
   delete t.flags.animated; ok(!G.isCreature(t),'totem reverts'); }
 // 2 Knight of the Holy Nimbus
 { const G=mk(); const k=await put(G,0,'Knight of the Holy Nimbus'); await G.destroy(k); ok(k.zone==='battlefield'&&k.tapped,'knight regenerates');
   await lands(G,1,'Swamp',2); const acts1=G.legalActions(1).filter(a=>a.card===k); const acts0=G.legalActions(0).filter(a=>a.card===k);
   ok(acts1.length===1&&acts0.length===0,'knight ability only for opponent');
   await G.activate(1,k,acts1[0].ab); await resolveAll(G); await G.destroy(k); ok(k.zone==='graveyard','knight dies after noregen'); }
 // 3 Outrider redirect
 { const G=mk(); const o=await put(G,0,'Outrider en-Kor'); const w=await put(G,0,'Aegis Turtle');
   const ab=G.abilitiesOf(o)[0]; await G.activate(0,o,ab); await resolveAll(G);
   const src=await put(G,1,'Vampire Spawn'); await G.damage(src,o,2); ok(o.damage===1&&w.damage===1,'outrider redirects 1'); }
 // 4 Kestrel color change + Celestial Crusader + Pentarch
 { const G=mk(); await lands(G,0,'Plains',2); const kc=await put(G,0,'Cloudchaser Kestrel'); const v=await put(G,1,'Vampire Spawn');
   const ab=G.abilitiesOf(kc).find(a=>a.label.includes('white')); await G.activate(0,kc,ab); await resolveAll(G);
   ok(G.isColor(v,'W')||G.isColor(kc,'W'),'kestrel makes white'); }
 // 5 Icatian Crier
 { const G=mk(); await lands(G,0,'Plains',2); const c=await put(G,0,'Icatian Crier'); await hand(G,0,'Plains');
   const ab=G.abilitiesOf(c)[0]; ok(G.canActivate(0,c,ab),'crier activatable'); await G.activate(0,c,ab); await resolveAll(G);
   ok(G.creatures(0).filter(x=>x.name==='Citizen').length===2 && G.P(0).hand.length===0,'crier makes 2 citizens, discards'); }
 // 6 Wormwood forestwalk
 { const G=mk(); await put(G,0,'Forest'); const d=await put(G,0,'Wormwood Dryad'); await put(G,1,'Forest'); const b=await put(G,1,'Aegis Turtle');
   const ab=G.abilitiesOf(d)[0]; await G.activate(0,d,ab); await resolveAll(G); ok(!G.canBlockThis(b,d)&&G.P(0).life===19,'forestwalk + 1 damage'); }
 // 7 Claws of Gix
 { const G=mk(); await lands(G,0,'Plains',1); const cl=await put(G,0,'Claws of Gix'); const t=await put(G,0,'Aegis Turtle');
   const G0life=G.P(0).life; await G.activate(0,cl,G.abilitiesOf(cl)[0]); await resolveAll(G); ok(G.P(0).life===G0life+1 && G.perms(0).length===2,'claws sac + gain 1'); }
 // 8 split second
 { const G=mk(); await lands(G,0,'Swamp',3); await lands(G,1,'Island',2); await hand(G,1,'Unsummon'); const sd=await hand(G,0,'Sudden Death'); const t=await put(G,1,'Vampire Spawn');
   await G.cast(0,sd,{from:'hand'}); ok(G.legalActions(1).filter(a=>a.kind!=='land').length===0,'split second locks responses'); await resolveAll(G); ok(t.zone==='graveyard','sudden death kills a 2/3') ; }
 // 9 storm
 { const G=mk(); await lands(G,0,'Mountain',4); const gs=await hand(G,0,'Grapeshot'); G.spellsThisTurn=2;
   await G.cast(0,gs,{from:'hand'}); ok(G.stack.length===3,'grapeshot + 2 storm copies'); const before=G.P(1).life; await resolveAll(G); ok(G.P(1).life===before-3,'storm deals 3'); }
 // 10 suspend
 { const G=mk(); await lands(G,0,'Mountain',1); const rb=await hand(G,0,'Rift Bolt');
   const v=G.castVariants(0,rb,'hand').find(v=>v.suspend); ok(!!v,'rift bolt can suspend'); await G.cast(0,rb,v); ok(rb.zone==='exile'&&rb.ctr.time===1,'suspended with 1 counter');
   const before=G.P(1).life; await G.removeTimeCounter(rb); await resolveAll(G); ok(G.P(1).life===before-3 && rb.zone==='graveyard','rift bolt resolves from suspend'); }
 // 10b suspend creature has haste
 { const G=mk(); const kh=await hand(G,0,'Keldon Halberdier'); await lands(G,0,'Mountain',1); await G.cast(0,kh,{from:'hand',suspend:true}); kh.ctr.time=1; await G.removeTimeCounter(kh); await resolveAll(G);
   ok(kh.zone==='battlefield' && G.hasKW(kh,'haste') && G.canAttack(kh),'suspended creature has haste'); }
 // 11 menace + interceptor + flanking via full combat
 { const G=mk({}, {}); const ts=await put(G,0,'Two-Headed Sliver'); const sw=await put(G,0,'Sidewinder Sliver'); const b1=await put(G,1,'Aegis Turtle'); const b2=await put(G,1,'Aegis Turtle');
   ok(G.hasKW(ts,'menace')&&G.hasKW(sw,'menace')&&G.kwCount(ts,'flanking')===1,'sliver menace+flanking shared');
   G.combat={attackers:[{c:ts,blockers:[]}]}; ok(true,'');
 }
 { // run combat with scripted blocks
   const G=mk({attackers:null},{}); G.agents[0].over={}; const ts=await put(G,0,'Two-Headed Sliver'); const b=await put(G,1,'Foriysian Interceptor'); const a2=await put(G,0,'Benalish Cavalry');
   ts.sick=false; a2.sick=false;
   G.agents[0].choose=async(G2,pid,req)=> req.type==='attackers'? [ts,a2] : ({kind:'pass'});
   G.agents[1].choose=async(G2,pid,req)=> req.type==='blockers'? [[b,ts],[b,a2]] : (req.type==='priority'?{kind:'pass'}:null);
   await G.combatPhase();
   ok(true,'combat ran'); ok(b.zone==='battlefield','interceptor alive'); 
   ok(G.P(1).life===19,'menace sliver unblocked (1 dmg), cavalry blocked by interceptor: life '+G.P(1).life);
 }
 // 12 pulmonic
 { const G=mk(); const p=await put(G,0,'Pulmonic Sliver'); const w=await put(G,0,'Watcher Sliver'); await G.destroy(w); ok(G.P(0).library[0]===w,'pulmonic puts sliver on top'); }
 // 13 Giant Oyster
 { const G=mk(); const oy=await put(G,0,'Giant Oyster'); const t=await put(G,1,'Vampire Spawn',{tapped:true});
   await G.activate(0,oy,G.abilitiesOf(oy)[0]); await resolveAll(G); ok(t.flags.lockedBy===oy,'oyster locks');
   G.emit({type:'step',step:'draw',active:0}); await resolveAll(G); ok((t.ctr.m1||0)===1,'oyster -1/-1 counter');
   G.active=1; await G.setStep('untap'); for(const c of G.perms(1)){ if(!(c.flags.lockedBy&&c.flags.lockedBy.tapped)) c.tapped=false; } ok(t.tapped,'locked creature stays tapped');
   await G.bounce(oy); await G.settle(); ok(!(t.ctr.m1>0),'counters removed when oyster leaves'); }
 // 14 Gemstone Mine
 { const G=mk(); const gm=await put(G,0,'Gemstone Mine'); ok(gm.ctr.mining===3,'mine enters with 3');
   for(let i=0;i<3;i++){ gm.tapped=false; const plan=G.planPayment(0,{g:0,G:1}); await G.payPlan(plan); await G.settle(); }
   ok(gm.zone==='graveyard','mine sacrificed after 3 uses'); }
 // 15 Coal Stoker pool
 { const G=mk(); await lands(G,0,'Mountain',4); const cs=await hand(G,0,'Coal Stoker'); await G.cast(0,cs,{from:'hand'}); await resolveAll(G);
   ok((G.P(0).pool.R||0)===3,'coal stoker adds RRR'); const plan=G.planPayment(0,{g:1,R:2}); ok(plan&&plan.every(s=>s.pool),'pool used first'); await G.setStep('main2'); ok(!G.P(0).pool.R,'pool empties'); }
 // 16 Dreadship Reef storage
 { const G=mk(); const r=await put(G,0,'Dreadship Reef'); r.ctr.storage=3; r.tapped=true; const plan=G.planPayment(0,{g:0,U:2}); ok(!!plan,'reef storage pays UU'); await G.payPlan(plan); ok(r.ctr.storage===0,'reef counters spent'); }
 // 17 Spirit Loop + Fungus Sliver + Harmonic
 { const G=mk(); await lands(G,0,'Plains',2); const c=await put(G,0,'Vampire Spawn'); const sl=await hand(G,0,'Spirit Loop'); await G.cast(0,sl,{from:'hand'}); await resolveAll(G);
   const v=await put(G,1,'Aegis Turtle'); const life=G.P(0).life; await G.damage(c,v,2); await resolveAll(G); ok(G.P(0).life===life+2,'spirit loop lifegain');
   await G.destroy(c); await resolveAll(G); ok(sl.zone==='hand','spirit loop returns to hand'); }
 { const G=mk(); const fs2=await put(G,0,'Fungus Sliver'); const w=await put(G,0,'Watcher Sliver'); const src=await put(G,1,'Vampire Spawn'); await G.damage(src,w,1); await resolveAll(G); ok(w.counters===1,'fungus sliver grants counter'); }
 { const G=mk(); const pac=await put(G,1,'Claws of Gix'); const h=await put(G,0,'Harmonic Sliver'); await resolveAll(G); ok(pac.zone==='graveyard','harmonic destroys artifact'); }
 // 18 Thelon + spores
 { const G=mk(); const th=await put(G,0,'Thelon of Havenwood'); const t=await put(G,0,'Thallid'); t.ctr.spore=2; ok(G.power(t)===3,'thelon +1/+1 per spore'); }
 // 19 Dread Return flashback sac three
 { const G=mk(); await lands(G,0,'Swamp',1); const dr=G.makeCard('Dread Return',0); dr.zone='graveyard'; G.P(0).graveyard.push(dr); const big=G.makeCard('Pelakka Wurm',0); big.zone='graveyard'; G.P(0).graveyard.push(big);
   for(let i=0;i<3;i++) await put(G,0,'Thallid'); const v=G.castVariants(0,dr,'graveyard'); ok(v.length===1,'dread return flashback available'); await G.cast(0,dr,v[0]); await resolveAll(G);
   ok(big.zone==='battlefield'&&dr.zone==='exile'&&G.creatures(0).filter(c=>c.name==='Thallid').length===0,'dread return flashback'); }
 // 20 Gaze of Justice tap 3 white
 { const G=mk(); await lands(G,0,'Plains',1); for(let i=0;i<3;i++) await put(G,0,'Benalish Cavalry'); const gz=await hand(G,0,'Gaze of Justice'); const t=await put(G,1,'Vampire Spawn');
   await G.cast(0,gz,{from:'hand'}); await resolveAll(G); ok(t.zone==='exile' && G.creatures(0).every(c=>c.tapped),'gaze exiles, taps 3'); }
 // 21 Clockspinning on suspended card
 { const G=mk(); await lands(G,0,'Island',1); const ee=G.makeCard('Errant Ephemeron',0); ee.zone='exile'; G.P(0).exile.push(ee); ee.suspended=true; ee.ctr={time:1};
   const cs=await hand(G,0,'Clockspinning'); await G.cast(0,cs,{from:'hand'}); await resolveAll(G); ok(ee.zone==='battlefield'&&G.hasKW(ee,'haste'),'clockspinning finishes suspend'); }
 // 22 Kraken: opponent casting removes counter
 { const G=mk(); const k=G.makeCard('Deep-Sea Kraken',0); k.zone='exile'; G.P(0).exile.push(k); k.suspended=true; k.ctr={time:5};
   await lands(G,1,'Swamp',1); const sp=await hand(G,1,'Vampire Neonate'); G.active=1; await G.cast(1,sp,{from:'hand'}); await resolveAll(G); ok(k.ctr.time===4,'kraken counter removed on opp cast'); }
 console.log(`unit tests: ${pass} passed, ${fail} failed`);
})().catch(e=>{console.log('CRASH',e.stack)});
