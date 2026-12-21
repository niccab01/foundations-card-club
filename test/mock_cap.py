import asyncio, base64
from playwright.async_api import async_playwright
URL='file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        async def cap(js,name,wait=300):
            await pg.evaluate(js+';0'); await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'spritecook/mock/raw_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await pg.evaluate("localStorage.clear();ArtStore.offline=true")
        await cap("SAVE.deck='white';grantPrecon('white');Room.cfg=ROOM1;Room.px=10;Room.py=8;setScene(Room);Room.fade=0;Room.dialog=null","room")
        await cap("Room.talk(NPCS[0])","talk")
        await cap("Room.dialog=null;setScene(new Duel(NPCS[2]))","faceoff",900)
        for _ in range(3): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        for i in range(40):
            r=await pg.evaluate("scene.req ? scene.req.type : (scene.anim? 'anim' : 'none')")
            if r=='priority' and await pg.evaluate("scene.G.active===0 && scene.G.step==='main1'"): break
            if r in('yesno','anim'): await pg.keyboard.press('KeyZ')
            elif r=='priority': await pg.evaluate("scene.answer({kind:'pass'});0")
            await pg.wait_for_timeout(250)
        await cap("0","duel")
        print(await pg.evaluate("[document.getElementById('lcd').width,document.getElementById('lcd').height, typeof NPCS[2].name, NPCS[2].name]"))
        print('errors',errs[:5]); await b.close()
asyncio.run(main())
