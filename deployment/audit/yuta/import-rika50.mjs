import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
const root=process.cwd(),dir=resolve(root,'docs/characters/yuta/rika50');
const data=JSON.parse(readFileSync(resolve(dir,'production.json'),'utf8'));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
const page=await browser.newPage();
await page.route('http://rika-import.local/**',route=>{
 const source=decodeURIComponent(new URL(route.request().url()).searchParams.get('source')??'');
 if(!source)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Sprite import</title>'});
 return route.fulfill({contentType:'image/png',body:readFileSync(source)});
});
await page.goto('http://rika-import.local/');
const report=[];
try {
 for(const item of data.records){
  if(!item.source)throw Error('Missing generated source '+item.key);
  const target=resolve(root,'public/sprites/yuta',item.file);
  if(relative(resolve(root,'public/sprites/yuta'),target).startsWith('..'))throw Error('Invalid target');
  const result=await page.evaluate(async source=>{
   const im=new Image();im.src='http://rika-import.local/image?source='+encodeURIComponent(source);await im.decode();
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
   const pixels=ctx.getImageData(0,0,c.width,c.height),a=pixels.data;let fringe=0,specks=0;
   for(let i=0;i<a.length;i+=4){if(a[i+3]<128){if(a[i+3])fringe++;a[i]=a[i+1]=a[i+2]=a[i+3]=0;}else a[i+3]=255;}
   const mask=new Uint8Array(c.width*c.height);
   for(let k=0;k<mask.length;k++)mask[k]=a[k*4+3]?1:0;
   for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){
    const k=y*c.width+x;if(!mask[k])continue;let n=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)n+=mask[k+dy*c.width+dx];
    if(!n){a.fill(0,k*4,k*4+4);specks++;}
   }
   let neon=0;for(let i=0;i<a.length;i+=4)if(a[i+3]&&a[i]>235&&a[i+1]<30&&a[i+2]>235)neon++;
   ctx.putImageData(pixels,0,0);return{width:c.width,height:c.height,fringe,specks,neon,png:c.toDataURL()};
  },item.source);
  if(result.neon)throw Error('Opaque magenta contamination '+item.file);
  mkdirSync(dirname(target),{recursive:true});writeFileSync(target,Buffer.from(result.png.split(',')[1],'base64'));
  delete result.png;report.push({file:item.file,...result});console.log(item.file,result.width,result.height);
 }
 writeFileSync(resolve(dir,'imports.report.json'),JSON.stringify(report,null,2));
}finally{await browser.close();}
