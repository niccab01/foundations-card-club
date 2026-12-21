import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(300)
        d=await pg.evaluate("""()=>{const ids=Object.keys(CHAR);const c=mkCanvas(ids.length*18,4*18),x=c.getContext('2d');x.fillStyle='#e8d8b0';x.fillRect(0,0,c.width,c.height);
          ids.forEach((id,i)=>['down','up','left','right'].forEach((d,j)=>drawChar(x,id,d,j==3,1,i*18+1,j*18+1)));return c.toDataURL();}""")
        open('test/shots/sprites.png','wb').write(base64.b64decode(d.split(',')[1]))
        print(errs); await b.close()
asyncio.run(main())
