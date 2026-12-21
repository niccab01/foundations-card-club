import asyncio, sys
from playwright.async_api import async_playwright
OUT='shots/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':800,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html')
        await pg.wait_for_timeout(800)
        cv = pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path=OUT+n+'.png')
        async def key(k, hold=40, after=120):
            await pg.keyboard.down(k); await pg.wait_for_timeout(hold); await pg.keyboard.up(k); await pg.wait_for_timeout(after)
        async def step(d, n=1):
            for _ in range(n): await key(d, 40, 210)
        await shot('01_title')
        await key('Enter'); await pg.wait_for_timeout(300)
        await shot('02_room')
        await key('KeyZ'); await key('KeyZ')   # welcome dialog
        await step('ArrowUp',3)   # (4,5)
        await step('ArrowLeft',1) # (3,5)
        await step('ArrowUp',3)   # (3,2)
        await key('ArrowUp')      # face shelf
        await shot('03_room_shelf')
        await key('KeyZ'); await pg.wait_for_timeout(200)
        await shot('04_shelf')
        await key('ArrowDown'); await key('ArrowDown'); await key('ArrowDown')  # red
        await key('KeyZ'); await pg.wait_for_timeout(200)
        await shot('05_decklist')
        for _ in range(9): await key('ArrowDown', 30, 60)
        await key('KeyZ'); await pg.wait_for_timeout(300)
        await shot('06_carddetail')
        await key('KeyX')
        await key('Enter'); await key('KeyZ')  # take -> yes
        await pg.wait_for_timeout(200)
        await shot('07_took')
        await key('KeyZ'); await key('KeyZ'); await key('KeyZ')
        await step('ArrowDown',3) # (3,5)
        await step('ArrowRight',1) # (4,5)
        await key('ArrowUp')
        await key('KeyZ'); await pg.wait_for_timeout(150)
        await shot('08_talk')
        await key('KeyZ'); await key('KeyZ'); await pg.wait_for_timeout(150)
        await shot('09_choice')
        await key('KeyZ'); await pg.wait_for_timeout(1500)
        await shot('10_mulligan')
        await key('KeyZ'); await pg.wait_for_timeout(500)
        # advance messages until a menu appears
        for i in range(60):
            await key('KeyZ', 30, 80)
        await shot('11_duel')
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
