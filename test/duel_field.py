# Screenshots of the 480x300 duel: lands as tiles, manual mana tapping, floating-mana prompt, held opponent card.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1100,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(700)
        async def cap(name, wait=250):
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/D_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        async def key(k, n=1):
            for _ in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(90)
        await pg.evaluate("localStorage.clear();SAVE.deck='green';grantPrecon('green');unlockPortrait('green',true);SAVE.opts.drawPopups=false;SAVE.opts.msgSpeed=2;setScene(new Duel(NPCS[3]))")
        await cap('faceoff', 600)
        await pg.evaluate("scene.intro=null"); await pg.wait_for_timeout(1200)
        await key('KeyZ'); await pg.wait_for_timeout(2500)
        # build a mid-game board
        await pg.evaluate("""async()=>{const G=scene.G;
          const put=async(pid,pred,n)=>{const P=G.P(pid);for(let i=0;i<n;i++){const c=P.library.find(pred);if(!c)break;await G.move(c,'battlefield');c.sick=false;}};
          await put(0,c=>G.isLand(c),6); await put(0,c=>G.isCreature(c),4); await put(1,c=>G.isLand(c),5); await put(1,c=>G.isCreature(c),3);
          G.lands(1).slice(0,2).forEach(c=>c.tapped=true); G.onUpdate();}""")
        for i in range(40):
            ok=await pg.evaluate("!!(scene.req && scene.req.type==='priority' && scene.G.active===0 && scene.G.step==='main1')")
            if ok: break
            await key('KeyZ'); await pg.wait_for_timeout(300)
        await cap('board', 400)
        print('state', await pg.evaluate("JSON.stringify({step:scene.G.step,active:scene.G.active,req:scene.req&&scene.req.type,views:scene.views.length})"))
        # FIELD -> my lands row
        await pg.evaluate("scene.views.push(new FieldView(scene)); scene.views[scene.views.length-1].row=3; scene.views[scene.views.length-1].col=0")
        await cap('field_land', 300)
        await pg.evaluate("const fv=scene.views[scene.views.length-1]; scene.tapForMana(fv.cur().c)")
        await pg.evaluate("const fv=scene.views[scene.views.length-1]; if (fv.col!==undefined) fv.col=1; else scene.views.pop()")
        await cap('after_tap', 300)
        await pg.evaluate("const fv=scene.views.find(v=>v instanceof FieldView); scene.tapForMana(fv.rows()[3][2].c)")
        await cap('after_tap2', 300)
        # cast something from hand with the pool floating -> prompt
        r=await pg.evaluate("""()=>{const h=scene.G.P(0).hand; for(const c of h){const a=scene.actionsFor(c).find(x=>x.label.startsWith('CAST')); if(a){a.fn(); return c.name;}} return null;}""")
        print('casting', r, 'pool', await pg.evaluate("poolString(scene.G.P(0).pool)"))
        await cap('pool_prompt', 300)
        await pg.evaluate("scene.views=[]; scene.views.push(new MenuView(scene))")
        # held opponent card window
        await pg.evaluate("void scene.castAnim(1, scene.G.P(1).hand[0] || scene.G.P(1).library[0])")
        await cap('opp_cast_hold', 1800)
        held=await pg.evaluate("!!scene.anim && scene.anim.kind==='cast'")
        await key('KeyZ'); await pg.wait_for_timeout(300)
        gone=await pg.evaluate("!scene.anim")
        print('held after 1.8s:', held, ' closed by A:', gone)
        await pg.evaluate("scene.views.push(new HandView(scene))"); await cap('hand_preview', 300)
        print('errors', errs[:6]); await b.close()
asyncio.run(main())
