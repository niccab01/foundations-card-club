import asyncio, base64, json
from playwright.async_api import async_playwright
A=['.kkkk','kkkkk','kwhDk','kwDDk','.wDDk','..kk.']
B=['.kkkk.','kkkkkk','kwhIIk','kwIDIk','.wIIIk','..kkk.']
D=['..kkkkk','.kkkkkk','kkwhIIk','.kwIDIk','..wIIIk','...kkk.']
BIG=['..kkkkk.','.kkkkkkk','kkwhhIIk','kwwhIDIk','.wwIDDIk','.wwIIIIk','..wIIIk.','...kkk..']
S=[('1 TCG CLASSIC',{'eyes':A,'ramp':2}),('2 TCG GLOSSY',{'eyes':B}),('3 GBC STRICT','x'),('4 GAME BOY',{'eyes':A,'ramp':2,'bg':'flat','post':'dmg'}),
   ('5 GBA FIRE EMBLEM',{'outline':'sel','rim':False,'ramp':4,'hue':True,'eyes':B,'bg':'flat'}),('6 SOFT MODERN',{'outline':'outer','rim':False,'hue':True,'eyes':D}),
   ('7 DITHERED PC-98',{'dither':True,'ramp':4,'eyes':B}),('8 BIG-EYE ANIME',{'eyes':BIG,'ramp':4,'hue':True,'eyeSet':'girl'})]
S[2]=('3 GBC STRICT',{'eyes':A,'ramp':2,'post':'gbc4'})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/mtg/dist/Foundations%20Card%20Club.html'); await pg.wait_for_timeout(300)
        d=await pg.evaluate("""(S)=>{const cols=[['player','normal'],['player','happy'],['CELESTE','normal'],['NOX','normal'],['BLAZE','sad']];
          const c=mkCanvas(cols.length*50,S.length*50),x=c.getContext('2d');x.fillStyle='#808090';x.fillRect(0,0,c.width,c.height);
          S.forEach(([n,st],j)=>cols.forEach(([id,m],i)=>x.drawImage(portrait(id,m,st),i*50+1,j*50+1)));return c.toDataURL();}""", S)
        open('test/shots/styles.png','wb').write(base64.b64decode(d.split(',')[1]))
        print(errs); await b.close()
    from PIL import Image, ImageDraw, ImageFont
    im=Image.open('test/shots/styles.png'); Z=4
    big=im.resize((im.width*Z,im.height*Z),Image.NEAREST)
    out=Image.new('RGB',(big.width+200,big.height),'#202028'); out.paste(big,(200,0)); dr=ImageDraw.Draw(out)
    try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
    except: f=None
    for j,(n,_) in enumerate(S): dr.text((12,j*50*Z+85),n,fill='white',font=f)
    out.save('dist/portrait styles.png'); print(out.size)
asyncio.run(main())
