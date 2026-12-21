# Screenshots of the portrait system: face-off, duel icons, result + unlock, dialog, picker, Nox sprite.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1000,'height':700})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        async def cap(js,name,wait=300):
            try: await pg.evaluate(js+';0')
            except Exception as e: print('JSERR',name,e); return
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            os.makedirs('test/shots',exist_ok=True)
            open(f'test/shots/P_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('portraits loaded:', await pg.evaluate("Object.keys(PortraitPNG.img).length"))
        await pg.evaluate("localStorage.clear();SAVE.deck='black';grantPrecon('black');unlockPortrait('black',true);SAVE.opts.drawPopups=false;SAVE.opts.popups=false")
        await cap("setScene(new Duel(NPCS[1]))","faceoff",900)
        await pg.evaluate("scene.intro=null")
        await pg.wait_for_timeout(1500)
        await pg.keyboard.press("KeyZ"); await pg.wait_for_timeout(1500)
        await cap("0","duel",200)
        await cap("scene.finish(0); scene.resultT=80","result_win",300)
        await cap("setScene(Room); Room.enter && 0; Room.dialog=new Dialog(['CELESTE: The light of the angels guides my deck!','YOU: We will see about that.'])","dialog",300)
        await cap("Room.dialog.page=1","dialog_you",200)
        await cap("Room.dialog=null; Room.menu=new PauseMenu(); Room.menu.sub=new PortraitPicker()","picker",300)
        await cap("Room.menu.sub.sel=0","picker_locked",200)
        print('saved portrait state:', await pg.evaluate("JSON.stringify({p:SAVE.portrait, ps:SAVE.portraits})"))
        print('errors',errs[:5]); await b.close()
asyncio.run(main())
