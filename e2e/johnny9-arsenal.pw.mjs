import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-stage2-visual';
test('9.0 artillery and projectile contest use real poses, warnings and opposed attacks',async({page})=>{
 test.setTimeout(180000);mkdirSync(out,{recursive:true});await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:100000});
 for(const move of ['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill']){
  const r=await page.evaluate(async move=>{
   const l=window.arenaLab;l.reset('dojo','johnny','goku');l.pause();const m=l.match,[a,b]=m.fighters;a.x=250;b.x=870;a.facing=1;b.facing=-1;a.meter=100;m.arena.mode='classico';
   a.input={direction:1,down:false,pressed:[]};const accepted=a.attack(move),n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector('canvas'),stream=canvas.captureStream(60),chunks=[],photos=[],states=[],hits=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1800000});rec.ondataavailable=e=>chunks.push(e.data);rec.start();let mortarActive=false,contest=false;
   for(let t=0;t<180;t++){
    const i=n(),j=n();if(move==='johnnyNailBarrage'&&t<10)i.direction=1;if(move==='johnnyNailBullet'){if(t===0||t===50)j.pressed=['jump'];if(t<90)j.direction=-1;if(t===11){i.up=true;i.pressed=['light'];}}
    else if(['idle','crouch','walk','landing'].includes(b.state))b.attack(t<90?'kamehameha_heavy':'ki_medium');
    if(move==='johnnyNailBarrage'&&t===38)a.attack('johnnyNailBullet');
    await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    mortarActive ||=a.johnny.arsenal.mortars.some(m=>m.phase==='active');contest ||=a.johnny.arsenal.contests>0;
    hits.push(...m.hits.map(h=>({t,move:h.move,damage:h.damage,blocked:h.blocked,attacker:h.attacker})));
    if([5,12,24,32,42,53,70,120,179].includes(t)){photos.push({t,png:canvas.toDataURL()});states.push({t,state:a.state,health:[a.health,b.health],nails:a.johnny.nails,arsenal:structuredClone(a.johnny.arsenal),shots:structuredClone(a.johnny.shots),beams:structuredClone(m.beams)});}
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   const atlases=[];for(const name of ['arsenal-shooting-v9','arsenal-fx-v9']){const image=l.renderer.yutaSheets.get('johnny/'+name+'.png');if(image instanceof HTMLCanvasElement){const p=image.getContext('2d').getImageData(0,0,image.width,image.height).data;let partial=0,opaque=0,red=0;for(let k=0;k<p.length;k+=4){if(p[k+3]&&p[k+3]!==255)partial++;if(p[k+3]===255){opaque++;if(p[k]>170&&p[k+1]<85&&p[k+2]<85)red++;}}atlases.push({name,width:image.width,height:image.height,partial,opaque,red,png:image.toDataURL()});}}
   return{move,accepted,mortarActive,contest,spent:a.johnny.ammo.spent,hits,states,video,photos,atlases};
  },move);
  writeFileSync(`${out}/${move}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${move}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));for(const p of r.atlases)writeFileSync(`${out}/${p.name}-prepared.png`,Buffer.from(p.png.split(',')[1],'base64'));
  const {video,photos,atlases,...report}=r;writeFileSync(`${out}/${move}.json`,JSON.stringify({...report,art:atlases.map(({png,...d})=>d)},null,2));expect(r.accepted).toBe(true);expect(r.atlases).toHaveLength(2);expect(r.atlases.every(a=>a.partial===0&&a.opaque>0)).toBe(true);
  if(move==='johnnyNailBarrage')expect(r.mortarActive).toBe(true);if(move==='johnnyGoldenDrill')expect(r.contest).toBe(true);
 }
});
