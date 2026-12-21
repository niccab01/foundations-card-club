import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text[:500]) if m.type=='error' and 'Failed to' not in m.text and 'art failed' not in m.text else None)
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        cv=pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path='test/shots/'+n+'.png')
        async def key(k): await pg.keyboard.down(k); await pg.wait_for_timeout(40); await pg.keyboard.up(k); await pg.wait_for_timeout(200)
        await pg.evaluate("SAVE.deck='fungus'; SAVE.opts.msgSpeed=2; SAVE.opts.drawPopups=false; startDuel(NPCS[0])")
        await pg.wait_for_timeout(500); await pg.evaluate("scene.intro=null")
        for i in range(40):
            if await pg.evaluate("scene.views.length?scene.views[0].constructor.name:''")=='MulliganView': break
            await pg.wait_for_timeout(250)
        await pg.evaluate("scene.answer(true)"); await pg.evaluate("(()=>{const G=scene.G; const c=G.makeCard('Terramorphic Expanse',0); c.zone=null; G.move(c,'battlefield',{controller:0}); c.sick=false;})()")
        for i in range(80):
            v=await pg.evaluate("(scene.views.length?scene.views[0].constructor.name:'')+(scene.anim?'A':'')+(scene.G.active===0?'0':'1')")
            if v=='MenuView0': break
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(300); await shot('t0')
        st="JSON.stringify({v:scene.views.map(v=>v.constructor.name),a:scene.anim&&scene.anim.kind,lands:scene.G.lands(0).map(c=>c.name+(c.tapped?'(T)':'')),lib:scene.G.P(0).library.length})"
        print(await pg.evaluate(st))
        acts = await pg.evaluate("(()=>{const c=scene.G.lands(0).find(c=>c.name==='Terramorphic Expanse'); return JSON.stringify(scene.actionsFor(c).map(a=>a.label))})()")
        print('actions', acts)
        await pg.evaluate("(()=>{const c=scene.G.lands(0).find(c=>c.name==='Terramorphic Expanse'); const a=scene.actionsFor(c)[0]; scene.views=[]; a.fn()})()")
        await pg.wait_for_timeout(1500); await shot('t1'); print(await pg.evaluate(st))
        await key('KeyZ'); await pg.wait_for_timeout(2500); await shot('t2'); print(await pg.evaluate(st))
        await b.close()
asyncio.run(main())
