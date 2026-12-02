import{chromium}from'@playwright/test';
import{mkdir,writeFile}from'node:fs/promises';
const out='deployment/audit/arenas-xampp/intervention-preview';await mkdir(out,{recursive:true});const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage({viewport:{width:1440,height:1000}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{await p.goto('http://127.0.0.1:5173/art/arenas.html',{waitUntil:'domcontentloaded'});await p.waitForSelector('canvas[data-ready="true"]',{timeout:180000});
for(const[arena,id,area,tick]of[['budokai','giran-gum',null,280],['budokai','tien-kikoho',null,280],['cairo','cream-void','mansion',180],['cairo','cream-void','mansion',350],['cairo','petshop-ice','mansion',260],['cairo','emerald-splash','street',250],['cairo',null,'viaduct',0]]){await p.evaluate(({arena,id,area,tick})=>{const l=window.arenaLab;l.pause();l.reset(arena,'goku','samurai');if(area)l.cairoArea(area);if(id)l.assist(id);l.advance(tick);},{arena,id,area,tick});await p.locator('canvas').first().screenshot({path:`${out}/${area??arena}-${id??'normal'}-${tick}.png`});}
await writeFile(`${out}/errors.json`,JSON.stringify(errors,null,2));console.log(JSON.stringify({errors}));}finally{await b.close();}

