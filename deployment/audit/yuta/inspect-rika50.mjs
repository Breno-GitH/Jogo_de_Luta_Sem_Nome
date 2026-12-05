import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const out='docs/characters/yuta/evidence/rika50-art';mkdirSync(out,{recursive:true});
const records=JSON.parse(readFileSync('docs/characters/yuta/rika50/production.json','utf8')).records.filter(r=>r.key!=='yuta-bare-hands');
const code=await build({stdin:{contents:'export * from "./src/render/rika-v5-art";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',globalName:'Art',platform:'browser'});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
const report=[];
try{
 const page=await browser.newPage();
 await page.route('http://rika-audit.local/**',r=>{const name=new URL(r.request().url()).pathname.slice(1);return name.endsWith('.png')?r.fulfill({path:resolve('public/sprites/yuta',name)}):r.fulfill({contentType:'text/html',body:'<!doctype html><title>Rika 5.0 runtime registration</title>'});});
 await page.goto('http://rika-audit.local/');await page.addScriptTag({content:code.outputFiles[0].text});
 for(const item of records){
  const result=await page.evaluate(async file=>{
   const im=new Image();im.src='/'+file;await im.decode();
   const raw=document.createElement('canvas');raw.width=im.width;raw.height=im.height;const rc=raw.getContext('2d',{willReadFrequently:true});rc.drawImage(im,0,0);
   const bytes=rc.getImageData(0,0,im.width,im.height).data;let transparent=0,opaque=0,partial=0,neon=0,border=0;
   for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const i=(y*im.width+x)*4,a=bytes[i+3];if(!a)transparent++;else if(a===255)opaque++;else partial++;if(a&&bytes[i]>235&&bytes[i+1]<30&&bytes[i+2]>235)neon++;if(a&&(x===0||y===0||x===im.width-1||y===im.height-1))border++;}
   const grid=Art.rikaV5Grid(file),metrics=[],height=file.includes('colossal')?520:file.includes('manifest')?270:210;
   const cels=Array.from({length:grid.rows*3},(_,i)=>Art.rikaV5Cel(im,i));
   const scale=height/cels[0].reference,slotW=Math.ceil(Math.max(...cels.map(p=>p.cel.width))*scale)+80,slotH=Math.ceil(Math.max(...cels.map(p=>p.cel.height))*scale)+100;
   const proof=document.createElement('canvas');proof.width=slotW*3;proof.height=slotH*grid.rows;const c=proof.getContext('2d');c.fillStyle='#152137';c.fillRect(0,0,proof.width,proof.height);c.imageSmoothingEnabled=false;
   cels.forEach((p,i)=>{const cel=p.cel,x=i%3*slotW,y=Math.floor(i/3)*slotH,px=cel.source.x+p.pivotX,py=cel.source.y+p.pivotY;let hash=2166136261;const cp=cel.image.getContext('2d').getImageData(0,0,cel.width,cel.height).data;for(let j=0;j<cp.length;j++)hash=Math.imul(hash^cp[j],16777619);
    metrics.push({i,width:cel.width,height:cel.height,source:cel.source,pivotX:p.pivotX,pivotY:p.pivotY,hash:hash>>>0});
    c.fillStyle='#d7d8ea';c.font='14px monospace';c.fillText(file+' #'+i,x+8,y+20);
    c.drawImage(cel.image,x+(slotW-cel.width*scale)/2,y+35,cel.width*scale,cel.height*scale);
    c.save();c.translate(x+slotW-10,y+slotH-5);c.scale(-.22,.22);c.drawImage(cel.image,0,-cel.height*scale,cel.width*scale,cel.height*scale);c.restore();
   });
   return{file,width:im.width,height:im.height,transparent,opaque,partial,neon,border,metrics,png:proof.toDataURL()};
  },item.file);
  writeFileSync(out+'/'+item.key+'.png',Buffer.from(result.png.split(',')[1],'base64'));delete result.png;report.push(result);
 }
 writeFileSync(out+'/registration.json',JSON.stringify(report,null,2));
 const failed=report.filter(r=>r.transparent<10000||r.partial||r.neon||r.border||r.metrics.some(m=>m.width<20||m.height<20)||new Set(r.metrics.map(m=>m.hash)).size!==r.metrics.length);
 console.log(JSON.stringify({atlases:report.length,cels:report.reduce((n,r)=>n+r.metrics.length,0),failures:failed.map(r=>({file:r.file,border:r.border,partial:r.partial,neon:r.neon}))}));
 if(failed.length)throw Error('Sprite alpha, edge, duplicate or missing cel failure');
}finally{await browser.close();}
