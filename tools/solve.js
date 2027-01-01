// Finds button presses that finish a level (or reach an opal) without being hurt once.
const G=require('./load.js');const {TS}=G;
const lvl=+process.argv[2],goalArg=process.argv[3]||'exit',HOLD=+(process.argv[4]||8),LIMIT=+(process.argv[5]||55)*1000;
const L=G.LEVELS[lvl];
const strip=o=>{const s=G.newGame(L);s.ents=s.ents.filter(e=>!['leaf','sign','cup'].includes(e.k)&&(e.k!=='opal'||('o'+e.n)===goalArg));return s;};
function clone(S){const c=Object.assign({},S);c.tiles=S.tilesDirty===undefined?Uint8Array.from(S.tiles):S.tiles;c.ev=[];c.cp=S.cp;c.crum=S.crum.map(x=>({i:x.i,t:x.t}));c.p=Object.assign({},S.p);c.ents=S.ents.map(e=>Object.assign({},e));c.prev={j:S.prev.j,p:S.prev.p};c.puff=S.puff&&Object.assign({},S.puff);return c;}
function field(S,gx,gy){const d=new Float64Array(L.W*L.H).fill(1e9),q=[[gx,gy]];d[gy*L.W+gx]=0;
 // simple Dijkstra with buckets
 const B=[[gy*L.W+gx]];for(let c=0;c<B.length;c++){const b=B[c]||[];for(const i of b){if(d[i]<c)continue;const x=i%L.W,y=(i/L.W)|0;for(const[dx,dy,k]of[[1,0,1],[-1,0,1],[0,-1,1],[0,1,2]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=L.W||ny>=L.H)continue;const t=S.tiles[ny*L.W+nx];if(t===1||t===9||t===6||t===7)continue;const w=(t===4?6:t===3?4:k),n=c+w,j=ny*L.W+nx;if(n<d[j]){d[j]=n;(B[n]=B[n]||[]).push(j);}}}}
 return d;}
const ACTS=[];for(const m of[1,0,-1])for(const j of[1,0])for(const p of[0,1])ACTS.push({r:m>0,l:m<0,j:!!j,p:!!p});
function search(S0,goal,limit){
 const gx=goal.tx,gy=Math.round(goal.ty);const D=field(S0,gx,gy);
 const heap=[];const push=(n)=>{let i=heap.length;heap.push(n);while(i){const q=(i-1)>>1;if(heap[q].f<=heap[i].f)break;[heap[q],heap[i]]=[heap[i],heap[q]];i=q;}};
 const pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let a=2*i+1,b=a+1,m=i;if(a<heap.length&&heap[a].f<heap[m].f)m=a;if(b<heap.length&&heap[b].f<heap[m].f)m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return r;};
 const h=S=>{const p=S.p;const x=Math.max(0,Math.min(L.W-1,((p.x+5)/TS)|0)),y=Math.max(0,Math.min(L.H-1,((p.y+10)/TS)|0));let v=D[y*L.W+x];if(v>1e8)v=400;return v;};
 const seen=new Map();const bal=S=>{let s='';for(const e of S.ents){if(e.bal&&Math.abs(e.x-S.p.x)<160)s+=((e.x/12)|0)+','+((e.y/12)|0)+(e.bal>120?'b':'s');}return s;};
 const per=S=>{for(const e of S.ents)if((e.k==='mover'||(e.k==='vent'&&e.off))&&Math.abs(e.x-S.p.x)<200)return ((S.t/24)|0)%14;for(const e of S.ents)if(['spin','liz','bear','moth'].includes(e.k)&&Math.abs(e.x-S.p.x)<90)return ((S.t/30)|0)%8;return 0;};
 const key=S=>{const p=S.p;return ((p.x/5)|0)+'|'+((p.y/5)|0)+'|'+Math.round(p.vx*1.3)+'|'+Math.round(p.vy*.8)+'|'+((p.steam/20)|0)+(p.gr?'g':'')+(S.prev.j?'j':'')+(p.air?'a':'')+(p.cool?'c':'')+'|'+bal(S)+'|'+per(S)+'|'+S.dirtN;};
 S0.dirtN=S0.dirtN||0;
 push({S:S0,f:h(S0),g:0,par:null,a:null});let n=0,best=1e9,bestS=S0;const t0=Date.now();
 while(heap.length){const N=pop();n++;if((n&255)===0&&Date.now()-t0>limit)break;
  for(const a of ACTS){
   if(a.j&&!N.S.prev.j&&0)continue;
   const S=clone(N.S);let ok=true,done=false,fr=0;
   for(let i=0;i<HOLD;i++){G.step(S,a);fr++;if(goal.at&&S.p.gr&&Math.abs(S.p.x+5-goal.at[0]*16-8)<26&&Math.abs(S.p.y+15-goal.at[1]*16-16)<4)done=true;for(const e of S.ev){if(e.k==='hurt'||e.k==='dead'||e.k==='fell')ok=false;if(e.k==='dirt'||e.k==='crumble')S.dirtN++;if(goal.test(S,e))done=true;}if(!ok||done)break;}
   if(!ok)continue;
   const node={S,g:N.g+fr,par:N,a,fr};
   if(done)return{node,n};
   const k=key(S);const o=seen.get(k);if(o!==undefined&&o<=node.g)continue;seen.set(k,node.g);
   const hh=h(S);if(hh<best){best=hh;bestS=S;}
   node.f=hh*7+node.g*.35+(S.dirtN?-2*S.dirtN:0);push(node);
  }
 }
 return{fail:true,n,best,at:[(bestS.p.x/TS).toFixed(1),(bestS.p.y/TS).toFixed(1)]};
}
const WAY={'1o2':[[33,17],[78,12],[117,13]],'2exit':[[95,20],[90,17]],'3o2':[[66,12],[103,13]],'7o1':[[23,8],[48,12]]};
function run(){
 let S=strip();const inputs=[];const ents=L.ents;const stages=[];
 const target=goalArg==='exit'?ents.find(e=>e.k==='exit'):ents.find(e=>e.k==='opal'&&'o'+e.n===goalArg);
 const valves=ents.filter(e=>e.k==='valve').sort((a,b)=>a.id-b.id);
 const fin={tx:target.tx,ty:target.ty,test:(S,e)=>goalArg==='exit'?e.k==='win':e.k==='opal'};
 const reach=()=>field(S,fin.tx,Math.round(fin.ty))[(((S.p.y+8)/TS)|0)*L.W+((S.p.x/TS)|0)]<1e8;
 const t0=Date.now();let exp=0;
 const go=(g,nm)=>{const r=search(S,g,LIMIT);exp+=r.n;if(r.fail){console.log(`L${lvl+1} ${goalArg} FAIL at ${nm}: expanded ${r.n}, closest ${r.at} (h=${r.best})`);process.exit(1);}const seq=[];for(let n=r.node;n.par;n=n.par)seq.unshift([n.a,n.fr]);for(const[a,f]of seq)inputs.push([(a.l?1:0)|(a.r?2:0)|(a.j?4:0)|(a.p?8:0),f]);S=clone(r.node.S);S.dirtN=0;S.ev=[];};
 while(!reach()){const v=valves.shift();if(!v){console.log(`L${lvl+1} ${goalArg} FAIL: sealed off`);process.exit(1);}go({tx:v.tx,ty:v.ty,test:(S,e)=>e.k==='valve'},'valve '+v.id);}
 for(const w of (WAY[lvl+goalArg]||[]))go({tx:w[0],ty:w[1],test:(S,e)=>false,at:w},'way '+w);
 go(fin,goalArg);
 const fr=inputs.reduce((a,b)=>a+b[1],0);
 console.log(`L${lvl+1} ${goalArg} ok: ${(fr/60).toFixed(1)}s of play, hold=${HOLD}, ${exp} nodes, ${((Date.now()-t0)/1000).toFixed(1)}s search`);
 require('fs').mkdirSync(__dirname+'/routes',{recursive:true});
 require('fs').writeFileSync(`${__dirname}/routes/L${lvl}-${goalArg}.json`,JSON.stringify(inputs));
}
run();
