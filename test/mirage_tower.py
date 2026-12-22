"""Mirage tower 1F: enter from Dominaria, rooms, books, a duel against each Mirage duelist (a few turns), boosters.
Screenshots: test/shots/mir_*.png"""
import asyncio
from playwright.async_api import async_playwright
SHOTS = '/home/claude/mtg/test/shots/mir_'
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
        await pg.evaluate("World.arrive('mir');World.fade=0"); await pg.wait_for_timeout(400); await shot('0_world')
        print('node', await pg.evaluate("WORLD_NODES.mir.open"), await where())
        await key('KeyZ'); await pg.wait_for_timeout(1200); await clear(); print('entered', await where()); await shot('1_entrance')
        await pg.evaluate("Room.px=9;Room.py=1;0"); await hold('ArrowUp', 250); await pg.wait_for_timeout(500); await clear(); print('hall', await where()); await shot('2_hall')
        await pg.evaluate("Room.px=1;Room.py=1;Room.dir='up';0"); await key('KeyZ'); print('tapestry:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')")); await clear()
        await pg.evaluate("Room.px=1;Room.py=6;0"); await hold('ArrowLeft', 250); await pg.wait_for_timeout(500); await clear(); print('duel room', await where()); await shot('3_duel')
        await pg.evaluate("Room.px=8;Room.py=2;Room.dir='up';0"); await key('KeyZ'); await pg.wait_for_timeout(200); print('shelf', await pg.evaluate("Room.menu&&Room.menu.constructor.name")); await key('KeyX'); await pg.wait_for_timeout(200)
        await pg.evaluate("Room.menu=null;Room.dialog=null;0")
        # a few turns against each duelist (AI plays both sides)
        for i in range(4):
            name = await pg.evaluate(f"NPCS5[{i}].name")
            await pg.evaluate(f"SAVE.deck='{['ridelikethewind','burningsky','junglejam','nightterrors'][i]}';0")
            await pg.evaluate(f"Room.talk(NPCS5[{i}]);0"); await pg.wait_for_timeout(150)
            for _ in range(8): await key('KeyZ'); await pg.wait_for_timeout(80)
            await pg.wait_for_timeout(400)
            print(name, 'scene', await pg.evaluate("scene.constructor.name"))
            if i == 0: await shot('4_duel_start')
            await pg.evaluate("if(scene.G){scene.G.agents[0]=new AI();}0")
            await key('KeyZ'); await pg.wait_for_timeout(200); await key('KeyZ')
            await pg.wait_for_timeout(6000)
            print('  turn', await pg.evaluate("scene.G?scene.G.turn:-1"), 'errors so far', len(errs))
            if i == 0: await shot('5_duel_mid')
            await pg.evaluate("Room.cfg=ROOMS.mir_duel;Room.px=10;Room.py=6;Room.dialog=null;Room.menu=null;setScene(Room);0"); await pg.wait_for_timeout(300)
        # library, books and a Mirage booster
        await pg.evaluate("Room.goto('mir_library',10,6,'up');0"); await pg.wait_for_timeout(500); await clear(); print('library', await where()); await shot('6_library')
        await pg.evaluate("Room.px=1;Room.py=2;Room.dir='up';0"); await key('KeyZ'); print('book:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')")); await clear()
        pack = await pg.evaluate("JSON.stringify(openBooster('mir').map(c=>c.name+':'+c.rarity))"); print('booster', pack)
        print('ready mir cards', await pg.evaluate("DATA.sets.mir.cards.filter(n=>cardIsReady(n)).length"), 'of', await pg.evaluate("DATA.sets.mir.cards.length"))
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
