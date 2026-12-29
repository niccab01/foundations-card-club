# Beating a Tower Leader: locked stairs, duel, words, medal, packs, medal case, ticket and the skyship's gate
import asyncio, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1200,'height':640}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'google' not in m.text and 'net::' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(600); ev=pg.evaluate; os.makedirs('test/shots/medals',exist_ok=True); fails=[]
        def ok(c,m): fails.append(m) if not c else None
        async def shot(n): await pg.wait_for_timeout(120); await pg.locator('#lcd').screenshot(path=f'test/shots/medals/{n}.png')
        await ev("localStorage.clear();SAVE.reset();SAVE.opts.msgSpeed=2;grantPrecon('white');SAVE.homeDeck='white';SAVE.towerDeck.tmp='theflamesofrath';grantPrecon('theflamesofrath');0")
        ok(not await ev("canSail(DESTINATIONS[2])"),'island 2 closed at first'); ok(await ev("canSail(DESTINATIONS[1])"),'island 1 open')
        await ev("Room.goto('exo_hall',9,4,'up');Room.fade=0;Room.visited.exo_hall=true;0"); await pg.wait_for_timeout(100)
        ok(await ev("ROOMS.exo_hall.doors.find(d=>d.to==='tmp_top').locked()"),'stairs locked'); await ev("Room.dialog=new Dialog(ROOMS.exo_hall.doors.find(d=>d.to==='tmp_top').lockedMsg());0"); await shot('locked')
        await ev("for(const d of towerDecks('tmp'))SAVE.beaten[d]=true;0"); ok(not await ev("ROOMS.exo_hall.doors.find(d=>d.to==='tmp_top').locked()"),'stairs open')
        await ev("Room.dialog=null;Room.goto('tmp_top',9,8,'up');Room.fade=0;0"); await pg.wait_for_timeout(100); await shot('room')
        await ev("Room.dialog=null;Room.menu=null;startDuel(LEADERS.tmp);0"); await pg.wait_for_timeout(500); await shot('intro')
        for i in range(12): await pg.keyboard.press('z'); await pg.wait_for_timeout(150)
        await shot('duel'); t0=await ev("SAVE.tokens")
        await ev("scene.G.over=true;scene.G.winner=0;scene.finish(0);0"); await pg.wait_for_timeout(1200); await shot('won')
        for i in range(3):
            if await ev("scene===Room"): break
            await pg.keyboard.press('z'); await pg.wait_for_timeout(400)
        ok(await ev("scene===Room"),'back in the room'); ok(await ev("SAVE.medals.tmp===true"),'medal saved'); await shot('words')
        for i in range(12):
            if await ev("Room.menu instanceof AwardView"): break
            await pg.keyboard.press('z'); await pg.wait_for_timeout(120)
        ok(await ev("Room.menu instanceof AwardView"),'award shown'); await pg.wait_for_timeout(1300); await shot('award'); ok(await ev("SAVE.tokens")>=t0+15,'tokens')
        await pg.keyboard.press('z'); await pg.wait_for_timeout(300); ok(await ev("Room.menu instanceof PackOpening && ['tmp','sth','exo'].every(s=>true)"),'packs open'); await shot('pack')
        ok(await ev("JSON.parse(Platform.loadSave()).medals.tmp===true"),'on disk')
        await ev("SAVE.packs={};Room.menu=new MedalCase();0"); await shot('case1')
        await ev("for(const t of ISLAND1)if(t!=='tmp'){winMedal(t)};0"); ok(await ev("SAVE.awards.length===8&&SAVE.awards[7]==='ticket'&&hasTicket()&&canSail(DESTINATIONS[2])"),'ticket')
        await ev("SAVE.awards=[];Room.menu=new AwardView('ticket');0"); await pg.wait_for_timeout(1300); await shot('ticket'); await ev("Room.menu=new MedalCase();0"); await shot('case8')
        await ev("SAVE.medals={};Room.menu=null;World.arrive('dock1');0"); await pg.wait_for_timeout(500); await ev("World.menu=skyshipMenu('dominaria');0"); await shot('gate1'); await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(80); await pg.keyboard.press('z'); await pg.wait_for_timeout(200); ok(await ev("scene===World&&!!World.msg"),'captain refuses'); await shot('gate2')
        await ev("World.msg=null;Room.goto('ice_entrance',9,9,'up');0"); await pg.wait_for_timeout(300); await ev("Room.dialog=null;Greeter.cut=null;Room.menu=new TowerPicker('ons',()=>{});0"); await shot('picker')
        await ev("Room.menu=new BinderShelf();0"); await shot('shelf'); await ev("Room.menu.sel=12;0"); await shot('shelf2')
        # portraits of everyone new
        await ev("""()=>{const l=EXTRA_NPCS,c=mkCanvas(10*50,8*62),x=c.getContext('2d');x.fillStyle='#202030';x.fillRect(0,0,500,496);l.forEach((n,i)=>{const a=(i%10)*50+1,y=(i/10|0)*62;x.drawImage(portrait(n.name),a,y);drawMini(x,n.name,a+2,y+51,'#fff')});window._p=c.toDataURL()}""")
        import base64; open('test/shots/medals/portraits.png','wb').write(base64.b64decode((await ev("window._p")).split(',')[1]))
        print('FAILS',fails,'errors',errs[:5]); await b.close()
asyncio.run(main())
