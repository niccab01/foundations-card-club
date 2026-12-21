import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.clear();SAVE.deck='white';setScene(Room);Room.dialog=null;0")
        async def hold(k,ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(300)
        await pg.evaluate("Room.py=6;0")
        await hold('ArrowRight',2200); await pg.wait_for_timeout(500); print('room',await pg.evaluate("[Room.cfg.id,Room.px,Room.py]"))
        await pg.evaluate("Room.dialog=null;0")
        await hold('ArrowLeft',1500); await pg.wait_for_timeout(500); print('room',await pg.evaluate("[Room.cfg.id,Room.px,Room.py]"))
        print(errs); await b.close()
asyncio.run(main())
