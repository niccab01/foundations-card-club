# Boosters open the moment you get them; hand sorting with SELECT; the 576x300 duel with the log outside the battlefield.
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1920,'height':1080}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(50); await pg.keyboard.up(k); await pg.wait_for_timeout(130)
        async def dialog_out():
            for _ in range(25):
                if await ev("!Room.dialog&&Room.fade<=0"): return
                await key('KeyZ')
        PO="Room.menu instanceof PackOpening"
        total="Object.values(SAVE.coll).reduce((a,b)=>a+b,0)"
        # a first win: 2 packs, opened right after the winner's words
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');Room.cfg=ROOM1;Room.px=10;Room.py=8;setScene(new Duel(NPCS[0]));scene.intro=null;scene.G.P(0).turnsTaken=6;scene.finish(0);scene.resultT=50;0")
        c0=await ev(total); await key('KeyZ'); await pg.wait_for_timeout(300); await dialog_out(); await pg.wait_for_timeout(400)
        check('win opens packs on the spot', await ev(PO+"&&Room.menu.total===2&&Room.menu.set==='fdn'")); check('one opened, one owed', await ev("SAVE.packs.fdn")==1)
        await pg.screenshot(path='test/shots/B_win.png')
        # the game closes here: the second pack must survive
        await pg.reload(); await pg.wait_for_timeout(500); await ev("Room.cfg=ROOM1;Room.px=10;Room.py=8;setScene(Room);0"); await pg.wait_for_timeout(300); await dialog_out(); await pg.wait_for_timeout(300)
        check('closing the game keeps the unopened pack', await ev(PO+"&&Room.menu.total===1&&SAVE.packs.fdn===0"))
        c1=await ev(total); check('every card kept', c1>c0+20,f'{c0}->{c1}')
        await key('KeyX'); await key('KeyX'); check('back to the room', await ev("!Room.menu"))
        # B on the list opens the rest instead of dropping them
        await ev("SAVE.packs.tsp=3;0"); await pg.wait_for_timeout(300); check('Time Spiral packs work', await ev(PO+"&&Room.menu.set==='tsp'")); await pg.wait_for_timeout(300); await pg.screenshot(path='test/shots/B_tsp.png')
        await key('KeyX'); await key('KeyX'); check('B opens the rest', await ev("Room.menu.rest&&Room.menu.cards.length===30&&SAVE.packs.tsp===0")); await pg.screenshot(path='test/shots/B_rest.png')
        await key('KeyX'); check('then closes', await ev("!Room.menu"))
        # vending machine: only sells
        await ev("SAVE.tokens=12;Room.menu=new VendingMenu('mir');0"); await pg.wait_for_timeout(150); it=await ev("Room.menu.menu.items")
        check('machine only sells', len(it)==3 and it[0].startswith('BUY 1') and it[1].startswith('BUY 2') and it[2]=='CLOSE',it); await pg.screenshot(path='test/shots/B_vend.png')
        await key('ArrowDown'); await key('KeyZ'); check('2 bought and opening', await ev("SAVE.tokens===2&&Room.menu.sub instanceof PackOpening&&Room.menu.sub.total===2&&SAVE.packs.mir===1"))
        await key('KeyX'); await key('KeyX'); await key('KeyX'); await key('KeyX'); check('all opened', await ev("SAVE.packs.mir===0"))
        # duel: canvas, log and hand order
        await ev("""Room.menu=null;SAVE.opts.handSort=undefined;setScene(new Duel(NPCS[0]));scene.intro=null;0"""); await pg.wait_for_timeout(300)
        check('duel is 576x300 at 3x on 1080p', await ev("canvas.width===576&&canvas.height===300&&parseInt(canvas.style.width)===1728"), await ev("canvas.style.width"))
        check('log outside the battlefield', await ev("LOG.x>=BF.x+BF.w&&LOG.x+LOG.w===576&&BF.w===386"))
        for _ in range(60):
            if await ev("scene.views.length&&scene.views[scene.views.length-1].constructor.name==='MenuView'"): break
            await key('KeyZ')
        await ev("""(()=>{const G=scene.G,P=G.P(0);for(const n of ['Serra Angel','Plains','Pacifism','Savannah Lions','Swords to Plowshares','Day of Judgment'].filter(n=>DATA.cards[n])){const c=P.library.find(x=>x.name===n)||P.library[0];G.rawMove(c,'hand');}})()""")
        await key('KeyC'); check('SELECT opens the hand', await ev("scene.views[scene.views.length-1] instanceof HandView"))
        V="scene.views[scene.views.length-1]"; names=V+".list().map(c=>c.name)"; raw=await ev("scene.G.P(0).hand.map(c=>c.name)")
        check('starts in draw order', await ev(names)==raw); await key('ArrowDown',2); cur=await ev(V+".preview().ver+'|'+"+V+".preview().name")
        await key('KeyC'); t=await ev(V+".list().map(c=>['Creature','Planeswalker','Instant','Sorcery','Artifact','Enchantment','Land'].findIndex(t=>c.def.types.includes(t)))"); check('by type',await ev("SAVE.opts.handSort")=='type' and t==sorted(t),await ev(names)); await pg.wait_for_timeout(200); await pg.screenshot(path='test/shots/B_hand.png')
        check('cursor stays on the card', await ev(V+".preview().ver+'|'+"+V+".preview().name")==cur)
        await key('KeyC'); m=await ev(V+".list().map(c=>c.def.types.includes('Land')?99:scene.G.cmc(c))"); check('by mana cost',m==sorted(m),m)
        await key('KeyC'); check('back to draw order', await ev(names)==raw and await ev("scene.G.P(0).hand.map(c=>c.name)")==raw)
        print('errors',errs[:3]); check('no page errors',not errs); print('failed:',bad); await b.close()
asyncio.run(main())
