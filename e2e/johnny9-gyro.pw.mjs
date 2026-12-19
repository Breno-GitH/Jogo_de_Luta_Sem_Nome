import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-stage4-visual';
test('9.0 Gyro uses one physical body, independent finite cover, feints and real ball orders',async({page})=>{
 test.setTimeout(180000);mkdirSync(out,{recursive:true});await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:100000});
 for(const scenario of ['haven','deception','puppeteer','interception']){
  const r=await page.evaluate(async scenario=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=230;b.x=800;a.facing=1;b.facing=-1;a.meter=100;m.arena.mode='classico';
   const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();let controlled=false,cover=false;
   if(scenario==='haven'){a.johnny.nails=2;a.attack('johnnyTea');b.attack('kamehameha_heavy');}else a.attack('johnnyGoldenTandem');
   for(let t=0;t<210;t++){
    const i=n(),j=n(),q=a.johnny.arsenal.gyro;
    if(scenario==='haven'){
     if(t<27)i.nailHeld=true;if(t===27)i.direction=-1;if(t===45&&a.state==='idle')a.attack('johnnyNailBullet');
     cover ||=a.johnny.powers.balls.some(b=>b.arsenal?.mode==='shelter')&&a.johnny.reload.phase==='off';
    }else if(scenario==='deception'){
     if(t===2)i.pressed=['heavy'];if(t===5)i.pressed=['dash'];
     if(t===40){i.down=true;i.pressed=['heavy'];}if(t===44)i.pressed=['heavy'];
     if(t===100){i.down=true;i.pressed=['light'];}
     if(t>45&&Math.abs(b.x-a.x)>180)j.direction=-1;else if(t>45&&['idle','walk'].includes(b.state))b.attack('stand_medium');
    }else if(scenario==='puppeteer'){
     if(t===2){i.up=true;i.pressed=['medium'];}if(t===40&&a.state==='idle')a.attack('johnnyNailBullet');
     if(t===63){i.down=true;i.direction=-1;i.pressed=['medium'];}
     if(t>90&&['idle','walk'].includes(b.state))b.attack('ki_light');
    }else{
     if(t===18){i.down=true;i.pressed=['dash'];}if(t===28)b.attack('kamehameha_heavy');
     if(t===70&&a.state==='idle')a.attack('johnnyTrackingHole');
    }
    if(a.state==='idle'&&a.johnny.assist.phase!=='absent')controlled=true;
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([4,10,16,22,32,45,54,65,84,100,130,170,209].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,health:[a.health,b.health],nails:a.johnny.nails,gyro:structuredClone(q),assist:structuredClone(a.johnny.assist),balls:structuredClone(a.johnny.powers.balls)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   const image=l.renderer.yutaSheets.get('johnny/gyro-arsenal-v9.png');let atlas=null;
   if(image instanceof HTMLCanvasElement){const data=image.getContext('2d').getImageData(0,0,image.width,image.height).data;let partial=0,opaque=0,red=0;for(let k=0;k<data.length;k+=4){if(data[k+3]&&data[k+3]!==255)partial++;if(data[k+3]===255){opaque++;if(data[k]>210&&data[k+1]<65&&data[k+2]<75)red++;}}atlas={width:image.width,height:image.height,partial,opaque,red,png:image.toDataURL()};}
   return{scenario,controlled,cover,hits,states,gyro:structuredClone(a.johnny.arsenal.gyro),video,photos,atlas};
  },scenario);
  writeFileSync(`${out}/${scenario}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${scenario}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));if(r.atlas)writeFileSync(`${out}/gyro-arsenal-v9-prepared.png`,Buffer.from(r.atlas.png.split(',')[1],'base64'));
  const{video,photos,atlas,...report}=r;writeFileSync(`${out}/${scenario}.json`,JSON.stringify({...report,art:atlas?(({png,...a})=>a)(atlas):null},null,2));
  expect(r.controlled).toBe(true);expect(r.atlas?.partial).toBe(0);expect(r.atlas?.red).toBe(0);expect(r.atlas?.opaque).toBeGreaterThan(0);
  if(scenario==='haven'){expect(r.cover).toBe(true);expect(r.gyro.interceptions).toBeGreaterThan(0);}
  if(scenario==='deception')expect(r.gyro.fakes).toBe(1);if(scenario==='puppeteer')expect(r.gyro.manipulations).toBeGreaterThanOrEqual(2);if(scenario==='interception')expect(r.gyro.interceptions).toBeGreaterThan(0);
 }
});
