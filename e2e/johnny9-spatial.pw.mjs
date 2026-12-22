import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-stage3-visual';
test('ACT2 surfaces, ACT3 beam evasion and manual moving origins run against active opposition',async({page})=>{
 test.setTimeout(180000);mkdirSync(out,{recursive:true});await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:100000});
 for(const scenario of ['mine','shell','omni']){
  const r=await page.evaluate(async scenario=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=230;b.x=scenario==='shell'?650:850;a.facing=1;b.facing=-1;a.meter=100;m.arena.mode='classico';
   const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();let activated=false,mask=false,remote=false,accepted=false,beamStarted=false;
   if(scenario==='mine'){a.input={...n(),down:true,direction:-1};accepted=a.attack('johnnyNailBarrage');}
   if(scenario==='shell'){b.attack('kamehameha_heavy');beamStarted=true;}
   if(scenario==='omni')accepted=a.attack('johnnyCrossfire');
   for(let t=0;t<190;t++){
    const i=n(),j=n(),q=a.johnny.arsenal.spatial;
    if(scenario==='shell'){
     if(t===12)accepted=a.attack('johnnyWormhole');if(t===23)i.pressed=['heavy'];
     if(t>90&&['idle','walk','crouch'].includes(b.state))b.attack('ki_light');
    }
    if(scenario==='mine'){
     if(t<10){i.down=true;i.direction=-1;}
     const h=a.johnny.arsenal.mortars[0];
     if(t>40&&h&&!activated){j.direction=-1;if(Math.abs(b.x-h.x)<40&&['idle','walk','crouch'].includes(a.state)){
       j.direction=0;b.attack('stand_medium');i.up=true;i.pressed=['medium'];activated=true;
     }}
     if(activated&&t%35===0&&['idle','walk'].includes(b.state))b.attack('ki_light');
    }
    if(scenario==='omni'){
     if(t===32||t===52){i.up=true;i.pressed=[t===32?'medium':'heavy'];}
     if(t>=40&&!beamStarted&&['idle','walk','crouch'].includes(b.state)){beamStarted=b.attack('kamehameha_heavy');}
     if(t===70&&['idle','walk'].includes(a.state))a.attack('johnnyNailBullet');
     if(t>95)j.direction=-1;
    }
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    mask ||=!!q.shell&&q.shell.age>=8&&q.shell.age<27&&a.state==='attack';remote ||=q.remotes.length>0;
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([8,21,25,32,37,44,60,90,115,160,189].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,health:[a.health,b.health],nails:a.johnny.nails,spatial:structuredClone(q),exits:structuredClone(a.johnny.field.exits)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   return{scenario,accepted,activated,mask,remote,beamStarted,hits,states,spent:a.johnny.ammo.spent,video,photos};
  },scenario);
  writeFileSync(`${out}/${scenario}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${scenario}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));const{video,photos,...report}=r;writeFileSync(`${out}/${scenario}.json`,JSON.stringify(report,null,2));
  expect(r.accepted).toBe(true);if(scenario==='shell'){expect(r.mask).toBe(true);expect(r.remote).toBe(true);expect(r.hits.some(h=>h.move==='johnnyWormhole'&&h.damage>0)).toBe(true);}
  if(scenario==='mine'){expect(r.activated).toBe(true);expect(r.hits.some(h=>h.move.startsWith('johnnySurfaceHole:')&&h.damage>0)).toBe(true);}
  if(scenario==='omni'){expect(r.remote).toBe(true);expect(r.spent).toBeGreaterThanOrEqual(2);}
 }
});
