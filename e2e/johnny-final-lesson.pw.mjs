import {test,expect} from "@playwright/test";
import {mkdirSync,writeFileSync} from "node:fs";
const out=process.env.MSFD_JOHNNY_V8_EVIDENCE_DIR??"deployment/msfd-work/johnny-v8-visual";
mkdirSync(out,{recursive:true});let page8;
test.beforeAll(async({browser})=>{test.setTimeout(240000);page8=await browser.newPage({viewport:{width:1440,height:1100}});page8.on("pageerror",e=>console.error("BROWSER",e.message));await page8.goto("./art/arenas.html",{waitUntil:"domcontentloaded"});await expect(page8.locator("canvas").first()).toHaveAttribute("data-ready","true",{timeout:180000});});
test.afterAll(async()=>{await page8?.close();});
function save(result,name){
  for(const p of result.photos??[])writeFileSync(out+"/"+p.name+".png",Buffer.from(p.data.split(",")[1],"base64"));
  for(const v of result.videos??[])writeFileSync(out+"/"+v.name+".webm",Buffer.from(v.data.split(",")[1],"base64"));
  const {photos,videos,...data}=result;writeFileSync(out+"/"+name+".json",JSON.stringify(data,null,2));
}

test("8.0 compares Johnny's new body poses with his approved body at the same world scale",async()=>{
  const result=await page8.evaluate(()=>{
    const sheets=window.arenaLab.renderer.yutaSheets,board=document.createElement("canvas");board.width=1440;board.height=650;
    const c=board.getContext("2d");c.fillStyle="#1b2735";c.fillRect(0,0,1440,650);c.imageSmoothingEnabled=false;
    for(const [name,row,label] of [["movement-v1",0,"Corpo aprovado"],["final-lesson-acting-v8",1,"Atuação · mesma escala corporal"]]){
      const im=sheets.get("johnny/"+name+".png");c.fillStyle="#f4dfa8";c.font="16px monospace";c.fillText(label,20,row*320+30);
      for(let i=0;i<6;i++){c.save();c.beginPath();c.rect(i*240,row*320+40,240,270);c.clip();c.drawImage(im,i*256,0,256,256,i*240-264,row*320-390,768,768);c.restore();}
    }
    return {photos:[{name:"johnny-body-scale-comparison",data:board.toDataURL()}]};
  });save(result,"body-scale");
});
test("8.0 original narrative atlases have complete registered cels and clean alpha",async()=>{
  const result=await page8.evaluate(()=>{
    const sheets=window.arenaLab.renderer.yutaSheets,board=document.createElement("canvas");board.width=1280;board.height=960;
    const c=board.getContext("2d");c.fillStyle="#152335";c.fillRect(0,0,1280,960);c.imageSmoothingEnabled=false;
    const names=["valentine-story","d4c-story","ball-breaker-story","final-lesson-acting","slow-dancer-lesson"],audit=[];
    names.forEach((name,row)=>{
      const im=sheets.get("johnny/"+name+"-v8.png");if(!im)throw Error("Missing registered atlas "+name);
      const w=name==="slow-dancer-lesson"?384:256,h=256,count=name==="slow-dancer-lesson"?6:12;
      const frames=[];c.fillStyle="#f1dfad";c.font="14px monospace";c.fillText(name,16,row*190+18);
      for(let i=0;i<count;i++){
        const px=im.getContext("2d").getImageData(i%6*w,Math.floor(i/6)*h,w,h).data;
        let top=h,bottom=-1,left=w,right=-1,semitransparent=0,opaque=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=px[(y*w+x)*4+3];if(a>0&&a<255)semitransparent++;if(a){opaque++;top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);}}
        frames.push({i,top,bottom,left,right,opaque,semitransparent});
        if(i<6)c.drawImage(im,i*w,0,w,h,20+i*208,row*190+25,w*.69,h*.60);
      }
      audit.push({name,frames});
    });
    return {audit,photos:[{name:"registered-narrative-atlases",data:board.toDataURL()}]};
  });save(result,"art-audit");
  for(const atlas of result.audit)for(const f of atlas.frames){expect(f.opaque,atlas.name+":"+f.i).toBeGreaterThan(100);expect(f.semitransparent).toBe(0);expect(f.top).toBeGreaterThan(0);expect(f.bottom).toBeLessThan(255);expect(f.left).toBeGreaterThan(0);expect(f.right).toBeLessThan(atlas.name==="slow-dancer-lesson"?383:255);}
});
test("8.0 records the complete uncut Final Lesson against three real opponents",async()=>{
  test.setTimeout(240000);const errors=[];page8.on("pageerror",e=>errors.push(e.message));
  await page8.locator("canvas").first().click({position:{x:20,y:200}});
  const result=await page8.evaluate(async()=>{
    const l=window.arenaLab,c=document.querySelector("canvas"),neutral=()=>({direction:0,down:false,pressed:[]}),photos=[],videos=[],rows=[];
    for(const [other,side] of [["goku",1],["yuta",-1],["asta",1]]){
      l.reset("dojo","johnny",other);l.pause();const m=l.match,[a,b]=m.fighters;
      m.arena.mode="classico";a.x=side===1?300:980;b.x=a.x+side*300;a.facing=side;b.facing=-side;a.meter=100;
      await l.sound.unlock();const destination=l.sound.context?.createMediaStreamDestination();
      if(destination){l.sound.master.connect(destination);l.sound.musicGain.connect(destination);}
      const chunks=[],stream=c.captureStream(60);if(destination)destination.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
      const rec=new MediaRecorder(stream,{mimeType:"video/webm"});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
      const started=a.attack("johnnyInfiniteRotation"),phases=[],counts={},seen=new Set();let frames=0,confirmed=false,confirmedAt=-1,duplicate=false;
      while(frames<1400){
        await new Promise(requestAnimationFrame);m.step([neutral(),neutral()]);l.sound.tick(m);l.renderer.tick(m);l.renderer.draw(m);frames++;
        const s=a.johnny.cinema;
        if(s){confirmed=true;if(confirmedAt<0)confirmedAt=frames;if(phases.at(-1)!==s.phase)phases.push(s.phase);
          const ids=s.story.actors.map(a=>a.id);duplicate ||= new Set(ids).size!==ids.length;
          const key=s.phase,at={battle:40,ballBreaker:166,fall:278,silence:350,lesson:440,horse:562,rupture:632,reveal:676,heavy:865,thanks:1040,rotation:1112}[key];
          if(at&&s.age>=at&&!seen.has(key)&&(other==="goku"||["reveal","heavy","thanks","rotation"].includes(key))){seen.add(key);photos.push({name:"super-"+other+"-"+key,data:c.toDataURL()});}
          for(const actor of s.story.actors)counts[actor.id]=(counts[actor.id]??0)+1;
        }
        if(confirmed&&!s)break;
      }
      await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());
      if(destination){l.sound.master.disconnect(destination);l.sound.musicGain.disconnect(destination);}
      const data=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});videos.push({name:"full-super-"+other,data});
      rows.push({other,side,started,confirmed,frames,confirmedAt,phases,counts,duplicate,last:a.johnny.lastSuper,victimState:b.state,nails:a.johnny.nails,health:b.health,audioTracks:stream.getAudioTracks().length,audioState:l.sound.state});
    }
    return {rows,photos,videos};
  });save(result,"three-full-supers");
  expect(errors).toEqual([]);for(const r of result.rows){expect(r.started).toBe(true);expect(r.confirmed).toBe(true);expect(r.audioTracks).toBe(1);expect(r.audioState).toBe("running");expect(r.last?.reason).toBe("finished");expect(r.last?.damage).toBe(431);expect(r.last.clock).toBeGreaterThanOrEqual(1080);expect(r.last.clock).toBeLessThanOrEqual(1200);expect(r.duplicate).toBe(false);expect(r.victimState).not.toBe("grabbed");for(const id of ["valentine","d4c","ballBreaker","gyro","horse"])expect(r.counts[id]).toBeGreaterThan(0);}
});

test("8.0 records nine ground and nine mounted specials in the real renderer",async()=>{
  test.setTimeout(240000);
  const result=await page8.evaluate(async()=>{
    const l=window.arenaLab,c=document.querySelector("canvas"),rows=[],photos=[],chunks=[],n=()=>({direction:0,down:false,pressed:[]});
    const stream=c.captureStream(60),rec=new MediaRecorder(stream,{mimeType:"video/webm"});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
    const moves=["johnnyNailBullet","johnnyNailBarrage","johnnyGoldenDrill","johnnyTrackingHole","johnnyWormhole","johnnyCrossfire","johnnyTea","johnnySlowDancer","johnnyGoldenTandem"];
    for(const mounted of [false,true])for(const id of moves){
      l.reset("dojo","johnny","goku");l.pause();const m=l.match,[a,b]=m.fighters;m.arena.mode="classico";a.x=330;b.x=800;a.facing=1;b.facing=-1;a.meter=100;
      if(id==="johnnyTea")a.johnny.nails=5;
      if(mounted){a.attack("johnnySlowDancer");for(let t=0;t<125&&a.johnny.horse.phase!=="mounted";t++)m.step([n(),n()]);for(let t=0;t<100&&!a.canStartSpecial(id);t++)m.step([n(),n()]);}
      const wasMounted=a.johnny.horse.phase==="mounted",started=a.attack(id),clips=new Set(),hits=[];
      for(let t=0;t<145;t++){
        await new Promise(requestAnimationFrame);const input=n();if(t===5&&id==="johnnyGoldenTandem")input.pressed=["medium"];if(t===5&&id==="johnnyNailBarrage")input.pressed=["medium"];
        m.step([input,n()]);l.renderer.tick(m);l.renderer.draw(m);
        const x=c.getContext("2d");x.fillStyle="#101c2ddd";x.fillRect(315,665,650,28);x.fillStyle="#eee0bb";x.font="14px monospace";x.textAlign="center";x.fillText("TREINO · "+(mounted?"MONTADO · ":"CHÃO · ")+id,640,684);
        clips.add(a.moveId);hits.push(...m.hits.map(h=>({move:h.move,damage:h.damage,blocked:h.blocked})));
        if(t===36)photos.push({name:(mounted?"mounted-":"ground-")+id,data:c.toDataURL()});
      }
      rows.push({id,mounted,wasMounted,started,spent:a.johnny.ammo.spent,clips:[...clips],hits,state:a.state});
    }
    await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());
    const data=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});
    return {rows,photos,videos:[{name:"nine-ground-nine-mounted-specials",data}]};
  });save(result,"eighteen-specials");for(const r of result.rows){expect(r.started,r.id).toBe(true);if(r.mounted)expect(r.wasMounted).toBe(true);expect(r.state).not.toBe("grabbed");}
});

test("8.0 records manual spatial decisions, finite ricochets, coverage and zero-ammo combat",async()=>{
  test.setTimeout(300000);
  const result=await page8.evaluate(async()=>{
    const l=window.arenaLab,c=document.querySelector("canvas"),rows=[],photos=[],chunks=[],n=()=>({direction:0,down:false,pressed:[]});
    const stream=c.captureStream(60),rec=new MediaRecorder(stream,{mimeType:"video/webm"});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
    const cases=["air-aim","crossfire-spread","crossfire-delay","two-ball-ricochet","golden-return","three-hunting-holes","remote-finger","split-torso","second-manifestation","four-exits","recursive-shot","portal-feint","whirling-fortress","tea-under-cover","zero-nails","two-horses","repulse-rushdown"];
    for(const name of cases){
      l.reset("dojo","johnny","dio");l.pause();const m=l.match,[a,b]=m.fighters;m.arena.mode="classico";a.x=300;b.x=950;a.meter=100;a.facing=1;b.facing=-1;
      const s=a.johnny;let start="johnnyNailBullet",maxHoles=0,maxExits=0,maxParts=0,maxTransports=0;const contacts=[];
      if(name.startsWith("crossfire")||name==="two-ball-ricochet"||name==="two-horses")start="johnnyNailBarrage";
      if(name==="golden-return"||name==="whirling-fortress"||name==="tea-under-cover"||name==="zero-nails"||name==="repulse-rushdown")start="johnnyGoldenTandem";
      if(name==="three-hunting-holes")start="johnnyTrackingHole";
      if(["remote-finger","split-torso","second-manifestation","portal-feint"].includes(name))start="johnnyWormhole";
      if(name==="four-exits"||name==="recursive-shot")start="johnnyCrossfire";
      if(name==="zero-nails")s.nails=0;if(name==="tea-under-cover")s.nails=3;
      if(name==="two-horses"){a.attack("johnnySlowDancer");for(let t=0;t<125&&s.horse.phase!=="mounted";t++)m.step([n(),n()]);for(let t=0;t<80&&s.assist.phase!=="absent";t++)m.step([n(),n()]);}
      if(name==="repulse-rushdown")b.x=395;
      const started=a.attack(start);
      for(let t=0;t<165;t++){
        const input=n(),rival=n();
        if(name==="air-aim"){input.up=true;if(t===0){b.setState("jump");b.vy=-10;}}
        if(name==="crossfire-spread")input.up=true;if(name==="crossfire-delay")input.direction=-1;
        if(name==="two-ball-ricochet"&&t===5)input.pressed=["medium"];
        if(name==="golden-return"){if(t===4)input.pressed=["heavy"];if(t===38)a.attack("johnnyGoldenDrill");if(t===50){input.direction=-1;input.pressed=["light"];}}
        if(name==="three-hunting-holes"){if(t<30)input.nailHeld=true;if(t===42||t===84)a.attack("johnnyTrackingHole");if(t>=42)input.nailHeld=true;}
        if(name==="split-torso")input.up=true;
        if(name==="second-manifestation"&&t===37)input.pressed=["medium"];
        if(name==="four-exits"){if(t===12){input.up=true;input.pressed=["heavy"];}if(t===70){input.up=true;input.pressed=["medium"];}}
        if(name==="recursive-shot"&&t===37){input.up=true;input.pressed=["dash"];}
        if(name==="portal-feint"&&t===18)input.pressed=["dash"];
        if((name==="whirling-fortress"||name==="tea-under-cover")&&t===4)input.pressed=["medium"];
        if(name==="tea-under-cover"&&t===25)a.attack("johnnyTea");
        if(name==="zero-nails"){if(t===25)a.attack("stand_light");if(t===54){input.down=true;input.pressed=["medium"];}}
        if(name==="repulse-rushdown"){if(t<15)rival.direction=-1;if(t===12)rival.pressed=["light"];}
        await new Promise(requestAnimationFrame);m.step([input,rival]);l.renderer.tick(m);l.renderer.draw(m);
        maxHoles=Math.max(maxHoles,s.powers.holes.length);maxExits=Math.max(maxExits,s.field.exits.length);maxParts=Math.max(maxParts,s.field.remote?1:0);maxTransports=Math.max(maxTransports,s.field.network.transports);
        contacts.push(...m.hits.map(h=>({frame:t,move:h.move,damage:h.damage,blocked:h.blocked})));
        const x=c.getContext("2d");x.fillStyle="#101c2ddd";x.fillRect(340,665,600,28);x.fillStyle="#eee0bb";x.font="14px monospace";x.textAlign="center";x.fillText("TREINO · DECISÃO MANUAL · "+name,640,684);
        if(t===(name==="golden-return"?84:40))photos.push({name:"network-"+name,data:c.toDataURL()});
      }
      rows.push({name,started,maxHoles,maxExits,maxParts,maxTransports,spent:s.ammo.spent,redirects:s.tactics.redirects,contacts,nails:s.nails,state:a.state});
    }
    await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());
    const data=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});
    return {rows,photos,videos:[{name:"seventeen-manual-network-examples",data}]};
  });save(result,"network-examples");for(const r of result.rows)expect(r.started,r.name).toBe(true);
  const row=name=>result.rows.find(r=>r.name===name);
  expect(row("golden-return").redirects).toBeGreaterThan(0);expect(row("golden-return").spent).toBe(1);
  expect(row("two-ball-ricochet").redirects).toBe(2);expect(row("four-exits").maxExits).toBe(4);expect(row("three-hunting-holes").maxHoles).toBe(3);
  expect(row("recursive-shot").maxTransports).toBe(2);expect(row("zero-nails").spent).toBe(0);
});

test("8.0 records complete moving BOT matches against eight opponents from both seats and modes",async()=>{
  test.setTimeout(1200000);
  for(const mode of ["classico","interativo"])for(const seat of [0,1])for(const other of ["goku","asta","yuta","xebec","dio","ben","luffy","sasuke"]){
    const result=await page8.evaluate(async({other,seat,mode})=>{
      const l=window.arenaLab,c=document.querySelector("canvas"),bots=l.beginBotMatch(other,731,mode,seat),m=l.match,positions=[new Set(),new Set()],chunks=[];
      const stream=c.captureStream(30),rec=new MediaRecorder(stream,{mimeType:"video/webm"});rec.ondataavailable=e=>chunks.push(e.data);rec.start();let frames=0;
      while(m.phase!=="finished"&&frames<45000){
        await new Promise(requestAnimationFrame);
        for(let k=0;k<12&&m.phase!=="finished";k++){m.step(bots.map(b=>b.sample(m)));l.renderer.tick(m);frames++;m.fighters.forEach((f,i)=>positions[i].add(Math.round(f.x/10)));}
        l.renderer.draw(m);const x=c.getContext("2d");x.fillStyle="#101c2ddd";x.fillRect(230,665,820,28);x.fillStyle="#eee0bb";x.font="13px monospace";x.textAlign="center";x.fillText(`BOTS · SIMULAÇÃO 12× · Johnny P${seat+1} × ${other} · ${mode} · seed 731`,640,684);
      }
      await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());
      const data=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});
      const name=`bot-${other}-p${seat+1}-${mode}`;return {other,seat,mode,frames,phase:m.phase,wins:m.wins,positions:positions.map(s=>s.size),videos:[{name,data}]};
    },{other,seat,mode});save(result,`bot-${other}-p${seat+1}-${mode}`);expect(result.phase).toBe("finished");expect(Math.min(...result.positions)).toBeGreaterThan(2);
  }
});
