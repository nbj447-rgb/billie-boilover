// Runs the finished page's own script against a stand-in for the browser, so whole play-throughs can be drawn to pictures.
const fs=require('fs');const {createCanvas}=require('/opt/node-tools/node_modules/@napi-rs/canvas');
module.exports=function(opt={}){
 const html=fs.readFileSync(__dirname+'/../Billie Boilover.html','utf8');
 const code=html.match(/<script>\n([\s\S]*)<\/script>/)[1];
 const W=opt.w||844,H=opt.h||390,dpr=opt.dpr||3,touch=opt.touch!==false;
 const errors=[];const lis={doc:{},win:{}};const add=(o)=>(k,f)=>{(o[k]=o[k]||[]).push(f);};
 const pos=opt.w&&opt.h>opt.w?{bL:[18,H-84-76,80,76],bR:[106,H-84-76,80,76],bU:[73,H-166-50,58,50],bD:[73,H-26-50,58,50],bJ:[W-16-92,H-92-92,92,92],bP:[W-96-76,H-22-76,76,76]}
  :{bL:[26,H-18-70,76,70],bR:[112,H-18-70,76,70],bU:[78,H-144,58,50],bD:[78,H-58,58,50],bJ:[W-20-92,H-24-92,92,92],bP:[W-126-76,H-14-76,76,76]};
 function El(id,tag='div'){const ev={};const cls=new Set();return{id,tagName:tag.toUpperCase(),style:{},dataset:{},hidden:new RegExp(`id="${id}"[^>]*hidden`).test(html),textContent:'',value:'',cls,ev,addEventListener:add(ev),click(){(ev.click||[]).forEach(f=>f({target:this}))},blur(){},append(...a){this.kids=(this.kids||[]).concat(a)},replaceChildren(...a){this.kids=a},classList:{toggle:(c,on)=>on?cls.add(c):cls.delete(c),contains:c=>cls.has(c)},closest(sel){return sel.split(',').some(s=>s===tag||(s==='.card'&&/class="card"/.test(html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`))?.[0]||'')))?this:null},getBoundingClientRect(){const p=pos[id]||[0,0,0,0];return{left:p[0],top:p[1],width:p[2],height:p[3]}}};}
 const els={};for(const m of html.matchAll(/<(\w+)[^>]*\bid="(\w+)"/g))els[m[2]]=El(m[2],m[1]);
 const game=createCanvas(400,200);game.style={};els.game=Object.assign(game,{addEventListener(){}});
 const snd=[El('s1','button'),El('s2','button')];
 const document={hidden:false,body:{classList:El('x').classList,dataset:{}},getElementById:i=>els[i],createElement:t=>t==='canvas'?createCanvas(1,1):El('n',t),addEventListener:add(lis.doc),querySelectorAll:s=>s==='.snd'?snd:Object.values(els).filter(e=>e.id==='title'||['pause','win','code'].includes(e.id))};
 const mem=opt.store||{};const localStorage=opt.noStore?{getItem(){throw Error('denied')},setItem(){throw Error('denied')},removeItem(){throw Error('denied')}}:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
 let raf=null;const navigator={maxTouchPoints:touch?5:0};
 // enough of Web Audio to run the sound code for real and catch bad values
 const A={made:0,state:'suspended'};const num=(v)=>{if(!Number.isFinite(v))throw Error('bad audio value '+v);};
 const par=()=>({value:1,setValueAtTime(v,t){num(v);num(t)},linearRampToValueAtTime(v,t){num(v);num(t)},exponentialRampToValueAtTime(v,t){num(v);num(t);if(v<=0)throw Error('exp to 0')}});
 const node=()=>{A.made++;return{connect(){},start(t){num(t)},stop(t){num(t)},frequency:par(),gain:par(),Q:par()}};
 class AudioContext{constructor(){this.sampleRate=8000;this.state='suspended';this.destination={};A.ctx=this}get currentTime(){return A.t||0}createDynamicsCompressor(){return node()}createGain(){return node()}createOscillator(){return node()}createBiquadFilter(){return node()}createBufferSource(){return node()}createBuffer(c,n){return{getChannelData:()=>new Float32Array(n)}}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}}
 const window={innerWidth:W,innerHeight:H,devicePixelRatio:dpr,addEventListener:add(lis.win),AudioContext,matchMedia:()=>({matches:false})};if(touch)window.ontouchstart=null;
 const fn=new Function('window','document','localStorage','navigator','getComputedStyle','requestAnimationFrame','matchMedia','setTimeout',code);
 const ins=opt.insets||[0,0,0,0];
 fn(window,document,localStorage,navigator,()=>({paddingTop:ins[0]+'px',paddingRight:ins[1]+'px',paddingBottom:ins[2]+'px',paddingLeft:ins[3]+'px'}),f=>{raf=f},window.matchMedia,setTimeout);
 let now=1000;
 const api={els,document,window,mem,audio:A,b:window.__billie,errors,game,lis,
  frames(n=1){for(let i=0;i<n;i++){now+=16.7;A.t=(A.t||0)+.0167;const f=raf;raf=null;f(now);}},
  fire(o,k,e){(lis[o][k]||[]).forEach(f=>f(e));},
  touch(type,pts,live,target){const mkp=p=>({identifier:p[0],clientX:p[1],clientY:p[2]});let pd=0;this.fire('doc',type,{type,changedTouches:pts.map(mkp),touches:live.map(mkp),target:target||els.game,cancelable:true,preventDefault(){pd++}});return pd;},
  shot(f,k=2){this.b.draw();const c=createCanvas(game.width*k,game.height*k),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(game,0,0,game.width*k,game.height*k);fs.writeFileSync(f,c.toBuffer('image/png'));}};
 if(els.game.closest===undefined)els.game.closest=()=>null;
 return api;};
