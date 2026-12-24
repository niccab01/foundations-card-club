import asyncio, base64, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console', lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(600)
        async def cap(js,name,wait=350):
            try: await pg.evaluate(js+';0')
            except Exception as e: print('JSERR',name,e); return
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/R2_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await pg.evaluate("localStorage.clear();ArtStore.offline=true;SAVE.deck='white';SAVE.towerDeck={usg:'sleeper',mir:'burningsky',tsp:DECK_ORDER2[0]};grantPrecon('white')")
        for rid in ['tsp_hall','plc_hall','plc_duel','plc_library','usg_entrance','usg_hall','usg_duel','usg_library']:
            await cap(f"Room.goto('{rid}',9,10,'up');Room.fade=0;Room.dialog=null;Room.banner=null", rid)
        await cap("World.arrive('usg');World.fade=0","world",600)
        await cap("Room.goto('plc_library',17,9,'right');Room.fade=0;Room.dialog=null;Room.menu=new VendingMenu('plc')","vend_plc")
        await cap("Room.menu=new PackOpening('plc',1)","pack_plc",500)
        await cap("const P=Room.menu;P.phase='summary'","pack_plc_sum",400)
        await cap("Room.menu=new PackOpening('usg',1);","pack_usg",500)
        await cap("Room.menu.phase='summary'","pack_usg_sum",400)
        await cap("Room.menu=null;Room.talk(NPCS3[0])","talk_plc")
        await cap("Room.dialog=null;setScene(new Duel(NPCS4[2]))","faceoff_usg",900)
        # boosters: count + readiness
        r=await pg.evaluate("(()=>{const o={};for(const s of ['plc','usg']){const p=boosterPool(s);o[s]={C:p.C.length,U:p.U.length,R:p.R.length,pack:openBooster(s).length};}return o})()")
        print(r); print('errors',errs[:8]); await b.close()
asyncio.run(main())
