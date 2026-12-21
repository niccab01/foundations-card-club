# End-to-end check of the Linux build (python tools/package.py --linux first): art prep, baking, saves. Linux only.
import asyncio, subprocess, time, os, json, sys
from playwright.async_api import async_playwright
GAME=os.path.abspath('game')
async def main():
    env=dict(os.environ, HOME='/tmp/ehome')
    proc=subprocess.Popen(['xvfb-run','-a','-s','-screen 0 1400x900x24', GAME+'/foundations-card-club','--no-sandbox','--remote-debugging-port=9333'],env=env,stdout=open('/tmp/e.log','w'),stderr=subprocess.STDOUT)
    try:
        async with async_playwright() as p:
            for i in range(60):
                try: b=await p.chromium.connect_over_cdp('http://127.0.0.1:9333'); break
                except Exception: time.sleep(0.5)
            pg=None
            for i in range(40):
                pgs=[x for c in b.contexts for x in c.pages]
                if pgs: pg=pgs[0]; break
                await asyncio.sleep(0.5)
            await pg.wait_for_timeout(1500)
            info=await pg.evaluate("()=>({native:Platform.native, scene:scene===ArtPrep?'prep':scene===Title?'title':'other', baked:ArtStore.loaded, total:ArtStore.total, w:innerWidth, h:innerHeight, cw:canvas.style.width})")
            print('start',info)
            await pg.screenshot(path='/tmp/e_prep.png')
            for i in range(120):
                st=await pg.evaluate("()=>({scene:scene===ArtPrep?'prep':scene===Title?'title':'other', baked:ArtStore.loaded, failed:ArtStore.failed, offline:ArtStore.offline, busy:ArtStore.busy, q:ArtStore.queue.length})")
                if st['scene']!='prep': break
                await asyncio.sleep(1)
            print('after',st)
            await pg.screenshot(path='/tmp/e_title.png')
            # save roundtrip
            await pg.evaluate("()=>{SAVE.packs.fdn=7; SAVE.save();}")
            # draw a card art panel with a baked card to check images load
            r=await pg.evaluate("""async()=>{ const n=Object.keys(DATA.cards).find(n=>artKey(n,DATA.cards[n])==='tsp_fury_sliver');
                ArtStore.mem.big={}; ArtStore.req={}; ArtStore.bigOf(n); await new Promise(r=>setTimeout(r,800));
                const im=ArtStore.mem.big[n]; return {n, loaded: !!im, w: im&&im.width}; }""")
            print('reload baked', r)
            await b.close()
    finally:
        proc.terminate(); time.sleep(1); subprocess.run(['pkill','-f','foundations-card-club'])
    print('save file:', open('/tmp/ehome/.config/Foundations Card Club/save.json').read()[:120])
    print('settings:', os.listdir('/tmp/ehome/.config/Foundations Card Club'))
    print('baked big:', sorted(os.listdir(GAME+'/art/baked/d10/big'))[:8])
asyncio.run(main())
