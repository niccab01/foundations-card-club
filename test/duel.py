import asyncio, sys, json
from playwright.async_api import async_playwright
OUT='shots/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':800,'height':720})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'ERR_TUNNEL' not in m.text and 'Failed to load' not in m.text else None)
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html')
        await pg.wait_for_timeout(500)
        cv = pg.locator('#lcd')
        async def shot(n): await cv.screenshot(path=OUT+n+'.png')
        async def key(k, hold=35, after=90):
            await pg.keyboard.down(k); await pg.wait_for_timeout(hold); await pg.keyboard.up(k); await pg.wait_for_timeout(after)
        await shot('t_title')
        deck=sys.argv[1] if len(sys.argv)>1 else 'green'; opp=int(sys.argv[2]) if len(sys.argv)>2 else 2
        lst = "NPCS2" if deck in ("fungus","crusaders","fracture","slivers") else "NPCS"
        await pg.evaluate(f"SAVE.deck='{deck}'; SAVE.opts.msgSpeed=2; startDuel({lst}[{opp}])")
        await pg.wait_for_timeout(900)
        await shot('d00_mull')
        await key('KeyZ')
        n=0
        # play: loop reading state, take simple actions via the UI
        for it in range(1500):
            st = await pg.evaluate("""(()=>{const d=scene; if(!d.G) return {room:true}; const v=d.views[d.views.length-1];
              return {view: v? v.constructor.name : null, req: d.req? d.req.type:null, over:d.G.over, result:d.result, step:d.G.step, turn:d.G.turn,
                acts: d.req&&d.req.type==='priority'? d.req.actions.map(a=>a.kind+':'+a.card.name):[]}})()""")
            if st.get('result'): break
            v=st['view']
            if v=='MenuView':
                acts=[a for a in st['acts'] if a.startswith('land') or a.startswith('cast')]
                if acts and n<40:
                    # open hand, pick first playable
                    await key('KeyZ')  # HAND
                    if n in (3,8): await shot(f'd{n:02d}_hand')
                    hand = await pg.evaluate("scene.views[scene.views.length-1].list().map(c=>scene.actionsFor(c).length>0)")
                    idx = hand.index(True) if True in hand else 0
                    for _ in range(idx): await key('ArrowDown',25,40)
                    await key('KeyZ')  # detail
                    if n in (3,8): await shot(f'd{n:02d}_detail')
                    await key('KeyZ')  # cast / actions
                    st2 = await pg.evaluate("(()=>{const v=scene.views[scene.views.length-1]; return v? v.constructor.name+':'+(v.inner&&v.inner.menu):null})()")
                    if st2 and 'true' in st2: await key('KeyZ')
                    n+=1
                else:
                    if n in (5,12,20): await shot(f'd{n:02d}_menu_t{st["turn"]}')
                    await key('Enter')
            elif v=='ListView':
                if n<30 and n%5==0: await shot(f'd{n:02d}_list'); n+=1
                await key('KeyZ')
            elif v=='AttackView':
                await key('KeyZ'); await shot(f'd_attack_t{st["turn"]}'); await key('Enter')
            elif v=='BlockView':
                await shot(f'd_block_t{st["turn"]}'); await key('Enter')
            elif v in ('YesNoView','NumberView','MulliganView'):
                await key('KeyZ')
            elif v=='CardDetailView':
                await key('KeyX')
            elif v in ('HandView','FieldView','GraveView','LogView'):
                await key('KeyX')
            else:
                # watching messages
                if it%25==0: await shot(f'd_watch_{it:03d}')
                await pg.keyboard.down('KeyX'); await pg.wait_for_timeout(250); await pg.keyboard.up('KeyX')
        await shot('d99_end')
        res = await pg.evaluate("(()=>({result:scene.result, life:[scene.G.P(0).life,scene.G.P(1).life], turn:scene.G.turn, log:scene.G.logLines.slice(-25)}))()")
        print(json.dumps(res,indent=0)[:3000])
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
