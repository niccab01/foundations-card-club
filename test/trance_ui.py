# Shaman's Trance on the real duel screen: the FOE GRAVE entry, and a flashback cast from the opponent's graveyard
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1168,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(90)
        view=lambda: ev("scene.views.length?scene.views[scene.views.length-1].constructor.name:''")
        async def menu():
            for _ in range(90):
                if await view()=='MenuView': return True
                await key('KeyZ')
        async def pick(t):
            i=await ev(f"scene.views[scene.views.length-1].items().indexOf('{t}')"); await ev(f"scene.views[scene.views.length-1].sel={i};0"); await pg.wait_for_timeout(80); return i
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');SAVE.opts.popMode=0;setScene(new Duel(NPCS[0]));scene.intro=null;0"); await menu()
        await ev("""(()=>{const G=scene.G;G.active=0;G.step='main1';G.stack.length=0;const put=(p,n,z)=>{const c=G.makeCard(n,p);c.zone=null;G.rawMove(c,z,{controller:p});c.sick=false;return c;};
          for(let i=0;i<8;i++)put(0,'Mountain','battlefield');window.F=put(1,'Firebolt','graveyard');put(1,'Shock','graveyard');window.D=put(1,'Wind Drake','battlefield');window.TR=put(0,"Shaman's Trance",'hand');scene.req.actions=G.legalActions(0);})()""")
        check('no entry before', not await ev("scene.views[scene.views.length-1].items().includes('FOE GRAVE')"))
        await ev("scene.answer(scene.req.actions.find(a=>a.card===TR&&a.kind==='cast'));0"); await pg.wait_for_timeout(300)
        for _ in range(60):
            if await view()=='MenuView' and await ev("!scene.G.stack.length&&!!scene.G.hit('Trance',0)"): break
            if await view()=='MenuView' and await ev("scene.G.stack.length>0"): await ev("scene.answer({kind:'pass'});0"); await pg.wait_for_timeout(150)
            else: await key('KeyZ')
        i=await pick('FOE GRAVE'); check('FOE GRAVE in the menu', i>=0, i); await pg.locator('#lcd').screenshot(path='test/shots/trance_menu.png')
        await key('KeyZ'); check('opens their graveyard', await view()=='GraveView' and await ev("scene.views[scene.views.length-1].pid")==1)
        await ev("(()=>{const v=scene.views[scene.views.length-1];v.sel=v.list().indexOf(F)})()"); await pg.wait_for_timeout(100); await pg.locator('#lcd').screenshot(path='test/shots/trance_grave.png')
        await key('KeyZ'); await pg.wait_for_timeout(100); await pg.locator('#lcd').screenshot(path='test/shots/trance_card.png'); check('the card can be used', await view()=='CardDetailView')
        await key('KeyZ'); await pg.wait_for_timeout(200)
        for _ in range(40):
            if await ev("scene.req&&scene.req.type==='target'"): break
            await key('KeyZ')
        check('asks for a target', await ev("scene.req&&scene.req.type==='target'")); await ev("scene.answer(D);0"); await pg.wait_for_timeout(300)
        for _ in range(60):
            if await ev("F.zone==='exile'&&D.zone!=='battlefield'"): break
            if await view()=='MenuView': await ev("scene.answer({kind:'pass'});0"); await pg.wait_for_timeout(150)
            else: await key('KeyZ')
        check('Firebolt hits and is exiled', await ev("F.zone==='exile'&&D.zone==='graveyard'"), await ev("[F.zone,D.zone]")); check('no page errors', not errs, errs[:3]); await b.close(); print('failures',bad)
asyncio.run(main())
