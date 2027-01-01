const S=require('./stage.js');const s=S();s.frames(90);s.shot('/tmp/shots/title.png');
const p=S({w:390,h:844});p.frames(60);p.shot('/tmp/shots/title-p.png');
s.els.tPlay.click();s.frames(60);s.shot('/tmp/shots/map.png');
for(let i=0;i<8;i++){const q=S();q.b.startLevel(i);q.frames(50);const t0=Date.now();q.frames(160);q.shot(`/tmp/shots/l${i}.png`);console.log(i,(Date.now()-t0)/160,'ms per frame');}
