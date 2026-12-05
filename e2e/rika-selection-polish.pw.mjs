import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const out=process.env.MSFD_RIKA_POLISH_EVIDENCE??'docs/characters/yuta/evidence/rika-menu-polish';
mkdirSync(out,{recursive:true});
async function shot(page,name){const data=await page.locator('canvas').first().evaluate(c=>c.toDataURL());writeFileSync(`${out}/${name}.png`,Buffer.from(data.split(',')[1],'base64'));}
test('selection fits Asta and Xebec without clipping at desktop, compact and mobile sizes',async({page})=>{
  test.setTimeout(120000);const results=[];
  for(const width of [1440,940,600,390]){
    await page.setViewportSize({width,height:1000});await page.goto('./',{waitUntil:'domcontentloaded'});await page.locator('#training').click();
    await page.locator('.character-card[data-character="asta"]').scrollIntoViewIfNeeded();
    const metrics=await page.evaluate(async()=>{
      const result=[];
      for(const id of ['asta','xebec']){
        const card=document.querySelector(`.character-card[data-character="${id}"]`),win=card.querySelector('.sprite-window'),im=win.querySelector('img');await im.decode();
        const canvas=document.createElement('canvas');canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);const data=c.getImageData(0,0,canvas.width,canvas.height).data;let x0=canvas.width,y0=canvas.height,x1=0,y1=0;
        for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
        const b=im.getBoundingClientRect(),w=win.getBoundingClientRect(),scale=Math.min(b.width/im.naturalWidth,b.height/im.naturalHeight),ox=b.left+(b.width-im.naturalWidth*scale)/2,oy=b.top+(b.height-im.naturalHeight*scale)/2;
        result.push({id,window:{width:w.width,height:w.height},ink:{left:ox+x0*scale-w.left,top:oy+y0*scale-w.top,right:ox+x1*scale-w.left,bottom:oy+y1*scale-w.top,height:(y1-y0)*scale}});
      }return result;
    });
    for(const m of metrics){expect(m.ink.left,m.id+width).toBeGreaterThanOrEqual(0);expect(m.ink.top,m.id+width).toBeGreaterThanOrEqual(2);expect(m.ink.right,m.id+width).toBeLessThanOrEqual(m.window.width);expect(m.ink.bottom,m.id+width).toBeLessThanOrEqual(m.window.height-2);expect(m.ink.height/m.window.height).toBeGreaterThan(.75);}
    expect(metrics[0].ink.height/metrics[1].ink.height).toBeGreaterThan(.85);expect(metrics[0].ink.height/metrics[1].ink.height).toBeLessThan(1.15);
    for(const id of ['asta','xebec']){await page.locator('.character-card[data-character="'+id+'"]').scrollIntoViewIfNeeded();await page.locator('.character-card[data-character="'+id+'"]').screenshot({path:out+'/selection-'+id+'-'+width+'.png'});}
    await page.locator('.character-grid').screenshot({path:`${out}/selection-${width}.png`});results.push({width,metrics});
    await page.getByRole('radio',{name:'Selecionar Asta',exact:true}).check();await expect(page.getByRole('radio',{name:'Selecionar Asta',exact:true})).toBeChecked();await page.getByRole('radio',{name:'Selecionar Rocks D. Xebec',exact:true}).check();await expect(page.getByRole('radio',{name:'Selecionar Rocks D. Xebec',exact:true})).toBeChecked();
  }
  writeFileSync(`${out}/selection.json`,JSON.stringify(results,null,2));
});
test('giant Rika atlas and complete normal/manifested Super render with safe mirrored registration',async({page})=>{
  test.setTimeout(180000);const errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/sprites/yuta/'))missing.push(r.url());});
  await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});await page.evaluate(()=>window.arenaLab.pause());
  const results=[];
  for(const full of [false,true])for(const side of [1,-1]){
    await page.evaluate(({full,side})=>{const l=window.arenaLab;l.reset('dojo','yuta','samurai');l.match.arena.mode='classico';const[a,b]=l.match.fighters;a.x=640-side*55;b.x=640+side*55;a.facing=side;b.facing=-side;a.meter=100;a.yuta.relay.resource=100;if(full){a.attack('yutaManifest');l.advance(60);}window.healthBeforeRika=b.health;a.attack('yutaDomain');for(let t=0;t<100&&!l.match.yutaScene;t++)l.advance();if(!l.match.yutaScene)throw Error('Unconfirmed domain');window.remainingRika=a.yuta.manifest.remaining;},{full,side});
    for(const at of [84,164,268,354,414,505,530]){
      await page.evaluate(at=>{const l=window.arenaLab;for(let t=0;t<800&&l.match.yutaScene?.tick<at;t++)l.advance();if(l.match.yutaScene?.tick!==at)throw Error('Missing domain beat');},at);
      if(full&&side===1&&[164,354,414,505].includes(at))await shot(page,`giant-rika-${at}`);
      if(full&&side===-1&&at===354)await shot(page,'giant-rika-mirrored');
    }
    results.push(await page.evaluate(()=>{const l=window.arenaLab;for(let t=0;t<250&&l.match.yutaScene;t++)l.advance();return{damage:window.healthBeforeRika-l.match.fighters[1].health,remaining:l.match.fighters[0].yuta.manifest.remaining,before:window.remainingRika,states:l.match.fighters.map(f=>f.state),ended:!l.match.yutaScene};}));
  }
  for(const r of results){expect(r.damage).toBe(386);expect(r.remaining).toBe(r.before);expect(r.ended).toBe(true);expect(r.states).not.toContain('grabbed');}
  if(process.env.MSFD_RIKA_POLISH_VIDEO==='1'){
    await page.evaluate(()=>{const l=window.arenaLab;l.reset('dojo','yuta','samurai');l.match.arena.mode='classico';const[a,b]=l.match.fighters;a.x=550;b.x=660;a.meter=100;a.yuta.relay.resource=100;a.attack('yutaManifest');l.advance(60);const chunks=[],rec=new MediaRecorder(document.querySelector('canvas').captureStream(30),{mimeType:'video/webm;codecs=vp8'});window.rikaFilm={chunks,rec};rec.ondataavailable=e=>chunks.push(e.data);rec.start();a.attack('yutaDomain');});
    await page.evaluate(async()=>{for(let t=0;t<780;t++){window.arenaLab.advance();await new Promise(requestAnimationFrame);}});
    const video=await page.evaluate(async()=>{const{rec,chunks}=window.rikaFilm;await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);});writeFileSync(`${out}/giant-rika-domain.webm`,Buffer.from(video,'base64'));
  }
  expect(errors).toEqual([]);expect(missing).toEqual([]);writeFileSync(`${out}/domain.json`,JSON.stringify({results,errors,missing},null,2));
});
