import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {Match} from "../src/engine/combat";
import {characters} from "../src/engine/characters";
import {neutral,type InputFrame,overlaps} from "../src/engine/types";
import {snapshot,restore,hashState} from "../src/engine/state";
import {spawnTrackingHole} from "../src/engine/johnny-powers";
import {johnnyOccludedBody,johnnySpatialBodyHurtboxes,deflectJohnnyNetworkNail} from "../src/engine/johnny-network";
import {requestJohnnyAssist} from "../src/engine/johnny-assist";
import {interceptJohnnyProjectiles,johnnyGoldenSkin} from "../src/engine/johnny-tactics";
import {emitJohnnyNail} from "../src/engine/johnny-ammo";

function setup(side=1){
  const m=new Match(characters.johnny,{training:true,arenaId:"dojo",arenaMode:"classico"},characters.dio);
  m.phase="fight";const [a,b]=m.fighters;
  a.x=side===1?200:1080;b.x=a.x+side*650;a.facing=side;b.facing=-side;a.meter=100;
  const s=a.johnny!;
  const step=(input:Partial<InputFrame>={})=>m.step([{...neutral(),...input},neutral()]);
  const ticks=(n:number,input:Partial<InputFrame>={})=>{for(let i=0;i<n;i++)step(input);};
  return {m,a,b,s,step,ticks};
}
describe("The Final Lesson — real resource and spatial decisions",()=>{
  it.each([1,-1])("a second Nail Execution needs a fresh press and independently chosen aim, side %s",side=>{
    const q=setup(side);q.a.attack("johnnyNailBullet");q.ticks(6);
    expect(q.s.ammo.spent).toBe(0);q.step();expect(q.s.ammo.spent).toBe(1);
    q.ticks(6);q.step({up:true,pressed:["light"]});q.ticks(5);
    expect(q.s.ammo.spent).toBe(2);
    expect(q.s.shots.at(-1)!.vy).toBeLessThan(0);
    q.ticks(35,{nailHeld:true});expect(q.s.ammo.spent).toBe(2);
    expect(q.a.state).toBe("idle");
  });
  it("holding the initial shot is finite and never authorizes a second shot",()=>{
    const q=setup();q.a.attack("johnnyNailBullet");q.ticks(60,{nailHeld:true});
    expect(q.s.ammo.spent).toBe(1);expect(q.a.state).toBe("idle");
  });
  it("ACT2 supports three unique finite holes and refuses a fourth",()=>{
    const q=setup();[380,480,580,680].forEach(x=>spawnTrackingHole(q.a,x));
    expect(q.s.powers.holes).toHaveLength(3);
    expect(new Set(q.s.powers.holes.map(h=>h.id)).size).toBe(3);
    q.ticks(440);expect(q.s.powers.holes).toHaveLength(0);
  });
  it("holding J during Hunting Ground creates another paid seed instead of reactivating a hole",()=>{
    const q=setup();spawnTrackingHole(q.a,420,undefined,true);
    q.a.attack("johnnyTrackingHole");q.ticks(36,{nailHeld:true});q.ticks(40);
    expect(q.s.ammo.spent).toBe(1);expect(q.s.powers.holes).toHaveLength(2);
  });
  it.each([1,-1])("four ACT3 exits persist after recovery and accept a manual second route, side %s",side=>{
    const q=setup(side);q.a.attack("johnnyCrossfire");q.ticks(70);
    expect(q.a.state).toBe("idle");expect(q.s.field.exits).toHaveLength(4);
    expect(q.s.field.network.maze?.releaseCount).toBe(1);
    q.step({up:true,pressed:["heavy"]});q.ticks(25);
    expect(q.s.ammo.spent).toBe(2);
    expect(q.s.field.network.maze?.releaseCount).toBe(2);
    expect(q.s.field.exits.find(e=>e.id===q.s.field.network.lastExit)?.role).toBe("low");
    expect(q.m.capture).toBeUndefined();
  });
  it("a recursive route keeps one live nail ID, one debit and at most three transports",()=>{
    const q=setup();q.a.attack("johnnyCrossfire");q.ticks(22);
    const p=q.s.shots.find(p=>p.networkPasses===1)!;
    expect(p).toBeTruthy();const id=p.id;
    q.step({up:true,pressed:["dash"]});q.ticks(24);
    expect(q.s.field.network.transports).toBe(2);
    expect(q.s.ammo.spent).toBe(1);
    expect(q.s.shots.filter(p=>p.id===id).length).toBeLessThanOrEqual(1);
    q.step({up:true,pressed:["dash"]});q.ticks(20);
    expect(q.s.field.network.transports).toBe(3);
  });
  it.each([1,-1])("occluded ACT3 flesh has no old hurtbox, while the remaining body and remote flesh are exposed, side %s",side=>{
    const q=setup(side);q.a.attack("johnnyWormhole");q.ticks(23,{up:true});
    const cut=johnnyOccludedBody(q.a)!;expect(cut).toBeTruthy();
    const main=johnnySpatialBodyHurtboxes(q.a,[{x:q.a.x-36,y:q.a.y-70,w:73,h:65}]);
    expect(main.length).toBeGreaterThan(0);expect(main.some(b=>overlaps(b,cut))).toBe(false);
    const r=q.s.field.remote!;expect(r).toBeTruthy();
    expect(q.a.hurtboxes().some(b=>overlaps(b,{x:r.x,y:r.y,w:10,h:10}))).toBe(true);
    expect(q.a.invulnerable).toBe(false);
  });
  it("a second exposed manifestation pays a separate nail and keeps its final warning",()=>{
    const q=setup();spawnTrackingHole(q.a,500,undefined,true);
    q.a.attack("johnnyWormhole");q.ticks(18);
    expect(q.s.ammo.spent).toBe(1);
    const x=q.s.field.remote?.x;q.step({pressed:["medium"]});
    q.ticks(6);expect(q.s.ammo.spent).toBe(1);q.ticks(3);
    expect(q.s.ammo.spent).toBe(2);expect(q.s.field.remote?.x).not.toBe(x);
    q.ticks(60);expect(q.s.field.remote).toBeNull();expect(q.a.state).toBe("idle");
  });
  it("Absolute Territory returns Johnny's controls while Gyro still performs the ordered action",()=>{
    const q=setup();q.s.nails=0;q.a.attack("johnnyGoldenTandem");
    q.ticks(5);q.step({pressed:["medium"]});q.ticks(14);
    expect(q.a.state).toBe("idle");expect(q.s.assist.phase).toBe("action");
    expect(q.a.attack("stand_light")).toBe(true);q.ticks(12);
    expect(q.s.powers.balls.some(b=>b.phase==="flight"||b.phase==="orbit")).toBe(true);
    expect(q.s.ammo.spent).toBe(0);expect(q.s.powers.balls).toHaveLength(2);
  });
  it("Zeppeli Repulse is a physical eight-frame response even when both balls are returning",()=>{
    const q=setup();q.b.x=q.a.x+85;q.s.nails=0;
    for(const b of q.s.powers.balls){b.phase="return";b.x=900;b.y=450;}
    expect(q.a.attack("johnnyGoldenTandem")).toBe(true);
    q.ticks(8);expect(q.b.health).toBeLessThan(1000);expect(q.s.ammo.spent).toBe(0);
    expect(q.s.powers.balls.every(b=>b.phase!=="available")).toBe(true);
  });
  it("Tea completes frame fourteen and cancellation grants no fractional next unit",()=>{
    const q=setup();q.s.nails=0;q.a.attack("johnnyTea");q.ticks(13);
    expect(q.s.nails).toBe(0);q.step();expect(q.s.nails).toBe(1);
    q.ticks(4);q.step({direction:-1});q.ticks(12);
    expect(q.s.nails).toBe(1);expect(q.s.reload.phase).toBe("off");
  });
  it("Golden Skin reduces only one manually timed eligible hit, with no combo escape",()=>{
    const q=setup();requestJohnnyAssist(q.a,"guard");q.ticks(18);
    const move=characters.samurai.moves.stand_light;
    expect(johnnyGoldenSkin(q.a,move)).toBe(.4);
    expect(johnnyGoldenSkin(q.a,move)).toBe(1);
    q.s.assist.launched=false;q.a.combo=1;
    expect(johnnyGoldenSkin(q.a,move)).toBe(1);
    q.a.combo=0;expect(johnnyGoldenSkin(q.a,{...move,super:true})).toBe(1);
  });
  it("heavy nails contest finite ordinary projectiles and never erase a Super",()=>{
    const q=setup();emitJohnnyNail(q.a,{move:"johnnyGoldenDrill",kind:"drill",x:450,y:500,previousX:430,previousY:500,vx:22,vy:0,direction:1,life:40});
    const knife=(id:number,superMove=false)=>({id,owner:1,move:superMove?"fakeSuper":"knives",x:450,y:500,previousX:450,previousY:500,vx:-9,vy:0,facing:-1,age:0,life:30,sprite:0,damage:50,stun:14,blockstun:10});
    q.m.projectiles.push(knife(900));interceptJohnnyProjectiles(q.m);
    expect(q.m.projectiles).toHaveLength(0);expect(q.s.shots[0].clashes).toBe(1);
    for(let i=0;i<3;i++){q.m.projectiles.push(knife(901+i));interceptJohnnyProjectiles(q.m);}
    expect(q.m.projectiles).toHaveLength(1);
    q.b.data={...q.b.data,superMoves:{fakeSuper:{...characters.samurai.moves.stand_light,super:true}}};
    q.s.shots[0].clashes=0;q.m.projectiles=[knife(902,true)];interceptJohnnyProjectiles(q.m);
    expect(q.m.projectiles).toHaveLength(1);
  });
  it.each(["johnnyCrossfire","johnnyWormhole","johnnyGoldenTandem","johnnyTea"])("snapshot/restore preserves the live %s controller",id=>{
    const q=setup();q.s.nails=6;q.a.attack(id);q.ticks(26);
    const copy=setup();restore(snapshot(q.m),copy.m);expect(hashState(snapshot(copy.m))).toBe(hashState(snapshot(q.m)));
    for(let t=0;t<170;t++){
      const input:Partial<InputFrame>=t===32?{up:true,pressed:["heavy"]}:{};
      q.step(input);copy.step(input);expect(hashState(snapshot(copy.m)),`frame ${t}`).toBe(hashState(snapshot(q.m)));
    }
  });
  it("all forty-three approved sprite files remain byte-identical to the baseline",()=>{
    const baseline=JSON.parse(readFileSync("docs/characters/johnny/evidence/rework-v8/before.json","utf8"));
    expect(baseline.approvedArt).toHaveLength(43);
    for(const item of baseline.approvedArt)expect(createHash("sha256").update(readFileSync(item.file)).digest("hex"),item.file).toBe(item.sha256);
  });
  it.each([1,-1])("two paid physical banks redirect the original live nails, side %s",side=>{
    const q=setup(side);q.a.attack("johnnyNailBarrage");q.ticks(5);q.step({pressed:["medium"]});
    expect(q.s.assist.slots).toHaveLength(2);q.ticks(23);
    const twice=q.s.shots.find(p=>p.deflections===2);expect(twice?.id).toBe(1);expect(twice?.spinInteractions).toBe(2);q.ticks(77);
    expect(q.s.tactics.redirects).toBe(2);expect(q.s.ammo.spent).toBe(1);
    expect(q.s.powers.balls).toHaveLength(2);expect(q.s.shots).toHaveLength(0);
  });
  it.each([false,true])("Golden Return requires a manually armed returning ball (%s)",armed=>{
    const q=setup();emitJohnnyNail(q.a,{move:"johnnyGoldenDrill",kind:"drill",x:450,y:500,previousX:430,previousY:500,vx:22,vy:0,direction:1,life:38});
    const p=q.s.shots[0],id=p.id,life=p.life;
    const ball=q.s.powers.balls[0];Object.assign(ball,{phase:"return",returnArmed:armed,returnAge:19,x:440,y:500,previousX:450,previousY:500,nailRedirected:false});
    deflectJohnnyNetworkNail(q.a,ball);
    expect(q.s.tactics.redirects).toBe(armed?1:0);expect(q.s.ammo.spent).toBe(1);expect(p.id).toBe(id);expect(p.life).toBe(life);
    if(armed){expect(p.vx).toBe(-20);expect(p.deflections).toBe(1);deflectJohnnyNetworkNail(q.a,ball);expect(p.deflections).toBe(1);}
  });
  it.each([1,-1])("Golden Return is reachable through normal player orders, side %s",side=>{
    const q=setup(side);q.a.x=side===1?300:980;q.b.x=q.a.x+side*800;
    q.a.attack("johnnyGoldenTandem");
    let redirected=false,originalId=0;
    for(let t=0;t<140;t++){
      const input:Partial<InputFrame>={};if(t===4)input.pressed=["heavy"];
      if(t===42)expect(q.a.attack("johnnyGoldenDrill")).toBe(true);
      if(t===54){input.direction=-side as -1|1;input.pressed=["light"];}
      q.step(input);
      if(q.s.shots.length&&!originalId)originalId=q.s.shots[0].id;
      const p=q.s.shots.find(p=>p.redirected);if(p){redirected=true;expect(p.id).toBe(originalId);expect(p.vx*side).toBeLessThan(0);break;}
    }
    expect(redirected).toBe(true);expect(q.s.ammo.spent).toBe(1);
  });
  it("a spent nail or one with three previous Spin interactions cannot be redirected",()=>{
    for(const spent of [false,true]){
      const q=setup();emitJohnnyNail(q.a,{move:"johnnyGoldenDrill",kind:"drill",x:450,y:500,previousX:430,previousY:500,vx:22,vy:0,direction:1,life:38});
      Object.assign(q.s.shots[0],{pierced:spent,spinInteractions:spent?0:3});
      const b=q.s.powers.balls[0];Object.assign(b,{phase:"return",returnArmed:true,returnAge:19,x:440,y:500,previousX:450,previousY:500,nailRedirected:false});
      deflectJohnnyNetworkNail(q.a,b);expect(q.s.tactics.redirects).toBe(0);
    }
  });
  it("Whirling Fortress intercepts at most three eligible projectiles on real contact",()=>{
    const q=setup(),ball=q.s.powers.balls[0];Object.assign(ball,{phase:"orbit",x:450,y:500,projectilesStopped:0});
    const knife=(id:number,x=450)=>({id,owner:1,move:"knives",x,y:500,previousX:x,previousY:500,vx:-9,vy:0,facing:-1,age:0,life:30,sprite:0,damage:20,stun:14,blockstun:10});
    q.m.projectiles.push(knife(800,800));interceptJohnnyProjectiles(q.m);expect(ball.projectilesStopped).toBe(0);expect(q.m.projectiles).toHaveLength(1);
    for(let i=0;i<4;i++){q.m.projectiles=[knife(900+i)];interceptJohnnyProjectiles(q.m);expect(q.m.projectiles.length).toBe(i<3?0:1);}
    expect(ball.projectilesStopped).toBe(3);expect(ball.phase).toBe("orbit");
  });
});
