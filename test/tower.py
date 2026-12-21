import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        cv=pg.locator('#lcd')
        async def shot(js,name,wait=300):
            try: await pg.evaluate(js+';0')
            except Exception as e: print('JSERR',name,str(e)[:300]); return
            await pg.wait_for_timeout(wait); await cv.screenshot(path=f'test/shots/T_{name}.png')
        await pg.evaluate("localStorage.clear();ArtStore.offline=true;SAVE.deck='white';grantPrecon('white')")
        await shot("World.arrive('fdn')","0world",700)
        for r,px,py in [('room1',10,10),('tsp_entrance',9,10),('tsp_hall',9,8),('tsp_duel',18,6),('tsp_library',1,6)]:
            await shot(f"Room.visited['{r}']=true;Room.goto('{r}',{px},{py},'up');Room.fade=0;Room.banner=null;Room.dialog=null",'1'+r,500)
        print(errs[:5]); await b.close()
asyncio.run(main())
