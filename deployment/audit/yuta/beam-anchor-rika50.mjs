import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const code=await build({stdin:{contents:'export * from "./src/render/rika-v5-art";',resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',globalName:'Art',platform:'browser'});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']});
try{const page=await browser.newPage();await page.route('http://beam-audit.local/**',r=>{const name=new URL(r.request().url()).pathname.slice(1);return name.endsWith('.png')?r.fulfill({path:resolve('public/sprites/yuta',name)}):r.fulfill({contentType:'text/html',body:'<!doctype html>'});});await page.goto('http://beam-audit.local/');await page.addScriptTag({content:code.outputFiles[0].text});
 for(const form of ['normal','manifest']){
 const data=await page.evaluate(async form=>{
 const im=new Image();im.src='/rika-'+form+'-beam-v5.png';await im.decode();const points=[];
 const proof=document.createElement('canvas');proof.width=1500;proof.height=1600;const ctx=proof.getContext('2d');ctx.fillStyle='#162337';ctx.fillRect(0,0,1500,1600);ctx.imageSmoothingEnabled=false;
 for(let i=0;i<12;i++){
  const {cel}=Art.rikaV5Cel(im,i),c=cel.image.getContext('2d',{willReadFrequently:true}),p=c.getImageData(0,0,cel.width,cel.height).data;
  let sx=0,sy=0,n=0;
  for(let y=Math.floor(cel.height*.18);y<cel.height*.8;y++)for(let x=Math.floor(cel.width*.67);x<cel.width;x++){
   const k=(y*cel.width+x)*4;if(p[k+3]&&p[k]+p[k+1]+p[k+2]<95){sx+=x;sy+=y;n++;}
  }
  const x=sx/n/cel.width,y=sy/n/cel.height;points.push({i,x:+x.toFixed(3),y:+y.toFixed(3),n});
  const ox=i%3*500+20,oy=Math.floor(i/3)*400+25,s=Math.min(440/cel.width,340/cel.height);ctx.drawImage(cel.image,ox,oy,cel.width*s,cel.height*s);ctx.fillStyle='#30f9e3';ctx.fillRect(ox+x*cel.width*s-3,oy+y*cel.height*s-3,7,7);ctx.font='15px monospace';ctx.fillText(i+' '+x.toFixed(2)+','+y.toFixed(2),ox,oy+365);
 }
 return{points,png:proof.toDataURL()};
 },form);writeFileSync('docs/characters/yuta/evidence/rika50-art/beam-anchors-'+form+'.png',Buffer.from(data.png.split(',')[1],'base64'));console.log(form,JSON.stringify(data.points));
 }
}finally{await browser.close();}
