# Banding through the duel UI (the human side): forming a band from the menus, and splitting damage with the number view.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL = 'file://' + os.path.abspath('dist/Foundations Card Club.html').replace(' ', '%20')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(700)
        async def cap(name, wait=250):
            await pg.wait_for_timeout(wait)
            d = await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/B_{name}.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        async def key(k): await pg.keyboard.press(k); await pg.wait_for_timeout(180)
        await pg.evaluate("localStorage.clear();SAVE.deck='junglejam';grantPrecon('junglejam');SAVE.opts.drawPopups=false;setScene(new Duel(NPCS5[0]))")
        await pg.evaluate("scene.intro=null"); await pg.wait_for_timeout(1200)
        for i in range(30):
            if await pg.evaluate("scene.views.length && scene.views[0] instanceof MulliganView"): break
            await pg.wait_for_timeout(200)
        await pg.evaluate("scene.answer(true)"); await pg.wait_for_timeout(1500)
        await pg.evaluate("""async()=>{const G=scene.G; const mk=async(pid,n)=>{const c=G.makeCard(n,pid);c.zone=null;await G.move(c,'battlefield',{controller:pid});c.sick=false;return c;};
          window._t=await mk(0,'Teremko Griffin'); window._h=await mk(0,'Mtenda Herder'); window._e=await mk(0,'Iron Tusk Elephant'); window._m=await mk(1,'Talruum Minotaur'); G.onUpdate();
          G.combat={attackers:[_t,_h,_e].map(c=>({c,blockers:[],target:null}))};
          window._bands=G.formBands(0).then(()=>G.combat.attackers.map(e=>e.c.name+':'+e.band));}""")
        await pg.wait_for_timeout(400)
        print('view 1:', await pg.evaluate("scene.views.length&&scene.views[0].constructor.name"), '|', await pg.evaluate("scene.req&&scene.req.prompt"))
        print('options:', await pg.evaluate("scene.req&&scene.req.options.map(o=>o.name)"))
        await cap('band_lead')
        await key('KeyZ')   # Teremko Griffin leads
        print('view 2:', await pg.evaluate("scene.req&&scene.req.prompt"), await pg.evaluate("scene.req&&scene.req.options.map(o=>o.name)"))
        await cap('band_member')
        await key('ArrowDown'); await key('KeyZ')   # second option
        await pg.wait_for_timeout(300)
        print('view 3:', await pg.evaluate("scene.req&&scene.req.prompt"))
        if await pg.evaluate("!!scene.req"): await key('KeyX')   # done
        await pg.wait_for_timeout(300)
        print('bands:', await pg.evaluate("window._bands"))
        # the defender (AI) blocked the herder with the minotaur: as the attacking player I split the minotaur's 3 damage
        await pg.evaluate("""()=>{const G=scene.G; window._split=G.divideCombatDamage(0,_m,3,[_t,_e]).then(r=>r.map(([c,n])=>c.name+':'+n));}""")
        await pg.wait_for_timeout(400)
        print('split view:', await pg.evaluate("scene.views.length&&scene.views[0].constructor.name"), '|', await pg.evaluate("scene.req&&scene.req.prompt"))
        await cap('split')
        await key('ArrowDown'); await key('ArrowDown'); await key('ArrowDown'); await key('KeyZ')  # 0 to the griffin -> 3 to the elephant
        await pg.wait_for_timeout(400)
        print('split:', await pg.evaluate("window._split"))
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
