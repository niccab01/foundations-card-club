# opens a duel with new-block decks, checks for page errors and saves a few pictures: python3 test/fxui.py deck foe
import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1200,'height':640}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(800)
        print(await pg.evaluate("(()=>{const t=performance.now();return [Object.keys(IMPL).length, Object.keys(FX.report).length, performance.timing.domComplete-performance.timing.responseStart]})()"))
        print('errors',errs)
asyncio.run(main())
