import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':800,'height':720})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('CON',m.text[:300]) if m.type=='error' and 'Failed to' not in m.text and 'art failed' not in m.text else None)
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(500)
        cv=pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path='test/shots/'+n+'.png')
        async def key(k): await pg.keyboard.down(k); await pg.wait_for_timeout(40); await pg.keyboard.up(k); await pg.wait_for_timeout(150)
        await pg.evaluate("SAVE.deck='slivers'; SAVE.opts.msgSpeed=2; SAVE.opts.drawPopups=false; startDuel(NPCS[1])")
        await pg.wait_for_timeout(500); await pg.evaluate("scene.intro=null")
        for i in range(40):
            if await pg.evaluate("scene.views.length?scene.views[0].constructor.name:''")=='MulliganView': break
            await pg.wait_for_timeout(250)
        await pg.evaluate("scene.answer(true)")
        await pg.evaluate("""(()=>{const G=scene.G; const put=(n,pid,tap)=>{const c=G.makeCard(n,pid); c.zone=null; G.move(c,'battlefield',{controller:pid}); c.sick=false; if(tap) c.tapped=true; return c;};
          ['Plains','Plains','Mountain','Forest','Forest','Forest'].forEach((n,i)=>put(n,0,i<2));
          ['Gemhide Sliver','Fury Sliver','Venser\\'s Sliver','Sidewinder Sliver','Watcher Sliver'].forEach(n=>put(n,0));
          ['Island','Island','Island','Island','Island'].forEach((n,i)=>put(n,1,i<3));
          const blue=DATA.decks.blue.map(e=>e.name||e[1]||e).filter(n=>DATA.cards[n] && DATA.cards[n].types.includes('Creature')).slice(0,4); blue.forEach(n=>put(n,1));
          const ench=DATA.decks.blue.map(e=>e.name||e[1]||e).filter(n=>DATA.cards[n] && !DATA.cards[n].types.includes('Creature') && !DATA.cards[n].types.includes('Land') && (DATA.cards[n].types.includes('Enchantment')||DATA.cards[n].types.includes('Artifact'))).slice(0,2); ench.forEach(n=>put(n,1));
        })()""")
        for i in range(80):
            v=await pg.evaluate("(scene.views.length?scene.views[0].constructor.name:'')+(scene.anim?'A':'')")
            if v=='MenuView': break
            await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(300); await shot('b0')
        await pg.evaluate("scene.views.push(new FieldView(scene))"); await pg.wait_for_timeout(200); await key('ArrowRight'); await shot('b1')
        await pg.evaluate("scene.views.pop(); scene.views.push(new HandView(scene))"); await pg.wait_for_timeout(200); await key('ArrowDown'); await shot('b2')
        await b.close()
asyncio.run(main())
