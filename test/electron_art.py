# The real exe shell (Linux build: python tools/package.py --linux) downloading art and flavor text from a fake Scryfall.
import asyncio, http.server, io, json, os, re, shutil, subprocess, threading, time, urllib.parse, sys
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
D=json.load(open('data/carddata.json',encoding='utf-8')); BY={}
for n,c in D['cards'].items(): BY[(c.get('set','fdn'),str(c.get('num')))]=n
hits=[]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def out(s,code,b,ct='application/json'): s.send_response(code); s.send_header('Content-Type',ct); s.end_headers(); s.wfile.write(b)
    def card(s,n): return {'name':n,'image_uris':{'art_crop':f'http://127.0.0.1:{PORT}/img/'+urllib.parse.quote(n,safe='')},'flavor_text':'Flavor of '+n}
    def do_GET(s):
        u=urllib.parse.urlparse(s.path); q=dict(urllib.parse.parse_qsl(u.query)); hits.append(s.path); p=u.path.split('/')
        if p[1]=='img':
            n=urllib.parse.unquote(p[2]); im=Image.new('RGB',(626,457),tuple((hash(n)>>k)&255 for k in (0,8,16))); ImageDraw.Draw(im).ellipse((200,100,420,350),fill=(240,220,120)); b=io.BytesIO(); im.save(b,'JPEG'); return s.out(200,b.getvalue(),'image/jpeg')
        if p[2]=='named': return s.out(200,json.dumps(s.card(q['exact'])).encode())
        n=BY.get((p[2],p[3])); return s.out(200,json.dumps(s.card(n)).encode()) if n and hash(n)%9 else s.out(404,b'{}')
    def do_POST(s):
        ids=json.loads(s.rfile.read(int(s.headers['Content-Length'])))['identifiers']; r=[]
        for i in ids:
            n=i.get('name') or BY.get((i.get('set'),i.get('collector_number')))
            if n: r.append(s.card(n))
        s.out(200,json.dumps({'data':r}).encode())
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); PORT=S.server_port; threading.Thread(target=S.serve_forever,daemon=True).start()
GAME='/tmp/fcc_art_test'; shutil.rmtree(GAME,ignore_errors=True); shutil.rmtree('/tmp/ehome2',ignore_errors=True); os.makedirs('/tmp/ehome2'); shutil.copytree('game',GAME,symlinks=True,ignore=shutil.ignore_patterns('art'))
m=GAME+'/resources/app/main.js'; t=open(m).read().replace('https://api.scryfall.com',f'http://127.0.0.1:{PORT}').replace('lastHit + 120','lastHit + 1'); open(m,'w').write(t)
f=GAME+'/resources/app/flavor.js'; t=open(f).read().replace('https://api.scryfall.com',f'http://127.0.0.1:{PORT}'); open(f,'w').write(t)
async def main():
    env=dict(os.environ,HOME='/tmp/ehome2',NO_PROXY='127.0.0.1,localhost',no_proxy='127.0.0.1,localhost'); env.pop('HTTPS_PROXY',None); env.pop('HTTP_PROXY',None); env.pop('https_proxy',None); env.pop('http_proxy',None)
    pr=subprocess.Popen(['xvfb-run','-a','-s','-screen 0 1400x900x24',GAME+'/foundations-card-club','--no-sandbox','--remote-debugging-port=9334'],env=env,stdout=open('/tmp/e2.log','w'),stderr=subprocess.STDOUT)
    try:
        async with async_playwright() as p:
            for i in range(60):
                try: b=await p.chromium.connect_over_cdp('http://127.0.0.1:9334'); break
                except Exception: time.sleep(0.5)
            pg=None
            for i in range(40):
                l=[x for c in b.contexts for x in c.pages]
                if l: pg=l[0]; break
                await asyncio.sleep(0.5)
            await pg.wait_for_timeout(2000); q="({total:ArtStore.total,done:ArtStore.loaded,q:ArtStore.queue.length,failed:ArtStore.failed,offline:ArtStore.offline,mem:Object.values(ArtStore.mem).reduce((n,m)=>n+Object.keys(m).length,0),heap:Math.round(performance.memory.usedJSHeapSize/1e6),flavor:Object.keys(Flavor.text).length,scene:scene===ArtPrep?'prep':scene===Title?'title':'other'})"
            print('start',await pg.evaluate(q)); t0=time.time()
            for i in range(int(sys.argv[1]) if len(sys.argv)>1 else 6): await pg.wait_for_timeout(10000); print(round(time.time()-t0),await pg.evaluate(q))
            print(await pg.evaluate("(async()=>{const c=fakeCard('Force of Will');ArtStore.bigOf(c);ArtStore.bigOf(fakeCard('Fire // Ice'));await new Promise(r=>setTimeout(r,2500));return {fow:!!ArtStore.mem.big['Force of Will'],split:!!ArtStore.mem.big['Fire // Ice'],files:Platform.listArt?Platform.listArt('src').length:null}})()"))
            await pg.screenshot(path='test/shots/electron_art.png')
    finally: pr.terminate(); subprocess.run(['pkill','-f','fcc_art_test'])
    fl=os.path.join(GAME,'art','src'); print('files',len(os.listdir(fl)),'requests',len(hits))
asyncio.run(main())
