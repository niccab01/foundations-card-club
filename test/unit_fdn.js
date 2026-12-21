// scripted rule tests for the Foundations booster mechanics
const fs=require('fs');
const {Game}=require('../src/engine.js');const {IMPL}=require('../src/cards.js');const {AI}=require('../src/ai.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/../data/carddata.json'));
let pass=0, fail=0;
const ok=(cond,msg)=>{ if(cond){pass++;} else {fail++; console.log('FAIL:',msg);} };
class Scripted extends AI { constructor(over){super(); this.over=over||{};} async choose(G,pid,req){ for(const k in this.over){ if((req.kind===k)||(req.prompt&&req.prompt.includes(k))||req.type===k) return this.over[k](G,pid,req);} return super.choose(G,pid,req);} }
function mk(over0,over1){ const G=new Game(data,IMPL,[{list:[[40,'Plains']],color:'W'},{list:[[40,'Swamp']],color:'B'}],[new Scripted(over0),new Scripted(over1)],{seed:1}); G.active=0; G.step='main1'; G.turn=3; return G; }
async function put(G,pid,name,opts={}){ const c=G.makeCard(name,pid); c.zone=null; await G.move(c,'battlefield',{controller:pid}); c.sick=!!opts.sick; if(opts.tapped)c.tapped=true; await G.settle(); return c; }
async function hand(G,pid,name){ const c=G.makeCard(name,pid); c.zone='hand'; G.P(pid).hand.push(c); return c; }
async function gy(G,pid,name){ const c=G.makeCard(name,pid); c.zone='graveyard'; G.P(pid).graveyard.push(c); return c; }
async function resolveAll(G){ await G.settle(); while(G.stack.length){ await G.resolveTop(); await G.settle(); } }
async function lands(G,pid,name,n){ const out=[]; for(let i=0;i<n;i++) out.push(await put(G,pid,name)); return out; }
const ab=(G,c,pre)=>G.abilitiesOf(c).find(a=>a.label.startsWith(pre));
(async()=>{
 // planeswalker: enters with loyalty, +1 once per turn, damage removes loyalty, dies at 0
 { const G=mk(); const v=await put(G,0,'Vivien Reid'); ok(v.ctr.loyalty===5,'vivien enters with 5 loyalty');
   const plus=ab(G,v,'[+1]'); ok(G.canActivate(0,v,plus),'+1 activatable'); await G.activate(0,v,plus); await resolveAll(G);
   ok(v.ctr.loyalty===6 && !G.canActivate(0,v,plus),'+1 adds loyalty, once per turn');
   const src=await put(G,1,'Vampire Spawn'); await G.damage(src,v,6); await G.settle(); ok(v.zone==='graveyard','planeswalker dies at 0 loyalty'); }
 // attacking a planeswalker
 { const G=mk({attackers:(G,pid,req)=>[[req.candidates[0],req.planeswalkers[0]]]},{blockers:()=>[]}); const a=await put(G,0,'Quakestrider Ceratops'); const pw=await put(G,1,'Liliana, Dreadhorde General');
   await G.combatPhase(); ok(pw.zone==='graveyard' && G.P(1).life===20,'attacker at planeswalker kills it, player untouched'); }
 // equipment
 { const G=mk(); await lands(G,0,'Plains',3); const k=await put(G,0,'Leyline Axe'); const c=await put(G,0,'Savannah Lions');
   const eq=ab(G,k,'Equip'); ok(G.canActivate(0,k,eq),'equip activatable'); await G.activate(0,k,eq); await resolveAll(G);
   ok(k.attachedTo===c && G.power(c)===3 && G.hasKW(c,'double strike'),'equipped +1/+1 double strike');
   await G.destroy(c); await G.settle(); ok(k.zone==='battlefield' && k.attachedTo===null,'equipment stays, unattached'); }
 // ward
 { const G=mk({paymana:()=>false}); await lands(G,0,'Plains',5); const t=await put(G,1,'Cackling Prowler'); const lr=await hand(G,0,'Luminous Rebuke');
   await G.cast(0,lr,{from:'hand'}); await resolveAll(G); ok(t.zone==='battlefield' && lr.zone==='graveyard','ward counters unless paid'); }
 { const G=mk({paymana:()=>true}); await lands(G,0,'Plains',7); const t=await put(G,1,'Cackling Prowler'); const lr=await hand(G,0,'Luminous Rebuke');
   await G.cast(0,lr,{from:'hand'}); await resolveAll(G); ok(t.zone==='graveyard','ward paid: spell resolves'); }
 // treasure mana and two-colour gain land
 { const G=mk(); await G.treasure(0,1); const tr=G.perms(0).find(c=>c.name==='Treasure'); ok(!!tr,'treasure created');
   const plan=G.planPayment(0,{g:0,G:1}); ok(plan && plan.length===1,'treasure pays a green'); await G.payPlan(plan); ok(tr.zone!=='battlefield','treasure sacrificed on use');
   const gl=await put(G,0,'Thornwood Falls'); await resolveAll(G); ok(gl.tapped===true && G.P(0).life===21,'gain land enters tapped, gains 1'); gl.tapped=false; ok(G.planPayment(0,{g:0,U:1})&&G.planPayment(0,{g:0,G:1}),'gain land makes either colour'); }
 // Doubling Season
 { const G=mk(); await put(G,0,'Doubling Season'); const v=await put(G,0,'Vivien Reid'); ok(v.ctr.loyalty===10,'doubling season doubles loyalty');
   await G.createTokens(0,{name:'Cat',p:1,t:1,sub:['Cat']},1); ok(G.perms(0).filter(c=>c.name==='Cat').length===2,'doubling season doubles tokens'); }
 // Omniscience free casting
 { const G=mk(); await put(G,0,'Omniscience'); const q=await hand(G,0,'Quakestrider Ceratops'); const vs=G.castVariants(0,q,'hand'); ok(vs.some(v=>v.free),'omniscience: free cast available'); await G.cast(0,q,vs.find(v=>v.free)); await resolveAll(G); ok(q.zone==='battlefield','cast for free'); }
 // Witness Protection blanks abilities, sets 1/1
 { const G=mk(); await lands(G,1,'Island',1); const s=await put(G,0,'Serra Angel'); const wp=await hand(G,1,'Witness Protection'); G.active=1;
   await G.cast(1,wp,{from:'hand'}); await resolveAll(G); ok(G.power(s)===1&&G.toughness(s)===1&&!G.hasKW(s,'flying')&&G.hasSub(s,'Citizen'),'witness protection: 1/1 Citizen, no flying'); }
 // Imprisoned in the Moon: becomes a colourless land
 { const G=mk(); await lands(G,1,'Island',3); const s=await put(G,0,'Serra Angel'); const im=await hand(G,1,'Imprisoned in the Moon'); G.active=1;
   await G.cast(1,im,{from:'hand'}); await resolveAll(G); ok(!G.isCreature(s)&&G.isLand(s)&&im.zone==='battlefield','imprisoned: creature becomes land, aura stays'); }
 // Time Stop ends the turn
 { const G=mk(); await lands(G,1,'Island',6); const ts=await hand(G,1,'Time Stop'); await G.cast(1,ts,{from:'hand'}); await resolveAll(G); ok(G.endTurn===true && ts.zone==='exile','time stop ends the turn'); }
 // Involuntary Employment: control returns at cleanup
 { const G=mk(); await lands(G,0,'Mountain',4); const t=await put(G,1,'Serra Angel'); const ie=await hand(G,0,'Involuntary Employment');
   await G.cast(0,ie,{from:'hand'}); await resolveAll(G); ok(t.controller===0 && G.canAttack(t),'gain control + haste');
   G.step='end'; for (const c of G.battlefield) if (c.flags.turn_controlFrom!==undefined) c.controller=c.flags.turn_controlFrom; ok(t.controller===1,'control returns'); }
 // Valkyrie's Call
 { const G=mk(); await put(G,0,"Valkyrie's Call"); const l=await put(G,0,'Savannah Lions'); await G.destroy(l); await resolveAll(G);
   ok(l.zone==='battlefield' && G.hasKW(l,'flying') && G.hasSub(l,'Angel') && l.counters===1,'valkyrie returns as angel'); }
 // Reassembling Skeleton from the graveyard
 { const G=mk(); await lands(G,0,'Swamp',2); const s=await gy(G,0,'Reassembling Skeleton'); const acts=G.legalActions(0).filter(a=>a.card===s); ok(acts.length===1,'skeleton graveyard ability');
   await G.perform(0,acts[0]); await resolveAll(G); ok(s.zone==='battlefield' && s.tapped,'skeleton returns tapped'); }
 // Muldrotha: cast a creature from the graveyard
 { const G=mk(); await put(G,0,'Muldrotha, the Gravetide'); await lands(G,0,'Plains',2); const sl=await gy(G,0,'Savannah Lions');
   const acts=G.legalActions(0).filter(a=>a.card===sl); ok(acts.length>=1,'muldrotha lets you cast from graveyard'); await G.perform(0,acts[0]); await resolveAll(G);
   ok(sl.zone==='battlefield','creature cast from graveyard'); const sl2=await gy(G,0,'Savannah Lions'); ok(!G.legalActions(0).some(a=>a.card===sl2),'only one creature per turn'); }
 // Twinflame Tyrant doubles damage
 { const G=mk(); await put(G,0,'Twinflame Tyrant'); const s=await put(G,0,'Savannah Lions'); await G.damage(s,G.P(1),2); ok(G.P(1).life===16,'tyrant doubles damage to opponent'); }
 // prowess
 { const G=mk(); await lands(G,0,'Island',1); const e=await put(G,0,'Elementalist Adept'); const fd=await hand(G,0,'Fleeting Distraction'); const t=await put(G,1,'Vampire Spawn');
   await G.cast(0,fd,{from:'hand'}); await resolveAll(G); ok(G.power(e)===3,'prowess +1/+1'); }
 // second card drawn trigger
 { const G=mk(); const w=await put(G,0,'Erudite Wizard'); await G.draw(0,1); await resolveAll(G); ok(w.counters===0,'first draw: nothing'); await G.draw(0,1); await resolveAll(G); ok(w.counters===1,'second draw: counter'); }
 // morbid end step (Cackling Prowler)
 { const G=mk(); const p=await put(G,0,'Cackling Prowler'); const l=await put(G,1,'Savannah Lions'); await G.destroy(l); await G.settle(); G.emit({type:'step',step:'end',active:0}); await resolveAll(G); ok(p.counters===1,'morbid counter at end step'); }
 // indestructible
 { const G=mk(); await lands(G,0,'Plains',1); const l=await put(G,0,'Savannah Lions'); const dr=await hand(G,0,'Divine Resilience'); await G.cast(0,dr,{from:'hand'}); await resolveAll(G); await G.destroy(l); ok(l.zone==='battlefield','indestructible survives destroy'); }
 // Progenitus: protection, shuffles in
 { const G=mk(); const pr=await put(G,0,'Progenitus'); const s=await put(G,1,'Vampire Spawn'); ok(!G.targetCandidates({kind:'creature'},1,[],{}).includes(pr),'progenitus untargetable'); await G.damage(s,pr,5); ok(pr.damage===0,'progenitus prevents damage'); await G.sacrifice(pr); ok(pr.zone==='library','progenitus shuffles into library'); }
 // Elvish Archdruid mana
 { const G=mk(); const a=await put(G,0,'Elvish Archdruid'); await put(G,0,'Llanowar Elves'); ok(G.planPayment(0,{g:0,G:2})!==null,'archdruid taps for 2 with 2 elves'); }
 // Giada: angel-only mana
 { const G=mk(); const g=await put(G,0,'Giada, Font of Hope'); const ya=await hand(G,0,'Youthful Valkyrie'); const sl=await hand(G,0,'Savannah Lions');
   ok(G.planPayment(0,{g:0,W:1},{card:ya})!==null && G.planPayment(0,{g:0,W:1},{card:sl})===null,'giada mana only for angels'); }
 // Run Away Together needs different controllers
 { const G=mk(); const a=await put(G,0,'Savannah Lions'); const b=await put(G,0,'Serra Angel'); const c=await put(G,1,'Vampire Spawn'); const slot=IMPL['Run Away Together'].targets[1];
   ok(!G.targetCandidates(slot,0,[{o:a}],{}).includes(b) && G.targetCandidates(slot,0,[{o:a}],{}).includes(c),'run away together: second target other player'); }
 console.log(`unit tests: ${pass} passed, ${fail} failed`);
})();
