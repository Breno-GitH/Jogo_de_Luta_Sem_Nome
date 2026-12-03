import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
const out='docs/characters/yuta/evidence/yuta40-art'; mkdirSync(out,{recursive:true});
const code=await build({stdin:{contents:'export {prepareYutaSheet} from "./src/render/yuta-art"; export {rikaCombatCel} from "./src/render/rika-art";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',globalName:'Art',platform:'browser'});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
const results=[];
try {
  const page=await browser.newPage();
  await page.route('http://msfd-art.local/**',r=>{
    const name=new URL(r.request().url()).pathname.slice(1);
    return name.endsWith('.png')?r.fulfill({path:resolve('public/sprites/yuta',name)}):r.fulfill({contentType:'text/html',body:'<!doctype html><title>Yuta 4.0 runtime sprites</title>'});
  });
  await page.goto('http://msfd-art.local/'); await page.addScriptTag({content:code.outputFiles[0].text});
  for(const name of ['beam-body-v10','extreme-body-v10','rika-beam-v10','rika-extreme-v10']) {
    const result=await page.evaluate(async name=>{
      const im=new Image();im.src=`/${name}.png`;await im.decode();
      const raw=document.createElement('canvas');raw.width=im.naturalWidth;raw.height=im.naturalHeight;
      const rawc=raw.getContext('2d',{willReadFrequently:true});rawc.drawImage(im,0,0);
      const pixels=rawc.getImageData(0,0,raw.width,raw.height).data;let clear=0,ink=0;
      for(let i=3;i<pixels.length;i+=4){if(!pixels[i])clear++;if(pixels[i]>=128)ink++;}
      const proof=document.createElement('canvas');proof.width=2400;proof.height=1600;const c=proof.getContext('2d');c.fillStyle='#152137';c.fillRect(0,0,2400,1600);
      const body=!name.startsWith('rika'),atlas=body?Art.prepareYutaSheet(`yuta/${name}.png`,im):null,metrics=[];
      for(let row=0;row<4;row++)for(let col=0;col<6;col++) {
        const cel=document.createElement('canvas');cel.width=cel.height=360;const d=cel.getContext('2d',{willReadFrequently:true});d.imageSmoothingEnabled=false;
        if(body)d.drawImage(atlas,col*256,row*256,256,256,52,52,256,256);
        else{const p=Art.rikaCombatCel(im,row,col,1),s=210/p.reference;d.translate(150,320);d.scale(p.facing,1);d.drawImage(p.cel.image,-p.cel.pivot*s,-p.cel.height*s,p.cel.width*s,p.cel.height*s);}
        const bytes=d.getImageData(0,0,360,360).data;let count=0,edge=0,atlasEdge=0;
        for(let y=0;y<360;y++)for(let x=0;x<360;x++)if(bytes[(y*360+x)*4+3]>=128){count++;if(x===0||y===0||x===359||y===359)edge++;if(body&&(x===52||x===307||y===52||y===307))atlasEdge++;}
        metrics.push({row,col,count,edge,atlasEdge});c.drawImage(cel,col*400,row*400);
        c.save();c.translate(col*400+398,row*400+265);c.scale(-.36,.36);c.drawImage(cel,0,0);c.restore();
        c.fillStyle='#e1d8ee';c.font='16px monospace';c.fillText(`${name} ${row}:${col}`,col*400+8,row*400+25);
      }
      return {png:proof.toDataURL(),metrics,clear,ink,width:raw.width,height:raw.height};
    },name);
    writeFileSync(`${out}/${name}-runtime.png`,Buffer.from(result.png.split(',')[1],'base64'));
    delete result.png;results.push({name,...result});
  }
  writeFileSync(`${out}/registration.json`,JSON.stringify(results,null,2));
  if(results.some(s=>s.clear<10000 || s.metrics.some(m=>m.edge||m.atlasEdge||m.count<100)))throw Error('Missing alpha, missing cel or clipped runtime extremity; inspect registration.json');
  console.log('96 original cels with true transparency, mirrored registration and no clipped runtime edges');
} finally {await browser.close();}
