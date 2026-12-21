import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J10_CAVALRY_EVIDENCE??'deployment/msfd-work/j10-cavalry-browser';
test.use({launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('three distinct cavalry orders coexist with manual Johnny shots and actual opposition',async({page})=>{
 test.setTimeout(480000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});
 for(const side of [1,-1])for(const scenario of ['crossRide','winds','doubleSpin']){
  const r=await page.evaluate(async({scenario,side})=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=side===1?270:1010;b.x=a.x+side*330;a.facing=side;b.facing=-side;a.meter=100;m.arena.mode='classico';
   const s=a.johnny;Object.assign(s.horse,{phase:'mounted',remaining:360,x:a.x,y:a.y,facing:side,spin:120});
   const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();const accepted=a.attack('johnnyGoldenTandem');let enemyAttack=false,maxBalls=0,minX=Infinity,maxX=-Infinity;const releases=new Set(),poses=new Set();
   for(let t=0;t<190;t++){
    const i=n(),j=n();if(t===2&&scenario!=='crossRide')i.pressed=[scenario==='winds'?'medium':'heavy'];
    if(scenario!=='winds'){
     if(t===20)i.down=true;if(t===22){i.down=true;i.direction=side;}if(t===24){i.direction=side;i.pressed=[scenario==='doubleSpin'?'heavy':'light'];}
    }
    if(t>=60&&!enemyAttack&&['idle','walk','crouch','landing'].includes(b.state))enemyAttack=b.attack('ki_medium');
    if(t>95&&t<125)j.direction=-side;
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    maxBalls=Math.max(maxBalls,s.powers.balls.length);const v=s.arsenal.gyro.visit,o=v?.order;
    if(o?.kind===scenario){minX=Math.min(minX,s.gyro.x);maxX=Math.max(maxX,s.gyro.x);for(const index of o.releases??[])releases.add(index);poses.add(o.age);}
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([8,15,21,30,38,48,75,125,189].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,move:a.moveId,health:[a.health,b.health],nails:s.nails,horse:structuredClone(s.horse),gyro:structuredClone(s.arsenal.gyro),position:structuredClone(s.gyro),balls:structuredClone(s.powers.balls),shots:structuredClone(s.shots)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   return{scenario,side,accepted,enemyAttack,maxBalls,travel:maxX-minX,releases:[...releases],nails:s.ammo.spent,hits,states,video,photos};
  },{scenario,side});
  writeFileSync(`${out}/${scenario}-${side}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${scenario}-${side}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));const{video,photos,...report}=r;writeFileSync(`${out}/${scenario}-${side}.json`,JSON.stringify(report,null,2));
  expect(r.accepted).toBe(true);expect(r.enemyAttack).toBe(true);expect(r.maxBalls).toBe(2);expect(r.travel).toBeGreaterThan(scenario==='doubleSpin'?40:140);
  expect(r.nails).toBe(scenario==='winds'?0:1);if(scenario==='doubleSpin')expect(r.releases).toEqual([0,1]);if(scenario==='winds')expect(r.hits.filter(h=>h.attacker===0&&h.move.startsWith('johnnyCavalry:')&&h.damage>0).length).toBe(1);
 }
 expect(errors).toEqual([]);writeFileSync(`${out}/page-errors.json`,JSON.stringify(errors));
});
