import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':800,'height':720})
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html')
        await pg.wait_for_timeout(500)
        # pixelize local test images into the art store, override two cards, open a card detail and the duel board
        await pg.evaluate("""(async()=>{
          const load=(u)=>new Promise(r=>{const i=new Image(); i.onload=()=>r(i); i.src=u;});
          const a=await load('/home/claude/mtg/shots/test_china.jpg'), f=await load('/home/claude/mtg/shots/test_flower.jpg');
          ArtStore.offline=true; ArtStore.queue=[];
          const names=Object.keys(DATA.cards);
          names.forEach((n,i)=>{ const im=i%2?a:f; ArtStore.big[n]=pixelize(im,76,56,{colors:24}); ArtStore.thumb[n]=pixelize(im,16,16,{colors:10,dither:14}); });
          window.__done=true;
        })()""")
        await pg.wait_for_function("window.__done===true")
        await pg.evaluate("SAVE.deck='white'; setScene({update(){}, draw(){}})")
        await pg.evaluate("""(()=>{ const d=new CardDetail(fakeCard('Serra Angel'),[{label:'CAST',short:'CAST',fn(){}}]); setScene({update(){}, draw(){d.draw();}}); })()""")
        await pg.wait_for_timeout(100)
        await pg.locator('#lcd').screenshot(path='shots/p1_detail.png')
        await pg.evaluate("""(()=>{ const d=new CardDetail(fakeCard('Pelakka Wurm'),[]); setScene({update(){}, draw(){d.draw();}}); })()""")
        await pg.wait_for_timeout(100)
        await pg.locator('#lcd').screenshot(path='shots/p2_detail.png')
        await pg.evaluate("startDuel(NPCS[3])")
        await pg.wait_for_timeout(1200)
        await pg.keyboard.press('KeyZ')
        for i in range(30):
            await pg.keyboard.down('KeyX'); await pg.wait_for_timeout(200); await pg.keyboard.up('KeyX')
            v = await pg.evaluate("scene.views.length? scene.views[scene.views.length-1].constructor.name : null")
            if v: await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
        # force a richer board for the screenshot
        await pg.evaluate("""(()=>{const G=scene.G; for(const [pid,names] of [[0,['Serra Angel','Lyra Dawnbringer','Healer\\'s Hawk','Pacifism','Crusader of Odric']],[1,['Shivan Dragon','Kargan Dragonrider','Carnelian Orb of Dragonkind']]]) for(const n of names){const c=G.makeCard(n,pid); c.zone='battlefield'; G.battlefield.push(c);} const pac=G.battlefield.find(c=>c.name==='Pacifism'); pac.attachedTo=G.battlefield.find(c=>c.name==='Shivan Dragon'); })()""")
        await pg.wait_for_timeout(200)
        await pg.locator('#lcd').screenshot(path='shots/p3_board.png')
        await b.close()
asyncio.run(main())
