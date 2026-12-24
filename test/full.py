import asyncio, sys
from playwright.async_api import async_playwright
ART=sys.argv[1] if len(sys.argv)>1 else 'file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(ART); await pg.wait_for_timeout(500)
        cv=pg.locator('#lcd')
        async def shot(js,name,wait=250):
            try: await pg.evaluate(js+';0')
            except Exception as e: print('JSERR',name,e); return
            await pg.wait_for_timeout(wait); await cv.screenshot(path=f'test/shots/F_{name}.png')
        await pg.evaluate("localStorage.clear();ArtStore.offline=true")
        await shot("SAVE.coll={};SAVE.gotPrecon={};SAVE.custom=[];SAVE.deck=null","00title",500)
        for _ in range(60):
            if await pg.evaluate("ArtStore.loaded")>=8: break
            await pg.wait_for_timeout(500)
        print('art loaded', await pg.evaluate("ArtStore.loaded"))
        await shot("SAVE.deck='slivers';grantPrecon('slivers');grantPrecon('white');for(let i=0;i<4;i++)addToCollection(openBooster('fdn').map(c=>c.name));addToCollection(Object.keys(window.ART_EMBED||{}));Room.cfg=ROOM1;Room.px=10;Room.py=11;setScene(Room)","01room1_welcome")
        await shot("Room.dialog=null","02room1")
        await shot("Room.goto('tsp_duel',18,6,'left');Room.fade=0;Room.dialog=null","03room2")
        await shot("Room.goto('room1',18,6,'left');Room.fade=0;Room.dialog=null;Room.menu=new PauseMenu()","04pause")
        await shot("Room.menu=new DeckViewer('white',true)","05deckviewer")
        await shot("Room.menu=new CardDetail(fakeCard('Sire of Seven Deaths'),[])","06detail")
        await shot("Room.menu=new ArtView('Sire of Seven Deaths')","07artview",800)
        await shot("Room.menu=new OptionsView()","08options")
        await shot("Room.menu=new CollectionView();Room.menu.sel=Math.max(0,Room.menu.list.indexOf('Drake Hatcher'))","09collection")
        await shot("const d=newCustomDeck(deckCardsOf('white'),'ANGEL RUSH');d.cards['Skyship Buccaneer']=1;Room.menu=new DeckEditor(d);Room.menu.sel=Math.max(0,Room.menu.list.indexOf('Skyship Buccaneer'))","10editor")
        await shot("Room.menu=new DeckMenu()","11deckmenu")
        await shot("Room.menu=new VendingMenu('fdn')","12vending")
        await shot("Room.menu=new PackOpening('fdn',1)","13pack")
        await shot("const P=Room.menu;P.cards[13]={name:'Sire of Seven Deaths',rarity:'M',isNew:true,foil:false};P.phase='reveal';P.idx=13;P.t=20","14reveal")
        await shot("Room.menu.phase='summary'","15summary")
        await shot("Room.menu=null;Room.talk(NPCS[0])","16talk")
        await shot("Room.dialog=null;SAVE.deck='white';setScene(new Duel(NPCS[2]))","17faceoff",900)
        for _ in range(3):
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        for i in range(40):
            r=await pg.evaluate("scene.req ? scene.req.type : (scene.anim? 'anim' : 'none')")
            if r=='priority' and await pg.evaluate("scene.G.active===0 && scene.G.step==='main1'"): break
            if r=='yesno':
                if i==0: await cv.screenshot(path='test/shots/F_18mulligan.png')
                await pg.keyboard.press('KeyZ')
            elif r=='anim': await pg.keyboard.press('KeyZ')
            elif r=='priority': await pg.evaluate("scene.answer({kind:'pass'});0")
            await pg.wait_for_timeout(250)
        await shot("0","19duel")
        await shot("{const G=scene.G;const c=G.makeCard('Burglar Rat',0);c.zone='hand';G.P(0).hand.unshift(c);scene.views.push(new HandView(scene));}","20hand")
        await shot("scene.views=[new GraveView(scene)]","21grave")
        await shot("scene.views=[];scene.anim={kind:'cast',card:scene.G.P(0).hand.find(c=>c.name==='Burglar Rat'),t:30,dur:999,scroll:0,hold:true}","22castwin")
        print('errors',errs[:5])
        await b.close()
asyncio.run(main())
