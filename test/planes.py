# Every ground floor of the new towers: draws, every object answers, doors connect, nothing overflows. Also the towers on the maps.
import asyncio, os, sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':976,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'google' not in m.text and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');0")
        r=await ev("""()=>{const bad=[];let n=0,cells=0;Room.enter=()=>{};for(const id in ROOMS){const c=ROOMS[id];Room.cfg=c;
          if(c.map.length!==12||c.map.some(r=>r.length!==20))bad.push(id+' map size');
          if(!PLANES.some(o=>id.startsWith(o.id+'_')))continue;n++;
          for(const d of c.doors){if(d.to==='world'){if(!WORLD_NODES[d.node])bad.push(id+' node');continue;}const t=ROOMS[d.to];if(!t)bad.push(id+'->'+d.to);else if(!'.DE'.includes(t.map[d.py][d.px]))bad.push(id+' lands in '+t.map[d.py][d.px]);}
          // reachability: every door and every readable cell can be reached from the first door
          const st=c.doors.find(d=>d.to!=='world')||c.doors[0],seen=new Set(),q=[[Math.min(18,Math.max(1,st.cell[0])),Math.min(10,Math.max(1,st.cell[1]))]];while(q.length){const [x,y]=q.pop(),k=x+','+y;if(seen.has(k))continue;seen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!Room.solid(x+dx,y+dy))q.push([x+dx,y+dy]);}
          for(const d of c.doors)if(![[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>seen.has((d.cell[0]+a)+','+(d.cell[1]+b))))bad.push(id+' door unreachable');
          c.map.forEach((r,y)=>[...r].forEach((ch,x)=>{if('.DE#'.includes(ch)||(c.tables&&'TNS'.includes(ch)&&!(c.interact&&c.interact[ch]))||'+='.includes(ch))return;cells++;const f=c.interact&&c.interact[ch],l=c.look&&c.look[ch];if(!f&&!l)bad.push(id+' silent '+ch);else{const t=f?f(x,y):[l];if(Array.isArray(t))for(const s of t){if(!s||/undefined|null/.test(s))bad.push(id+' text '+s);}}}));
          for(const p of c.people||[]){const t=p.talk();if(!t)bad.push('talk '+id);}}
          return {n,cells,bad};}""")
        print(r); ids=await ev("PLANES.map(o=>o.id)")
        await pg.reload(); await pg.wait_for_timeout(500)
        await ev("SAVE.reset();SAVE.deck='white';grantPrecon('white');0")
        os.makedirs('test/shots/planes',exist_ok=True)
        for i in ids:
            for k in ['entrance','hall','duel','library']:
                await ev(f"Room.visited['{i}_{k}']=true;SAVE.towerDeck['{i}']=null;Room.goto('{i}_{k}',9,{9 if k!='library' else 6},'up');Room.fade=0;Room.showBanner=false;Room.banner=null;0"); await pg.wait_for_timeout(120)
                await pg.locator('#lcd').screenshot(path=f'test/shots/planes/{i}_{k}.png')
        for m in ['dominaria','multiverse']:
            await ev(f"(()=>{{const c=worldBg('{m}');window._d=c?c.toDataURL():null}})()"); d=await ev("window._d")
            import base64; open(f'test/shots/planes/map_{m}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('errors',errs[:4]); await b.close()
asyncio.run(main())
