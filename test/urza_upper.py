"""Urza's tower 2F URZA'S LEGACY and 3F URZA'S DESTINY: stairs, rooms, books, a few turns against each duelist, boosters.
Screenshots: test/shots/uup_*.png"""
import asyncio
from playwright.async_api import async_playwright
SHOTS = '/home/claude/mtg/test/shots/uup_'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = await b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.set_viewport_size({'width': 960, 'height': 600})
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.clear();location.reload()"); await pg.wait_for_timeout(500)
        async def key(k, n=1, ms=60):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(80)
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(350)
        async def where(): return await pg.evaluate("scene===World?'WORLD:'+World.node:scene===Room?Room.cfg.id+' '+Room.px+','+Room.py:scene.constructor.name")
        async def clear():
            for _ in range(15):
                if await pg.evaluate("(scene===Room&&(!!Room.dialog||Room.fade>0))||(scene===World&&(!!World.msg||World.fade>0))"): await key('KeyZ'); await pg.wait_for_timeout(60)
                else: break
        async def shot(name): await pg.screenshot(path=SHOTS + name + '.png', clip={'x': 0, 'y': 0, 'width': 960, 'height': 600})
        await key('Enter'); await pg.wait_for_timeout(500); await clear()
        await pg.evaluate("Room.goto('usg_hall',9,4,'up');0"); await pg.wait_for_timeout(500); await clear(); await shot('0_usghall')
        await pg.evaluate("Room.px=9;Room.py=3;0"); await hold('ArrowUp', 250); await pg.wait_for_timeout(600); await clear(); print('up to', await where()); await shot('1_ulghall')
        await pg.evaluate("Room.px=9;Room.py=3;0"); await hold('ArrowUp', 250); await pg.wait_for_timeout(600); await clear(); print('up to', await where()); await shot('2_udshall')
        await pg.evaluate("Room.px=9;Room.py=2;Room.dir='up';0"); await key('KeyZ'); print('window:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')")); await clear()
        await pg.evaluate("Room.px=9;Room.py=10;0"); await hold('ArrowDown', 250); await pg.wait_for_timeout(600); await clear(); print('down to', await where())
        for fl, order, npcs in [('ulg', 'DECK_ORDER8', 'NPCS8'), ('uds', 'DECK_ORDER9', 'NPCS9')]:
            await pg.evaluate(f"Room.goto('{fl}_duel',10,6,'up');0"); await pg.wait_for_timeout(500); await clear(); print('duel room', await where()); await shot(f'3_{fl}_duel')
            for i in range(4):
                name = await pg.evaluate(f"{npcs}[{i}].name")
                await pg.evaluate(f"SAVE.deck={order}[{(i + 1) % 4}];0")
                await pg.evaluate(f"Room.talk({npcs}[{i}]);0"); await pg.wait_for_timeout(150)
                for _ in range(8): await key('KeyZ'); await pg.wait_for_timeout(80)
                await pg.wait_for_timeout(400)
                print(' ', name, 'scene', await pg.evaluate("scene.constructor.name"))
                await pg.evaluate("if(scene.G){scene.G.agents[0]=new AI();}0")
                await key('KeyZ'); await pg.wait_for_timeout(200); await key('KeyZ')
                await pg.wait_for_timeout(5000)
                print('   turn', await pg.evaluate("scene.G?scene.G.turn:-1"), 'errors so far', len(errs))
                if i == 0: await shot(f'4_{fl}_duel_mid')
                await pg.evaluate(f"Room.cfg=ROOMS.{fl}_duel;Room.px=10;Room.py=6;Room.dialog=null;Room.menu=null;setScene(Room);0"); await pg.wait_for_timeout(300)
            await pg.evaluate(f"Room.goto('{fl}_library',10,6,'up');0"); await pg.wait_for_timeout(500); await clear(); print('library', await where()); await shot(f'5_{fl}_library')
            await pg.evaluate("Room.px=1;Room.py=2;Room.dir='up';0"); await key('KeyZ'); print('book:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')")); await clear()
            print('booster', await pg.evaluate(f"JSON.stringify(openBooster('{fl}').map(c=>c.name+':'+c.rarity))"))
            print('ready', fl, await pg.evaluate(f"DATA.sets.{fl}.cards.filter(n=>cardIsReady(n)).length"), 'of', await pg.evaluate(f"DATA.sets.{fl}.cards.length"))
            print('pack set of', await pg.evaluate(f"{order}[0]"), await pg.evaluate(f"setOfDeck({order}[0])"), '| sleeper ->', await pg.evaluate("setOfDeck('sleeper')"))
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
