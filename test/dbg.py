import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text[:300]))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        await pg.evaluate("SAVE.deck='green'; SAVE.opts.msgSpeed=2; startDuel(NPCS2[2])")
        await pg.wait_for_timeout(300)
        
        for i in range(2):
            await pg.keyboard.down('KeyZ'); await pg.wait_for_timeout(40); await pg.keyboard.up('KeyZ'); await pg.wait_for_timeout(1500)
        for i in range(8):
            print(await pg.evaluate("JSON.stringify({a:scene.anim&&scene.anim.kind, t:scene.anim&&scene.anim.t, v:scene.views.map(v=>v.constructor.name), ps:!!scene.pendingSay, step:scene.G.step, turn:scene.G.turn, intro:!!scene.intro})"))
            await pg.wait_for_timeout(700)
        print(await pg.evaluate("JSON.stringify({a:scene.anim&&scene.anim.kind, v:scene.views.map(v=>v.constructor.name), ps:!!scene.pendingSay, pa:!!scene.pausedAnim})"))
        await pg.wait_for_timeout(300)
        print(await pg.evaluate("scene.playAnim({kind:'cast',pid:1,card:fakeCard('Shivan Dragon'),dur:130,scroll:0}); JSON.stringify({a:scene.anim&&scene.anim.kind})"))
        await pg.wait_for_timeout(200)
        print(await pg.evaluate("JSON.stringify({a:scene.anim&&scene.anim.kind, t:scene.anim&&scene.anim.t})"))
        print(await pg.evaluate("(()=>{try{scene.drawAnim(); return 'ok '+scene.anim.kind}catch(e){return 'E '+e.stack}})()"))
        await b.close()
asyncio.run(main())
