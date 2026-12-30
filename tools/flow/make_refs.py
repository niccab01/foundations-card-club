"""Draws the reference images to attach in Google Flow, straight from the game's own code-drawn art.

    python build.py --test && python tools/flow/make_refs.py [room_id ... | rooms]      (needs Playwright and Chrome)

Writes tools/flow/refs/: chars_<group>.png, faces_<group>.png, props_1.png, medals_1.png, map_island<N>.png, map_home.png, towers_<n>.png (see sheets.json) and room_<id>.png for the rooms you
name ("rooms" = every room on the to-do list in make_prompts.py). No text and no characters, always 16:9, padded so import_flow.py can cut the painted version back onto the game's grid.
"""
import asyncio, base64, io, json, os, sys
from PIL import Image
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(HERE, 'refs')
URL = 'file://' + os.path.join(ROOT, 'dist', 'Foundations Card Club.html').replace(' ', '%20')

def clean_regions(path):
    """Island 1's borders come out ragged with loose specks, which image models copy: redraw them as clean curves, coast untouched."""
    import cv2, numpy as np, make_layout as L
    a = np.array(Image.open(path).convert('RGB')); d = lambda c: np.abs(a.astype(int) - c).sum(2)
    cols, n = np.unique(a.reshape(-1, 3), axis=0, return_counts=True)
    cols = [c for c, k in zip(cols, n) if k > 3000 and np.abs(c.astype(int) - L.SEA).sum() > 9 and np.abs(c.astype(int) - L.SHALLOW).sum() > 9]
    near = np.stack([d(c) for c in cols]); water = np.minimum(d(L.SEA), d(L.SHALLOW))
    land = (cv2.morphologyEx((water < 60).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)) == 0).astype(np.uint8)
    inner = cv2.erode(land, np.ones((3, 3), np.uint8), iterations=5) > 0
    votes = np.stack([cv2.GaussianBlur(((m < 6) & inner).astype(np.float32), (0, 0), 11) for m in near])
    a[inner] = np.array(cols)[votes.argmax(0)][inner]
    Image.fromarray(a).save(path)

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
        for name, sh in cfg.items():      # characters on magenta, one per cell; "+" is the walking frame
            if not name.startswith('chars_'): continue
            (c, r), z = sh['grid'], 24 if sh['grid'][0] == 3 else 17; w = Image.new('RGB', (1920, 1080), (255, 0, 255)); cw, ch = 1920 // c, 1080 // r
            for i, cell in enumerate(sh['cells']):
                who, pose = cell.split('/')
                im = await grab("(()=>{const c=mkCanvas(16,16),x=c.getContext('2d');x.fillStyle='#ff00ff';x.fillRect(0,0,16,16);x.drawImage(charSprite(%s,'%s',%s,false),0,0);return c.toDataURL()})()" % (json.dumps(who), pose.strip('+'), 'true' if '+' in pose else 'false'))
                w.paste(im.resize((16 * z, 16 * z), Image.NEAREST), (i % c * cw + (cw - 16 * z) // 2, i // c * ch + (ch - 16 * z) // 2))
            w.save(os.path.join(OUT, name + '.png'))
        for name, sh in cfg.items():      # portraits on grey, props and medals on magenta: one per cell
            kind = name.split('_')[0]
            if kind not in ('faces', 'props', 'medals'): continue
            (c, r), z = sh['grid'], {'faces': 9, 'props': 8, 'medals': 10}[kind]; cw, ch = 1920 // c, 1080 // r; w = Image.new('RGB', (1920, 1080), (128, 128, 128) if kind == 'faces' else (255, 0, 255))
            for i, who in enumerate(sh['cells']):
                n, m = (48, 48) if kind == 'faces' else (cw // z, ch // z)
                draw = {'faces': "PORTRAITS['%s'] ? drawPortraitBig(x,'%s','normal',0,0,48) : (x.fillStyle='#707888',x.fillRect(0,0,48,48),x.drawImage(charSprite('%s','down',false,false),0,0,16,16,0,2,48,48))" % (who, who, who),
                        'props': "({palm:propPalm,vase:(x,a,b)=>propVase(x,a,b+16),brazier:(x,a,b)=>propBrazier(x,a,b+16),clockwork:(x,a,b)=>propClockwork(x,a,b+16),powerstone:(x,a,b)=>propPowerstone(x,a,b+16)}['%s']||PROP['%s'])(x,12,18)" % (who, who),
                        'medals': "x.drawImage(medalArt('%s'),4,5)" % who}[kind]
                im = await grab("(()=>{const c=mkCanvas(%d,%d),x=c.getContext('2d'),sh=shade,im=PortraitPNG.img;PortraitPNG.img={};shade=()=>{};x.imageSmoothingEnabled=false;x.fillStyle='#ff00ff';x.fillRect(0,0,%d,%d);%s;shade=sh;PortraitPNG.img=im;return c.toDataURL()})()" % (n, m, n, m, draw))
                w.paste(im.resize((n * z, m * z), Image.NEAREST), (i % c * cw + (cw - n * z) // 2, i // c * ch + (ch - m * z) // 2))
            w.save(os.path.join(OUT, name + '.png'))
        im = await grab("drawHomeBg().toDataURL()"); w = Image.new('RGB', (320, 180), (56, 104, 200)); w.paste(im, (0, 2)); w.resize((1600, 900), Image.NEAREST).save(os.path.join(OUT, 'map_home.png'))
        import make_prompts
        for rid in [r for a in sys.argv[1:] for r in (make_prompts.room_ids() if a == 'rooms' else [a])]:
            # kit rooms: the dueling room and the library every tower shares, uncoloured and without the tower's own props
            kit = "(()=>{const w=['#ececec','#c4c4c4','#ffffff','#f4f4f4'],P={wall:w,floor:w,edge:['#505050','#f4f4f4'],carpet:['#dcdcdc','#b0b0b0','#f8f8f8','#ececec'],acc:['#dcdcdc','#ececec','#b0b0b0'],wood:['#c89868','#a07848','#e0b888'],glass:['#d8d8d8','#ffffff']};PROP.none=()=>{};const o={pal:P,a:'none',short:''};return %s})().toDataURL()"
            js = {'kit_duel': kit % "planeDuelBg(o,ROOMS.ice_duel.tables,Array(4).fill('kjeldorslegion'))", 'kit_library': kit % "planeLibraryBg(o,['#dcdcdc','#ececec','#b0b0b0','#f8f8f8'])"}.get(rid, "ROOMS['%s'].drawBg().toDataURL()" % rid)
            im = await grab(js); w = Image.new('RGB', (342, 192), (16, 14, 24)); w.paste(im, (11, 0)); w.resize((1710, 960), Image.NEAREST).save(os.path.join(OUT, f'room_{rid}.png'))
        await b.close()
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'maps')); import make_layout, make_layout2
    flat = os.path.join(OUT, 'map_island2.png'); make_layout2.main(flat)      # plain colours: blotches get painted as camouflage
    flat1 = os.path.join(OUT, 'map_island1.png'); make_layout.main('', make_layout.use_variant(make_layout.CHOSEN), flat=flat1); clean_regions(flat1)
    for n, src in ((1, flat1), (2, flat)):
        im = Image.open(src).convert('RGB'); w = Image.new('RGB', (1422, 800), im.getpixel((3, 3))); w.paste(im, (71, 0)); w.save(os.path.join(OUT, f'map_island{n}.png'))
    print('written to', OUT)
asyncio.run(main())
