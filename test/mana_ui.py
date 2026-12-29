# extra mana on the real duel screen: a two-mana spell from one Forest with Wild Growth, and TAP FOR MANA leaving both floating
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1168,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k):
            await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(90)
        view=lambda: ev("scene.views.length?scene.views[scene.views.length-1].constructor.name:''")
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');SAVE.opts.popMode=0;setScene(new Duel(NPCS[0]));scene.intro=null;0")
        for _ in range(90):
            if await view()=='MenuView': break
            await key('KeyZ')
        await ev("""(()=>{const G=scene.G;G.active=0;G.step='main1';G.stack.length=0;const put=(p,n,z)=>{const c=G.makeCard(n,p);c.zone=null;G.rawMove(c,z,{controller:p});c.sick=false;return c;};
          for(const c of G.lands(0).slice())G.rawMove(c,'exile');const grow=()=>{const f=put(0,'Forest','battlefield'),w=put(0,'Wild Growth','battlefield');w.attachedTo=f;G.bfVer++;return f;};window.A=grow();window.K=put(0,'Kavu Titan','hand');window.grow=grow;scene.req.actions=G.legalActions(0);})()""")
        check('Kavu Titan can be cast from one Forest', await ev("!!scene.req.actions.find(a=>a.card===K&&a.kind==='cast')"))
        await ev("scene.answer(scene.req.actions.find(a=>a.card===K&&a.kind==='cast'));0"); await pg.wait_for_timeout(300)
        for _ in range(60):
            if await ev("K.zone==='battlefield'") and await view()=='MenuView': break
            if await view()=='MenuView': await ev("scene.answer({kind:'pass'});0"); await pg.wait_for_timeout(150)
            else: await key('KeyZ')
        check('it resolves', await ev("K.zone==='battlefield'")); check('the Forest is tapped and nothing floats', await ev("A.tapped&&!poolString(scene.G.P(0).pool)"), await ev("poolString(scene.G.P(0).pool)"))
        await ev("window.B=grow();0"); n=await ev("scene.canTapForMana(B)"); await ev("scene.tapForMana(B);0"); await pg.wait_for_timeout(400)
        for _ in range(6):
            if await view()=='MenuView' or not await view(): break
            await key('KeyZ')
        check('TAP FOR MANA gives both', n and await ev("(scene.G.P(0).pool.G||0)")==2, await ev("JSON.stringify(scene.G.P(0).pool)")); check('no page errors', not errs, errs[:3]); await b.close(); print('failures',bad)
asyncio.run(main())
