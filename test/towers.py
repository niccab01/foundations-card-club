# Tower checkpoint: receptionist, precon choice, block-only decks, usual deck back on the way out, old saves, empty towers.
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':976,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(100)
        async def shot(n): await pg.locator('#lcd').screenshot(path=f'test/shots/T_{n}.png')
        async def talk(stop='Room.menu'):
            for _ in range(60):
                if await ev(f"!!({stop})"): return
                await key('KeyZ') if await ev("!!Room.dialog") else await pg.wait_for_timeout(120)
        free="!Room.dialog&&!Room.menu&&!Greeter.cut&&Room.fade<=0"
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');World.node='usg';setScene(World);0"); await pg.wait_for_timeout(500); await key('KeyZ'); await pg.wait_for_timeout(700)
        check('in the entrance, usual deck put away', await ev("scene===Room&&Room.cfg.id==='usg_entrance'&&SAVE.deck===null&&SAVE.homeDeck==='white'&&SAVE.tower==='usg'"))
        await talk('Greeter.cut'); await pg.wait_for_timeout(350); await shot('walk'); check('the receptionist walks over', await ev("ROOMS.usg_entrance.people[0].x!==3||ROOMS.usg_entrance.people[0].y!==2"))
        await talk(); at=await ev("[ROOMS.usg_entrance.people[0].x,ROOMS.usg_entrance.people[0].y,Room.px,Room.py]"); check('stands next to the player',abs(at[0]-at[2])+abs(at[1]-at[3])==1,at)
        check('12 precons offered', await ev("Room.menu instanceof TowerPicker&&Room.menu.list.length===12")); await pg.wait_for_timeout(100); await shot('picker')
        await key('KeyX'); await talk(free); check('declining: back at the desk, no deck', await ev("SAVE.deck===null&&ROOMS.usg_entrance.people[0].x===3&&ROOMS.usg_entrance.people[0].y===2"))
        await ev("Room.px=9;Room.py=1;Room.dir='up';0"); await key('ArrowUp'); check('the door is a hard stop', await ev("Room.cfg.id==='usg_entrance'&&!!Room.dialog")); await shot('door'); await talk(free)
        await ev("Room.px=3;Room.py=4;Room.dir='up';0"); await key('KeyZ'); await talk(); check('the desk offers again', await ev("Room.menu instanceof TowerPicker"))
        await key('ArrowDown',2); k=await ev("Room.menu.list[Room.menu.sel].d"); await key('KeyZ'); await key('KeyZ'); check('took it', await ev(f"SAVE.deck==='{k}'&&SAVE.gotPrecon['{k}']"),k); await talk(free)
        await ev("Room.px=9;Room.py=1;Room.dir='up';0"); await key('ArrowUp'); await pg.wait_for_timeout(600); check('the door opens', await ev("Room.cfg.id")=='usg_hall')
        # decks inside
        d=await ev("usableDecks(SAVE.tower)"); check('only block decks listed',d==[k],d)
        r=await ev("""()=>{const d=newCustomDeck(deckCardsOf(SAVE.deck),'MINE');const E=new DeckEditor(d);SAVE.coll['Serra Angel']=4;E.rebuild();const foreign=E.list.filter(n=>!inBlock(n,'usg'));d.cards['Serra Angel']=1;const iss=deckIssues(d.cards,'usg');const no=E.canAdd('Serra Angel');delete d.cards['Serra Angel'];return {tower:d.tower,foreign,iss,no,ok:deckIssues(d.cards,'usg'),id:d.id,home:usableDecks(null)}}""")
        check('editor keeps to the block',r['tower']=='usg' and not r['foreign'] and 'Urza block' in r['iss'][-1] and 'Urza block' in r['no'] and r['ok']==[],r)
        await ev(f"SAVE.deck='{r['id']}';Room.menu=new DeckMenu();0"); await pg.wait_for_timeout(120); await shot('decks'); await ev("Room.menu=null;0")
        # every precon of every tower is legal in its own tower
        check('all precons legal at home', (b3:=await ev("Object.keys(TOWERS).flatMap(t=>towerDecks(t).filter(d=>outsiders(deckCardsOf(d),t).length))"))==[],b3)
        # leave, come back
        await ev("World.arrive('usg');0"); await pg.wait_for_timeout(400); check('usual deck back outside', await ev("SAVE.deck==='white'&&SAVE.tower===null"))
        await key('KeyZ'); await pg.wait_for_timeout(900); check('tower deck remembered, no second speech', await ev(f"SAVE.deck==='{r['id']}'&&!Greeter.cut&&!Room.menu"))
        # an old save deep inside a tower
        await ev("""(()=>{const s=JSON.parse(localStorage.getItem('gbcsave'));delete s.tower;delete s.homeDeck;delete s.towerDeck;s.deck='white';s.loc={room:'vis_library',px:5,py:6,dir:'up'};localStorage.setItem('gbcsave',JSON.stringify(s));})()"""); await pg.reload(); await pg.wait_for_timeout(500); await ev("resumeGame();0"); await pg.wait_for_timeout(400)
        check('old save: taken to the entrance', await ev("Room.cfg.id==='mir_entrance'&&SAVE.homeDeck==='white'&&SAVE.deck===null")); await talk(); check('and offered its precons', await ev("Room.menu instanceof TowerPicker&&Room.menu.t==='mir'"))
        # an empty tower
        await ev("Room.menu=null;Greeter.reset();World.arrive('zen');0"); await pg.wait_for_timeout(500); await key('KeyZ'); await pg.wait_for_timeout(800); await talk('Greeter.cut'); await talk(free); check('empty tower: greeted, free to walk in', await ev("SAVE.tower==='zen'&&!needsPrecon('zen')&&!ROOMS.zen_entrance.doors[0].locked()")); await shot('zen')
        # the save keeps it all
        check('saved', await ev("(()=>{const s=JSON.parse(localStorage.getItem('gbcsave'));return s.tower==='zen'&&s.homeDeck==='white'})()"))
        print('errors',errs[:4]); print('failed:',bad); await b.close()
asyncio.run(main())
