import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        cv=pg.locator('#lcd')
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(40); await pg.keyboard.up(k); await pg.wait_for_timeout(60)
        await pg.evaluate("localStorage.clear();location.reload()"); await pg.wait_for_timeout(600)
        await pg.evaluate("SAVE.deck='red';grantPrecon('red');setScene(Room);Room.dialog=null;0")
        # vending: open 3 free packs quickly
        await pg.evaluate("Room.px=18;Room.py=9;Room.dir='right';0")
        await key('KeyZ'); await key('ArrowDown',1); await key('KeyZ')   # 5 free packs
        await pg.wait_for_timeout(200)
        for _ in range(5): await key('KeyX'); await key('KeyZ')  # skip to list, next pack
        print('menu after packs:', await pg.evaluate("Room.menu && Room.menu.constructor.name"), 'opened', await pg.evaluate("SAVE.opened"), 'coll', await pg.evaluate("collectionSize()"))
        await key('KeyX')
        # START menu -> DECKS -> NEW DECK
        await key('Enter'); await key('KeyZ')
        n=await pg.evaluate("allDeckKeys().length"); await key('ArrowDown',n); await key('KeyZ')
        print('editor:', await pg.evaluate("Room.menu.sub.sub && Room.menu.sub.sub.constructor.name"))
        # add 23 nonland cards: press right on several rows
        for r in range(12):
            await key('ArrowRight',2); await key('ArrowDown')
        await key('Enter'); await key('ArrowDown',2); await key('KeyZ')  # suggest lands
        cnt=await pg.evaluate("deckCount(SAVE.custom[0].cards)"); print('deck count after lands', cnt, await pg.evaluate("JSON.stringify(deckIssues(SAVE.custom[0].cards))"))
        await cv.screenshot(path='test/shots/f1.png')
        await key('KeyX')  # done
        await pg.wait_for_timeout(100)
        print('after editor:', await pg.evaluate("Room.menu && Room.menu.sub && Room.menu.sub.constructor.name"))
        await key('KeyZ')  # options of selected deck (the new one)
        await cv.screenshot(path='test/shots/f2.png')
        await key('KeyZ')  # USE THIS DECK
        print('active', await pg.evaluate("SAVE.deck"))
        await key('KeyX'); await key('KeyX')
        await pg.evaluate("Room.menu=null;Room.talk(NPCS[0]);0"); await key('KeyZ',3)
        await pg.wait_for_timeout(300)
        print('scene', await pg.evaluate("scene.constructor.name"))
        await pg.evaluate("scene.intro=null;scene.result='win';scene.resultT=50;0"); await key('KeyZ')
        await pg.wait_for_timeout(200)
        print('packs', await pg.evaluate("JSON.stringify(SAVE.packs)"), await pg.evaluate("Room.dialog && JSON.stringify(Room.dialog)"))
        await cv.screenshot(path='test/shots/f3.png')
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
