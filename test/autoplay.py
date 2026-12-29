# Whole duels through the real duel screen, with the AI answering for the player: python test/autoplay.py deck:npcdeck ...
import asyncio, os, sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/Foundations Card Club.html').replace(' ','%20')
PAIRS=[a.split(':') for a in sys.argv[1:]] or [['aurochsstampede','leader_ice'],['theslivers','leader_tmp'],['rebelscall','leader_mmq'],['domain','leader_inv'],['insanity','leader_ody'],['morphmayhem','leader_ons'],['burningsky','leader_mir'],['crusher','leader_usg']]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        os.makedirs('test/shots/autoplay',exist_ok=True)
        for me,foe in PAIRS:
            pg=await b.new_page(viewport={'width':1200,'height':640}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'google' not in m.text and 'net::' not in m.text else None)
            await pg.goto(URL); await pg.wait_for_timeout(500); ev=pg.evaluate
            await ev(f"""()=>{{localStorage.clear();SAVE.reset();Object.assign(SAVE.opts,{{msgSpeed:2,popMode:0,drawPopups:false}});SAVE.deck='{me}';const bot=new AI();HumanAgent.prototype.choose=(G,pid,r)=>new Promise(res=>setTimeout(()=>res(bot.choose(G,pid,r)),0));
              const pa=Duel.prototype.playAnim;Duel.prototype.playAnim=function(a){{const r=pa.call(this,a);if(this.anim===a)a.dur=Math.min(a.dur,a.kind==='attack'?6:3);return r}};
              const npc=ALL_NPCS().concat(Object.values(LEADERS)).find(n=>n.deck==='{foe}');startDuel(npc);scene.intro=null;window._d=scene;}}""")
            shots=0
            for i in range(240):
                await pg.wait_for_timeout(500); s=await ev("({r:_d.result||null,t:_d.G.turn,v:_d.views.length,a:_d.anim&&_d.anim.kind})")
                if s['r']: break
                if s['a'] in('cast','drew') or s['v']: await pg.keyboard.press('z')
                if s['t']>=8+shots*6 and shots<2: await pg.locator('#lcd').screenshot(path=f'test/shots/autoplay/{me}_{shots}.png'); shots+=1
            print(me,'vs',foe,s,'errors',errs[:3]); await pg.close()
        await b.close()
asyncio.run(main())
