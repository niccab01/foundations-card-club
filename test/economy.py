# Tokens on loss, vending machine token purchase, New Game from the title, dock TEST button, Mirage-block pack art.
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':960,'height':600}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(50); await pg.keyboard.up(k); await pg.wait_for_timeout(120)
        # a lost duel pays tokens, not packs
        await pg.evaluate("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');setScene(new Duel(NPCS[0]));scene.intro=null;scene.G.P(0).turnsTaken=6;scene.finish(1);scene.resultT=50;0")
        await key('KeyZ'); await pg.wait_for_timeout(300)
        print('after loss: tokens', await pg.evaluate("SAVE.tokens"), 'packs', await pg.evaluate("Object.values(SAVE.packs).reduce((a,b)=>a+b,0)"))
        print('return msg', await pg.evaluate("Room.dialog?Room.dialog.pages.map(p=>p.join(' ')).join(' | '):JSON.stringify(Room.returnMsg)"))
        await pg.evaluate("setScene(new Duel(NPCS[0]));scene.intro=null;scene.finish(0);scene.resultT=50;0"); await key('KeyZ'); await pg.wait_for_timeout(300)
        print('after win: packs fdn', await pg.evaluate("SAVE.packs.fdn"))
        # buy with tokens at a Mirage machine (also exercises the new pack wrapper)
        await pg.evaluate("SAVE.tokens=7;Room.goto('mir_library',10,9,'down');0"); await pg.wait_for_timeout(500)
        await pg.evaluate("Room.dialog=null;Room.fade=0;Room.menu=new VendingMenu('mir');0"); await pg.wait_for_timeout(200)
        items=await pg.evaluate("Room.menu.menu.items"); print('vending items', items)
        i=[k for k,t in enumerate(items) if t.startswith('BUY')][0]
        await pg.evaluate(f"Room.menu.menu.sel={i};0"); await key('KeyZ'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='test/shots/E_mirpack.png')
        print('tokens after buy', await pg.evaluate("SAVE.tokens"), 'sub', await pg.evaluate("Room.menu&&Room.menu.sub&&Room.menu.sub.constructor.name"))
        for s in ['vis','wth']:
            await pg.evaluate(f"Room.menu=new VendingMenu('{s}');Room.menu.open(1,false);0"); await pg.wait_for_timeout(600)
        # dock test button
        await pg.evaluate("Room.menu=null;Room.goto('room1',14,1,'up');0"); await pg.wait_for_timeout(500); await pg.evaluate("Room.dialog=null;Room.fade=0;Room.dir='up';0")
        print('dock before', await pg.evaluate("dockUnlocked()"))
        await key('KeyZ'); print('button menu', await pg.evaluate("Room.menu&&Room.menu.items"))
        await key('KeyZ'); await pg.wait_for_timeout(200)
        print('dock after', await pg.evaluate("dockUnlocked()"), await pg.evaluate("Room.dialog&&Room.dialog.pages[0].join(' ')"))
        await pg.screenshot(path='test/shots/E_button.png')
        # new game from the title
        await pg.evaluate("Room.dialog=null;SAVE.beaten={white:true};SAVE.save();setScene(Title);0"); await pg.wait_for_timeout(300)
        await key('Enter'); print('title menu', await pg.evaluate("Title.menu&&Title.menu.items"))
        await key('ArrowDown'); await key('KeyZ'); print('confirm', await pg.evaluate("Title.menu&&Title.menu.items"))
        await pg.screenshot(path='test/shots/E_newgame.png')
        await key('ArrowDown'); await key('KeyZ'); await pg.wait_for_timeout(400)
        print('after new game:', await pg.evaluate("JSON.stringify({scene:scene===Room?Room.cfg.id:'?',beaten:SAVE.beaten,tokens:SAVE.tokens,deck:SAVE.deck,testDock:SAVE.testDock,opts:!!SAVE.opts})"))
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
