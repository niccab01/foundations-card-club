const cv=document.getElementById('c'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
g.fillStyle='#f08838'; g.fillRect(0,0,480,320);
Object.keys(CHAR).forEach((id,i)=>{ const y=2+i*18;
 [['down',0,0],['down',1,0],['down',1,1],['up',0,0],['up',1,0],['left',0,0],['left',1,0],['right',0,0],['right',1,0]].forEach(([d,w,st],j)=>{ const img = (d==='down'||d==='up')? charSprite(id,d,!!w,!!(w&&st)) : charSprite(id,'side',!!w,d==='left'); g.drawImage(img,2+j*18,y);});});
