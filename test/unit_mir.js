// Mirage card unit tests: node test/unit_mir.js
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
 // 1 Teferi's Drake phases out and back in with its controller's untap steps
 { const G=mk(); const d=await put(G,0,"Teferi's Drake"); d.tapped=true; await G.phasingStep(0);
   ok(d.zone==='phased'&&!G.battlefield.includes(d)&&G.creatures(0).length===0,'drake phases out');
   await G.phasingStep(1); ok(d.zone==='phased','stays out during the opponent\'s untap');
   await G.phasingStep(0); ok(d.zone==='battlefield'&&d.tapped,'drake phases back in, still tapped'); }
 // 2 an aura phases out with its creature
 { const G=mk(); const d=await put(G,0,"Teferi's Drake"); const a=await putAura(G,0,'Agility',d); await G.phasingStep(0);
   ok(a.zone==='phased','aura phases out indirectly'); await G.phasingStep(0); ok(a.zone==='battlefield'&&a.attachedTo===d&&G.power(d)===4,'aura comes back attached'); }
 // 3 Vaporous Djinn: decline to pay -> phases out
 { const G=mk({echo:()=>false}); await lands(G,0,'Island',2); const v=await put(G,0,'Vaporous Djinn');
   G.emit({type:'step',step:'upkeep',active:0}); await resolveAll(G); ok(v.zone==='phased','djinn phases out when unpaid');
   const G2=mk({echo:()=>true}); await lands(G2,0,'Island',2); const v2=await put(G2,0,'Vaporous Djinn');
   G2.emit({type:'step',step:'upkeep',active:0}); await resolveAll(G2); ok(v2.zone==='battlefield'&&G2.lands(0).every(l=>l.tapped),'djinn stays when paid'); }
 // 4 Dream Fighter blocks: both phase out
 { const G=mk(); const a=await put(G,1,'Feral Shadow'); const f=await put(G,0,'Dream Fighter');
   G.combat={attackers:[{c:a,blockers:[f]}]}; G.emit({type:'blocks',card:f,attacker:a}); await resolveAll(G);
   ok(f.zone==='phased'&&a.zone==='phased'&&G.combat.attackers.length===0,'dream fighter and attacker phase out'); }
 // 5 Mist Dragon toggles flying
 { const G=mk(); const m=await put(G,0,'Mist Dragon'); ok(!G.hasKW(m,'flying'),'mist dragon starts grounded');
   await G.activate(0,m,ab(G,m,'Gains flying')); await resolveAll(G); ok(G.hasKW(m,'flying'),'gains flying');
   await G.activate(0,m,ab(G,m,'Loses flying')); await resolveAll(G); ok(!G.hasKW(m,'flying'),'loses flying'); }
 // 6 Gravebane Zombie goes to the top of the library instead of dying
 { const G=mk(); const z=await put(G,0,'Gravebane Zombie'); await G.destroy(z); ok(z.zone==='library'&&G.P(0).library[0]===z,'gravebane zombie on top of library'); }
 // 7 Benevolent Unicorn: Incinerate deals 2; Kaervek's Hex
 { const G=mk({'3 damage':(G,p,r)=>r.options.find(o=>o.life!==undefined&&o.id===1)}); await put(G,1,'Benevolent Unicorn'); await lands(G,0,'Mountain',2); const inc=await hand(G,0,'Incinerate'); const before=G.P(1).life;
   await G.cast(0,inc,{from:'hand'}); await resolveAll(G); ok(G.P(1).life===before-2,'unicorn reduces spell damage by 1'); }
 // 8 Shadowbane prevents and gains life from a black source
 { const G=mk(); await lands(G,0,'Plains',2); const s=await put(G,1,'Feral Shadow'); const sb=await hand(G,0,'Shadowbane');
   await G.cast(0,sb,{from:'hand'}); await resolveAll(G); const l=G.P(0).life; await G.damage(s,G.P(0),2,{combat:true}); ok(G.P(0).life===l+2,'shadowbane prevents 2 and gains 2'); }
 // 9 Suq'Ata Firewalker can't be targeted by red
 { const G=mk(); const f=await put(G,1,"Suq'Ata Firewalker"); await lands(G,0,'Mountain',2); const inc=await hand(G,0,'Incinerate');
   const cands=G.targetCandidates(IMPL['Incinerate'].targets[0],0,[],{self:inc,card:inc}); ok(!cands.includes(f),'firewalker not a target for red'); }
 // 10 Dissipate exiles the countered spell; Withering Boon costs 3 life
 { const G=mk(); await lands(G,0,'Island',3); await lands(G,1,'Swamp',3); const sp=await hand(G,1,'Stupor'); const dis=await hand(G,0,'Dissipate');
   await G.cast(1,sp,{from:'hand'}); await G.cast(0,dis,{from:'hand'}); await resolveAll(G); ok(sp.zone==='exile','dissipate exiles');
   const G2=mk(); await lands(G2,0,'Swamp',2); await lands(G2,1,'Mountain',4); const tm=await hand(G2,1,'Talruum Minotaur'); const wb=await hand(G2,0,'Withering Boon');
   await G2.cast(1,tm,{from:'hand'}); const l=G2.P(0).life; await G2.cast(0,wb,{from:'hand'}); await resolveAll(G2); ok(tm.zone==='graveyard'&&G2.P(0).life===l-3,'withering boon counters, costs 3 life'); }
 // 11 Drain Life: X must be paid with black mana
 { const G=mk({'Choose X':(G,p,r)=>r.max}); await lands(G,0,'Swamp',3); await lands(G,0,'Plains',3); G.P(0).life=10; const dl=await hand(G,0,'Drain Life');
   await G.cast(0,dl,{from:'hand'}); await resolveAll(G); ok(G.P(1).life===18&&G.P(0).life===12,'drain life X=2 with three swamps'); }
 // 12 Skulking Ghost dies when targeted; Afterlife token
 { const G=mk(); const g=await put(G,1,'Skulking Ghost'); await lands(G,0,'Plains',3); const af=await hand(G,0,'Afterlife');
   await G.cast(0,af,{from:'hand'}); await resolveAll(G); ok(g.zone==='graveyard','skulking ghost sacrificed');
   const G2=mk(); const e=await put(G2,1,'Iron Tusk Elephant'); await lands(G2,0,'Plains',3); const af2=await hand(G2,0,'Afterlife');
   await G2.cast(0,af2,{from:'hand'}); await resolveAll(G2); ok(e.zone==='graveyard'&&G2.creatures(1).some(x=>x.name==='Spirit'),'afterlife gives a spirit'); }
 // 13 Quirion Elves taps for the chosen color; Grasslands fetches
 { const G=mk({color:()=>'W'}); const q=await put(G,0,'Quirion Elves'); ok(q.flags.color==='W'&&G.manaSources(0).some(s=>s.c===q&&s.col==='GW'),'quirion elves G or W');
   const G2=mk(); const gl=await put(G2,0,'Grasslands'); G2.P(0).library.unshift(G2.makeCard('Forest',0)); G2.P(0).library[0].zone='library'; gl.tapped=false;
   await G2.activate(0,gl,G2.abilitiesOf(gl)[0]); await resolveAll(G2); ok(gl.zone==='graveyard'&&G2.lands(0).some(l=>l.name==='Forest'),'grasslands fetches a forest'); }
 // 14 Spitting Earth counts mountains; Kaervek's Hex
 { const G=mk(); await lands(G,0,'Mountain',3); const t=await put(G,1,'Iron Tusk Elephant'); const se=await hand(G,0,'Spitting Earth'); await G.cast(0,se,{from:'hand'}); await resolveAll(G); ok(t.zone==='graveyard','spitting earth 3 damage');
   const G2=mk(); await lands(G2,0,'Swamp',4); const e=await put(G2,1,'Quirion Elves'); const w=await put(G2,1,'Mtenda Herder'); const b=await put(G2,1,'Feral Shadow'); const hx=await hand(G2,0,"Kaervek's Hex");
   await G2.cast(0,hx,{from:'hand'}); await resolveAll(G2); ok(e.zone==='graveyard'&&w.zone==='graveyard'&&b.zone==='battlefield','hex hits nonblack only'); }
 // 15 Shallow Grave: top creature returns with haste, exiled at end
 { const G=mk(); await lands(G,0,'Swamp',2); await gy(G,0,'Feral Shadow'); const top=await gy(G,0,'Restless Dead'); const sg=await hand(G,0,'Shallow Grave');
   await G.cast(0,sg,{from:'hand'}); await resolveAll(G); ok(top.zone==='battlefield'&&G.hasKW(top,'haste'),'shallow grave returns the top creature'); ok(G.delayed.some(d=>d.when==='end'),'exile at end queued'); }
 // 16 Bone Harvest + next-upkeep draw
 { const G=mk(); await lands(G,0,'Swamp',3); const a=await gy(G,0,'Feral Shadow'); const b=await gy(G,0,'Restless Dead'); const bh=await hand(G,0,'Bone Harvest');
   await G.cast(0,bh,{from:'hand'}); await resolveAll(G); ok(a.zone==='library'&&b.zone==='library','bone harvest puts creatures on top'); ok(G.delayed.some(d=>d.when==='upkeep'),'draw next upkeep queued'); }
 // 17 Urborg Panther fetches Spirit of the Night
 { const G=mk(); const fs2=await put(G,0,'Feral Shadow'); const br=await put(G,0,'Breathstealer'); const up=await put(G,0,'Urborg Panther');
   const sp=G.makeCard('Spirit of the Night',0); sp.zone='library'; G.P(0).library.unshift(sp);
   await G.activate(0,up,ab(G,up,'Spirit')); await resolveAll(G); ok(sp.zone==='battlefield'&&fs2.zone==='graveyard'&&up.zone==='graveyard','spirit of the night summoned');
   ok(G.hasKW(sp,'flying')&&G.hasKW(sp,'pro:B')&&G.hasKW(sp,'haste'),'spirit keywords'); }
 // 18 Zuberi pumps other griffins; Favorable Destiny
 { const G=mk(); const z=await put(G,0,'Zuberi, Golden Feather'); const g=await put(G,0,'Ekundu Griffin'); ok(G.power(g)===3&&G.power(z)===3,'zuberi pumps other griffins');
   const fd=await putAura(G,0,'Favorable Destiny',g); ok(G.toughness(g)===5&&G.hasKW(g,'shroud'),'favorable destiny +1/+2 and shroud'); }
 // 19 Gibbering Hyenas can't block black; Burning Palm Efreet grounds a flyer
 { const G=mk(); const h=await put(G,0,'Gibbering Hyenas'); const b=await put(G,1,'Breathstealer'); const w=await put(G,1,'Iron Tusk Elephant');
   ok(!G.canBlockThis(h,b)&&G.canBlockThis(h,w),'hyenas cannot block black');
   const G2=mk(); await lands(G2,0,'Mountain',3); const e=await put(G2,0,'Burning Palm Efreet'); const fl=await put(G2,1,'Melesse Spirit');
   await G2.activate(0,e,G2.abilitiesOf(e)[0]); await resolveAll(G2); ok(!G2.hasKW(fl,'flying')&&fl.damage===2,'efreet grounds the flyer'); }
 // 20 Meddle redirects a creature spell's target
 { const G=mk({meddle:(G,p,r)=>r.options.find(c=>c.name==='Feral Shadow')}); await lands(G,1,'Mountain',2); await lands(G,0,'Island',2);
   const mine=await put(G,0,'Iron Tusk Elephant'); const theirs=await put(G,1,'Feral Shadow'); const inc=await hand(G,1,'Incinerate'); const md=await hand(G,0,'Meddle');
   G.agents[1].over.target=(G,p,r)=>r.options.find(o=>o===mine)||r.options[0];
   await G.cast(1,inc,{from:'hand'}); await G.cast(0,md,{from:'hand'}); await resolveAll(G); ok(theirs.zone==='graveyard'&&mine.zone==='battlefield','meddle sends the bolt elsewhere'); }
 // 21 Ravenous Vampire eats or gets tapped
 { const G=mk({optSac:(G,p,r)=>r.options[0]}); const v=await put(G,0,'Ravenous Vampire'); const f=await put(G,0,'Mtenda Herder');
   G.emit({type:'step',step:'upkeep',active:0}); await resolveAll(G); ok(f.zone==='graveyard'&&v.counters===1&&!v.tapped,'vampire eats');
   G.emit({type:'step',step:'upkeep',active:0}); await resolveAll(G); ok(v.tapped,'vampire goes hungry'); }
 // 22 Armor of Thorns at instant speed is sacrificed at cleanup
 { const G=mk(); G.active=1; G.step='end'; await lands(G,0,'Forest',2); const c=await put(G,0,'Iron Tusk Elephant'); const at=await hand(G,0,'Armor of Thorns');
   ok(G.castVariants(0,at,'hand').length>0,'armor of thorns has flash'); await G.cast(0,at,{from:'hand'}); await resolveAll(G); ok(at.zone==='battlefield'&&at.flags.cleanupSac,'flagged for cleanup sacrifice'); }
 // 23 Aleatory only during combat
 { const G=mk(); await lands(G,0,'Mountain',2); const al=await hand(G,0,'Aleatory'); ok(G.castVariants(0,al,'hand').length===0,'aleatory not castable outside combat'); }
 // 24 Sidar Jabari taps a defender
 { const G=mk(); const s=await put(G,0,'Sidar Jabari'); const b=await put(G,1,'Iron Tusk Elephant'); G.combat={attackers:[{c:s,blockers:[]}]}; G.emit({type:'attacks',card:s}); await resolveAll(G); ok(b.tapped,'sidar taps a blocker'); }
 console.log(`unit tests: ${pass} passed, ${fail} failed`);
})().catch(e=>{console.error(e); process.exit(1);});
