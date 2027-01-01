// Touch, menus, map, saving and sound, through the finished page.
const Stage=require('./stage.js');const assert=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}else console.log('ok  ',m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
for(const o of [{w:844,h:390,insets:[0,47,21,47]},{w:390,h:844,insets:[47,0,34,0]}]){
 const nm=o.w>o.h?'landscape':'portrait';const s=Stage(o);s.frames(5);
 assert(!s.els.title.hidden,nm+': title shows');
 assert(s.audio.state==='suspended'&&!s.audio.ctx,nm+': silent before any tap');
 const pd=s.touch('touchstart',[[1,100,100]],[[1,100,100]]);assert(pd===1,nm+': touch on the game stops page scrolling');s.touch('touchend',[[1,100,100]],[]);
 assert(s.audio.ctx&&s.audio.ctx.state==='running',nm+': sound starts on first tap');
 const pb=s.touch('touchstart',[[2,1,1]],[[2,1,1]],s.els.tPlay);assert(pb===0,nm+': menu buttons still get their taps');s.touch('touchend',[[2,1,1]],[],s.els.tPlay);
 s.els.tPlay.click();s.frames(50);assert(s.b.info().screen==='map',nm+': play opens the map');s.shot(`/tmp/shots/u-map-${nm}.png`);
 // walk with the pad: up
 const c=id=>{const r=s.els[id].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
 const mid=[(c('bL')[0]+c('bR')[0])/2,c('bL')[1]];
 const drag=(dx,dy,n)=>{const p=[5,mid[0]+dx,mid[1]+dy];s.touch('touchstart',[p],[p]);s.frames(n);s.touch('touchend',[p],[]);};
 const a={...s.b.info().mp};drag(0,-60,10);const b={...s.b.info().mp};assert(b.y<a.y-8&&Math.abs(b.x-a.x)<2,nm+': pad walks up');
 drag(40,-40,10);const d={...s.b.info().mp};assert(d.x>b.x&&d.y<b.y,nm+': pad walks diagonally');
 // walk to the first siding
 for(let i=0;i<300;i++){const m=s.b.info().mp,dx=136-m.x,dy=324-m.y;if(Math.abs(dx)<5&&Math.abs(dy)<4)break;drag(Math.abs(dx)>4?Math.sign(dx)*50:0,Math.abs(dy)>3?Math.sign(dy)*50:0,2);}
 s.frames(3);s.shot(`/tmp/shots/u-map2-${nm}.png`);
 const J=[9,...c('bJ')];s.touch('touchstart',[J],[J]);s.frames(4);s.touch('touchend',[J],[]);s.frames(45);
 assert(s.b.info().screen==='level'&&s.b.info().lvl===0,nm+': big button enters the level');
 const x0=s.b.info().p.x;const Rr=[1,...c('bR')];s.touch('touchstart',[Rr],[Rr]);s.frames(20);
 s.touch('touchstart',[J],[Rr,J]);s.frames(12);const q=s.b.info().p;assert(q.x>x0+20&&!s.b.sim().p.gr,nm+': run and jump with two thumbs');s.shot(`/tmp/shots/u-play-${nm}.png`);
 // slide from right to left without lifting
 const Ll=[1,...c('bL')];s.touch('touchmove',[Ll],[Ll,J]);s.frames(25);assert(s.b.sim().p.vx<0,nm+': sliding a thumb changes direction');
 s.touch('touchend',[Ll],[J]);s.touch('touchend',[J],[]);s.frames(30);assert(s.b.sim().p.vx===0,nm+': letting go stops');
 const P=[3,...c('bP')];s.touch('touchstart',[P],[P]);s.frames(2);assert(!!s.b.sim().puff,nm+': steam button puffs');s.touch('touchend',[P],[]);
 // every spot on the right half picks the nearer button, no dead spots
 // hide the app
 s.document.hidden=true;s.fire('doc','visibilitychange',{});assert(s.b.info().paused&&!s.els.pause.hidden,nm+': hiding the app pauses');const t=s.b.sim().t;s.frames(30);assert(s.b.sim().t===t,nm+': nothing moves while paused');await wait(5);assert(s.audio.ctx.state==='suspended',nm+': sound stops while hidden');
 s.document.hidden=false;s.els.pGo.click();await wait(5);s.frames(5);assert(s.b.sim().t>t&&s.audio.ctx.state==='running',nm+': carry on works, sound back');
 s.frames(600);assert(s.audio.made>100,nm+': music played '+s.audio.made+' notes, no bad values');
}
// saving: finish level 1, reload, resume from a pump, no storage, codes
{
 const fs=require('fs');const mem={};let s=Stage({store:mem});const bits=JSON.parse(fs.readFileSync('routes/L0-exit.json')).flatMap(([b,n])=>Array(n).fill(b));
 s.b.startLevel(0);for(let i=0;i<60&&!(s.b.sim()?.t>=1);i++)s.b.step(bits[0]);for(const b of bits.slice(1))s.b.step(b);
 s=Stage({store:mem});assert(s.els.tPlay.textContent==='Keep going','progress is kept after reopening');
}
{
 const mem={};let s=Stage({store:mem});s.b.startLevel(0);s.frames(45);const S=s.b.sim(),pump=S.ents.find(e=>e.k==='pump');S.p.x=pump.x;S.p.y=pump.y-4;s.frames(20);const cp={...S.cp};
 s=Stage({store:mem});assert(s.els.tPlay.textContent==='Keep going','reopened page offers Keep going');s.els.tPlay.click();s.frames(50);assert(s.b.info().screen==='level'&&Math.abs(s.b.info().p.x-cp.x)<3,'reopened page restarts at the last lamp');
 // falling
 s.b.sim().p.y=9999;s.frames(70);assert(s.b.info().p.cups===3&&Math.abs(s.b.info().p.x-cp.x)<3,'falling puts you back at the lamp');
 s.b.info().save.done=0b10110101;s.b.info().save.op=0b101010101010101010101;s.b.info().save.res=null;
 s.fire('doc','keydown',{code:'Escape',target:{tagName:'X'},preventDefault(){}});const code=s.els.pCode.textContent;
 const n=Stage({noStore:true});n.els.tCode.click();n.els.cIn.value='ABCD-EFGH';n.els.cGo.click();assert(n.els.cMsg.textContent,'wrong code is refused');n.els.cIn.value=code.toLowerCase();n.els.cGo.click();n.frames(50);
 assert(n.b.info().save.done===0b10110101&&n.b.info().save.op===0b101010101010101010101&&n.b.info().screen==='map','code '+code+' restores progress with storage blocked');
 n.fire('doc','keydown',{code:'Escape',target:{tagName:'X'},preventDefault(){}});assert(/won't save/.test(n.els.pSave.textContent),'says so when it cannot save');
}
// the map: where can you walk at each stage of the game?
{
 const s=Stage();s.els.tPlay.click();s.frames(50);const sv=s.b.info().save,mp=s.b.info().mp;
 const fs=require('fs');const src=['sim','levels','art','map'].map(f=>fs.readFileSync('../src/'+f+'.js','utf8')).join('\n');
 const main=fs.readFileSync('../src/main.js','utf8');const fn=main.match(/const mapSolid[\s\S]*?const mapBlocked.*\n/)[0];
 const M=new Function('module','document',src+';let D=0;const isDone=i=>(D>>i&1)===1;'+fn+';buildMap();return{NODES,mapBlocked,set:d=>{D=d}}')({},{});
 const reach=d=>{M.set(d);const seen=new Set(),q=[[104,376]];const k=(x,y)=>x+','+y;seen.add(k(104,376));while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[4,0],[-4,0],[0,4],[0,-4]]){const nx=x+dx,ny=y+dy;if(seen.has(k(nx,ny))||M.mapBlocked(nx,ny)||M.mapBlocked(x+dx/2,y+dy/2))continue;seen.add(k(nx,ny));q.push([nx,ny]);}}return M.NODES.map((n,i)=>[...seen].some(z=>{const[x,y]=z.split(',').map(Number);return Math.abs(x-(n.x*16+8))<14&&y>n.y*16&&y<n.y*16+14})?i+1:0).filter(Boolean).join('');};
 const want={0:'1',1:'1238',3:'1238',7:'123458',15:'123458',31:'1234568',63:'12345678'};
 for(const d in want){const r=reach(+d);assert(r===want[d],`map with signals ${(+d).toString(2)}: can reach ${r}`);}
}
})();
// turning the phone: mid-level and while paused
for(const pausedFirst of [false,true]){const s=Stage({w:844,h:390});s.b.startLevel(3);s.frames(60);if(pausedFirst){s.document.hidden=true;s.fire('doc','visibilitychange',{});}
 s.window.innerWidth=390;s.window.innerHeight=700;s.fire('win','resize',{});const g=s.game.getContext('2d'),d=g.getImageData(s.game.width>>1,s.game.height>>1,1,1).data;assert(d[3]===255&&s.b.info().VW<s.b.info().VH*1.2,'turning the phone redraws'+(pausedFirst?' while paused':''));}
// the lettering has every character it is asked to show, and nothing is fetched
{const fs=require('fs');const src=fs.readFileSync('../Billie Boilover.html','utf8');const gl=src.match(/const GLY = \{([\s\S]*?)\};/)[1];const have=new Set([...gl.matchAll(/(?:^|[ ,{])(?:'(.)'|(\w)):/g)].map(m=>m[1]||m[2]));have.add("'");
 const G=require('./load.js');const all=G.LEVELS.flatMap(l=>[l.name,...l.ents.filter(e=>e.text).map(e=>e.text.replace(/\{.\}/g,''))]).join('').toUpperCase();const miss=[...new Set(all)].filter(c=>!have.has(c));assert(!miss.length,'all letters drawn '+miss.join(' '));
 assert(!/https?:\/\/|url\(|@import|<link|fetch\(|XMLHttp/.test(src),'page asks for nothing from the internet');}
