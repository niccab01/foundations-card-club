import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(400)
        cv=pg.locator('#lcd')
        await pg.evaluate("""localStorage.clear();SAVE.coll={};SAVE.gotPrecon={};SAVE.custom=[];SAVE.deck='green';grantPrecon('green');
          for(let i=0;i<5;i++) addToCollection(openBooster('fdn').map(c=>c.name));
          const d=newCustomDeck(deckCardsOf('green'),'TEST DECK'); d.cards['Vivien Reid']=1; SAVE.coll['Vivien Reid']=1; registerCustom(d); SAVE.deck=d.id;
          setScene(new Duel(NPCS[2]));0""")
        await pg.wait_for_timeout(600)
        for _ in range(3):
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        for i in range(40):
            r=await pg.evaluate("scene.req ? scene.req.type : (scene.anim? 'anim:'+scene.anim.kind : 'none')")
            if r=='priority' and await pg.evaluate("scene.G.active===0 && scene.G.step==='main1'"): break
            if r=='yesno': await pg.keyboard.press('KeyZ')
            elif r and r.startswith('anim'): await pg.keyboard.press('KeyZ')
            elif r=='priority': await pg.evaluate("scene.answer({kind:'pass'});0")
            await pg.wait_for_timeout(250)
        print('state', await pg.evaluate("scene.G.turn+' '+scene.G.step+' '+(scene.req&&scene.req.type)"))
        await pg.evaluate("""(async()=>{const G=scene.G; const put=async(n,pid)=>{const c=G.makeCard(n,pid);c.zone=null;await G.move(c,'battlefield',{controller:pid});c.sick=false;return c;};
          window._v=await put('Vivien Reid',0); window._l=await put('Liliana, Dreadhorde General',1); await put('Thornwood Falls',0); await put('Scoured Barrens',1);
          window._c=await put('Quakestrider Ceratops',0); const ax=await put('Leyline Axe',0); ax.attachedTo=window._c; await G.treasure(1,1); await G.settle();})();0""")
        await pg.wait_for_timeout(600)
        await cv.screenshot(path='test/shots/pw1.png')
        await pg.evaluate("scene.views=[new AttackView(scene,{candidates:[window._c],planeswalkers:[window._l]})];0")
        await pg.wait_for_timeout(100); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(100); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        await cv.screenshot(path='test/shots/pw2.png')
        print(errs)
        await b.close()
asyncio.run(main())
