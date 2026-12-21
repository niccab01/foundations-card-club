import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1440,'height':960})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text))
        await pg.goto('file:///home/claude/mtg/test/'+sys.argv[1]); await pg.wait_for_timeout(400)
        await pg.screenshot(path=sys.argv[2]); await b.close()
asyncio.run(main())
