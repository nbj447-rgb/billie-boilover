// Plays the found routes, and a fight with the boss, through the finished page itself.
const Stage=require('./stage.js'),fs=require('fs');
const shots=process.argv.includes('--shots');const only=process.argv[2]&&/^\d/.test(process.argv[2])?process.argv[2].split(','):null;
function start(l,o){const s=Stage(o);s.fire('doc','keydown',{code:'KeyQ',target:{tagName:'X'},preventDefault(){}});s.b.startLevel(l);return s;}
function first(s,b){for(let i=0;i<60;i++){s.b.step(b,1);if(s.b.sim()&&s.b.sim().t>=1)return;}throw Error('no start');}
let bad=0;const sheet=[];
for(const f of fs.readdirSync('routes').filter(f=>f.endsWith('.json')).sort()){
 const m=/L(\d)-(\w+)/.exec(f),l=+m[1];if(only&&!only.includes(m[1]))continue;const R=JSON.parse(fs.readFileSync('routes/'+f));const bits=R.flatMap(([b,n])=>Array(n).fill(b));
 const s=start(l,m[2]==='o1'?{w:390,h:844}:{});let hurt=0,got=0;first(s,bits[0]);
 const look=()=>{for(const e of s.b.sim()?.ev||[]){if(['hurt','dead','fell'].includes(e.k))hurt++;if(e.k==='opal')got++;if(e.k==='win')got+=10;}};
 for(let i=1;i<bits.length;i++){s.b.step(bits[i],1);look();if(i%15===0)s.b.draw();if(shots&&m[2]==='exit'&&i%Math.floor(bits.length/7)===5){const n=`/tmp/shots/r${l}-${String(i).padStart(4,0)}.png`;s.shot(n);sheet.push(n);}}
 if(m[2]==='exit')for(let i=0;i<110;i++)s.b.step(0,1);
 const i=s.b.info();const ok=!hurt&&(m[2]==='exit'?got>=10&&(i.save.done>>l&1)&&!s.els.win.hidden:got===1);if(!ok)bad++;
 if(shots&&m[2]==='exit')s.shot(`/tmp/shots/r${l}-9999.png`);
 console.log(ok?'ok ':'BAD',f,(bits.length/60).toFixed(1)+'s',ok?'':JSON.stringify({hurt,got,mode:i.mode,p:i.p}));
}
if(!only||only.includes('6')){ // boss, played by simple rules a person could follow
 for(const react of[0,12]){const s=start(6,{});first(s,0);let hurts=0,n=0,hist=[];const sh=[];
 while(n<60*240){const S=s.b.sim();if(!S)break;const e=S.ents.find(e=>e.k==='boss'),p=S.p;let b=0;
  const bot=S.ents.filter(q=>q.k==='bottle'&&Math.abs(q.x+3-p.x-5)<20&&q.y<p.y+10);
  if(e.st==='strut'){const d=e.x+12-(p.x+5);if(Math.abs(d)>34)b|=d>0?2:1;else{if((d>0)!==(p.dir>0))b|=d>0?2:1;else if(n%4<2)b|=8;}}
  else if(bot.length){const q=bot[0];b|=(q.x+3<p.x+5)?(p.x>440?1:2):(p.x<30?2:1);}
  else if(e.st==='dive'){const d=e.gx+12-(p.x+5);if(Math.abs(d)<34)b|=d>0?1:2;}
  else {const c=240-p.x;if(Math.abs(c)>60)b|=c>0?2:1;}
  hist.push(b);const a=hist[Math.max(0,hist.length-1-react)];s.b.step(a,1);n++;if(n%7===0)s.b.draw();
  for(const q of S.ev)if(q.k==='hurt')hurts++;
  if(shots&&!react&&['strut','fly','gone'].includes(e.st)&&e.tm===30&&sh.length<8){const nm=`/tmp/shots/r6-${String(sh.length).padStart(4,0)}.png`;s.shot(nm);sh.push(nm);}
  if(S.mode==='win'&&S.mt>=100)break;}
 const i=s.b.info();const ok=!!(i.save.done>>6&1);if(!ok)bad++;console.log(ok?'ok ':'BAD','boss, reaction delay',react,'frames:',(n/60).toFixed(0)+'s, hits taken',hurts);}
}
console.log(bad?bad+' PROBLEMS':'all good');process.exit(bad?1:0);
