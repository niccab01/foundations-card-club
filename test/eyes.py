import asyncio, base64, json
from playwright.async_api import async_playwright
V = {
 'A': ['.kkkk','kkkkk','kwhDk','kwDDk','.wDDk','..kk.'],
 'B': ['.kkkk.','kkkkkk','kwhIIk','kwIDIk','.wIIIk','..kkk.'],
 'C': ['kkkk','khDk','kDDk','.kk.'],
 'D': ['..kkkkk','.kkkkkk','kkwhIIk','.kwIDIk','..wIIIk','...kkk.'],
 'E': ['kkkkkk','.kwhDk','..wDDk','...kk.'],
 'F': ['.kkk.','kkkkk','khDDk','kDDDk','kDDDk','.kkk.'],
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(300)
        d=await pg.evaluate("""(V)=>{const ids=['player','CELESTE','NOX','BLAZE','MARIN'],keys=Object.keys(V);
          const c=mkCanvas(ids.length*50,keys.length*50),x=c.getContext('2d');x.fillStyle='#808090';x.fillRect(0,0,c.width,c.height);
          keys.forEach((k,j)=>{EYES['v'+k]={normal:V[k],happy:EYES.boy.happy,sad:EYES.boy.sad};
            ids.forEach((id,i)=>{const old=PORTRAITS[id].eyes;PORTRAITS[id].eyes='v'+k;for(const kk in portraitCache)delete portraitCache[kk];x.drawImage(portrait(id,'normal'),i*50+1,j*50+1);PORTRAITS[id].eyes=old;});});
          return c.toDataURL();}""", V)
        open('test/shots/eyes.png','wb').write(base64.b64decode(d.split(',')[1]))
        print(errs); await b.close()
asyncio.run(main())
