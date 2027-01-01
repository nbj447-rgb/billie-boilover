// Finish each level on the real page, press the button on the card, and check the game moves on.
const fs=require('fs'),Stage=require('./stage.js');let bad=0;const ok=(c,m)=>{if(!c){bad=1;process.exitCode=1}console.log(c?'ok  ':'FAIL',m)};
for(const size of [{w:390,h:700},{w:844,h:390}])for(let l=0;l<8;l++){
 const mem={},s=Stage({...size,store:mem});s.b.startLevel(l);s.frames(60);const S=s.b.sim();
 S.mode='win';S.mt=90;s.frames(40);
 ok(!s.els.win.hidden,`${size.w} level ${l+1}: card shows`);s.els.wGo.click();s.frames(80);
 const i=s.b.info();ok(i.screen===(l===6?'end':'map')&&!i.paused,`${size.w} level ${l+1}: goes on to ${i.screen}`);
 if(l!==6){ok(!s.els.pad.cls.has('off'),`${size.w} level ${l+1}: controls are back`);const a={...i.mp};const k={code:'ArrowUp',key:'ArrowUp',target:{tagName:'X'},preventDefault(){}};s.fire('doc','keydown',k);s.frames(15);s.fire('doc','keyup',k);const b=s.b.info().mp;ok(a.y!==b.y||a.x!==b.x,`${size.w} level ${l+1}: can walk on the map`);}
 const r=Stage({...size,store:mem});r.els.tPlay.click();r.frames(60);ok(r.b.info().screen==='map'&&(r.b.info().save.done>>l&1),`${size.w} level ${l+1}: still done after reopening`);
}
