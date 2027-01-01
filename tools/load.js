const fs=require('fs'),path=require('path'),vm=require('vm');
const src=['sim.js','levels.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8')).join('\n');
module.exports=new Function('module',src+'\nreturn {step,newGame,LEVELS,TS,isSolid,tileAt,hitsSolid,PHY,SIZES,AIR,SOLID,PLAT,PRICK,DIRT,CRUM,CONR,CONL,FALSEW,GATE};')({});
