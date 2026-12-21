import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        cv=pg.locator('#lcd')
        for js,name in [(a.rsplit('@',1)[0],a.rsplit('@',1)[1]) for a in sys.argv[1:]]:
            await pg.evaluate(js); await pg.wait_for_timeout(300); await cv.screenshot(path='test/shots/'+name+'.png')
        await b.close()
asyncio.run(main())
