import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyAct3BodyCel,johnnyAct3Mask,johnnyRemoteBox} from '../src/engine/johnny-act3';
import {johnnySpatialBodyHurtboxes} from '../src/engine/johnny-network';
import {interceptJohnnyProjectiles} from '../src/engine/johnny-tactics';
import {spawnTrackingHole} from '../src/engine/johnny-powers';
import {emitJohnnyNail} from '../src/engine/johnny-ammo';
import {transportArsenalNail} from '../src/engine/johnny-spatial-arsenal';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const[a,b]=m.fighters;a.x=side===1?220:1060;b.x=a.x+side*520;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={})=>m.step([{...neutral(),...i},neutral()]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i);};
 return {m,a,b,s:a.johnny!,q:a.johnny!.arsenal.spatial,step,ticks};
}
describe('ACT3: authored body, manual origins and finite moving surfaces',()=>{
 it.each([1,-1])('Upper Half pays its self-shot and only fires on a manual warned order, side %s',side=>{
  const q=setup(side);expect(q.a.attack('johnnyTrackingHole')).toBe(true);q.ticks(10);
  expect(q.q.upper).not.toBeNull();expect(q.q.minePlan).toBeNull();expect(q.q.mines).toHaveLength(0);
  expect(q.s.ammo.spent).toBe(1);expect(q.q.remotes).toHaveLength(0);expect(johnnyAct3BodyCel(q.a)).toBe(5);
  q.step({pressed:['heavy']});const r=q.q.remotes[0];expect(r.part).toBe('torso');expect(r.direction).toBe(-side);expect(r.fired).toBe(false);
  q.ticks(10);expect(q.s.ammo.spent).toBe(1);q.ticks(2);expect(r.fired).toBe(true);expect(q.s.ammo.spent).toBe(2);
  expect(q.b.health).toBeLessThan(q.b.data.health);expect(r.y-36).toBeGreaterThan(q.b.y-120);expect(q.m.capture).toBeUndefined();expect(q.m.cinematicActive).toBe(false);
 });
 it('uses six different body cels and leaves the legs exposed',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');const cels=new Set<number|undefined>();
  for(let t=0;t<11;t++){q.step();cels.add(johnnyAct3BodyCel(q.a));}expect(cels.size).toBe(6);
  const flesh=johnnySpatialBodyHurtboxes(q.a,[{x:q.a.x-35,y:q.a.y-78,w:70,h:78}]);
  expect(flesh.length).toBeGreaterThan(0);expect(flesh.every(b=>b.y>=q.a.y-24)).toBe(true);expect(q.a.invulnerable).toBe(false);
  q.ticks(60);expect(q.a.state).toBe('idle');expect(johnnyAct3Mask(q.a)).toBeUndefined();
 });
 it('caps Upper Half at three manual emissions without automatic attacks',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(9);
  for(let t=0;t<90;t++){const p=q.q.upper; q.step(p&&p.orders<3&&p.age>=9+p.orders*13?{pressed:['light']}:{});}
  expect(q.s.ammo.spent).toBe(4);expect(q.q.remotes.length).toBeLessThanOrEqual(2);q.ticks(80);expect(q.s.ammo.spent).toBe(4);expect(q.q.upper).toBeNull();
 });
 it('reuses a real prepared ACT2 surface without creating a new nail',()=>{
  const q=setup();q.a.attack('johnnyNailBarrage');q.ticks(8);q.step({pressed:['medium']});q.ticks(45);
  expect(q.s.arsenal.mortars[0].surface).toBe(true);q.s.nails=0;q.a.setState('idle');const spent=q.s.ammo.spent;
  expect(q.a.attack('johnnyTrackingHole')).toBe(true);q.ticks(12);expect(q.q.upper?.prepared).toBe(true);expect(q.s.ammo.spent).toBe(spent);
  q.step({pressed:['light']});expect(q.q.remotes).toHaveLength(0);
 });
 it('requires an existing supported origin for an elevated hand',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(9);q.step({up:true,pressed:['light']});expect(q.q.remotes).toHaveLength(0);
  spawnTrackingHole(q.a,q.a.x+200,undefined,true);q.step({up:true,pressed:['light']});expect(q.q.remotes).toHaveLength(1);expect(q.q.remotes[0].y).toBeLessThan(q.a.y-100);
 });
 it('remote flesh can be punished before release and the interrupted order never fires',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(9);q.step({pressed:['light']});q.ticks(5);
  const r=q.q.remotes[0],box=johnnyRemoteBox(r);expect(q.a.hurtboxes().some(b=>b.x===box.x)).toBe(true);
  expect(q.m.applyCompanionContact(q.b,{startup:0,active:1,recovery:0,damage:20,stun:18,blockstun:8,push:0,launch:0,rank:1,level:'mid',box,cancels:[]},'remoteCheck',box,-1)).toBeDefined();
  q.ticks(30);expect(q.q.remotes).toHaveLength(0);expect(q.s.ammo.spent).toBe(1);expect(johnnyAct3Mask(q.a)).toBeUndefined();
 });
 it('conceals the whole body for a finite window, then restores vulnerable flesh',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(10);expect(johnnyAct3BodyCel(q.a)).toBe(5);expect(q.a.hurtboxes().length).toBeGreaterThan(0);
  q.ticks(3);expect(johnnyAct3BodyCel(q.a)).toBe(-1);expect(q.a.hurtboxes()).toHaveLength(0);expect(q.a.invulnerable).toBe(false);
  q.ticks(12);expect(johnnyAct3BodyCel(q.a)).not.toBe(-1);expect(q.a.hurtboxes().length).toBeGreaterThan(0);
  q.ticks(25);expect(q.a.state).toBe('idle');expect(q.q.shell).toBeNull();
 });
 it('severs only one small projectile intersecting the opening, without cancelling heavy or distant shots',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(7);
  const knife=(id:number,x=q.a.x,damage=20)=>({id,owner:1,move:'knife',x,y:q.a.y-30,previousX:x+5,previousY:q.a.y-30,vx:-5,vy:0,facing:-1,age:0,life:30,sprite:0,damage,stun:14,blockstun:8});
  q.m.projectiles.push(knife(1),knife(2),knife(3,q.a.x+350),knife(4,q.a.x,100));interceptJohnnyProjectiles(q.m);
  expect(q.m.projectiles).toHaveLength(3);interceptJohnnyProjectiles(q.m);expect(q.m.projectiles).toHaveLength(3);expect(q.q.shell?.cut).toBe(true);
 });
 it('prepared escape warns its destination and moves only once during return',()=>{
  const q=setup();spawnTrackingHole(q.a,q.a.x+270,undefined,true);q.a.attack('johnnyWormhole');q.ticks(9);const x=q.a.x;
  q.step({down:true,pressed:['medium']});expect(q.q.shell?.escape?.x).toBe(x+270);q.ticks(10);expect(q.a.x).toBe(x);
  q.ticks(6);expect(q.a.x).toBe(x+270);q.ticks(50);expect(q.a.x).toBe(x+270);expect(q.a.state).toBe('idle');
 });
 it('can delay the exit four ticks once without resetting its duration',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(9);q.step({down:true,pressed:['heavy']});expect(q.q.shell?.returnAt).toBe(26);
  q.step({down:true,pressed:['heavy']});expect(q.q.shell?.returnAt).toBe(26);q.ticks(60);expect(q.q.shell).toBeNull();
 });
 it.each(['hitstun','blockstun','grabbed','grabbing','ko'] as const)('cannot enter evasion from %s',state=>{
  const q=setup();q.a.setState(state);q.a.stun=50;expect(q.a.attack('johnnyWormhole')).toBe(false);expect(q.a.attack('johnnyTrackingHole')).toBe(false);
 });
 it('moves three supported holes without firing, then pins a chosen manual origin',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);expect(q.q.omni?.exits).toHaveLength(3);expect(q.s.ammo.spent).toBe(1);
  const e=q.s.field.exits[0],x=e.x;q.ticks(23);expect(e.x).toBeGreaterThan(x);expect(e.motion?.surface).toBe('ground');expect(q.q.remotes).toHaveLength(0);expect(q.s.ammo.spent).toBe(1);
  q.step({up:true,pressed:['light']});const r=q.q.remotes[0],pin=e.x;q.ticks(8);expect(e.x).toBe(pin);expect(r.fired).toBe(false);
  q.ticks(5);expect(r.fired).toBe(true);expect(q.s.ammo.spent).toBe(2);q.ticks(260);expect(q.q.omni).toBeNull();expect(q.s.field.exits).toHaveLength(0);
 });
 it('visible hand/torso origins never overlap and the root head stays concealed until retraction',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);q.step({pressed:['light']});
  for(let t=0;t<55;t++){
   q.step(t===16?{up:true,pressed:['heavy']}:{});
   const visible=q.q.remotes.filter(r=>r.age>=6);expect(visible.length).toBeLessThanOrEqual(1);
   if(visible.length)expect(johnnyAct3BodyCel(q.a)).toBe(5);
  }
  expect(johnnyAct3BodyCel(q.a)).toBeUndefined();expect(q.q.remotes).toHaveLength(0);
 });
 it('a false hand retracts before release without another nail charge',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);q.step({pressed:['light']});q.ticks(3);q.step({pressed:['dash']});q.ticks(30);
  expect(q.q.feints).toBe(1);expect(q.s.ammo.spent).toBe(1);expect(q.b.health).toBe(q.b.data.health);
 });
 it('routing preserves the paid nail ID, lifetime and finite collision budget',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(32);const o=q.q.omni!;
  emitJohnnyNail(q.a,{move:'johnnyGoldenDrill',kind:'drill',cast:q.s.cast,x:o.entryX,y:o.entryY,previousX:o.entryX-10,previousY:o.entryY,vx:28,vy:0,direction:1,life:40,arsenal:{type:'cannon',budget:4,power:100,radius:8,contest:10,lastPulse:'',holdVx:0}});
  const p=q.s.shots.pop()!,spent=q.s.ammo.spent;expect(transportArsenalNail(q.a,p,{x:o.entryX-5,y:o.entryY-5,w:10,h:10})).toBe(true);q.ticks(10);
  const r=q.s.shots.find(n=>n.id===p.id)!;expect(r.life).toBeLessThan(40);expect(r.arsenal?.budget).toBeLessThanOrEqual(4);expect(q.s.ammo.spent).toBe(spent);
 });
 it.each([{x:1210,y:530,vx:20},{x:65,y:530,vx:-20},{x:500,y:20,vx:20},{x:500,y:610,vx:20}])('rejects an off-arena recursive entrance without paying Spin: %j',point=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(32);const o=q.q.omni!,before={x:o.entryX,y:o.entryY,meter:q.a.meter};
  emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,...point,previousX:point.x,previousY:point.y,vy:0,direction:1,life:60});
  q.step({up:true,pressed:['dash']});expect(o.recursions).toBe(0);expect(o.entryX).toBe(before.x);expect(o.entryY).toBe(before.y);expect(q.a.meter).toBe(before.meter);
 });
 it.each(['johnnyTrackingHole','johnnyWormhole','johnnyCrossfire'])('snapshot/replay and KO clean %s',move=>{
  const q=setup();q.a.attack(move);q.ticks(10);q.step({pressed:['light']});const copy=restore(snapshot(q.m));
  for(let t=0;t<80;t++){const i={...neutral(),...(t===8?{up:true,pressed:['medium'] as InputFrame['pressed']}:{} )};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(q.m))).toBe(hashState(snapshot(copy)));}
  q.a.health=0;q.step();expect(q.a.johnny!.arsenal.spatial.upper).toBeNull();expect(q.a.johnny!.arsenal.spatial.shell).toBeNull();expect(q.a.johnny!.arsenal.spatial.omni).toBeNull();expect(q.a.johnny!.arsenal.spatial.remotes).toHaveLength(0);
 });
});
