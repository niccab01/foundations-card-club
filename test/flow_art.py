# Painted art: every image loads and is used, signs stay on top, roads still meet the nodes, tower avatars unlock.
import asyncio, base64, os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20'); bad=0
def check(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':976,'height':616}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800); ev=pg.evaluate
        async def key(k,n=1):
            for _ in range(n): await pg.keyboard.down(k); await pg.wait_for_timeout(45); await pg.keyboard.up(k); await pg.wait_for_timeout(100)
        async def shot(n):
            d=await ev("document.getElementById('lcd').toDataURL()"); open(f'test/shots/F_{n}.png','wb').write(base64.b64decode(d.split(',')[1]))
        check('all images load', await ev("Object.keys(FlowArt.src).length>0&&Object.keys(FlowArt.src).every(k=>FlowArt.img[k])"), await ev("Object.keys(FlowArt.src).join(' ')"))
        check('every image has a user', await ev("Object.keys(FlowArt.src).every(k=>k==='map_home'||(k.startsWith('char_')?(k.startsWith('char_player_')?TOWER_PORTRAITS.map(p=>p.id).concat(PORTRAIT_COLORS).includes(k.slice(12)):Object.keys(CHAR).some(c=>PortraitPNG.key(c)===k.slice(5))):k.startsWith('room_')?ROOMS[k.slice(5)]:k.startsWith('tower_')&&(WORLD_NODES[k.slice(6)]||['ship','rift'].includes(k.slice(6)))))"))
        check('sizes', await ev("Object.entries(FlowArt.img).every(([k,i])=>k.startsWith('char_')?i.width===120&&i.height===20:k.startsWith('room_')?i.width===320&&i.height===192:k==='map_home'?i.width===320&&i.height===176:i.width===80&&i.height===67)"))
        await ev("localStorage.clear();SAVE.reset();SAVE.deck='white';grantPrecon('white');unlockPortrait('white',true);for(const t in TOWERS)SAVE.towerDeck[t]=null;for(const id in ROOMS)Room.visited[id]=true;0")
        for m in ['home','dominaria','multiverse','rift']:
            d=await ev(f"worldBg('{m}').toDataURL()"); open(f'test/shots/F_map_{m}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await ev("World.arrive('tmp');0"); await pg.wait_for_timeout(500); await shot('tmp')
        await key('ArrowRight'); await pg.wait_for_timeout(900); await shot('walk'); check('walking on the path', await ev("!!World.moving||World.node!=='tmp'"))
        await ev("Room.goto('ice_hall',9,9,'up');0"); await pg.wait_for_timeout(2500); await shot('hall')
        check('signs on the painted hall', await ev("(()=>{const a=roomBg('ice_hall').getContext('2d').getImageData(4,81,20,8).data;let k=0;for(let i=0;i<a.length;i+=4)if(a[i]<40&&a[i+1]<40&&a[i+2]<60)k++;return k>60})()"))
        # avatars
        check('locked at first', await ev("towerAvatars().length===0&&!SAVE.portraits.includes('mirage')"))
        await ev("for(const d of towerDecks('mir').slice(1))SAVE.beaten[d]=true;0"); check('one duelist left: still locked', await ev("towerAvatars().length")==0)
        await ev("SAVE.beaten[towerDecks('mir')[0]]=true;SAVE.floorPaid={};Room.enter();0"); check('tower cleared: announced', await ev("!!Room.dialog&&SAVE.portraits.includes('mirage')&&towerAvatars().length===0"))
        await ev("Room.dialog=null;SAVE.portraits.push('urza','timespiral');Room.menu=new PortraitPicker();0"); await key('ArrowDown',5); await pg.wait_for_timeout(150); await shot('picker5'); await key('KeyZ'); check('mirage in use', await ev("SAVE.portrait")=='mirage')
        await key('ArrowDown',2); await key('KeyZ'); await shot('picker7'); check('and the last row', await ev("SAVE.portrait")=='timespiral')
        await ev("Room.menu=null;SAVE.deck='white';setScene(new Duel(NPCS[0]));scene.intro=null;0"); await pg.wait_for_timeout(400); await shot('duel')
        print('errors',errs[:3]); print('failed:',bad); await b.close()
asyncio.run(main())
