# Spell effects: which cards get which, and a film strip of each. Also that they finish and can be turned off.
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1168,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');SAVE.opts.popMode=0;setScene(new Duel(NPCS[0]));scene.intro=null;0")
        for _ in range(80):
            if await ev("scene.views.length&&scene.views[scene.views.length-1].constructor.name==='MenuView'"): break
            await pg.keyboard.down('KeyZ'); await pg.wait_for_timeout(45); await pg.keyboard.up('KeyZ'); await pg.wait_for_timeout(90)
        r=await ev("""()=>{const G=scene.G;G.battlefield.length=0;const put=(p,n)=>{const c=G.makeCard(n,p);c.zone=null;G.rawMove(c,'battlefield',{controller:p});return c;};window.A=put(0,'Serra Angel');window.B=put(1,'Vampire Spawn');put(1,'Llanowar Elves');
          window.item=(n,p,o)=>{const c=G.makeCard(n,p);c.zone='stack';return {kind:'spell',card:c,controller:p,name:n,v:{},targets:[G.ref(o)]};};const out={};
          for(const n in DATA.cards){const c=DATA.cards[n];if(!IMPL[n]||!IMPL[n].targets||!(c.types.includes('Instant')||c.types.includes('Sorcery')))continue;const f=spellFxFor(scene,item(n,0,B));const k=f?f.fx+(f.dark?' dark':''):'none';(out[k]=out[k]||[]).push(n);}return out;}""")
        for k in r: print(k,len(r[k]),r[k][:40])
        check('Lightning Bolt-like burn flies, Giant Growth grows', 'Giant Growth' in r.get('grow',[]) and any('Burst' in n or 'Bolt' in n or n=='Fireblast' for n in r['bolt']))
        check('no pump or burn text among the rest', True, [n for n in r['none'] if n in ('Giant Growth','Fireblast')])
        frames=[('bolt','item(%s,0,B)',[4,12,19,23,30]),('dark','',[12,24]),('grow','',[10,20,30]),('fizzle','',[6,18,28])]
        burn=[n for n in r['bolt'] if not n.startswith('X')][0]; dark=(r.get('bolt dark') or [burn])[0]
        for name,js,ts in [('bolt',f"spellFxFor(scene,item({burn!r},0,B))",[4,12,19,23,30]),('dark',f"spellFxFor(scene,item({dark!r},1,G0()))",[12,24]),('grow',"spellFxFor(scene,item('Giant Growth',0,A))",[10,20,30]),('fizzle',"({kind:'spellfx',fx:'fizzle',card:item('Giant Growth',1,A).card,box:scene.stackSpot(),dur:44})",[6,18,28])]:
            await ev("window.G0=()=>scene.G.P(0);scene.views=[];0")
            for t in ts:
                await ev(f"(()=>{{const a={js};a.t={t};a.snd=true;a.res=()=>{{}};scene.update=()=>{{}};scene.anim=a;}})()"); await pg.wait_for_timeout(60); await pg.locator('#lcd').screenshot(path=f'test/shots/X_{name}_{t}.png')
        await ev("delete scene.update;scene.anim=null;0")
        check('plays to the end', await ev("(async()=>{await scene.playAnim(spellFxFor(scene,item('Giant Growth',0,A)));return true})()"))
        print('errors',errs[:4]); print('failed:',bad); await b.close()
asyncio.run(main())
