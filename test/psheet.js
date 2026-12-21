const cv=document.getElementById('c'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
g.fillStyle='#7880a0'; g.fillRect(0,0,480,320);
Object.keys(PORTRAITS).forEach((id,i)=>{ ['normal','happy','sad'].forEach((m,k)=>g.drawImage(portrait(id,m), 2+(i%5)*50 + (Math.floor(i/5))*0, 2+k*50 + Math.floor(i/5)*152)); });
