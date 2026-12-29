"""Binders, card traders, rewards and flavor text in the real page. Screenshots: test/shots/B_*.png"""
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':960,'height':620}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(70)
        async def cap(n):
            await pg.wait_for_timeout(120); d=await ev("document.getElementById('lcd').toDataURL()"); open(f'test/shots/B_{n}.png','wb').write(base64.b64decode(d.split(',')[1]))
        def check(m,c): print('ok  ' if c else 'FAIL',m)
        await ev("SAVE.reset();SAVE.deck='white';SAVE.towerDeck={usg:'sleeper',mir:'burningsky',tsp:DECK_ORDER2[0]};for(const t in TOWERS)if(SAVE.towerDeck[t]===undefined&&towerDecks(t).length)SAVE.towerDeck[t]=towerDecks(t)[0];grantPrecon('white');for(const [s,n] of [['fdn',20],['vis',14],['mir',12],['usg',5]])for(let i=0;i<n;i++)addToCollection(openBooster(s).map(c=>c.name));Flavor.text[artKey('Man-o\\'-War',DATA.cards['Man-o\\'-War'])]='A made-up test line \u2014 it stands in for the *real* flavor text.\\n\u2014Tester\u2019s caf\u00e9';SAVE.coll['Man-o\\'-War']=6;SAVE.coll['Brood of Cockroaches']=0;Room.visited={room1:true};setScene(Room);Room.goto('room1',18,6,'right');0"); await pg.wait_for_timeout(500)
        await cap('room1')
        # binders through the START menu
        await key('Enter'); await key('ArrowDown'); await key('KeyZ'); check('shelf at 480x300', await ev("canvas.width===480 && Room.menu.sub instanceof BinderShelf")); await cap('shelf')
        await ev("Room.menu.sub.sel=BINDERS.indexOf('vis');0"); await key('KeyZ'); check('vis opens', await ev("Room.menu.sub.sub.id")=='vis'); await cap('first')
        sp=[]; 
        for _ in range(6): sp.append(await ev("JSON.stringify(Room.menu.sub.sub.spreads[Room.menu.sub.sub.spread])")); await key('KeyW')
        print('spreads',sp); await cap('last')
        await ev("{const v=Room.menu.sub.sub;v.sel=v.cards.indexOf('Man-o\\'-War');0}"); await cap('spread'); await key('KeyZ'); await cap('close')
        check('flavor lines', await ev("Room.menu.sub.sub.close.lines.length>Room.menu.sub.sub.close.rules.length"))
        await ev("{const v=Room.menu.sub.sub;v.sel=v.cards.indexOf('Brood of Cockroaches');v.close.build();0}"); await cap('missing'); await key('KeyX')
        # walk the whole binder with the arrow keys
        n=await ev("(()=>{const v=new BinderView('vis');let seen=new Set([0]);for(let i=0;i<60;i++){v.move(1,0);seen.add(v.page);}const fwd=seen.size===v.pages;for(let i=0;i<60;i++)v.move(-1,0);return [fwd,v.page,v.sel%3===0]})()"); check('arrows reach every page and back', n==[True,0,True])
        await key('KeyX'); await key('KeyX'); check('back to 320x200', await ev("canvas.width===320")); await key('KeyX'); 
        # traders in the room
        await ev("Room.px=18;Room.py=6;Room.dir='right';0"); await key('KeyZ'); check('blue trader opens', await ev("Room.menu instanceof TraderView && Room.menu.color==='blue'"))
        before=await ev("[spareTotal(),collectionSize()]"); await key('ShiftLeft'); await cap('trade'); await key('KeyZ'); check('saved before the reveal', await ev("SAVE.trades===1 && JSON.parse(localStorage.gbcsave).trades===1 && Room.menu.phase==='work'")); await cap('work')
        await pg.wait_for_timeout(1700); await cap('prize'); after=await ev("collectionSize()"); check(f'3 for 1 {before} {after}', after==before[1]-2); await key('KeyZ'); await key('KeyX')
        await ev("Room.menu=null;Room.dialog=null;Room.px=18;Room.py=3;Room.dir='right';0"); await key('KeyZ'); print('red off:', await ev("Room.dialog&&Room.dialog.pages.map(p=>p.join(' ')).join(' / ')"))
        # floor clear, once, through a room visit
        t0=await ev("SAVE.tokens"); await ev("NPCS.forEach(n=>SAVE.beaten[n.deck]=true);Room.enter();0"); print('floor:', await ev("Room.dialog.pages.map(p=>p.join(' ')).join(' / ')")); check('+10 once', await ev(f"(Room.enter(),SAVE.tokens==={t0}+10)"))
        await ev("Room.dialog=null;Room.px=18;Room.py=3;Room.dir='right';0"); await key('KeyZ'); check('red trader on', await ev("Room.menu&&Room.menu.color==='red'")); await key('ShiftLeft'); await cap('red'); await ev("Room.menu=null;0")
        # every room with machines: reachable, opens
        for f in await ev("FLOORS.map(f=>[f.id,f.room])"):
            await ev(f"Room.visited['{f[1]}']=true;Room.goto('{f[1]}',18,7,'right');0"); await pg.wait_for_timeout(900); await key('KeyZ'); check(f[1], await ev(f"Room.menu instanceof TraderView && Room.menu.set==='{f[0]}' && !Room.solid(18,3) && !Room.solid(18,7)"))
            await ev("Room.menu=null;0"); await cap('r_'+f[1])
        # test packs are hidden unless the test button is on
        check('no free packs', await ev("!new VendingMenu('vis').menu.items.some(i=>/FREE/.test(i))")); check('free packs in test mode', await ev("(SAVE.testDock=true,new VendingMenu('vis').menu.items.some(i=>/FREE/.test(i)))"))
        # card reader with flavor text
        await ev("SAVE.testDock=false;Room.menu=new CardDetail(fakeCard('Man-o\\'-War'),[]);0"); await cap('detail'); await ev("Room.menu=null;0")
        # real end of a duel: conceding at once pays nothing, a 5-turn loss pays
        async def duel(turns):
            await ev(f"SAVE.deck=SAVE.deck||'white';setScene(new Duel(NPCS[0]));scene.intro=null;scene.G.P(0).turnsTaken={turns};scene.finish(1);scene.resultT=60;0"); await key('KeyZ'); await pg.wait_for_timeout(500); return await ev("Room.dialog&&Room.dialog.pages.map(p=>p.join(' ')).join(' / ')")
        print('concede:', await duel(1)); print('long loss:', await duel(6))
        print('errors',errs[:5]); await b.close()
asyncio.run(main())
