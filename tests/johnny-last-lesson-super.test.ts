import {describe,it,expect} from "vitest";
import {Match} from "../src/engine/combat";
import {characters,type CharacterId} from "../src/engine/characters";
import {neutral,type InputFrame} from "../src/engine/types";
import {snapshot,restore,hashState} from "../src/engine/state";
import {johnnyScene,cleanupJohnnyScene} from "../src/engine/johnny-scenes";
import {johnnySuperTotalDamage,johnnySuperDuration} from "../src/engine/johnny-scene-data";
import {requestJohnnyAssist} from "../src/engine/johnny-assist";
import {spawnTrackingHole} from "../src/engine/johnny-powers";
import {emitJohnnyNail} from "../src/engine/johnny-ammo";
import {johnnySceneCamera} from "../src/render/johnny-scene-fx";

function setup(other:CharacterId="samurai",side=1){
  const m=new Match(characters.johnny,{training:true,arenaId:"dojo",arenaMode:"classico"},characters[other]);m.phase="fight";
  const [a,b]=m.fighters;a.x=side===1?300:980;b.x=a.x+side*300;a.facing=side;b.facing=-side;a.meter=100;
  const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
  const ticks=(n:number)=>{for(let t=0;t<n;t++)step();};
  const connect=()=>{expect(a.attack("johnnyInfiniteRotation")).toBe(true);for(let t=0;t<110&&!johnnyScene(m);t++)step();expect(johnnyScene(m)).toBeTruthy();return johnnyScene(m)!;};
  return {m,a,b,s:a.johnny!,step,ticks,connect};
}
describe("Arigato Gyro — narrative memory never replaces real combat confirmation",()=>{
  it.each(["goku","asta","yuta","xebec","dio","ben","luffy","sasuke","johnny"] as CharacterId[])("plays every act against the actual %s and releases at 18–20 seconds",other=>{
    const q=setup(other),s=q.connect(),before=q.b.health,actors=new Set<string>(),phases=new Set<string>(),contacts=new Set<string>();
    for(let t=0;t<1250&&johnnyScene(q.m);t++){
      phases.add(s.phase);for(const a of s.story.actors)actors.add(a.id);
      expect(new Set(s.story.actors.map(a=>a.id)).size).toBe(s.story.actors.length);
      if(s.phase!=="release"&&s.age<700)expect(q.b.health).toBe(before);
      if(s.story.memory)expect(s.story.actors.some(a=>a.id==="valentine")||s.age>=300).toBe(true);
      q.step();for(const hit of q.m.hits){expect(hit.victim).toBe(1);expect(hit.move).toMatch(/^johnnySuper:/);expect(contacts.has(hit.move)).toBe(false);contacts.add(hit.move);}
    }
    expect(johnnyScene(q.m)).toBeFalsy();expect(q.s.lastSuper?.reason).toBe("finished");
    expect(q.s.lastSuper?.damage).toBe(johnnySuperTotalDamage);expect(contacts.size).toBe(10);
    expect(q.s.lastSuper!.clock).toBeGreaterThanOrEqual(18*60);expect(q.s.lastSuper!.clock).toBeLessThanOrEqual(20*60);
    expect(actors).toEqual(new Set(["valentine","d4c","gyro","ballBreaker","horse"]));
    for(const phase of ["battle","ballBreaker","fall","silence","lesson","horse","rupture","reveal","ora","heavy","ora2","thanks","rotation","release"])expect(phases.has(phase),phase).toBe(true);
    expect(q.b.data.id).toBe(other);expect(q.b.state).not.toBe("grabbed");expect(q.a.state).not.toBe("cinematic");expect(q.s.nails).toBe(9);
  });
  it.each([1,-1])("an emergency nail at zero ammo is exclusive to the paid Super, side %s",side=>{
    const q=setup("samurai",side);q.s.nails=0;expect(q.a.attack("johnnyNailBullet")).toBe(false);
    q.connect();expect(q.s.nails).toBe(0);expect(q.s.ammo.spent).toBe(0);expect(q.s.ammo.emergency).toBe(1);expect(q.a.meter).toBe(0);
    expect(emitJohnnyNail(q.a,{kind:"infinite",move:"johnnyInfiniteRotation",cast:q.s.cast,x:300,y:529,previousX:300,previousY:529,vx:24,vy:0,life:60,direction:side})).toBe(false);
    q.ticks(1250);expect(q.s.nails).toBe(0);expect(q.s.ammo.emergency).toBe(1);
  });
  it.each(["block","miss","interrupt"])("%s never captures or damages an unconfirmed target",kind=>{
    const q=setup();q.a.attack("johnnyInfiniteRotation");
    if(kind==="interrupt"){q.ticks(5);q.a.setState("hitstun");q.a.stun=120;}
    for(let t=0;t<160;t++){
      if(kind==="miss"){q.b.y=280;q.b.vy=0;}
      q.step({},kind==="block"?{direction:1}:{});expect(johnnyScene(q.m)).toBeFalsy();
    }
    expect(q.b.health).toBe(1000);expect(q.b.state).not.toBe("grabbed");
    expect(q.s.ammo.spent).toBe(kind==="interrupt"?0:1);
  });
  it("freezes real balls, holes and horse duration, then resumes their exact confirmed state",()=>{
    const q=setup();requestJohnnyAssist(q.a,"spiral");q.ticks(26);spawnTrackingHole(q.a,700,undefined,true);
    q.s.horse.phase="mounted";q.s.horse.remaining=280;q.s.horse.facing=1;
    const scene=q.connect(),saved=structuredClone(scene.suspended);
    for(let t=0;t<1200&&johnnyScene(q.m);t++)q.step();
    expect(q.s.powers.balls).toEqual(saved.powers.balls);expect(q.s.powers.holes).toEqual(saved.powers.holes);
    expect(q.s.horse.remaining).toBe(saved.horse.remaining);expect(q.s.assist).toEqual(saved.assist);
    expect(q.s.gyro).toEqual(saved.gyro);expect(q.s.nails).toBe(9);expect(q.a.x).toBe(scene.from[0]);
  });
  it.each(["ko","round","stage","state","timeout"])("cleanup is safe and idempotent on %s",reason=>{
    const q=setup(),s=q.connect();q.ticks(260);
    if(reason==="ko")q.a.health=0;
    else if(reason==="round")q.m.phase="roundEnd";
    else if(reason==="stage")q.m.arena.level++;
    else if(reason==="state")q.a.setState("idle");
    else s.clock=1321;
    q.step();const state=snapshot(q.m);cleanupJohnnyScene(q.m,s,"again");expect(snapshot(q.m)).toEqual(state);
    expect(johnnyScene(q.m)).toBeFalsy();expect(q.b.state).not.toBe("grabbed");expect(q.a.state).not.toBe("cinematic");expect(q.s.field.remote).toBeNull();
  });
  it.each([100,333,440,555,620,850,1040,1120])("snapshot at narrative frame %s replays the same actors, damage and release",at=>{
    const q=setup("yuta"),s=q.connect();while(s.age<at)q.step();
    let copy=restore(snapshot(q.m));
    for(let i=0;i<100;i++){
      q.step();copy.step([neutral(),neutral()]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
      if(i===40)copy=restore(snapshot(copy));
    }
    expect(johnnySuperDuration).toBe(1140);
  });
  it.each([40,350,440,560,630,860,1040])("camera at frame %s keeps the floor and complete bodies inside the viewport",at=>{
    const q=setup(),s=q.connect();while(s.age<at)q.step();const camera=johnnySceneCamera(q.m)!;
    const feet=(s.floor-camera.y)*camera.scale+360;
    expect(feet).toBeGreaterThan(580);expect(feet).toBeLessThan(620);
    expect((s.floor-150-camera.y)*camera.scale+360).toBeGreaterThan(160);
    const half=640/camera.scale;expect(camera.x-half).toBeGreaterThanOrEqual(0);expect(camera.x+half).toBeLessThanOrEqual(1280);
  });
});
