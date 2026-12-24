# Arrow keys pick cards by where they are: targets, blockers, field view, stack.
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1168,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(90)
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');SAVE.opts.popMode=0;setScene(new Duel(NPCS[0]));scene.intro=null;0")
        for _ in range(80):
            if await ev("scene.views.length&&scene.views[scene.views.length-1].constructor.name==='MenuView'"): break
            await key('KeyZ')
        await ev("""(()=>{const G=scene.G;G.battlefield.length=0;const put=(p,n)=>{const c=G.makeCard(n,p);c.zone=null;G.rawMove(c,'battlefield',{controller:p});c.sick=false;return c;};
          for(const n of ['Serra Angel','Savannah Lions','Ajani\\'s Pridemate','Dazzling Angel'])put(0,DATA.cards[n]?n:'Serra Angel');for(const n of ['Vampire Spawn','Llanowar Elves','Serra Angel'])put(1,DATA.cards[n]?n:'Serra Angel');
          for(let i=0;i<4;i++)put(0,'Plains');for(let i=0;i<3;i++)put(1,'Swamp');const a=put(1,'Pacifism');a.attachedTo=G.creatures(0)[1];
          window.T=()=>scene.views[scene.views.length-1];window.C=()=>{const o=T().picked(),b=scene.boxOf(o);return [o.name,o.id,o.controller,Math.round(b.x+b.w/2),Math.round(b.y+b.h/2)]};
          window.ask=(opts,extra)=>{scene.views=[];scene.req={type:'target',prompt:'Destroy target creature or player',options:opts,...extra};scene.reqRes=(v)=>{window.R=v};scene.openForRequest(scene.req);};
          ask(G.creatures().concat(G.players,G.battlefield.filter(c=>c.name==='Pacifism')));})()""")
        check('picked on the board', await ev("T().onBoard()"))
        await ev("T().sel=T().items.findIndex(i=>i.obj===scene.G.creatures(0)[1])"); a=await ev("C()"); await pg.wait_for_timeout(100); await pg.locator('#lcd').screenshot(path='test/shots/S_target.png')
        await key('ArrowRight'); c=await ev("C()"); check('right goes right, same row', c[3]>a[3] and c[2]==0 and abs(c[4]-a[4])<5,(a,c)); await key('ArrowLeft'); check('left comes back', (await ev("C()"))[1]==a[1])
        await key('ArrowUp'); u=await ev("C()"); check('up goes up', u[4]<a[4],u)
        await key('ArrowUp'); u2=await ev("C()"); check('up again reaches the other side', u2[2]==1 and u2[4]<u[4],u2)
        # every arrow press moves in its own direction, or wraps around a row, or stays put; and everything can be reached
        r=await ev("""()=>{const objs=T().picks(),B=objs.map(o=>scene.boxOf(o)),mid=b=>[b.x+b.w/2,b.y+b.h/2],bad=[];const reach=new Set([0]),q=[0];while(q.length){const i=q.pop();for(const d of ['left','right','up','down']){const n=scene.spatial(B,i,d);if(n<0)continue;const [x,y]=mid(B[i]),[u,v]=mid(B[n]);const k={left:u<x,right:u>x,up:v<y,down:v>y}[d];if(!k&&!(d==='left'||d==='right'&&Math.abs(v-y)<14))bad.push([i,d,n]);if(!reach.has(n)){reach.add(n);q.push(n);}}}return {bad,reach:reach.size,n:objs.length}}""")
        check('directions hold and all reachable', not r['bad'] and r['reach']==r['n'],r)
        await key('KeyZ'); check('A answers with the card shown', (await ev("window.R&&(R.id)")) is not None)
        # a list stays a list when the choices are off the board
        await ev("ask(scene.G.P(0).library.slice(0,4))"); check('library cards still use a list', await ev("!T().onBoard()")); await key('ArrowDown'); check('list moves', await ev("T().sel")==1)
        # stack
        await ev("""(()=>{const G=scene.G;for(const [n,p] of [['Serra Angel',1],['Pacifism',0],['Vampire Spawn',1]]){const c=G.makeCard(DATA.cards[n]?n:'Serra Angel',p);c.zone='stack';G.stack.push({kind:'spell',id:G.nextId++,card:c,controller:p,name:c.name,slots:[],targets:n==='Pacifism'?[G.ref(G.creatures(1)[0])]:[],v:{}});}ask(G.stack.slice(),{prompt:'Counter which spell?'});})()""")
        check('spells picked on the stack row', await ev("T().onBoard()")); await pg.wait_for_timeout(100); await pg.locator('#lcd').screenshot(path='test/shots/S_stack.png')
        a=await ev("C()"); await key('ArrowLeft'); b2=await ev("C()"); check('left on the stack', b2[3]<a[3] or b2[3]>a[3]+50,(a,b2))
        await ev("scene.views=[new StackView(scene)];0"); await key('ArrowRight'); check('stack view: right = next to resolve after', await ev("T().sel")==1); await pg.wait_for_timeout(80); await pg.locator('#lcd').screenshot(path='test/shots/S_stackview.png'); await ev("scene.G.stack.length=0;0")
        # field view, starting on your creatures
        await ev("scene.views=[new FieldView(scene)];0"); a=await ev("C()"); await key('ArrowDown'); c=await ev("C()"); check('field: down reaches your lands', c[4]>a[4] and abs(c[3]-a[3])<80,(a,c)); await pg.wait_for_timeout(80); await pg.locator('#lcd').screenshot(path='test/shots/S_field.png')
        # blocks
        await ev("(()=>{const G=scene.G,at=G.creatures(1);G.active=1;G.step='blockers';G.combat={attackers:at.map(c=>({c,blockers:[],target:null}))};scene.views=[];scene.req={type:'blockers',attackers:at,candidates:G.creatures(0)};scene.reqRes=v=>{window.R=v};scene.openForRequest(scene.req);})()")
        await key('ArrowRight',2); me=await ev("C()"); await key('KeyZ'); at=await ev("C()"); check('choosing an attacker up there', at[2]==1,at); await key('ArrowRight'); a2=await ev("C()"); await pg.wait_for_timeout(80); await pg.locator('#lcd').screenshot(path='test/shots/S_block.png'); await key('KeyZ'); check('block set', await ev("T().pairs().length")==1); await key('Enter'); check('answered', await ev("R.length===1"))
        check('that pair', await ev("[R[0][0].id,R[0][1].id]")==[me[1],a2[1]])
        await ev("(()=>{const G=scene.G;G.combat=null;G.active=0;scene.views=[];scene.req={type:'attackers',candidates:G.creatures(0),planeswalkers:[]};scene.reqRes=v=>{window.R=v};scene.openForRequest(scene.req);})()")
        a=await ev("C()"); await key('KeyZ'); await key('ArrowRight'); await key('KeyZ'); check('two attackers', await ev("T().chosen.size")==2); await pg.locator('#lcd').screenshot(path='test/shots/S_attack.png')
        print('errors',errs[:4]); print('failed:',bad); await b.close()
asyncio.run(main())
