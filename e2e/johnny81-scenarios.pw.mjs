import {test,expect} from "@playwright/test";
import {mkdirSync,writeFileSync} from "node:fs";
const label=process.env.MSFD_J81_LABEL??"after",out=process.env.MSFD_J81_EVIDENCE_DIR??`deployment/msfd-work/j81-${label}`;
test("8.1 records each special against equivalent active opposition, ground and mounted",async({page})=>{
  test.setTimeout(360000);mkdirSync(out,{recursive:true});await page.goto("./art/arenas.html",{waitUntil:"domcontentloaded"});await expect(page.locator("canvas").first()).toHaveAttribute("data-ready","true",{timeout:120000});
  const cases=[
    ["johnnyNailBullet","goku","anti-air"],["johnnyNailBarrage","asta","cover-another-action"],["johnnyGoldenDrill","johnny","second-opportunity"],
    ["johnnyTrackingHole","ben","landing-trap"],["johnnyWormhole","sasuke","remote-pressure"],["johnnyCrossfire","goku","persistent-network"],
    ["johnnyTea","dio","emergency-reload"],["johnnySlowDancer","luffy","offensive-entry"],["johnnyGoldenTandem","xebec","independent-orders"]
  ];
  for(const mounted of [false,true])for(const [move,other,problem] of cases){
    const r=await page.evaluate(async({move,other,problem,mounted,label})=>{
      const l=window.arenaLab;l.reset("dojo","johnny",other);l.pause();const m=l.match,[a,b]=m.fighters;m.arena.mode="classico";
      a.x=300;b.x=problem==="second-opportunity"?1080:problem==="offensive-entry"?600:problem==="independent-orders"?415:700;a.facing=1;b.facing=-1;a.meter=100;b.meter=100;
      if(problem==="emergency-reload")a.johnny.nails=0;
      if(mounted){a.attack("johnnySlowDancer");for(let t=0;t<220&&a.johnny.horse.phase!=="mounted";t++)m.step([{direction:0,down:false,pressed:[]},{direction:0,down:false,pressed:[]}]);for(let t=0;t<100&&!a.canStartSpecial(move);t++)m.step([{direction:0,down:false,pressed:[]},{direction:0,down:false,pressed:[]}]);}
      const n=()=>({direction:0,down:false,pressed:[]}),canvas=document.querySelector("canvas"),chunks=[],stream=canvas.captureStream(60),rec=new MediaRecorder(stream,{mimeType:"video/webm",videoBitsPerSecond:1800000});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
      const photos=[];const photoAt=({johnnyNailBullet:[7,14,25],johnnyNailBarrage:[9,15,25],johnnyGoldenDrill:[17,30,60],johnnyTrackingHole:[26,100,140],johnnyWormhole:[10,16,28],johnnyCrossfire:[12,20,35],johnnyTea:[14,27,40],johnnySlowDancer:[24,42,72],johnnyGoldenTandem:[8,35,45]})[move];
      const hp=[a.health,b.health],ammo=a.johnny.nails,calls=[],samples=[],hits=[],costs=[];let maxHoles=0,maxExits=0,gyroFrames=0,horseFrames=0;
      const order=(id,t)=>{const accepted=a.attack(id);calls.push({id,t,accepted});return accepted;};order(move,0);
      for(let t=0;t<270;t++){
        const i=n(),j=n(),gap=Math.abs(b.x-a.x);
        if(problem==="anti-air"){if(t===0)j.pressed=["jump"];if(t<30)j.direction=-1;if(t===12){i.up=true;i.pressed=["light"];}if(t===33)order("johnnyNailBullet",t);}
        else if(problem==="second-opportunity"){
          if(t===10)j.pressed=["jump"];if(t>45&&b.x<1180)j.direction=1;if(t===65){i.down=true;i.pressed=["heavy"];}if(t===100)order("johnnyWormhole",t);
        }else if(problem==="landing-trap"){
          i.nailHeld=t<20||t>=40&&t<58||t>=80&&t<98;if(t===40||t===80||t===120)order("johnnyTrackingHole",t);if(t===126)i.pressed=["heavy"];if(t===170)order("johnnyTrackingHole",t);if(t===176)i.pressed=["medium"];if(t<100)j.direction=-1;if(t===90||t===160)j.pressed=["jump"];
        }else {
          if(gap>105)j.direction=Math.sign(a.x-b.x);if(gap<160&&t%33===0)j.pressed=["medium"];if(problem==="remote-pressure"&&t===20)j.pressed=["jump"];
          if(problem==="cover-another-action"){if(t===5)i.pressed=["light"];if(t===28)order("johnnyTea",t);}
          if(problem==="remote-pressure"){if(t===18)i.pressed=["medium"];if(t===30){i.up=true;i.pressed=["light"];}if(t===75)order("johnnyWormhole",t);}
          if(problem==="persistent-network"){if(t===12)i.pressed=["heavy"];if(t===32){i.up=true;i.pressed=["medium"];}if(t===44)order("johnnyNailBullet",t);if(t===48){i.up=true;i.pressed=["dash"];}if(t===70)order("johnnyTea",t);}
          if(problem==="emergency-reload"){i.nailHeld=t<34;if(t===5){i.up=true;i.pressed=["medium"];}if(t===38)order("johnnyNailBullet",t);}
          if(problem==="offensive-entry"){if(t>42&&t<95)i.direction=1;if(t===55)order("stand_medium",t);if(t===85)order("crouch_heavy",t);}
          if(problem==="independent-orders"){if(t===5)i.pressed=["light"];if(t===23)order("johnnyNailBullet",t);if(t===40){i.down=true;i.pressed=["medium"];}if(t===65)order("johnnyWormhole",t);if(t===85){i.down=true;i.pressed=["heavy"];}}
        }
        await new Promise(requestAnimationFrame);const at=performance.now();m.step([i,j]);l.renderer.tick(m);l.renderer.draw(m);costs.push(performance.now()-at);
        maxHoles=Math.max(maxHoles,a.johnny.powers.holes.length);maxExits=Math.max(maxExits,a.johnny.field.exits.length);gyroFrames+=Number(a.johnny.assist.phase==="action");horseFrames+=Number(a.johnny.horse.phase==="mounted");hits.push(...m.hits.map(h=>({at:t,move:h.move,attacker:h.attacker,damage:h.damage,blocked:h.blocked})));
        if([14,23,42,96,160,269].includes(t))samples.push({t,nails:a.johnny.nails,state:a.state,assist:a.johnny.assist.phase,horse:a.johnny.horse.phase,health:[a.health,b.health],positions:[a.x,b.x]});
        const c=canvas.getContext("2d");c.fillStyle="#101c2ddd";c.fillRect(160,660,960,35);c.fillStyle="#efe0b8";c.font="13px monospace";c.textAlign="center";c.fillText(`8.1 COMPARAÇÃO · ${label.toUpperCase()} · ${mounted?"MONTADO":"CHÃO"} · ${problem}`,640,683);if(photoAt.includes(t))photos.push({t,png:canvas.toDataURL()});
      }
      const png=canvas.toDataURL();await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());const video=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});costs.sort((a,b)=>a-b);
      return {photos,label,move,other,problem,mounted,calls,samples,hits,maxHoles,maxExits,gyroFrames,horseFrames,damageDealt:hp[1]-b.health,damageTaken:hp[0]-a.health,initialNails:ammo,spent:a.johnny.ammo.spent,finalNails:a.johnny.nails,source:"real engine and renderer, identical scripted opponent/input policies, normal contact rules",p95:costs[Math.floor(costs.length*.95)],png,video};
    },{move,other,problem,mounted,label});
    const name=`${label}-${mounted?"mounted":"ground"}-${move}`;writeFileSync(out+"/"+name+".webm",Buffer.from(r.video.split(",")[1],"base64"));writeFileSync(out+"/"+name+".png",Buffer.from(r.png.split(",")[1],"base64"));for(const f of r.photos)writeFileSync(out+"/"+name+"-f"+f.t+".png",Buffer.from(f.png.split(",")[1],"base64"));const{video,png,photos,...report}=r;writeFileSync(out+"/"+name+".json",JSON.stringify(report,null,2));expect(r.calls[0].accepted,`${move} mounted=${mounted}`).toBe(true);
  }
});
