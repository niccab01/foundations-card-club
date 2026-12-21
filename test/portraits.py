import asyncio, sys, base64
from playwright.async_api import async_playwright
out=sys.argv[1] if len(sys.argv)>1 else 'test/shots/portraits.png'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(300)
        d=await pg.evaluate("""()=>{const ids=Object.keys(PORTRAITS);const c=mkCanvas(ids.length*50,3*50),x=c.getContext('2d');x.fillStyle='#808090';x.fillRect(0,0,c.width,c.height);
          ids.forEach((id,i)=>['normal','happy','sad'].forEach((m,j)=>x.drawImage(portrait(id,m),i*50+1,j*50+1)));return c.toDataURL();}""")
        open(out,'wb').write(base64.b64decode(d.split(',')[1]))
        print(errs); await b.close()
asyncio.run(main())
