"""Draws the reference images to attach in Google Flow, straight from the game's own code-drawn art.

    python build.py --test && python tools/flow/make_refs.py [room_id ...]      (needs Playwright and Chrome)

Writes tools/flow/refs/: map_island<N>.png, map_home.png, towers_<n>.png (see sheets.json) and room_<id>.png for the rooms you
name. No text and no characters, always 16:9, padded so import_flow.py can cut the painted version back onto the game's grid.
"""
import asyncio, base64, io, json, os, sys
from PIL import Image
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(HERE, 'refs')
URL = 'file://' + os.path.join(ROOT, 'dist', 'Foundations Card Club.html').replace(' ', '%20')

async def main():
    os.makedirs(OUT, exist_ok=True)
    cfg = json.load(open(os.path.join(HERE, 'sheets.json'), encoding='utf-8'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = await b.new_page(); await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.evaluate("drawMini=()=>{};drawText=()=>{};drawManaSym=()=>{};drawManaBig=()=>{};FlowArt.img={};0")   # no text, code-drawn art only
        async def grab(js): return Image.open(io.BytesIO(base64.b64decode((await pg.evaluate(js)).split(',')[1]))).convert('RGB')
        for name, ids in cfg.items():
            if not name.startswith('towers_'): continue
            im = await grab("(()=>{const ids=%s,c=mkCanvas(240,135),x=c.getContext('2d'),sh=shade;shade=()=>{};x.fillStyle='#ff00ff';x.fillRect(0,0,240,135);"
                "ids.forEach((id,i)=>{const cx=40+(i%%3)*80,y0=Math.floor(i/3)*67.5|0;if(id==='ship')drawSkyship(x,cx,y0+34);else if(id==='rift')drawRiftPortal(x,cx,y0+34);else WORLD_NODES[id].tower(x,cx,y0+62);});shade=sh;return c.toDataURL()})()" % json.dumps(ids))
            im.resize((1920, 1080), Image.NEAREST).save(os.path.join(OUT, name + '.png'))
        im = await grab("drawHomeBg().toDataURL()"); w = Image.new('RGB', (320, 180), (56, 104, 200)); w.paste(im, (0, 2)); w.resize((1600, 900), Image.NEAREST).save(os.path.join(OUT, 'map_home.png'))
        for rid in sys.argv[1:]:
            im = await grab("ROOMS['%s'].drawBg().toDataURL()" % rid); w = Image.new('RGB', (342, 192), (16, 14, 24)); w.paste(im, (11, 0)); w.resize((1710, 960), Image.NEAREST).save(os.path.join(OUT, f'room_{rid}.png'))
        await b.close()
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'maps')); import make_layout, make_layout2
    flat = os.path.join(OUT, 'map_island2.png'); make_layout2.main(flat)      # plain colours: blotches get painted as camouflage
    flat1 = os.path.join(OUT, 'map_island1.png'); make_layout.main('', make_layout.use_variant(make_layout.CHOSEN), flat=flat1)
    for n, src in ((1, flat1), (2, flat)):
        im = Image.open(src).convert('RGB'); w = Image.new('RGB', (1422, 800), im.getpixel((3, 3))); w.paste(im, (71, 0)); w.save(os.path.join(OUT, f'map_island{n}.png'))
    print('written to', OUT)
asyncio.run(main())
