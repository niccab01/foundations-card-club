import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.clear();location.reload()"); await pg.wait_for_timeout(500)
        async def key(k,n=1,ms=60):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(80)
        async def hold(k,ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(350)
        async def where(): return await pg.evaluate("scene===World?'WORLD:'+World.node+(World.moving?'(moving)':''):scene===Room?Room.cfg.id+' '+Room.px+','+Room.py:scene.constructor.name")
        async def clear():
            for _ in range(12):
                if await pg.evaluate("scene===Room&&(!!Room.dialog||Room.fade>0)") or await pg.evaluate("scene===World&&!!World.msg"): await key('KeyZ'); await pg.wait_for_timeout(60)
                else: break
        await key('Enter'); await pg.wait_for_timeout(500); print('start', await where())
        await clear()
        # walk down to the exit mat of the Foundations Spire
        await pg.evaluate("Room.px=10;Room.py=10;0"); await hold('ArrowDown',500); await pg.wait_for_timeout(600); print('after exit', await where())
        await key('ArrowRight'); await pg.wait_for_timeout(3500); print('moved', await where())
        await key('KeyZ'); await pg.wait_for_timeout(1200); await clear(); print('entered', await where())
        await hold('ArrowUp',2200); await clear(); print('walked up', await where())
        await clear(); await hold('ArrowUp',600); await clear(); print('hall?', await where())
        # go to library (east door at 19,6)
        await pg.evaluate("Room.px=18;Room.py=6;0"); await hold('ArrowRight',300); await clear(); print('library?', await where())
        await pg.evaluate("Room.px=2;Room.py=2;Room.dir='up';0"); await key('KeyZ'); print('book:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')"))
        await clear()
        await pg.evaluate("Room.px=1;Room.py=6;0"); await hold('ArrowLeft',300); await clear(); print('hall again', await where())
        await pg.evaluate("Room.px=1;Room.py=6;0"); await hold('ArrowLeft',300); await clear(); print('duel room?', await where())
        await pg.evaluate("Room.px=4;Room.py=5;Room.dir='up';0"); await key('KeyZ'); print('talk:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')"))
        await clear()
        # reload: resume where we were
        await pg.evaluate("location.reload()"); await pg.wait_for_timeout(600); await key('Enter'); await pg.wait_for_timeout(500); print('resumed', await where())
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
