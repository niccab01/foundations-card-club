# Duel layout check (576x300): big portraits, game log column, bigger tiles, attachment tabs, held (O-Ring) cards.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1100,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(700)
        async def cap(name, wait=250):
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/L_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await pg.evaluate("localStorage.clear();SAVE.deck='white';grantPrecon('white');unlockPortrait('white',true);SAVE.opts.msgSpeed=2;setScene(new Duel(NPCS[2]))")
        await pg.evaluate("scene.intro=null"); await pg.wait_for_timeout(1000)
        print("start", flush=True)
        for _ in range(12):
            if await pg.evaluate("!!(scene.req && scene.req.type==='priority')"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        await pg.evaluate("""async()=>{const G=scene.G;
          const put=async(pid,pred,n)=>{const P=G.P(pid);const out=[];for(let i=0;i<n;i++){const c=P.library.find(pred);if(!c)break;G.rawMove(c,'battlefield');c.controller=pid;c.sick=false;out.push(c);}return out;};
          const mk=async(pid,name)=>{const c=G.makeCard(name,pid);c.zone='library';G.P(pid).library.push(c);G.rawMove(c,'battlefield');c.controller=pid;c.sick=false;return c;};
          await put(0,c=>G.isLand(c),7); const mine=await put(0,c=>G.isCreature(c),4); await put(1,c=>G.isLand(c),6); const theirs=await put(1,c=>G.isCreature(c),3);
          const a1=await mk(0,'Blanchwood Armor'); a1.attachedTo=mine[0]; const a2=await mk(0,'Fortitude'); a2.attachedTo=mine[0]; const a3=await mk(1,'Pacifism'); a3.attachedTo=mine[1];
          const pa=await mk(0,'Pacifism'); pa.attachedTo=theirs[0];
          const bl=await mk(0,'Banishing Light'); const victim=theirs[2]; G.rawMove(victim,'exile'); bl.flags.linked=victim;
          G.lands(1).slice(0,2).forEach(c=>c.tapped=true); mine[2].tapped=true; G.onUpdate();
          for(let i=0;i<14;i++) scene.msgs.push(['CELESTE casts Pacifism.','You draw a card.','Serra Angel attacks.','Banishing Light exiles Vampire Spawn.','CELESTE loses 3 life.'][i%5]);}""")
        await pg.wait_for_timeout(500)
        for _ in range(6):
            if await pg.evaluate("!scene.anim"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        print("board", flush=True); await cap("board", 400); print("captured", flush=True)
        await pg.evaluate("{const v=new GraveView(scene); v.exile=true; v.pid=1; scene.views.push(v);}"); await cap('exile', 300)
        print('errors', errs[:6]); await b.close()
asyncio.run(main())
