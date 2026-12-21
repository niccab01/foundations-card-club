import asyncio, json, sys
from playwright.async_api import async_playwright
OUT='shots3/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':1000,'height':700})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        await pg.goto('file:///tmp/arttest/Foundations%20Card%20Club%20(with%20art).html')
        cv = pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path=OUT+n+'.png')
        async def key(k, hold=35, after=90):
            await pg.keyboard.down(k); await pg.wait_for_timeout(hold); await pg.keyboard.up(k); await pg.wait_for_timeout(after)
        for i in range(80):
            if await pg.evaluate("ArtStore.loaded")>=184: break
            await pg.wait_for_timeout(500)
        print('art', await pg.evaluate("ArtStore.loaded"))
        await key('Enter'); await pg.wait_for_timeout(200)
        for _ in range(4): await key('KeyZ')
        # walk to the door: from (7,9) go up to row 5 then right to (14,5)
        await pg.evaluate("Room.px=12; Room.py=5; Room.dir='right'")
        await shot('01_room1_door')
        for _ in range(2): await key('ArrowRight',40,230)
        await pg.wait_for_timeout(400)
        print('room', await pg.evaluate("Room.cfg.id"))
        await shot('02_room2_welcome')
        for _ in range(4): await key('KeyZ')
        await shot('03_room2')
        await pg.evaluate("Room.px=7; Room.py=2; Room.dir='up'")   # facing shelf x7 -> fracture (x5 fungus,6 crusaders,7 fracture,8 slivers)
        await key('KeyZ'); await pg.wait_for_timeout(200); await shot('04_deckviewer')
        await key('Enter'); await key('KeyZ'); await pg.wait_for_timeout(200)
        for _ in range(3): await key('KeyZ')
        deck=sys.argv[1] if len(sys.argv)>1 else 'fracture'; opp=int(sys.argv[2]) if len(sys.argv)>2 else 3
        await pg.evaluate(f"SAVE.deck='{deck}'; startDuel(NPCS2[{opp}])")
        await pg.wait_for_timeout(700)
        shots=set(); n=0
        for it in range(900):
            st = await pg.evaluate("""(()=>{const d=scene; if(!d.G) return {room:true}; const v=d.views[d.views.length-1];
              return {view: v? v.constructor.name : null, anim: d.anim? d.anim.kind:null, at: d.anim? d.anim.t:0, result:d.result, step:d.G.step, turn:d.G.turn, stack:d.G.stack.length,
                sus: d.G.suspended(0).length+d.G.suspended(1).length, tokens: d.G.battlefield.filter(c=>c.isToken).length, ctr: d.G.battlefield.some(c=>Object.values(c.ctr).some(v=>v>0)),
                acts: d.req&&d.req.type==='priority'? d.req.actions.map(a=>a.kind+':'+(a.v&&a.v.suspend?'S:':'')+a.card.name):[]}})()""")
            if st.get('result'): await shot('99_result'); break
            if st['anim']=='turn' and 'turn' not in shots and st['at']>14: await shot('05_turnbanner'); shots.add('turn')
            if st['anim']=='cast' and 'cast' not in shots and st['at']>12:
                await shot('06_popup'); shots.add('cast'); await key('Shift'); await pg.wait_for_timeout(200); await shot('07_popup_read'); await key('KeyX'); await pg.wait_for_timeout(100); continue
            if st['anim']: await pg.wait_for_timeout(50); continue
            if st['sus'] and 'sus' not in shots and not st['view']: await shot('08_suspended'); shots.add('sus')
            if st['tokens'] and 'tok' not in shots and not st['view']: await shot('09_tokens'); shots.add('tok')
            v=st['view']
            if v=='MulliganView': await key('KeyZ'); continue
            if v=='MenuView':
                if st['stack'] and 'stack' not in shots:
                    await shot('10_respond'); 
                    for _ in range(5): await key('ArrowRight',25,40)
                    await key('KeyZ'); await pg.wait_for_timeout(150); await shot('11_stackview'); shots.add('stack'); await key('KeyX'); continue
                acts=[a for a in st['acts'] if a.startswith('land') or a.startswith('cast')]
                if acts and n<80:
                    await key('KeyZ')
                    hand = await pg.evaluate("scene.views[scene.views.length-1].list().map(c=>scene.actionsFor(c).length>0)")
                    idx = hand.index(True) if True in hand else 0
                    for _ in range(idx): await key('ArrowDown',25,40)
                    await key('KeyZ')
                    det = await pg.evaluate("(()=>{const v=scene.views[scene.views.length-1]; return v&&v.inner? v.inner.actions.map(a=>a.label):null})()")
                    if det and any('SUSPEND' in x for x in det) and 'susdetail' not in shots: await shot('12_suspend_option'); shots.add('susdetail')
                    await key('KeyZ')
                    st2 = await pg.evaluate("(()=>{const v=scene.views[scene.views.length-1]; return v&&v.inner? String(v.inner.menu):null})()")
                    if st2=='true': await key('KeyZ')
                    n+=1
                else: await key('Enter')
            elif v=='ListView':
                if 'list' not in shots: await shot('13_list'); shots.add('list')
                await key('KeyZ')
            elif v=='AttackView':
                l = await pg.evaluate("scene.views[scene.views.length-1].list().length")
                for _ in range(l): await key('KeyZ',25,40); await key('ArrowRight',25,40)
                await key('Enter')
            elif v=='BlockView':
                if 'block' not in shots: await shot('14_block'); shots.add('block')
                await key('KeyZ'); await key('KeyZ'); await key('Enter'); await pg.wait_for_timeout(100)
                v2=await pg.evaluate("scene.views.length? scene.views[scene.views.length-1].constructor.name:null")
                if v2=='BlockView': await key('KeyX'); await key('Enter')
            elif v in ('YesNoView','NumberView'): await key('KeyZ')
            elif v in ('CardDetailView','HandView','FieldView','GraveView','LogView','StackView'): await key('KeyX')
            else:
                if st['ctr'] and 'ctr' not in shots: await shot('15_counters'); shots.add('ctr')
                await pg.wait_for_timeout(70)
        res = await pg.evaluate("(()=>({result:scene.result, turn:scene.G&&scene.G.turn}))()")
        print(res); print('\n'.join(errs[:10]) or 'no errors')
        await b.close()
asyncio.run(main())
