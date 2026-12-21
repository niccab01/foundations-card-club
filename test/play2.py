import asyncio, json
from playwright.async_api import async_playwright
OUT='shots2/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1000,'height':700})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text and 'Failed to load' not in m.text else None)
        await pg.goto('file:///tmp/arttest/Foundations%20Card%20Club%20(with%20art).html')
        cv = pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path=OUT+n+'.png')
        async def key(k, hold=35, after=90):
            await pg.keyboard.down(k); await pg.wait_for_timeout(hold); await pg.keyboard.up(k); await pg.wait_for_timeout(after)
        # wait for art processing
        for i in range(60):
            n = await pg.evaluate("ArtStore.loaded")
            if n>=102: break
            await pg.wait_for_timeout(500)
        print('art loaded', n, 'after', i/2,'s')
        await shot('01_title')
        await key('Enter'); await pg.wait_for_timeout(300)
        await shot('02_room')
        for _ in range(3): await key('KeyZ')
        await pg.evaluate("Room.px=7; Room.py=2; Room.dir='up'")
        await key('KeyZ'); await pg.wait_for_timeout(200)
        await shot('03_deckviewer')
        for _ in range(6): await key('ArrowDown',25,40)
        await key('KeyZ'); await pg.wait_for_timeout(200); await shot('04_carddetail'); await key('KeyX')
        await key('Enter'); await key('KeyZ'); await pg.wait_for_timeout(200)
        await shot('05_took')
        for _ in range(4): await key('KeyZ')
        await key('Enter'); await pg.wait_for_timeout(150); await shot('06_pause'); await key('ArrowDown'); await key('KeyZ'); await pg.wait_for_timeout(150); await shot('07_options'); await key('KeyX'); await key('KeyX')
        # start duel vs blue
        await pg.evaluate("startDuel(NPCS[1])")
        await pg.wait_for_timeout(700)
        # capture shuffle and draw animation
        for i in range(40):
            a = await pg.evaluate("scene.anim? scene.anim.kind+':'+scene.anim.t : null")
            if a and a.startswith('shuffle') and int(a.split(':')[1])>10: await shot('08_shuffle'); break
            await pg.wait_for_timeout(50)
        for i in range(60):
            a = await pg.evaluate("scene.anim? scene.anim.kind+':'+scene.anim.t : null")
            if a and a.startswith('draw') and int(a.split(':')[1])>14: await shot('09_draw'); break
            await pg.wait_for_timeout(30)
        got_cast=False; n=0; shots=set()
        for it in range(700):
            st = await pg.evaluate("""(()=>{const d=scene; if(!d.G) return {room:true}; const v=d.views[d.views.length-1];
              return {view: v? v.constructor.name : null, anim: d.anim? d.anim.kind:null, result:d.result, step:d.G.step, turn:d.G.turn, perms:d.G.battlefield.length,
                acts: d.req&&d.req.type==='priority'? d.req.actions.map(a=>a.kind+':'+a.card.name):[]}})()""")
            if st.get('result'): await shot('99_result'); break
            if st['anim']=='cast' and not got_cast:
                await pg.wait_for_timeout(250); await shot('10_oppcast'); got_cast=True; continue
            if st['anim']: await pg.wait_for_timeout(60); continue
            v=st['view']
            if v=='MulliganView': await shot('11_mull'); await key('KeyZ'); continue
            if v=='MenuView':
                acts=[a for a in st['acts'] if a.startswith('land') or a.startswith('cast')]
                if st['turn']>=6 and 'menu' not in shots: await shot('12_menu'); shots.add('menu')
                if acts and n<60:
                    await key('KeyZ')
                    if 'hand' not in shots and st['turn']>=4: await shot('13_hand'); shots.add('hand')
                    hand = await pg.evaluate("scene.views[scene.views.length-1].list().map(c=>scene.actionsFor(c).length>0)")
                    idx = hand.index(True) if True in hand else 0
                    for _ in range(idx): await key('ArrowDown',25,40)
                    await key('KeyZ')
                    if 'detail' not in shots and st['turn']>=4: await shot('14_detail'); shots.add('detail')
                    await key('KeyZ')
                    st2 = await pg.evaluate("(()=>{const v=scene.views[scene.views.length-1]; return v&&v.inner? String(v.inner.menu):null})()")
                    if st2=='true': await key('KeyZ')
                    n+=1
                else: await key('Enter')
            elif v=='ListView':
                if 'list' not in shots: await shot('15_list'); shots.add('list')
                await key('KeyZ')
            elif v=='AttackView':
                l = await pg.evaluate("scene.views[scene.views.length-1].list().length")
                for _ in range(l): await key('KeyZ',25,40); await key('ArrowRight',25,40)
                if 'attack' not in shots: await shot('16_attack'); shots.add('attack')
                await key('Enter')
                await pg.wait_for_timeout(120)
                if 'lunge' not in shots: await shot('17_lunge'); shots.add('lunge')
            elif v=='BlockView':
                if 'block' not in shots: await shot('18_block'); shots.add('block')
                await key('KeyZ'); await key('KeyZ'); await key('Enter')
            elif v in ('YesNoView','NumberView'): await key('KeyZ')
            elif v in ('CardDetailView','HandView','FieldView','GraveView','LogView'): await key('KeyX')
            else:
                if st['perms']>=6 and 'watch' not in shots: await shot('19_watch'); shots.add('watch')
                await pg.wait_for_timeout(80)
        res = await pg.evaluate("(()=>({result:scene.result, turn:scene.G&&scene.G.turn}))()")
        print(res); print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
