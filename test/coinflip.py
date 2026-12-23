# Opening coin flip: animation frames, the winner's PLAY/DRAW choice, and who goes first.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':960,'height':600}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        async def cap(name):
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')"); open(f'test/shots/C_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        for want in [0, 1]:
            # force the flip result through the engine's rng for the first call
            await pg.evaluate(f"localStorage.clear();SAVE.deck='white';grantPrecon('white');if(!window.__s0){{window.__s0=Game.prototype.start;}}Game.prototype.start=function(){{const r0=this.rng;let n=0;this.rng=()=>n++===0?({want}===0?0.1:0.9):r0();return window.__s0.call(this);}};setScene(new Duel(NPCS[1]));scene.intro=null;0")
            await pg.wait_for_timeout(600)
            for i,ms in enumerate([500, 700, 1100]):
                await pg.wait_for_timeout(ms); await cap(f'{want}_{i}')
            await pg.wait_for_timeout(1500)
            req=await pg.evaluate("scene.req?JSON.stringify({t:scene.req.type,k:scene.req.kind,o:scene.req.options}):null"); print('winner',want,'req',req)
            await cap(f'{want}_choice')
            if want==0:
                await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(150); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(600)
            print('  active', await pg.evaluate("scene.G.active"), 'log', await pg.evaluate("scene.msgs.slice(-3).join(' / ')"))
        print('errors', errs[:4]); await b.close()
asyncio.run(main())
