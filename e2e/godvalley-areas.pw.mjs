import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = process.env.MSFD_GOD_EVIDENCE_DIR ?? "docs/arenas/evidencias/godvalley-porto";
test("normal training controls push the opponent through the rocky port, deck and ship interior",async({page})=>{
  test.setTimeout(240000);await mkdir(out,{recursive:true});const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("./",{waitUntil:"domcontentloaded"});await page.locator("#training").click();await page.locator("#character-xebec").check();await page.locator("#confirm-character").click();await page.locator("#opponent-goku").check();await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select","godvalley");await page.selectOption("#arena-mode","caotico");await page.locator("#fight").click();await expect(page.locator("#app")).toHaveAttribute("data-screen","fight",{timeout:180000});
  const canvas=page.locator("canvas").first();await page.keyboard.press("Enter");await expect(canvas).toHaveAttribute("data-intro-stage","none",{timeout:30000});
  for(const area of ["port","deck","hold"]){
    for(let n=0;n<35 && await canvas.getAttribute("data-god-area")!==area;n++) {
      const actor=Number(await canvas.getAttribute("data-root-x")), rival=Number(await canvas.getAttribute("data-rival-x"));
      if(rival-actor>95) { await page.keyboard.down("d"); await page.waitForTimeout(230); await page.keyboard.up("d"); }
      else { await page.keyboard.press("l"); await page.waitForTimeout(900); }
    }
    await expect(canvas).toHaveAttribute("data-god-area",area,{timeout:8000});await expect(canvas).toHaveAttribute("data-god-travel","-1",{timeout:8000});await shot(page,`${area}-jogo-publicado`);
  }
  expect(errors).toEqual([]);
});
async function open(page) {
  await mkdir(out, { recursive: true }); await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready","true",{timeout:180000}); await page.evaluate(()=>window.arenaLab.pause());
}
async function shot(page,name) { await page.locator("canvas").first().screenshot({path:`${out}/${name}.png`}); }
async function record(page,name,ticks,input) {
  const data=await page.evaluate(async ({ticks,input})=>{
    const lab=window.arenaLab,chunks=[],stream=document.querySelector("canvas").captureStream(24),recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8"});
    const done=new Promise(resolve=>recorder.onstop=()=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.readAsDataURL(new Blob(chunks,{type:"video/webm"}));stream.getTracks().forEach(t=>t.stop());});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.start();
    for(let n=0;n<ticks;n+=2){lab.advance(2,n===0?input:undefined);await new Promise(r=>setTimeout(r,30));}
    recorder.stop();return done;
  },{ticks,input}); await writeFile(`${out}/${name}.webm`,Buffer.from(data,"base64"));
}

test("naval cannon impacts disappear completely without leaving anything on the floor",async({page})=>{
  test.setTimeout(240000);await open(page);
  for(const area of ["port","deck","hold"]){
    const before=await page.evaluate(area=>{const l=window.arenaLab;l.reset("godvalley","goku");l.godArea(area);l.eventKind("naval-cannon");const m=l.match;m.fighters[0].x=l.eventInfo().x;m.fighters[1].x=1200;return JSON.stringify(m.arena.god.objects);},area);
    await shot(page,`${area}-canhao-antes`);await record(page,`${area}-canhao-sem-residuos`,330);await shot(page,`${area}-canhao-piso-limpo`);
    const result=await page.evaluate(()=>{const m=window.arenaLab.match;return{terrain:m.arena.terrain,objects:JSON.stringify(m.arena.god.objects),hp:m.fighters[0].health,broken:m.arena.god.deckBroken};});
    expect(result.terrain).toEqual([]);expect(result.objects).toBe(before);expect(result.hp).toBe(988);expect(result.broken).toBe(false);
  }
});
test("final art keeps the approved port, attached rock source and bare Uchiha floor",async({page})=>{
  test.setTimeout(240000);await open(page);
  await page.evaluate(()=>{const l=window.arenaLab;l.reset("godvalley","xebec");l.godArea("port");});await shot(page,"porto-final-intacto");
  await page.evaluate(()=>{const l=window.arenaLab;l.eventKind("cliff-rockfall");l.match.fighters[0].x=370;l.match.fighters[1].x=1200;});await record(page,"porto-final-desmoronamento",300);await shot(page,"porto-final-apos-rocha");
  await page.evaluate(()=>{const l=window.arenaLab;l.reset("godvalley","xebec");l.godArea("deck");l.eventKind("naval-cannon");l.advance(l.eventInfo().timing.preparation+l.eventInfo().timing.warning+1);});await shot(page,"canhao-origem-final");
  const performance=await page.evaluate(()=>{
    const l=window.arenaLab,proof=[];
    for(const area of ["island","port","deck","hold"]){l.reset("godvalley","xebec");l.godArea(area);l.advance(5);const times=[];
      for(let n=0;n<160;n++){const start=window.performance.now();l.renderer.draw(l.match);times.push(window.performance.now()-start);}times.sort((a,b)=>a-b);proof.push({area,p95:times[Math.floor(times.length*.95)],maximum:times.at(-1)});
    }return proof;
  });await writeFile(`${out}/desempenho.json`,JSON.stringify(performance,null,2));
  await page.evaluate(()=>{const l=window.arenaLab;l.reset("uchiha","sasuke");l.eventKind("roof-collapse");l.advance(l.eventInfo().impactAt+120);});
  expect(await page.evaluate(()=>window.arenaLab.match.arena.terrain.some(t=>t.kind==="rubble"))).toBe(false);
  await page.locator("canvas").first().screenshot({path:"docs/arenas/evidencias/uchiha-estrutura/ruinas-sem-entulho-sobreposto.png"});
  const resources=await page.evaluate(()=>window.performance.getEntriesByType("resource").map(r=>r.name));expect(resources.some(url=>/godvalley-(coast|underpier|collapse)\.png/.test(url))).toBe(false);
});
test("God Valley follows the rocky port, gangplank and hatch in both directions through combat recoil",async({page})=>{
  test.setTimeout(360000); const errors=[];page.on("pageerror",e=>errors.push(e.message)); await open(page);
  await page.evaluate(()=>{const l=window.arenaLab;l.reset("godvalley","xebec");l.match.arena.nextEventAt=1e6;}); await shot(page,"ilha-intacta"); const proof=[];
  for(const [to,x,name] of [["port",1160,"descida-ao-porto"],["deck",1150,"embarque"],["hold",1040,"escotilha"],["deck",1110,"retorno-conves"],["port",120,"retorno-porto"],["island",120,"retorno-ilha"]]){
    const before=await page.evaluate(x=>{const m=window.arenaLab.match;m.arena.god.cooldown=0;m.fighters[1].x=x;m.fighters[0].x=x-(x<640?-1:1)*85;m.fighters[0].setState("idle");m.fighters[0].buffer.clear();m.arena.nextEventAt=1e6;window.arenaLab.advance(1,{direction:0,down:false,pressed:["heavy"]});for(let n=0;n<100&&!m.arena.god.transition;n++)window.arenaLab.advance(1);return{hp:m.fighters.map(f=>f.health),meter:m.fighters.map(f=>f.meter),timer:m.timer,round:m.round};},x);
    await shot(page,`${name}-acesso`);await record(page,name,90);
    const result=await page.evaluate(()=>{const m=window.arenaLab.match;return{area:m.arena.god.area,travel:!!m.arena.god.transition,hp:m.fighters.map(f=>f.health),meter:m.fighters.map(f=>f.meter),round:m.round,timer:m.timer};});
    expect(result.area).toBe(to);expect(result.travel).toBe(false);expect(result.hp).toEqual(before.hp);expect(result.meter).toEqual(before.meter);expect(result.round).toBe(before.round);expect(result.timer).toBe(before.timer);proof.push({to,...result}); await shot(page,`${name}-chegada`);
  }
  const requested=await page.evaluate(()=>performance.getEntriesByType("resource").map(r=>r.name));expect(requested.some(url=>/godvalley-(coast|underpier|collapse)\.png/.test(url))).toBe(false);
  expect(errors).toEqual([]);await writeFile(`${out}/acessos.json`,JSON.stringify({proof,errors},null,2));
});
test("God Valley events have physical damage, visible origins and persistent local consequences",async({page})=>{
  test.setTimeout(420000);const errors=[];page.on("pageerror",e=>errors.push(e.message));await open(page);const proof=[];
  for(const [area,kind] of [["island","cliff-rockfall"],["port","cliff-rockfall"],["port","pier-collapse"],["port","cargo-roll"],["deck","naval-cannon"],["deck","deck-collapse"],["hold","cargo-roll"],["island","valley-collapse"]]){
    const info=await page.evaluate(({area,kind})=>{const l=window.arenaLab;l.reset("godvalley","luffy");l.godArea(area);l.eventKind(kind);l.match.fighters[0].x=kind==="cargo-roll"?640:l.eventInfo().x;l.match.fighters[1].x=1200;return l.eventInfo();},{area,kind});
    let age=0;
    for(const [phase,target] of [["origem",1],["aviso",info.timing.preparation+20],["acao",info.impactAt-12],["impacto",info.impactAt+1],["consequencia",info.impactAt+112]]){await page.evaluate(n=>window.arenaLab.advance(n),target-age);age=target;await shot(page,`${area}-${kind}-${phase}`);}
    const result=await page.evaluate(()=>{const l=window.arenaLab,m=l.match,before=JSON.stringify(m.arena);l.renderer.draw(m);const readOnly=before===JSON.stringify(m.arena);m.temporal.activate(0);l.advance(30);const frozen=before===JSON.stringify(m.arena);m.temporal.finish();return{hp:m.fighters.map(f=>f.health),area:m.arena.god.area,readOnly,frozen,terrain:m.arena.terrain.map(t=>t.kind)};});
    expect(result.readOnly).toBe(true);expect(result.frozen).toBe(true);if(kind!=="valley-collapse")expect(result.hp[0]).toBeLessThan(1000);else expect(result.hp).toEqual([1000,1000]);
    if(kind==="pier-collapse")expect(result.area).toBe("port");if(kind==="deck-collapse")expect(result.area).toBe("hold");proof.push({area,kind,...result});
    for(const camera of [{x:640,y:360,scale:.5},{x:20,y:-160,scale:.6,angle:.12},{x:1240,y:750,scale:.65,angle:-.12}])expect((await page.evaluate(c=>window.arenaLab.coverageScene(c),camera)).transparent).toBe(0);
    await page.evaluate(({area,kind})=>{const l=window.arenaLab;l.reset("godvalley","luffy");l.godArea(area);l.eventKind(kind);l.match.fighters[0].x=kind==="cargo-roll"?640:l.eventInfo().x;l.match.fighters[1].x=1200;},{area,kind});await record(page,`${area}-${kind}`,info.impactAt+112);
  }
  expect(errors).toEqual([]);await writeFile(`${out}/eventos.json`,JSON.stringify({proof,errors},null,2));
});
test("all nine Supers finish in every God Valley region with readable camera coverage",async({page})=>{
  test.setTimeout(420000);await open(page);const proof=[];
  for(const area of ["island","port","deck","hold"])for(const fighter of ["samurai","dio","goku","luffy","sasuke","kaneki","ben","xebec","asta"]){
    const result=await page.evaluate(({area,fighter})=>{
      const l=window.arenaLab;l.reset("godvalley",fighter);l.godArea(area);const m=l.match,f=m.fighters[0];m.arena.nextEventAt=1e6;f.x=530;m.fighters[1].x=640;f.meter=f.meterMaximum;if(f.omnitrix)f.omnitrix.active=f.omnitrix.selected="echoEcho";
      l.advance(1,{direction:0,down:false,pressed:["ultimate"]});const started=f.state==="attack";
      for(let n=0;n<1700;n++){m.step([{direction:0,down:false,pressed:[]},{direction:0,down:false,pressed:[]}]);l.renderer.tick(m);if(n%12===0)l.renderer.draw(m);if(n>80&&!m.cinematicActive&&f.state==="idle")break;}
      l.renderer.draw(m);return{area,fighter,started,restored:!m.cinematicActive&&!m.capture,finite:m.fighters.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.y))};
    },{area,fighter});expect(result.started).toBe(true);expect(result.restored).toBe(true);expect(result.finite).toBe(true);proof.push(result);if(fighter==="sasuke")await shot(page,`${area}-apos-super`);
  }
  await writeFile(`${out}/supers.json`,JSON.stringify(proof,null,2));
});
