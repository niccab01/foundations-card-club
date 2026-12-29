# Island 1 with everybody in: every floor of the eight towers, the leaders' rooms, medals, ticket. Pictures: test/shots/islands
import asyncio, os, sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
SHOTS=len(sys.argv)<2 or sys.argv[1]!='quick'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':976,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'google' not in m.text and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(600); ev=pg.evaluate
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');0")
        r=await ev("""()=>{const bad=[],n={rooms:0,people:0,decks:0,texts:0};const ok=(c,m)=>{if(!c)bad.push(m)};
          const ids=ISLAND1; const all=Object.keys(ROOMS).filter(id=>ids.includes(ROOMS[id].tower)); n.rooms=all.length;
          const enter=Room.enter;Room.enter=()=>{};
          for(const id of all){const c=ROOMS[id];Room.cfg=c; ok(c.map.length===12&&c.map.every(r=>r.length===20),id+' size');
            for(const d of c.doors){if(d.to==='world')continue;const t=ROOMS[d.to];ok(t,id+'->'+d.to);if(t){ok('.DE'.includes(t.map[d.py][d.px]),id+' lands in '+d.to+' '+t.map[d.py][d.px]);ok(t.doors.some(e=>e.to===id),d.to+' has no way back to '+id);}}
            const st=c.doors.find(d=>d.to!=='world'),seen=new Set(),q=[[Math.min(18,Math.max(1,st.cell[0])),Math.min(10,Math.max(1,st.cell[1]))]];while(q.length){const [x,y]=q.pop(),k=x+','+y;if(seen.has(k))continue;seen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!Room.solid(x+dx,y+dy))q.push([x+dx,y+dy]);}
            for(const d of c.doors)ok([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>seen.has((d.cell[0]+a)+','+(d.cell[1]+b))),id+' door unreachable '+d.to);
            for(const t of c.tables||[])ok([[0,1],[1,1],[-1,0],[2,0]].some(([a,b])=>seen.has((t.x+a)+','+(t.row+b))),id+' table unreachable');
            const say=(t,w)=>{if(Array.isArray(t))for(const s of t){n.texts++;ok(s&&!/undefined|null|NaN|\\[object/.test(s),w+': '+s);}};
            c.map.forEach((r,y)=>[...r].forEach((ch,x)=>{if('.DE#'.includes(ch))return;const f=c.interact&&c.interact[ch],l=c.look&&c.look[ch];if(!f&&!l){if(!'TNSV+='.includes(ch))bad.push(id+' silent '+ch);}else say(f?f(x,y):[l],id+' '+ch);}));
            for(const p of c.people||[])say(p.talk(),id+' '+p.name); if(c.welcome)say(c.welcome(),id);
            for(const d of c.doors)if(d.lockedMsg&&d.locked())say(d.lockedMsg(),id+' lock');
          }
          for(const t of ids){for(const [,ds] of TOWERS[t].floors()){ok(ds.length===4,t);for(const k of ds.concat(LEADERS[t].deck)){n.decks++;ok(DECK_INFO[k],k);const l=DATA.decks[k];ok(l&&l.reduce((s,e)=>s+e[0],0)===60,k+' not 60');for(const [,c] of l)ok(isBasic(c)||cardIsReady(c),k+': '+c+' not ready');for(const [,c] of l)ok(isBasic(c)||BINDERS.some(b=>poolOf(b).includes(c)),k+': '+c+' in no binder');}}}
          const block=t=>new Set([].concat(...TOWERS[t].sets.map(s=>DATA.sets[s].cards)));
          for(const t of ids){const b=block(t),l=DATA.decks[LEADERS[t].deck],per=TOWERS[t].sets.map(s=>l.filter(([,c])=>!isBasic(c)&&DATA.sets[s].cards.includes(c)).reduce((x,[q])=>x+q,0));for(const [,c] of l)ok(isBasic(c)||b.has(c),t+' leader plays '+c);ok(per.every(x=>x>0),t+' leader set mix '+per);n[t]=per.join('/');}
          for(const s of BINDERS){if(s==='start')continue;const p=openBooster(s);ok(p.length===SET_INFO[s].size,s+' pack '+p.length);ok(PACK_STYLE[s].key.some(k=>DATA.cards[k]),s+' wrapper');for(const k of PACK_STYLE[s].key)if(BLOCK_SETS[s])ok(DATA.cards[k]&&DATA.sets[s].cards.includes(k),s+' wrapper card '+k);}
          const who=ALL_NPCS();n.people=who.length;ok(new Set(who.map(x=>x.name)).size===who.length,'names');for(const x of who){ok(PORTRAITS[x.name],x.name+' portrait');ok(CHAR[x.name],x.name+' sprite');ok(/^[A-Z][A-Z' .]{1,14}$/.test(x.name),x.name+' speaker');}
          Room.enter=enter; return {n,bad:bad.slice(0,40),nbad:bad.length};}""")
        print(r)
        os.makedirs('test/shots/islands',exist_ok=True)
        if SHOTS:
            for i in await ev("Object.keys(ROOMS).filter(id=>ISLAND1.includes(ROOMS[id].tower))"):
                await ev(f"Room.visited['{i}']=true;for(const t of ISLAND1)SAVE.towerDeck[t]=null;Room.goto('{i}',9,8,'up');Room.fade=0;Room.showBanner=false;Room.banner=null;Room.dialog=null;0"); await pg.wait_for_timeout(70)
                await pg.locator('#lcd').screenshot(path=f'test/shots/islands/{i}.png')
        print('errors',errs[:6]); await b.close()
asyncio.run(main())
