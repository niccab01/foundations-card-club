import asyncio, base64
from playwright.async_api import async_playwright
URL='file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500)
        async def cap(js,name,wait=300):
            try: await pg.evaluate(js+';0')
            except Exception as e: print('JSERR',name,e); return
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/Q_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await pg.evaluate("localStorage.clear();ArtStore.offline=true;SAVE.deck='plague';grantPrecon('plague');SAVE.opts.drawPopups=false;SAVE.opts.popups=false")
        await pg.evaluate("setScene(new Duel(NPCS4[2]))"); await pg.wait_for_timeout(800)
        for _ in range(3): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        for i in range(60):
            r=await pg.evaluate("scene.req ? scene.req.type : (scene.anim? 'anim' : 'none')")
            if r=='priority' and await pg.evaluate("scene.G.active===0 && scene.G.step==='main1'"): break
            if r in ('yesno','anim'): await pg.keyboard.press('KeyZ')
            elif r=='priority': await pg.evaluate("scene.answer({kind:'pass'});0")
            await pg.wait_for_timeout(200)
        setup = """{const G=scene.G;const put=(n,pid,o={})=>{const c=G.makeCard(n,pid);G.rawMove(c,'battlefield',{controller:pid});c.sick=false;Object.assign(c,o);return c;};
          const a=put('Unworthy Dead',0); const h=put('Brilliant Halo',0); h.attachedTo=a; const s=put('Sicken',1); s.attachedTo=a;
          const b=put('Wall of Junk',0,{tapped:true}); const e=put('Pegasus Charger',0,{tapped:true}); const f=put("Serra's Embrace",0); f.attachedTo=e;
          const o=put('Abyssal Horror',1); const o2=put('Flesh Reaver',1,{tapped:true}); const d=put('Despondency',0); d.attachedTo=o2;
          put('Pestilence',1); put('Coral Trickster',1,{faceDown:true}); window._t=[a,o,o2];G.onUpdate();}"""
        await cap(setup,"board")
        await cap("scene.views.push(new FieldView(scene));scene.views[scene.views.length-1].obj=scene.views[scene.views.length-1].rows()[2][0].c","field_attach")
        await cap("scene.views=[];scene.G.destroy(window._t[1])","destroy_flash",120)
        await cap("0","destroy_crumble",350)
        await pg.wait_for_timeout(800)
        await cap("scene.playAnim({kind:'step',label:'MAIN PHASE 2',pid:0,dur:200})","step_banner",250)
        print('errors',errs[:5]); await b.close()
asyncio.run(main())
