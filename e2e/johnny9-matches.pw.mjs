import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-final-matches';
test.use({launchOptions:{args:['--no-proxy-server','--disable-gpu']}});
test('records four complete opposing BOT matches without imposing damage or winners',async({page})=>{
 test.setTimeout(360000);mkdirSync(out,{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:120000});
 for(const [other,seat,mode] of [['goku',0,'classico'],['asta',1,'interativo'],['yuta',0,'classico'],['luffy',1,'interativo']]){
  const r=await page.evaluate(async({other,seat,mode})=>{
   const l=window.arenaLab,c=document.querySelector('canvas'),bots=l.beginBotMatch(other,731,mode,seat),m=l.match;
   const stream=c.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
   const positions=[new Set(),new Set()],moves=new Map(),opponentMoves=new Map(),photos=[],timings=[],metric={active:0,actionable:0,hitstun:0,blockstun:0,opponentBlockstun:0,emptyAmmo:0,gyroAvailable:0,damageDealt:0,damageTaken:0};let frames=0,nextPhoto=1000;
   while(m.phase!=='finished'&&frames<45000){
    await new Promise(requestAnimationFrame);
    for(let k=0;k<12&&m.phase!=='finished';k++){
     const a=m.fighters[seat],s=a.johnny;m.step(bots.map(b=>b.sample(m)));l.renderer.tick(m);frames++;m.fighters.forEach((f,i)=>positions[i].add(Math.round(f.x/10)));
     if(m.phase==='fight'&&!m.cinematicActive&&!m.hitstop&&!m.capture&&!m.temporal.isFrozen(a.id)){
      metric.active++;if(['idle','walk','crouch','air','landing','dash'].includes(a.state))metric.actionable++;if(a.state==='hitstun')metric.hitstun++;if(a.state==='blockstun')metric.blockstun++;if(!s.nails)metric.emptyAmmo++;if(s.assist.phase==='absent'&&!s.assist.cooldown)metric.gyroAvailable++;
     }
     if(a.state==='attack')moves.set(a.moveId,(moves.get(a.moveId)??0)+1);
     const rival=m.fighters[1-seat];if(rival.state==='attack')opponentMoves.set(rival.moveId,(opponentMoves.get(rival.moveId)??0)+1);if(rival.state==='blockstun')metric.opponentBlockstun++;
     for(const h of m.hits){if(h.attacker===seat)metric.damageDealt+=h.damage;else if(h.victim===seat)metric.damageTaken+=h.damage;}
    }
    const before=performance.now();l.renderer.draw(m);timings.push(performance.now()-before);
    const x=c.getContext('2d');x.fillStyle='#101c2ddd';x.fillRect(210,665,860,28);x.fillStyle='#eee0bb';x.font='13px monospace';x.textAlign='center';x.fillText(`BOTS · SIMULAÇÃO 12× · Johnny P${seat+1} × ${other} · ${mode} · seed 731`,640,684);
    if(frames>=nextPhoto&&photos.length<3){photos.push({t:frames,png:c.toDataURL()});nextPhoto+=1200;}
   }
   photos.push({t:frames,png:c.toDataURL()});await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());
   const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});timings.sort((a,b)=>a-b);
   return{other,seat,mode,seed:731,simulationSpeed:12,frames,phase:m.phase,wins:m.wins,positions:positions.map(x=>x.size),moves:Object.fromEntries(moves),opponentMoves:Object.fromEntries(opponentMoves),metric,renderP95Ms:timings[Math.floor(timings.length*.95)],video,photos};
  },{other,seat,mode});
  const name=`match-${other}-p${seat+1}-${mode}`;writeFileSync(`${out}/${name}.webm`,Buffer.from(r.video.split(',')[1],'base64'));
  for(const p of r.photos)writeFileSync(`${out}/${name}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));
  const{video,photos,...report}=r;writeFileSync(`${out}/${name}.json`,JSON.stringify(report,null,2));expect(r.phase).toBe('finished');expect(Math.min(...r.positions)).toBeGreaterThan(2);expect(Object.keys(r.opponentMoves).length).toBeGreaterThan(0);expect(r.metric.damageDealt).toBeGreaterThan(0);
 }
 expect(errors).toEqual([]);
});
