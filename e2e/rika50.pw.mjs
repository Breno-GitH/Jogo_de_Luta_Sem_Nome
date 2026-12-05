import {test,expect} from '@playwright/test';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_RIKA50_EVIDENCE??'docs/characters/yuta/evidence/rika50-final';
mkdirSync(out,{recursive:true});
const registry=JSON.parse(readFileSync('docs/characters/yuta/evidence/rika50-art/registration.json','utf8'));
if(registry.length!==23||registry.some(r=>!r.file||r.metrics.some(m=>m.i===undefined||m.hash===undefined)))throw Error('Rika audit requires its own 23-atlas registration report');
const hashes=registry.flatMap(r=>r.metrics.map(m=>[m.width+'x'+m.height+':'+m.hash,{file:r.file,frame:m.i}]));
async function shot(page,name){const png=await page.locator('canvas').first().evaluate(c=>c.toDataURL());writeFileSync(out+'/'+name+'.png',Buffer.from(png.split(',')[1],'base64'));}
test('Rika 5.0: only new atlases, exactly one body, contact frames and permanent manifested presence',async({page})=>{
 test.setTimeout(180000);const errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/sprites/yuta/'))missing.push(r.url());});
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});await page.evaluate(()=>window.arenaLab.pause());
 const loaded=await page.evaluate(()=>[...window.arenaLab.renderer.sprites.keys()].filter(n=>n.startsWith('yuta/rika-')));
 expect(loaded).toHaveLength(23);expect(loaded.every(n=>/rika-(normal|manifest|colossal)-.+-v5/.test(n))).toBe(true);
 await page.evaluate(hashes=>{
  const known=new Map(hashes),cache=new WeakMap(),original=CanvasRenderingContext2D.prototype.drawImage;
  window.rikaDraws=[];
  CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
   if(this===window.arenaLab.renderer.ctx&&im instanceof HTMLCanvasElement){
    let found=cache.get(im);
    if(found===undefined){const p=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let hash=2166136261;for(let i=0;i<p.length;i++)hash=Math.imul(hash^p[i],16777619);found=known.get(im.width+'x'+im.height+':'+(hash>>>0))??null;cache.set(im,found);}
    if(found)window.rikaDraws.push({...found,args});
   }
   return original.call(this,im,...args);
  };
  window.base50=(full=false,side=1,gap=115)=>{
   const l=window.arenaLab;l.reset('dojo','yuta','samurai');l.match.arena.mode='classico';
   const[a,b]=l.match.fighters;a.x=640-side*gap/2;b.x=640+side*gap/2;a.facing=side;b.facing=-side;a.meter=100;a.yuta.relay.resource=100;
   if(full){a.attack('yutaManifest');l.advance(60);}
  };
  window.step50=input=>{window.rikaDraws=[];window.arenaLab.advance(1,input);return window.rikaDraws;};
 },hashes);
 const reports=[];
 for(const full of [false,true])for(const side of [1,-1]){
  const result=await page.evaluate(({full,side})=>{
   window.base50(full,side,200);const l=window.arenaLab,a=l.match.fighters[0];a.attack('yutaPureLoveBeam');
   const samples=[];
   for(let t=0;t<125;t++){const draws=window.step50();if(draws.length>1)throw Error('Duplicate Rika beam');if(a.yuta.beam.active&&draws.length!==1)throw Error('Missing beam body');if(t===40){window.beamProof50=l.match.fighters[0].yuta.beam.active;samples.push({t,draws});}}
   return{full,side,samples,remaining:a.yuta.manifest.remaining,phase:a.yuta.rika.phase};
  },{full,side});reports.push(result);
  await page.evaluate(({full,side})=>{window.base50(full,side,200);window.arenaLab.match.fighters[0].attack('yutaPureLoveBeam');for(let i=0;i<(full?38:45);i++)window.step50();},{full,side});
  await shot(page,'beam-'+(full?'manifest':'normal')+'-'+side);
 }
 for(const full of [false,true]){
  const result=await page.evaluate(full=>{
   window.base50(full);const l=window.arenaLab,[a,b]=l.match.fighters;a.attack('yutaRikaGrab');let held=false,maxBodies=0,holdDraw;
   for(let t=0;t<150;t++){const draws=window.step50();maxBodies=Math.max(maxBodies,draws.length);if(draws.length>1)throw Error('Duplicate grab body');if(a.yuta.rika.holding){held=true;holdDraw=draws[0];}}
   return{full,held,maxBodies,holdDraw,states:l.match.fighters.map(f=>f.state)};
  },full);expect(result.held).toBe(true);expect(result.states).not.toContain('grabbed');expect(result.states).not.toContain('grabbing');reports.push(result);
  await page.evaluate(full=>{window.base50(full);const l=window.arenaLab,a=l.match.fighters[0];a.attack('yutaRikaGrab');for(let t=0;t<100&&(!a.yuta.rika.holding||a.yuta.rika.tick<6);t++)window.step50();if(!a.yuta.rika.holding)throw Error('Missing confirmed capture');},full);
  await shot(page,'capture-'+(full?'manifest':'normal'));
 }
 const paired=await page.evaluate(()=>{
  window.base50(true);const l=window.arenaLab,a=l.match.fighters[0];let frames=0,duo=0;const sheets=new Set();
  for(const button of ['light','medium','heavy'])for(let t=0;t<65;t++){const calls=window.step50(t===0?{pressed:[button]}:undefined);if(calls.length!==1)throw Error('Permanent Rika disappeared or duplicated');frames++;if(a.yuta.manifest.duo)duo++;calls.forEach(c=>sheets.add(c.file));}
  return{frames,duo,sheets:[...sheets]};
 });expect(paired.duo).toBeGreaterThan(10);reports.push(paired);await shot(page,'manifest-paired');
 const domain=await page.evaluate(()=>{
  window.base50(true,1,110);const l=window.arenaLab,a=l.match.fighters[0];a.meter=100;a.attack('yutaDomain');for(let t=0;t<100&&!l.match.yutaScene;t++)window.step50();
  const sheets=new Set();let maxBodies=0;
  for(let t=0;t<850&&l.match.yutaScene;t++){const calls=window.step50();maxBodies=Math.max(maxBodies,calls.length);if(calls.length!==1&&l.match.yutaScene)throw Error('Super body count '+calls.length);calls.forEach(c=>sheets.add(c.file));}
  return{maxBodies,sheets:[...sheets],ended:!l.match.yutaScene};
 });expect(domain.sheets.filter(s=>s.includes('colossal'))).toHaveLength(8);expect(domain.ended).toBe(true);reports.push(domain);
 expect(errors).toEqual([]);expect(missing).toEqual([]);writeFileSync(out+'/renderer.json',JSON.stringify({loaded,reports,errors,missing},null,2));
});
test('other fighters and every arena still load and render after the Rika replacement',async({page})=>{
 test.setTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:90000});await page.evaluate(()=>window.arenaLab.pause());
 const result=await page.evaluate(()=>{
  const l=window.arenaLab,arenas=[...document.querySelectorAll('#arena option')].map(o=>o.value),pairs=[['asta','xebec'],['goku','dio'],['kaneki','sasuke'],['ben','samurai']],reports=[];
  for(const arena of arenas){const pair=pairs[reports.length%pairs.length];l.reset(arena,...pair);l.match.arena.mode='classico';l.advance(12);const c=document.querySelector('canvas'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let opaque=0;for(let i=3;i<p.length;i+=4)if(p[i]===255)opaque++;reports.push({arena,pair,opaque,pixels:p.length/4,finite:l.match.fighters.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.y))});}return reports;
 });
 for(const r of result){expect(r.finite).toBe(true);expect(r.opaque/r.pixels).toBeGreaterThan(.99);}
 expect(errors).toEqual([]);writeFileSync(out+'/other-fighters-arenas.json',JSON.stringify({result,errors},null,2));
});
