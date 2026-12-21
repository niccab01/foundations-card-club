import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text[:300]) if m.type=='error' and 'Failed to' not in m.text and 'art failed' not in m.text else None)
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        await pg.evaluate("SAVE.deck='green'; SAVE.opts.msgSpeed=2; startDuel(NPCS2[2])")
        await pg.wait_for_timeout(300)
        await pg.evaluate("scene.intro=null"); await pg.wait_for_function("scene.views.length && scene.views[0].constructor.name==='MulliganView'", timeout=20000, polling=200); await pg.evaluate("scene.answer(true)")
        await pg.wait_for_timeout(2500)
        print('inject', flush=True)
        await asyncio.wait_for(pg.evaluate("scene.playAnim({kind:'drew',pid:0,cards:[fakeCard('Llanowar Elves'),fakeCard('Forest')],idx:0,dur:99999,scroll:0}); 1"), 5)
        print('injected', flush=True)
        for i in range(4):
            r = await asyncio.wait_for(pg.evaluate("JSON.stringify({f:frame,a:scene.anim&&scene.anim.kind, t:scene.anim&&scene.anim.t, v:scene.views.map(v=>v.constructor.name), step:scene.G.step, turn:scene.G.turn, m:scene.msgs.slice(-1)[0]})"), 5)
            print(r, flush=True); await pg.wait_for_timeout(1000)
        await b.close()
asyncio.run(main())
