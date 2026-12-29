# tools/extra_art.py against a fake Scryfall, then the game using the files through a fake exe bridge.
import asyncio, base64, http.server, io, json, os, re, shutil, subprocess, sys, threading, urllib.parse
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
OUT=os.path.abspath('test/tmp_art'); shutil.rmtree(OUT,ignore_errors=True); hits=[]; busy=[1]
COL={'Plains':(230,210,120),'Island':(60,120,210),'Swamp':(90,60,110),'Mountain':(200,80,50),'Forest':(50,140,60)}
def jpg(key):
    im=Image.new('RGB',(626,457),(40,40,60)); d=ImageDraw.Draw(im); h=sum(map(ord,key))
    c=next((v for k,v in COL.items() if k.lower() in key),(20,10,30)); d.rectangle((0,200,626,457),fill=c); d.ellipse((213+h%60,130,413+h%60,330),fill=tuple(min(255,v+50) for v in c),outline=(255,220,80),width=14)
    b=io.BytesIO(); im.save(b,'JPEG'); return b.getvalue()
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def send(s,code,body,ct='application/json'): s.send_response(code); s.send_header('Content-Type',ct); s.end_headers(); s.wfile.write(body)
    def do_GET(s):
        u=urllib.parse.urlparse(s.path); q=dict(urllib.parse.parse_qsl(u.query)); hits.append((s.path,s.headers.get('User-Agent'),s.headers.get('Accept'))); base=f'http://127.0.0.1:{PORT}'
        if u.path.startswith('/img/'): return s.send(200,jpg(u.path[5:]),'image/jpeg')
        if busy and u.path=='/cards/search': busy.pop(); return s.send(429,b'{}')
        art=lambda k:{'image_uris':{'art_crop':f'{base}/img/{k}'}}
        if u.path=='/cards/named': return s.send(200,json.dumps({'name':'Black Lotus','set':'lea','set_name':'Limited Edition Alpha','artist':'Christopher Rush',**art('lotus')}).encode()) if q.get('set')=='lea' else s.send(404,b'{}')
        m=re.match(r'e:(\w+) t:basic',q.get('q','')); code=m[1]; pg=int(q.get('page','1')); names=list(COL)
        data=[{'name':n,'set':code,'collector_number':f'{300+i*10+k}',**art(f'{code}_{n.lower()}_{k}')} for i,n in enumerate(names) for k in range(4)]
        data=(data[:10]+[{'name':'Wastes','set':code,'collector_number':'9',**art('w')}]) if pg==1 else data[10:]
        s.send(200,json.dumps({'data':data,'has_more':pg==1,'next_page':f'{base}/cards/search?{urllib.parse.urlencode({**q,"page":2})}'}).encode())
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); PORT=srv.server_port; threading.Thread(target=srv.serve_forever,daemon=True).start()
env={**os.environ,'FCC_ART_DIR':OUT,'FCC_SCRYFALL':f'http://127.0.0.1:{PORT}','NO_PROXY':'127.0.0.1','no_proxy':'127.0.0.1'}
run=lambda *a:subprocess.run([sys.executable,'tools/extra_art.py',*a],env=env,capture_output=True,text=True)
r=run(); print(r.stdout,r.stderr[-600:]); F=sorted(os.listdir(OUT)); check('lotus and 200 lands',len(F)==201 and 'coin_black_lotus.jpg' in F and 'land_usg_forest_340.jpg' in F,len(F))
check('names itself and asks for the right type',all('FoundationsCardClub' in h[1] for h in hits)); n=len(hits); r=run('--lands','mir'); check('second run downloads nothing',not [h for h in hits[n:] if '/img/' in h[0]] and 'new' not in r.stdout,r.stdout.strip())
check('unknown set refused',run('--lands','xyz').returncode!=0); check('--list',run('--list').stdout.count('4')>=20)
async def main():
    files={f[:-4]:base64.b64encode(open(f'{OUT}/{f}','rb').read()).decode() for f in F}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1168,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        async def art(route):
            k=route.request.url.split('/art/')[1].split('?')[0]; m=re.match(r'src/(.+)\.jpg$',k)
            if m and m[1] in files: await route.fulfill(status=200,body=base64.b64decode(files[m[1]]),content_type='image/jpeg',headers={'Access-Control-Allow-Origin':'*'})
            else: await route.fulfill(status=404,body='',headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('**/art/**',art)
        html=open('dist/Foundations Card Club.html',encoding='utf-8').read(); await pg.route('http://game.test/',lambda r:r.fulfill(status=200,body=html,content_type='text/html'))
        await pg.add_init_script("window.__w=[];let S=null;window.fcc={native:true,loadSave:()=>S,writeSave:t=>{S=t;return true},listArt:r=>r==='src'?%s:[],writeArt:(r)=>{__w.push(r);return Promise.resolve(true)},loadFlavor:()=>'{}',fetchFlavor:()=>Promise.resolve({}),fetchArt:()=>Promise.reject(new Error('off')),artBase:'http://game.test/art'};"%json.dumps(F))
        await pg.goto('http://game.test/'); await pg.wait_for_timeout(1500); ev=pg.evaluate
        check('files found',await ev("Object.keys(ArtStore.lands).length===50&&ArtStore.lands.mir_plains.length===4")); check('coin art ready',await ev("!!ArtStore.coin"))
        check('small sets borrow',await ev("['burningsky','airforces','assassin','endless','white'].map(landSetOf).join()")=='mir,mir,usg,tsp,fdn',await ev("['burningsky','airforces','assassin','endless','white'].map(landSetOf).join()"))
        await ev("SAVE.reset();SAVE.deck='junglejam';grantPrecon('junglejam');ArtStore.queue.length=0;setScene(new Duel(NPCS4[0]));scene.intro=null;0"); await pg.wait_for_timeout(900)
        await ev("(()=>{const G=scene.G;for(const p of [0,1])for(const n of ['Plains','Plains','Plains','Forest','Forest']){const c=G.P(p).library.find(x=>x.name===n);if(c)G.rawMove(c,'battlefield',{controller:p});}})()"); await pg.wait_for_timeout(200)
        check('each side has its own lands',await ev("[0,1].map(p=>scene.G.lands(p).every(c=>c.artSet===['mir','usg'][p]&&/^land_/.test(ArtStore.variant(c)))).join()")=='true,true')
        for _ in range(40):
            if await ev("ArtStore.bakedX.size>=6"): break
            await pg.wait_for_timeout(300)
        check('pixelized and kept',await ev("__w.some(w=>/big\\/land_mir/.test(w))&&ArtStore.bakedX.size>0"),await ev("ArtStore.bakedX.size")); await ev("scene.views=[];scene.anim=null;scene.update=()=>{};0"); await pg.wait_for_timeout(600); await pg.screenshot(path='test/shots/A_lands.png')
        await ev("scene.anim={kind:'coin',winner:0,t:100,dur:999,res(){}};0"); await pg.wait_for_timeout(200); await pg.screenshot(path='test/shots/A_coin.png')
        check('title count ignores them',await ev("ArtStore.loaded")==0); print('errors',errs[:3]); await b.close()
asyncio.run(main()); shutil.rmtree(OUT,ignore_errors=True); print('failed:',bad)
