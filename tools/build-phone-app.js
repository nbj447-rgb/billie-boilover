// Builds phone-app/: the same game plus an icon and a service worker, so it can live on the Home Screen and run with no signal.
const fs=require('fs'),path=require('path'),crypto=require('crypto');const R=path.join(__dirname,'..'),O=R+'/phone-app/';fs.mkdirSync(O,{recursive:true});
const {createCanvas}=require('/opt/node-tools/node_modules/@napi-rs/canvas');
const rd=f=>fs.readFileSync(R+'/src/'+f+'.js','utf8').replace(/^if \(typeof module.*$/m,'');
const art=new Function('document','module',['sim','levels','art'].map(rd).join('\n')+';return{paintSky,THEMES,drawHero}')({createElement:()=>createCanvas(1,1)},{});
const S=36,c=createCanvas(S,S),g=c.getContext('2d');g.imageSmoothingEnabled=false;
g.drawImage(art.paintSky(art.THEMES.dust,S,S),0,0);
g.fillStyle='#ffe7a0';g.beginPath();g.arc(18,19,13,0,7);g.fill();g.fillStyle='#c8542f';g.fillRect(0,30,S,6);g.fillStyle='#ffcf6b';g.fillRect(0,30,S,1);
art.drawHero(g,18,31,{dir:1,t:0,lag:0,sq:0,happy:1});
for(const n of [180,192,512]){const k=createCanvas(n,n),q=k.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(c,0,0,n,n);fs.writeFileSync(O+`icon-${n}.png`,k.toBuffer('image/png'));}
fs.writeFileSync(O+'manifest.webmanifest',JSON.stringify({name:'Billie Boilover',short_name:'Billie',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#1a1730',theme_color:'#1a1730',icons:[192,512].map(n=>({src:`icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))},null,1));
const head=`<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-192.png">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#1a1730">\n<style>#off{position:fixed;z-index:9;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:88vw;padding:10px 16px;border:3px solid #1a1730;border-radius:14px;background:#f7f2e2;color:#1a1730;text-align:center;pointer-events:none}</style>\n`;
const foot=`<div id="off" role="status" hidden></div>
<script>
{
const box=document.getElementById('off'),home=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const say=(t,ms)=>{box.textContent=t;box.hidden=false;if(ms)setTimeout(()=>{box.hidden=true},ms);};
(async()=>{
 if(!('serviceWorker' in navigator)){say("This browser can't save the game. Open this page in Safari.",9000);return;}
 const had=!!navigator.serviceWorker.controller;
 try{
  await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
  if(!await caches.match('./'))throw Error('not saved');
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if(home){if(!had||navigator.onLine)say('All set. You can play with no signal.',5000);}
  else say('Game saved. Next, add it to your Home Screen, then open it from there once.',12000);
 }catch(e){if(!had)say("The game hasn't saved yet. Check your signal and open it again.",9000);}
})();
}
</script>
</body>`;
let h=fs.readFileSync(R+'/Billie Boilover.html','utf8').replace(/<meta name="claude:search"[^>]*>\n/,'').replace('</head>',()=>head+'</head>').replace('</body>',()=>foot);
fs.writeFileSync(O+'index.html',h);
const files=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const ver=crypto.createHash('sha256').update(h+foot).update(fs.readFileSync(O+'icon-180.png')).digest('hex').slice(0,10);
fs.writeFileSync(O+'sw.js',`// Keeps the whole game on the phone. The saved copy is always used first.
const NAME='billie-${ver}',FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('billie-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
`);
fs.writeFileSync(O+'.nojekyll','');console.log('built',ver,h.length);
