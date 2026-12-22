"""Skyship travel: locked dock door, dock room, ship menu, Dominaria (scrolling + mini-map), Time Spiral isle,
legacy save locations. Saves screenshots to test/shots/skyship_*.png."""
import asyncio
from playwright.async_api import async_playwright
SHOTS = '/home/claude/mtg/test/shots/skyship_'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = await b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.clear();location.reload()"); await pg.wait_for_timeout(500)
        async def key(k, n=1, ms=60):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(80)
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k); await pg.wait_for_timeout(350)
        async def where(): return await pg.evaluate("scene===World?'WORLD:'+World.node+(World.moving?'(moving)':''):scene===Room?Room.cfg.id+' '+Room.px+','+Room.py:scene.constructor.name")
        async def clear():
            for _ in range(15):
                if await pg.evaluate("(scene===Room&&(!!Room.dialog||Room.fade>0))||(scene===World&&(!!World.msg||World.fade>0))"): await key('KeyZ'); await pg.wait_for_timeout(60)
                else: break
        async def shot(name): await pg.screenshot(path=SHOTS + name + '.png', clip={'x': 0, 'y': 0, 'width': 960, 'height': 600})
        await pg.set_viewport_size({'width': 960, 'height': 600})
        await key('Enter'); await pg.wait_for_timeout(500); await clear(); print('start', await where())
        # locked dock door: stand under it and press up
        await pg.evaluate("Room.px=12;Room.py=1;Room.dir='up';0"); await key('ArrowUp'); await pg.wait_for_timeout(200)
        print('locked msg:', await pg.evaluate("Room.dialog&&Room.dialog.pages.map(p=>p.join(' ')).join(' | ')")); await shot('1_locked'); await clear()
        print('still', await where())
        # beat the five Foundations duelists, then walk through
        await pg.evaluate("NPCS.forEach(n=>SAVE.beaten[n.deck]=true);0")
        await pg.evaluate("Room.px=12;Room.py=1;0"); await hold('ArrowUp', 250); await pg.wait_for_timeout(500); await clear(); print('through door', await where()); await shot('2_dock')
        # talk to the captain, then the gangplank
        await pg.evaluate("Room.px=6;Room.py=6;Room.dir='up';0"); await key('KeyZ'); print('captain:', await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')")); await clear()
        await pg.evaluate("Room.px=9;Room.py=5;Room.dir='up';0"); await key('KeyZ'); await pg.wait_for_timeout(150)
        print('menu:', await pg.evaluate("Room.menu&&Room.menu.items")); await shot('3_menu')
        await key('KeyZ'); await pg.wait_for_timeout(900); await clear(); print('sailed to', await where(), await pg.evaluate("World.mapId"), 'cam', await pg.evaluate("JSON.stringify(World.cam)"))
        await shot('4_dominaria_dock')
        # roads from the dock
        for k, name in [('ArrowLeft', 'usg'), ('ArrowRight', 'back'), ('ArrowUp', 'inv'), ('ArrowRight', 'tmp'), ('ArrowRight', 'ice')]:
            await key(k); await pg.wait_for_timeout(3500); print(' ', k, '->', await where(), 'cam', await pg.evaluate("[Math.round(World.cam.x),Math.round(World.cam.y)]"))
        await shot('5_ice')
        print('edge keys:', await pg.evaluate("WORLD_EDGES.map(e=>e.a+'>'+e.b+':'+e.ka+'/'+e.kb).join('  ')")); print('warnings:', await pg.evaluate('window.__warns||[]'))
        # mini-map
        await key('ShiftLeft'); await pg.wait_for_timeout(300); print('minimap', await pg.evaluate("World.menu&&World.menu.constructor.name")); await shot('6_minimap')
        await key('KeyX'); await pg.wait_for_timeout(200); print('closed', await pg.evaluate("!World.menu"))
        # sealed tower
        await key('KeyZ'); await pg.wait_for_timeout(200); print('sealed:', await pg.evaluate("!!World.msg")); await clear()
        # Urza's tower is open: enter and leave
        await pg.evaluate("World.arrive('usg');World.fade=0"); await pg.wait_for_timeout(300); await key('KeyZ'); await pg.wait_for_timeout(1200); await clear(); print('urza', await where())
        await pg.evaluate("Room.px=10;Room.py=10;0"); await hold('ArrowDown', 300); await pg.wait_for_timeout(500); await clear(); print('out of urza', await where())
        # board at the dock: the Multiverse (island 2), then through the rift to Time-Torn Dominaria
        await pg.evaluate("World.arrive('dock1');World.fade=0"); await pg.wait_for_timeout(300); await key('KeyZ'); await pg.wait_for_timeout(200)
        print('ship menu here:', await pg.evaluate("World.menu&&World.menu.items"))
        await key('ArrowDown'); await key('KeyZ'); await pg.wait_for_timeout(900); await clear(); print('island 2', await where()); await shot('7_multiverse')
        for k in ['ArrowRight', 'ArrowUp', 'ArrowRight']:
            await key(k); await pg.wait_for_timeout(3500); print(' ', k, '->', await where())
        await shot('7a_rift2')
        await key('KeyZ'); await pg.wait_for_timeout(900); await clear(); print('through the rift', await where())
        await key('ArrowRight'); await pg.wait_for_timeout(4000); print('walk', await where()); await shot('7b_rift_tower')
        await key('KeyZ'); await pg.wait_for_timeout(1200); await clear(); print('tsp', await where())
        await pg.evaluate("Room.px=10;Room.py=10;0"); await hold('ArrowDown', 300); await pg.wait_for_timeout(500); await clear(); print('out of tsp', await where())
        await pg.evaluate("World.arrive('rift1');World.fade=0"); await pg.wait_for_timeout(300); await key('KeyZ'); await pg.wait_for_timeout(900); await clear(); print('rift back', await where())
        # back home by ship
        await pg.evaluate("World.arrive('dock2');World.fade=0"); await pg.wait_for_timeout(300); await key('KeyZ'); await key('KeyZ'); await pg.wait_for_timeout(900); await clear(); print('home', await where())
        await pg.evaluate("Room.px=10;Room.py=10;0"); await hold('ArrowDown', 300); await pg.wait_for_timeout(500); await clear(); print('dock exit', await where())
        await pg.evaluate("Room.px=10;Room.py=10;0"); await hold('ArrowDown', 300); await pg.wait_for_timeout(500); await clear(); print('spire exit', await where()); await shot('8_home')
        # legacy save at the old s1 node
        await pg.evaluate("SAVE.loc={world:'s1'};SAVE.save();location.reload()"); await pg.wait_for_timeout(600); await key('Enter'); await pg.wait_for_timeout(500); print('legacy s1 ->', await where())
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
