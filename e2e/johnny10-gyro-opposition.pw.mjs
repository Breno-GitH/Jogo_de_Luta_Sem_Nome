import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_GYRO_OPPOSITION??'deployment/msfd-work/j10-gyro-opposition';
test.use({launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('rolling, Scan and bodily Skin run against active opposition in the real arena renderer',async({page})=>{
 test.setTimeout(300000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});
 for(const scenario of ['rolling','scan','skin']){
  const r=await page.evaluate(async scenario=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=230;b.x=scenario==='skin'?650:scenario==='rolling'?700:900;a.facing=1;b.facing=-1;a.meter=100;m.arena.mode='classico';
   const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();a.input={...n(),up:scenario==='skin'};const accepted=a.attack(scenario==='skin'?'johnnyTea':'johnnyGoldenTandem');
   let banked=false,lift=false,skin=false,enemyAttack=false,used=false;
   for(let t=0;t<190;t++){
    const i=n(),j=n();if(scenario==='skin')i.nailHeld=true;
    if(scenario==='rolling'){
     if(t===2||t===35){i.tauntHeld=true;i.pressed=['medium'];}if(t<70)j.direction=-1;
     if(t===85)enemyAttack=b.attack('ki_light');
    }
    if(scenario==='scan'){
     if(t===2||t===35){i.tauntHeld=true;i.pressed=['heavy'];}if(t===18)enemyAttack=b.attack('ki_light');if(t>105)j.direction=-1;
     if(t===75&&a.state==='idle')a.attack('johnnyNailBullet');
    }
    if(scenario==='skin'&&t===10)enemyAttack=b.attack('kamehameha_heavy');
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    const s=a.johnny,g=s.arsenal.gyro;banked ||=s.field.banks>0;lift ||=s.powers.balls.some(b=>b.arsenal?.mode==='rollingLift');skin ||=!!g.skin?.bodyContact;used ||=!!g.skin?.used;
    if(s.powers.balls.length!==2)throw Error('Third Steel Ball');hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([8,15,21,35,44,55,90,140,189].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,health:[a.health,b.health],nails:s.nails,gyro:structuredClone(g),balls:structuredClone(s.powers.balls)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   return{scenario,accepted,enemyAttack,banked,lift,skin,used,hits,states,video,photos};
  },scenario);
  writeFileSync(`${out}/${scenario}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${scenario}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));const{video,photos,...report}=r;writeFileSync(`${out}/${scenario}.json`,JSON.stringify(report,null,2));
  expect(r.accepted).toBe(true);expect(r.enemyAttack).toBe(true);if(scenario==='scan')expect(r.banked).toBe(true);if(scenario==='rolling')expect(r.lift).toBe(true);if(scenario==='skin'){expect(r.skin).toBe(true);expect(r.used).toBe(true);expect(r.hits.some(h=>h.attacker===1&&h.damage>0)).toBe(true);}
 }
 expect(errors).toEqual([]);writeFileSync(`${out}/page-errors.json`,JSON.stringify(errors));
});
