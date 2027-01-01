// node sheet.js out.png img... : contact sheet
const {createCanvas,loadImage}=require('/opt/node-tools/node_modules/@napi-rs/canvas');const fs=require('fs');
(async()=>{const [o,cols,...f]=process.argv.slice(2);const im=await Promise.all(f.map(x=>loadImage(x)));const w=Math.max(...im.map(i=>i.width)),h=Math.max(...im.map(i=>i.height)),c=+cols,r=Math.ceil(im.length/c);const k=createCanvas(w*c+8*(c-1),h*r+8*(r-1)),g=k.getContext('2d');im.forEach((m,i)=>g.drawImage(m,(i%c)*(w+8),((i/c)|0)*(h+8)));fs.writeFileSync(o,k.toBuffer('image/png'));})();
