// Urza's Legacy / Urza's Destiny card unit tests: node test/unit_ulg.js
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
 // 1 manland: Treetop Village becomes a 3/3 trample Ape until end of turn, still a land
 { const G=mk(); const v=await put(G,0,'Treetop Village'); await lands(G,0,'Forest',2); v.tapped=false;
   await G.activate(0,v,ab(G,v,'Becomes')); await resolveAll(G); ok(G.isCreature(v)&&G.isLand(v)&&G.power(v)===3&&G.hasKW(v,'trample'),'treetop village animates');
   await G.cleanup?await G.cleanup():(()=>{for(const c of G.battlefield){for(const k in c.flags) if(k.startsWith('turn_')) delete c.flags[k]; if(c.flags.animated&&c.flags.animated.eot) delete c.flags.animated;}})();
   ok(!G.isCreature(v),'back to a land after the turn'); }
 // 2 Treacherous Link: damage to the creature hits its controller
 { const G=mk(); const t=await put(G,1,'Iron Tusk Elephant'); const l=await putAura(G,0,'Treacherous Link',t); const src=await put(G,0,'Feral Shadow');
   await G.damage(src,t,3); ok(t.damage===0&&G.P(1).life===17,'link redirects to controller'); }
 // 3 Fatigue: skip the next draw
 { const G=mk(); await lands(G,0,'Island',2); const f=await hand(G,0,'Fatigue'); await G.cast(0,f,{from:'hand'}); await resolveAll(G); ok(G.P(1).skipDraw===1,'fatigue sets skipDraw'); }
 // 4 Exhaustion: creatures and lands stay tapped once
 { const G=mk(); await lands(G,0,'Island',3); const e=await put(G,1,'Iron Tusk Elephant'); e.tapped=true; await lands(G,1,'Forest',2); G.lands(1).forEach(l=>l.tapped=true);
   const x=await hand(G,0,'Exhaustion'); await G.cast(0,x,{from:'hand'}); await resolveAll(G); ok(e.flags.noUntapNext&&G.lands(1).every(l=>l.flags.noUntapNext),'exhaustion marks them'); }
 // 5 Engineered Plague names the opponent's type
 { const G=mk(); await lands(G,0,'Swamp',3); const a=await put(G,1,'Mother of Runes'); const p=await hand(G,0,'Engineered Plague'); await G.cast(0,p,{from:'hand'}); await resolveAll(G); await G.settle();
   ok(p.flags.type&&(a.zone==='graveyard'||G.toughness(a)===0),'plague kills the 1/1 (type '+p.flags.type+')'); }
 // 6 Urza's Incubator: chosen type costs 2 less
 { const G=mk(); const inc=await put(G,0,"Urza's Incubator"); inc.flags.type='Goblin'; const gm=await hand(G,0,'Goblin Marshal'); const c=G.spellCost(0,gm,{}); ok(c.g===2,'goblin marshal costs {2}{R}{R} with incubator'); }
 // 7 Rancor returns to hand
 { const G=mk(); const t=await put(G,0,'Iron Tusk Elephant'); const r=await putAura(G,0,'Rancor',t); ok(G.power(t)===G.toughness(t)+0&&G.hasKW(t,'trample')||G.hasKW(t,'trample'),'rancor trample');
   await G.destroy(t); await resolveAll(G); await G.settle(); await resolveAll(G); ok(r.zone==='hand','rancor back in hand'); }
 // 8 Opal Champion animates when the opponent casts a creature
 { const G=mk(); const o=await put(G,0,'Opal Champion'); await lands(G,1,'Forest',2); const e=await hand(G,1,'Elvish Herder'); await G.cast(1,e,{from:'hand'}); await resolveAll(G);
   ok(G.isCreature(o)&&G.power(o)===3&&G.hasKW(o,'first strike'),'opal champion becomes a knight'); }
 // 9 Miscalculation: counter unless {2}
 { const G=mk({paymana:()=>false}); await lands(G,0,'Island',2); await lands(G,1,'Swamp',2); const s=await hand(G,1,'Ravenous Rats'); const m=await hand(G,0,'Miscalculation');
   await G.cast(1,s,{from:'hand'}); await G.cast(0,m,{from:'hand'}); await resolveAll(G); ok(s.zone==='graveyard','miscalculation counters'); }
 // 10 Eradicate exiles every copy
 { const G=mk(); await lands(G,0,'Swamp',4); const t=await put(G,1,'Iron Tusk Elephant'); const c2=G.makeCard('Iron Tusk Elephant',1); c2.zone='library'; G.P(1).library.push(c2);
   const er=await hand(G,0,'Eradicate'); await G.cast(0,er,{from:'hand'}); await resolveAll(G); ok(t.zone==='exile'&&c2.zone==='exile','eradicate exiles both copies'); }
 // 11 Defense of the Heart
 { const G=mk(); const d=await put(G,0,'Defense of the Heart'); for(let i=0;i<3;i++) await put(G,1,'Feral Shadow'); for(const n of ['Yavimaya Wurm','Gang of Elk']){const c=G.makeCard(n,0); c.zone='library'; G.P(0).library.push(c);}
   await upk(G,0); ok(d.zone==='graveyard'&&G.creatures(0).length===2,'defense of the heart fetches two'); }
 // 12 Molten Hydra grows and fires
 { const G=mk(); const h=await put(G,0,'Molten Hydra'); await G.addCounters(h,3); await G.activate(0,h,ab(G,h,'Damage')); await resolveAll(G); ok(G.P(1).life===17&&h.counters===0,'hydra deals 3 and resets'); }
 // 13 Phyrexian Defiler
 { const G=mk(); const d=await put(G,0,'Phyrexian Defiler'); const t=await put(G,1,'Iron Tusk Elephant'); await G.activate(0,d,ab(G,d,'-3/-3')); await resolveAll(G); await G.settle(); ok(d.zone==='graveyard'&&t.zone==='graveyard','defiler trades'); }
 // 14 Body Snatcher without a creature to discard is exiled
 { const G=mk(); const b=await put(G,0,'Body Snatcher'); await resolveAll(G); ok(b.zone==='exile','body snatcher exiled with no creature to discard'); }
 // 15 Gamekeeper
 { const G=mk({gamekeeper:()=>true}); const g=await put(G,0,'Gamekeeper'); G.P(0).library.length=0; for(const n of ['Plains','Plains','Yavimaya Wurm']){const c=G.makeCard(n,0); c.zone='library'; G.P(0).library.push(c);}
   await G.destroy(g); await resolveAll(G); ok(g.zone==='exile'&&G.creatures(0).some(c=>c.name==='Yavimaya Wurm')&&G.P(0).graveyard.length===2,'gamekeeper digs for a creature'); }
 // 16 Festering Wound: counters then damage
 { const G=mk(); const t=await put(G,1,'Iron Tusk Elephant'); const w=await putAura(G,0,'Festering Wound',t); await upk(G,0); await upk(G,0); await upk(G,1); ok(G.P(1).life===18,'festering wound deals 2'); }
 // 17 Wall of Glare blocks any number
 { const G=mk(); const w=await put(G,0,'Wall of Glare'); ok(G.maxBlocks(w)>=50,'wall of glare can block many'); }
 // 18 Mother of Runes
 { const G=mk({color:()=>'R'}); const m=await put(G,0,'Mother of Runes'); const t=await put(G,0,'Iron Tusk Elephant'); await G.activate(0,m,ab(G,m,'Protection')); await resolveAll(G); ok(G.hasKW(t,'pro:R'),'mother of runes: pro red'); }
 // 19 Lone Wolf deals damage as though unblocked
 { const G=mk({asUnblocked:()=>true}); const w=await put(G,0,'Lone Wolf'); const b=await put(G,1,'Iron Tusk Elephant'); G.combat={attackers:[{c:w,blocked:true,blockers:[b]}]}; G.active=0;
   await G.combatDamage(false); await resolveAll(G); ok(G.P(1).life===18&&b.damage===0,'lone wolf hits the player'); }
 // 20 Thieving Magpie draws on damage
 { const G=mk(); const m=await put(G,0,'Thieving Magpie'); const h=G.P(0).hand.length; await G.damage(m,G.P(1),1); await resolveAll(G); ok(G.P(0).hand.length===h+1,'magpie draws'); }
 // 21 Scent of Nightshade counts other black cards
 { const G=mk(); await lands(G,0,'Swamp',2); await hand(G,0,'Swamp'); await hand(G,0,'Ravenous Rats'); await hand(G,0,'Duress'); const t=await put(G,1,'Mother of Runes'); const s=await hand(G,0,'Scent of Nightshade');
   await G.cast(0,s,{from:'hand'}); await resolveAll(G); await G.settle(); ok(t.zone==='graveyard','scent kills with 2 black cards revealed'); }
 console.log(`ulg tests: ${pass} passed, ${fail} failed`);
})().catch(e=>{console.log('CRASH',e.stack);process.exit(1);});
