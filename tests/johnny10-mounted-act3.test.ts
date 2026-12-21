import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyAct3BodyCel} from '../src/engine/johnny-act3';
import {johnnyMountedPose,johnnyBodyYOffset} from '../src/render/johnny-horse-animations';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';const[a,b]=m.fighters;
 a.x=side===1?300:980;b.x=side===1?1100:180;a.facing=side;b.facing=-side;a.meter=100;const s=a.johnny!;
 Object.assign(s.horse,{phase:'mounted',remaining:300,x:a.x,y:a.y,facing:side,spin:120});
 const step=(i:Partial<InputFrame>={})=>m.step([{...neutral(),...i},neutral()]);const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s,q:s.arsenal.spatial,step,ticks};
}
describe('10.0 mounted ACT3 — a rider, one horse and bounded spatial limbs',()=>{
 it.each([1,-1])('Mounted Remote Shot keeps the rider vulnerable and allows the horse to move, facing %s',side=>{
  const q=setup(side),x=q.a.x;q.b.x=q.a.x+side*300;expect(q.a.attack('johnnyTrackingHole')).toBe(true);q.ticks(10,{direction:side as 1|-1});
  expect(q.s.horse.phase).toBe('mounted');expect((q.a.x-x)*side).toBeGreaterThan(0);expect(johnnyAct3BodyCel(q.a)).toBeUndefined();expect(q.a.hurtboxes().length).toBeGreaterThan(0);expect(q.a.invulnerable).toBe(false);expect(johnnyMountedPose(q.a)?.clip).toMatch(/^horseAct3Pose/);
  q.step({pressed:['heavy']});expect(q.q.remotes[0].part).toBe('hand');expect(q.q.remotes[0].fired).toBe(false);expect(q.s.ammo.spent).toBe(1);q.ticks(13);expect(q.s.ammo.spent).toBe(2);expect(q.s.horse.phase).toBe('mounted');
 });
 it('a late second arm remains hidden on the rider until its spatial appearance retracts',()=>{
  const q=setup();q.b.x=q.a.x+300;q.a.attack('johnnyTrackingHole');q.ticks(8);q.step({pressed:['light']});q.ticks(19);q.step({pressed:['heavy']});
  expect(q.q.upper!.orders).toBe(2);const end=q.q.upper!.returnAt;expect(end).toBeGreaterThanOrEqual(q.q.upper!.age+17);
  q.ticks(13);expect(johnnyMountedPose(q.a)?.clip).toBe('horseAct3Pose3');q.ticks(30);expect(q.q.upper).toBeNull();expect(q.q.remotes).toHaveLength(0);expect(q.a.state).toBe('idle');
 });
 it('Mounted Remote Shot cannot add a third manual arm or use ACT4',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(8);q.step({pressed:['light']});q.ticks(13);q.step({pressed:['light']});q.ticks(13);q.step({pressed:['heavy']});
  expect(q.q.upper?.orders??2).toBe(2);expect(q.s.ammo.spent).toBeLessThanOrEqual(3);expect(q.s.powers.tusk?.act).not.toBe(4);expect(q.m.capture).toBeUndefined();
 });
 it('a rear manifestation outside the bounded reach still fails without a free shot',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(10);q.step({pressed:['heavy']});expect(q.q.remotes).toHaveLength(0);expect(q.q.upper!.orders).toBe(0);expect(q.s.ammo.spent).toBe(1);
 });
 it.each([1,-1])('Dimensional Dismount has mounted anticipation, a complete short descent and a vulnerable ground return, facing %s',side=>{
  const q=setup(side);q.a.attack('johnnyWormhole');q.ticks(5);expect(q.s.horse.phase).toBe('mounted');expect(johnnyMountedPose(q.a)?.clip).toMatch(/^horseAct3Pose/);
  q.step();expect(q.s.horse.phase).toBe('leaving');expect(q.s.horse.fall).toBe(8);expect(q.s.horse.fallTotal).toBe(8);const y=johnnyBodyYOffset(q.a);expect(y).toBe(-70);
  q.ticks(4);expect(johnnyBodyYOffset(q.a)).toBeGreaterThan(y);expect(q.q.shell!.age).toBe(6);q.ticks(10);expect(johnnyAct3BodyCel(q.a)).toBe(-1);expect(q.a.hurtboxes()).toHaveLength(0);
  q.ticks(30);expect(q.s.horse.phase).not.toBe('mounted');expect(q.q.shell).toBeNull();expect(q.a.hurtboxes().length).toBeGreaterThan(0);expect(q.a.state).toBe('idle');expect(q.s.ammo.spent).toBe(1);
 });
 it.each(['johnnyTrackingHole','johnnyWormhole','johnnyCrossfire'])('interruption releases mounted spatial state for %s',move=>{
  const q=setup();q.a.attack(move);q.ticks(5);q.a.setState('hitstun');q.a.stun=30;q.ticks(8);expect(q.q.upper).toBeNull();expect(q.q.shell).toBeNull();expect(q.q.remotes).toHaveLength(0);expect(q.a.state).toBe('hitstun');expect(q.m.capture).toBeUndefined();
 });
 it.each([1,-1])('Moving Hole Pursuit keeps the saddle and uses hands instead of a duplicate torso, facing %s',side=>{
  const q=setup(side);q.a.attack('johnnyCrossfire');q.ticks(10);expect(q.q.omni!.mounted).toBe(true);expect(q.q.omni!.exits).toHaveLength(3);expect(q.s.horse.phase).toBe('mounted');q.step({pressed:['heavy']});
  const r=q.q.remotes[0];expect(r.part).toBe('hand');expect(r.direction).toBe(Math.sign(q.b.x-r.x));q.ticks(7);expect(johnnyAct3BodyCel(q.a)).toBeUndefined();expect(johnnyMountedPose(q.a)?.clip).toMatch(/^horseAct3Pose/);expect(q.a.hurtboxes().length).toBeGreaterThan(0);
 });
 it('the mounted intake follows the real moving rider without moving its ground exits instantly',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(10);const o=q.q.omni!,x=q.a.x,entry=o.entryX,exit=q.s.field.exits[0].x;q.ticks(10,{direction:1});
  expect(q.a.x).toBeGreaterThan(x);expect(o.entryX-entry).toBeCloseTo(q.a.x-x,1);expect(Math.abs(q.s.field.exits[0].x-exit)).toBeLessThanOrEqual(16.01);expect(o.life).toBeLessThan(240);
 });
 it.each(['johnnyTrackingHole','johnnyWormhole','johnnyCrossfire'])('snapshots restore the exact mounted transition for %s',move=>{
  const q=setup();q.a.attack(move);q.ticks(7);const copy=restore(snapshot(q.m));
  for(let t=0;t<90;t++){const i={...neutral(),...(t===10?{pressed:['light' as const]}:{})};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
});
