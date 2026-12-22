# Screenshots: blockers lined up across from their attackers, strike lunge, target reticles (creature, player, spell).
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1100,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(700)
        async def cap(name, wait=250):
            await pg.wait_for_timeout(wait)
            d=await pg.evaluate("document.getElementById('lcd').toDataURL('image/png')")
            open(f'test/shots/C_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await pg.evaluate("localStorage.clear();SAVE.deck='green';grantPrecon('green');SAVE.opts.drawPopups=false;setScene(new Duel(NPCS[3]))")
        await pg.evaluate("scene.intro=null"); await pg.wait_for_timeout(1200)
        for i in range(30):
            if await pg.evaluate("scene.views.length && scene.views[0] instanceof MulliganView"): break
            await pg.wait_for_timeout(200)
        await pg.evaluate("scene.answer(true)"); await pg.wait_for_timeout(1500)
        await pg.evaluate("""async()=>{const G=scene.G;
          const put=async(pid,pred,n)=>{const P=G.P(pid);for(let i=0;i<n;i++){const c=P.library.find(pred);if(!c)break;await G.move(c,'battlefield');c.sick=false;}};
          await put(0,c=>G.isLand(c),5); await put(0,c=>G.isCreature(c),5); await put(1,c=>G.isLand(c),5); await put(1,c=>G.isCreature(c),4); G.onUpdate();}""")
        await cap('before_combat', 300)
        # fake combat: opponent attacks with 3, I block two of them (one with 2 blockers)
        await pg.evaluate("""()=>{const G=scene.G, oc=G.battlefield.filter(c=>c.controller===1&&G.isCreature(c)), mc=G.battlefield.filter(c=>c.controller===0&&G.isCreature(c));
          scene._saved={active:G.active, combat:G.combat}; G.active=1;
          G.combat={attackers:[{c:oc[3],blockers:[mc[0]],blocked:true},{c:oc[1],blockers:[mc[4],mc[2]],blocked:true},{c:oc[0],blockers:[],blocked:false}]};}""")
        await cap('blocks_aligned', 300)
        await pg.evaluate("void scene.anim || void scene.G.anim.strike(scene.G.combat.attackers.flatMap(e=>[e.c,...e.blockers]))")
        await cap('strike', 150)
        await pg.wait_for_timeout(800)
        await pg.evaluate("const G=scene.G; G.active=scene._saved.active; G.combat=scene._saved.combat")
        # opponent's burn spell aimed at one of my creatures: held pop-up + reticle
        await pg.evaluate("""()=>{const G=scene.G, me=G.battlefield.filter(c=>c.controller===0&&G.isCreature(c)), card=G.P(1).library.find(c=>!G.isLand(c)&&!G.isCreature(c))||G.P(1).library[0];
          const item={kind:'spell',name:card.name,controller:1,card,targets:[{o:me[4]}]}; G.stack.push(item); scene._item=item; void scene.castAnim(1, card, item);}""")
        await cap('target_creature_popup', 900)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        await cap('target_creature_board', 200)
        await pg.evaluate("scene._item.targets=[{o:scene.G.P(0)}]")
        await cap('target_player', 200)
        await pg.evaluate("const G=scene.G; G.stack.push({kind:'spell',name:'Counterspell',controller:1,card:G.P(1).library[1],targets:[{o:scene._item}]})")
        await cap('target_spell', 200)
        print('errors', errs[:4]); await b.close()
asyncio.run(main())
