import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_DEFENSE_EVIDENCE??'deployment/msfd-work/j10-defense-browser';
test.use({launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('paid defense follows actual Goku contacts and air K remains physical with zero nails',async({page})=>{
 test.setTimeout(480000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});
 for(const side of [1,-1])for(const scenario of ['push','cancel','hitstun','airCut']){
  const r=await page.evaluate(async({scenario,side})=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=side===1?400:880;b.x=a.x+65*side;a.facing=side;b.facing=-side;a.meter=100;m.arena.mode='classico';
   const n=()=>({direction:0,down:false,pressed:[]}),s=a.johnny,canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],times=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1400000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();let accepted=false,requested=false,blocked=false,hidden=false,enemyAttack=false;
   if(scenario==='airCut'){s.nails=0;a.y=a.groundY-45;a.vy=-3;a.setState('air');accepted=a.attack('air_medium');}
   else enemyAttack=b.attack('crouch_medium');
   for(let t=0;t<120;t++){
    const i=n(),j=n(),d=s.tactics.defense;
    if(['push','cancel'].includes(scenario)){i.direction=-side;i.down=true;}
    const live=!m.hitstop&&a.state==='blockstun'&&d?.permit;
    if(!requested&&live&&scenario!=='airCut'&&scenario!=='hitstun'){i.pressed=scenario==='push'?['light','medium']:['medium','heavy'];requested=true;}
    if(!requested&&scenario==='hitstun'&&a.state==='hitstun'&&!m.hitstop){i.direction=-side;i.pressed=['medium','heavy'];requested=true;}
    await new Promise(requestAnimationFrame);const before=performance.now();m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);times.push(performance.now()-before);
    blocked ||=m.hits.some(h=>h.victim===a.id&&h.blocked);hidden ||=a.state==='attack'&&a.moveId==='johnnyWormhole'&&a.hurtboxes().length===0;
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([5,10,14,20,27,35,50,75,119].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,move:a.moveId,health:[a.health,b.health],meter:a.meter,defense:structuredClone(s.tactics.defense),nails:s.nails,shell:structuredClone(s.arsenal.spatial.shell),hurtboxes:a.hurtboxes()});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});times.sort((a,b)=>a-b);
   return{scenario,side,accepted,requested,blocked,hidden,enemyAttack,spent:s.ammo.spent,defense:s.tactics.defense,state:a.state,shots:s.shots.length,meter:a.meter,hits,states,video,photos,frameCost:{method:'Actual Match.step + renderer.tick + renderer.draw; headless Chrome, GPU disabled, 1280x720 canvas. Excludes RAF wait and PNG/recording serialization. Not a hardware FPS guarantee.',samples:times.length,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1)}};
  },{scenario,side});
  writeFileSync(`${out}/${scenario}-${side}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${scenario}-${side}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));const{video,photos,...report}=r;writeFileSync(`${out}/${scenario}-${side}.json`,JSON.stringify(report,null,2));
  if(scenario==='airCut'){expect(r.accepted).toBe(true);expect(r.spent).toBe(0);expect(r.shots).toBe(0);expect(r.hits.some(h=>h.attacker===0&&h.move==='air_medium'&&h.damage>0)).toBe(true);}
  else{expect(r.enemyAttack).toBe(true);expect(r.requested).toBe(true);expect(r.blocked).toBe(scenario!=='hitstun');if(scenario==='push'){expect(r.defense.pushes).toBe(1);expect(r.spent).toBe(0);expect(r.meter).toBe(85);}if(scenario==='cancel'){expect(r.defense.cancels).toBe(1);expect(r.spent).toBe(1);expect(r.hidden).toBe(true);expect(r.meter).toBe(75);}if(scenario==='hitstun'){expect(r.defense.cancels).toBe(0);expect(r.defense.pushes).toBe(0);}}
 }
 expect(errors).toEqual([]);writeFileSync(`${out}/page-errors.json`,JSON.stringify(errors));
});
