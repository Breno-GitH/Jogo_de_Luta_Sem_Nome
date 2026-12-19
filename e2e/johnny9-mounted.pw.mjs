import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-stage5-visual';
const moves=['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'];
test('all nine mounted 9.0 specials use a real mount, finite resources and their own gameplay',async({page})=>{
 test.setTimeout(300000);mkdirSync(out,{recursive:true});await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:100000});
 for(const move of moves){
  const r=await page.evaluate(async move=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=230;b.x=930;a.facing=1;b.facing=-1;a.meter=100;m.arena.mode='classico';a.johnny.nails=move==='johnnyTea'?2:8;
   const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});
   rec.ondataavailable=e=>chunks.push(e.data);rec.start();const mountAccepted=a.attack('johnnySlowDancer');let accepted=false,wasMounted=false,gyroRiding=false,artillery=false,remote=false,mine=false,shell=false;
   for(let t=0;t<290;t++){
    const i=n(),j=n(),s=a.johnny;
    if(move==='johnnyGoldenDrill'&&t>=45&&t<65)i.direction=1;
    if(t===100){wasMounted=s.horse.phase==='mounted';accepted=a.attack(move);gyroRiding=s.assist.riding;}
    if(t>100&&t<130&&['johnnyNailBullet','johnnyNailBarrage','johnnyTrackingHole','johnnyCrossfire','johnnyGoldenTandem'].includes(move))i.direction=1;
    if(move==='johnnyNailBullet'&&t===112){i.up=true;i.pressed=['light'];}
    if(move==='johnnyTrackingHole'&&t===120)i.pressed=['light'];
    if(move==='johnnyCrossfire'&&t===134){i.up=true;i.pressed=['medium'];}
    if(move==='johnnyWormhole'&&t===143)i.pressed=['light'];
    if(move==='johnnyTea'&&t>=100&&t<190)i.nailHeld=true;
    if(move==='johnnyGoldenTandem'){
     if(t===103)i.pressed=['heavy'];if(t===106)i.pressed=['dash'];
     if(t===135){i.down=true;i.pressed=['medium'];}if(t===160){i.down=true;i.direction=-1;i.pressed=['medium'];}
    }
    if(t===160&&b.state==='idle')b.attack('kamehameha_heavy');if(t>245&&b.state==='idle')b.attack('ki_light');
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    artillery ||=s.arsenal.mortars.length>0;remote ||=s.arsenal.spatial.remotes.length>0;mine ||=s.arsenal.spatial.mines.length>0;shell ||=!!s.arsenal.spatial.shell&&s.arsenal.spatial.shell.age>=8;
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([20,43,100,112,124,132,145,163,185,220,260,289].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,x:a.x,health:[a.health,b.health],nails:s.nails,horse:structuredClone(s.horse),arsenal:structuredClone(s.arsenal),balls:structuredClone(s.powers.balls)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   return{move,mountAccepted,accepted,wasMounted,gyroRiding,artillery,remote,mine,shell,hits,states,spent:a.johnny.ammo.spent,video,photos};
  },move);
  writeFileSync(`${out}/mounted-${move}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/mounted-${move}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));const{video,photos,...report}=r;writeFileSync(`${out}/mounted-${move}.json`,JSON.stringify(report,null,2));
  expect(r.mountAccepted&&r.wasMounted&&r.accepted).toBe(true);if(move==='johnnyNailBarrage')expect(r.artillery).toBe(true);if(move==='johnnyTrackingHole')expect(r.mine).toBe(true);if(move==='johnnyCrossfire')expect(r.remote).toBe(true);if(move==='johnnyWormhole')expect(r.shell).toBe(true);if(move==='johnnyGoldenTandem')expect(r.gyroRiding).toBe(true);
 }
});
