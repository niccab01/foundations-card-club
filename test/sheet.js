const cv=document.getElementById('c'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
g.fillStyle='#e8d8b0'; g.fillRect(0,0,480,320);
Object.keys(CHAR).forEach((id,i)=>{ const y=4+i*20;
 ['down','up','left','right'].forEach((d,j)=>{ drawChar(g,id,d,false,0,4+j*40,y); drawChar(g,id,d,true,0,22+j*40,y); drawChar(g,id,d,true,1,22+j*40+180,y);});});
if (typeof portrait!=='undefined'){ const ids=Object.keys(PORTRAITS); ids.forEach((id,i)=>{ ['normal','happy','sad'].forEach((m,k)=>g.drawImage(portrait(id,m), 200+ (i%5)*56 + 0, 4+Math.floor(i/5)*130 + k*42)); }); }
if (typeof sheetExtra!=='undefined') sheetExtra(g);
