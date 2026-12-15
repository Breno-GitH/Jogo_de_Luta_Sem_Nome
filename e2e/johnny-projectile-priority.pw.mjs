import {test,expect} from "@playwright/test";
import {mkdirSync,writeFileSync} from "node:fs";
const out=process.env.MSFD_JOHNNY_V8_EVIDENCE_DIR??"deployment/msfd-work/johnny-v8-visual";
test("Final Lesson projectile priority requires physical contact and stays within frame budget",async({page})=>{
  test.setTimeout(180000);mkdirSync(out,{recursive:true});await page.goto("./art/arenas.html",{waitUntil:"domcontentloaded"});await expect(page.locator("canvas").first()).toHaveAttribute("data-ready","true",{timeout:120000});
  const result=await page.evaluate(async()=>{
    const l=window.arenaLab,c=document.querySelector("canvas"),n=()=>({direction:0,down:false,pressed:[]}),rows=[],photos=[],costs=[],chunks=[];
    const stream=c.captureStream(60),rec=new MediaRecorder(stream,{mimeType:"video/webm"});rec.ondataavailable=e=>chunks.push(e.data);rec.start();
    for(const other of ["johnny","dio"]){
      l.reset("dojo","johnny",other);l.pause();const m=l.match,[a,b]=m.fighters;m.arena.mode="classico";a.x=300;b.x=900;a.facing=1;b.facing=-1;a.meter=b.meter=100;
      const started=[a.attack("johnnyGoldenDrill"),b.attack(other==="johnny"?"johnnyNailBullet":"knives_light")];let clashes=0,enemyProjectilesAfterCrossing=0;
      for(let t=0;t<150;t++){
        await new Promise(requestAnimationFrame);const at=performance.now();m.step([n(),n()]);l.renderer.tick(m);l.renderer.draw(m);if(t>10)costs.push(performance.now()-at);
        clashes=Math.max(clashes,...a.johnny.shots.map(p=>p.clashes??0));
        if(t===32)enemyProjectilesAfterCrossing=m.projectiles.length;
        const x=c.getContext("2d");x.fillStyle="#101c2ddd";x.fillRect(200,665,880,28);x.fillStyle="#eee0bb";x.font="13px monospace";x.textAlign="center";x.fillText(other==="johnny"?"TREINO · MESMA ALTURA · PRIORIDADE FINITA DA UNHA PESADA":"TREINO · ALTURAS DIFERENTES · FACAS CONTINUAM NA TRAJETÓRIA",640,684);
        if(t===28)photos.push({name:"projectile-priority-"+other,data:c.toDataURL()});
      }
      rows.push({other,started,clashes,enemyProjectilesAfterCrossing,spent:a.johnny.ammo.spent});
    }
    await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});stream.getTracks().forEach(t=>t.stop());
    const video=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));});costs.sort((a,b)=>a-b);
    return {rows,photos,video,performance:{samples:costs.length,median:costs[Math.floor(costs.length*.5)],p95:costs[Math.floor(costs.length*.95)],max:costs.at(-1),unit:"ms for one simulation + animation + draw",fpsMeasured:false}};
  });
  writeFileSync(out+"/physical-projectile-priority.webm",Buffer.from(result.video.split(",")[1],"base64"));for(const p of result.photos)writeFileSync(out+"/"+p.name+".png",Buffer.from(p.data.split(",")[1],"base64"));
  const {video,photos,...report}=result;writeFileSync(out+"/projectile-priority.json",JSON.stringify(report,null,2));
  expect(result.rows.every(r=>r.started.every(Boolean))).toBe(true);expect(result.rows[0].clashes).toBe(1);expect(result.rows[0].spent).toBe(1);expect(result.rows[1].clashes).toBe(0);expect(result.rows[1].enemyProjectilesAfterCrossing).toBeGreaterThan(0);expect(result.performance.p95).toBeLessThan(16.7);
});
