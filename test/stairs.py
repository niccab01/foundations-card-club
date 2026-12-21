import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.evaluate("localStorage.clear();ArtStore.offline=true;SAVE.deck='white';Room.goto('tsp_hall',9,5,'up');Room.fade=0;Room.dialog=null")
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(500)
            await pg.evaluate("Room.dialog=null;Room.fade=0"); 
        await hold('ArrowUp', 900); print('after up:', await pg.evaluate("scene===Room ? Room.cfg.id+' '+Room.px+','+Room.py : 'other'"))
        await hold('ArrowDown', 500); print('after down:', await pg.evaluate("Room.cfg.id+' '+Room.px+','+Room.py"))
        await pg.evaluate("World.arrive('fdn');World.fade=0"); await pg.wait_for_timeout(300)
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(2500)
        print('world node:', await pg.evaluate("World.node"))
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1500)
        print('entered:', await pg.evaluate("scene===Room ? Room.cfg.id : 'world'"))
        print('errors', errs); await b.close()
asyncio.run(main())
