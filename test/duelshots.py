import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text[:300]) if m.type=='error' and 'Failed to' not in m.text and 'art failed' not in m.text else None)
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        cv=pg.locator('#lcd')
        async def shot(n): print('shot',n,flush=True); await cv.screenshot(path='test/shots/'+n+'.png')
        async def key(k,hold=40,after=150): await pg.keyboard.down(k); await pg.wait_for_timeout(hold); await pg.keyboard.up(k); await pg.wait_for_timeout(after)
        deck=sys.argv[1] if len(sys.argv)>1 else 'green'
        await pg.evaluate(f"SAVE.deck='{deck}'; SAVE.opts.msgSpeed=2; startDuel(NPCS2[2])")
        await pg.wait_for_timeout(700); await shot('i1')
        await pg.evaluate("scene.intro=null")
        for i in range(40):
            v = await pg.evaluate("scene.views.length?scene.views[0].constructor.name:''")
            if v=='MulliganView': break
            await pg.wait_for_timeout(250)
        await shot('i2_mull'); await pg.evaluate("scene.answer(true)")
        for i in range(60):
            v = await asyncio.wait_for(pg.evaluate("(scene.views.length?scene.views[0].constructor.name:'')+(scene.anim?'A'+scene.anim.kind:'')"),5); print(v,flush=True)
            if v=='MenuView': break
            await pg.wait_for_timeout(250)
        async def anim(js, name, keys=()):
            await pg.evaluate(js+";0"); await pg.wait_for_timeout(250)
            for k in keys: await key(k,30,80)
            await shot(name)
        await anim("scene.playAnim({kind:'cast',pid:1,card:fakeCard('Shivan Dragon'),dur:99999,scroll:0})",'c0'); await pg.evaluate("scene.anim=null")
        await anim("scene.playAnim({kind:'cast',pid:1,card:fakeCard('Deep-Sea Kraken'),dur:99999,scroll:0})",'c1')
        await key('ArrowDown',30,80); await key('ArrowDown',30,80); await key('ArrowDown',30,80); await shot('c2')
        for i in range(10): await key('ArrowDown',30,50)
        await shot('c3'); await pg.evaluate("scene.anim=null")
        await anim("scene.playAnim({kind:'drew',pid:0,cards:[fakeCard('Llanowar Elves'),fakeCard('Forest')],idx:0,dur:99999,scroll:0})",'w0')
        await key('KeyZ'); await pg.wait_for_timeout(200); await shot('w1'); await pg.evaluate("scene.anim=null")
        await anim("scene.playAnim({kind:'turn',pid:1,dur:400})",'tu1'); await pg.evaluate("scene.anim=null")
        await anim("scene.playAnim({kind:'turn',pid:0,dur:400})",'tu0'); await pg.evaluate("scene.anim=null")
        await pg.wait_for_timeout(100); await shot('board')
        await pg.evaluate("scene.result='win'; scene.resultT=90"); await pg.wait_for_timeout(200); await shot('res1')
        await pg.evaluate("scene.result='lose'; scene.resultT=90"); await pg.wait_for_timeout(200); await shot('res2')
        await b.close()
asyncio.run(main())
