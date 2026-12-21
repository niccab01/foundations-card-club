const cv=document.getElementById('c'), g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
g.fillStyle='#7880a0'; g.fillRect(0,0,480,320);
['normal','happy','sad'].forEach((m,k)=>g.drawImage(portrait('VESPA',m), 2+k*52, 2));
['SIR ROLAND','CHRONO'].forEach((id,k)=>g.drawImage(portrait(id,'normal'), 160+k*52, 2));
