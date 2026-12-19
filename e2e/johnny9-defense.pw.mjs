import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.MSFD_J9_EVIDENCE_DIR??'deployment/msfd-work/j9-release-defense';
test('9.0 records zero-ammo and corner responses against an active Goku controller',async({page})=>{
 test.setTimeout(150000);mkdirSync(out,{recursive:true});await page.goto('./art/arenas.html',{waitUntil:'domcontentloaded'});await expect(page.locator('canvas').first()).toHaveAttribute('data-ready','true',{timeout:100000});
 for(const empty of [true,false]){
  const r=await page.evaluate(async empty=>{
   const l=window.arenaLab,bots=l.beginBotMatch('goku',1731,'classico',0),m=l.match,[a,b]=m.fighters,c=document.querySelector('canvas');m.phase='fight';a.x=80;b.x=245;a.facing=1;b.facing=-1;a.meter=100;a.johnny.nails=empty?0:4;
   const n=()=>({direction:0,down:false,pressed:[]}),chunks=[],photos=[],hits=[],commands=[],stream=c.captureStream(60),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:1600000});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
   const started=a.attack('johnnyGoldenTandem');let emptyActions=0,firstResponse=-1,firstFreeAfterBlock=-1,blocked=false,reloaded=false,maxGap=0,opponentAttackFrames=0;
   for(let t=0;t<360;t++){
    const i=t<20?n():bots[0].sample(m),j=bots[1].sample(m);await new Promise(requestAnimationFrame);m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);
    if(a.johnny.nails===0&&(a.state==='attack'||a.johnny.assist.phase==='action'))emptyActions++;
    if(a.state==='blockstun')blocked=true;if(blocked&&firstFreeAfterBlock<0&&['idle','walk','crouch','air','dash'].includes(a.state))firstFreeAfterBlock=t;
    reloaded ||=empty&&a.johnny.nails>0;maxGap=Math.max(maxGap,Math.abs(a.x-b.x));
    if(b.state==='attack')opponentAttackFrames++;
    for(const h of m.hits){hits.push({t,move:h.move,attacker:h.attacker,damage:h.damage,blocked:h.blocked});if(h.attacker===0&&!h.blocked&&firstResponse<0)firstResponse=t;}
    if(i.pressed.length)commands.push({t,state:a.state,move:a.moveId,pressed:i.pressed,nails:a.johnny.nails});
    if([8,24,50,100,180,359].includes(t))photos.push({t,png:c.toDataURL()});
   }
   await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   return{empty,seed:1731,started,emptyActions,firstResponse,firstFreeAfterBlock,reloaded,maxGap,opponentAttackFrames,hits,commands,finalHealth:[a.health,b.health],video,photos,policy:'Controlled corner/ammo starting condition; real Johnny inputs after a manual Reversal request, public-observation Goku BOT, actual collision/damage. No winner or damage is imposed.'};
  },empty);
  const name=empty?'zero-ammo-response':'corner-response';writeFileSync(`${out}/${name}.webm`,Buffer.from(r.video.split(',')[1],'base64'));for(const p of r.photos)writeFileSync(`${out}/${name}-f${p.t}.png`,Buffer.from(p.png.split(',')[1],'base64'));
  const{video,photos,...report}=r;writeFileSync(`${out}/${name}.json`,JSON.stringify(report,null,2));expect(r.started).toBe(true);if(empty)expect(r.emptyActions).toBeGreaterThan(0);expect(r.opponentAttackFrames).toBeGreaterThan(0);expect(r.firstResponse).toBeGreaterThanOrEqual(0);expect(r.maxGap).toBeGreaterThan(250);
 }
});
