import {describe,it,expect} from 'vitest';
import {arsenalCase} from './helpers/johnny9-regression';
import {neutral} from '../src/engine/types';
import {johnnySpinningClawBox} from '../src/engine/johnny-act1';
import {interceptJohnnyProjectiles} from '../src/engine/johnny-tactics';
import {snapshot,restore,hashState} from '../src/engine/state';
const held={nailHeld:true};
function claw(side=1,range=95){
 const q=arsenalCase(side);q.s.nails=0;q.b.x=q.a.x+range*side;q.a.input={...neutral(),...held};expect(q.a.attack('johnnyNailBullet')).toBe(true);return q;
}
describe('ACT1 tap, held physical cut and finite defensive contact',()=>{
 it.each([1,-1])('zero-ammunition Spinning Claw hits once without emitting, facing %s',side=>{
  const q=claw(side);const hits=[];for(let t=0;t<55;t++){q.step(held);hits.push(...q.m.hits.filter(h=>h.move.startsWith('johnnySpinningClaw:')));}
  expect(hits).toHaveLength(1);expect(hits[0].damage).toBeGreaterThan(0);expect(q.s.shots).toHaveLength(0);expect(q.s.ammo.spent).toBe(0);expect(q.s.nails).toBe(0);expect(q.a.state).toBe('idle');
 });
 it('the same cut whiffs at range and cannot create a paid Quick Draw continuation',()=>{
  const q=claw(1,320);q.ticks(11,held);q.step({...held,pressed:['light']});q.ticks(45,held);
  expect(q.b.health).toBe(q.b.data.health);expect(q.s.ammo.spent).toBe(0);expect(q.s.shots).toHaveLength(0);
 });
 it('a valid guard blocks the physical cut',()=>{
  const q=claw(1,70);const hits=[];for(let t=0;t<30;t++){q.step(held,{direction:1});hits.push(...q.m.hits.filter(h=>h.move.startsWith('johnnySpinningClaw:')));}
  expect(hits).toHaveLength(1);expect(hits[0].blocked).toBe(true);expect(q.s.ammo.spent).toBe(0);
 });
 it('interruption during anticipation prevents the cut without spending ammunition',()=>{
  const q=claw();q.ticks(7,held);q.a.setState('hitstun');q.a.stun=22;q.ticks(40,held);
  expect(q.b.health).toBe(q.b.data.health);expect(q.s.arsenal.plan).toBeNull();expect(q.s.ammo.spent).toBe(0);
 });
 it('the shared phase clock reports contact only during the actual finger-cut window',()=>{
  const q=claw(1,650);q.ticks(7,held);expect(q.a.stateFrame).toBeLessThan(q.a.move!.startup);
  q.step(held);expect(q.a.stateFrame).toBe(q.a.move!.startup);expect(johnnySpinningClawBox(q.a)).toBeDefined();
  q.ticks(5,held);expect(q.a.stateFrame).toBeGreaterThanOrEqual(q.a.move!.startup+q.a.move!.active);expect(johnnySpinningClawBox(q.a)).toBeUndefined();
  q.ticks(25,held);expect(q.a.state).toBe('idle');
 });
 it('only one intersecting light projectile can be cut during the short physical window',()=>{
  const q=claw(1,650);q.ticks(8,held);const box=johnnySpinningClawBox(q.a)!;expect(box).toBeDefined();
  const knife=(id:number)=>({id,owner:1,move:'knife_light',x:box.x+30,y:box.y+20,previousX:box.x+40,previousY:box.y+20,vx:-9,vy:0,facing:-1,age:0,life:30,sprite:0,damage:20,stun:14,blockstun:10});
  q.m.projectiles.push(knife(100),knife(101));interceptJohnnyProjectiles(q.m);expect(q.m.projectiles).toHaveLength(1);expect(q.s.arsenal.plan!.clawCut).toBe(true);
  interceptJohnnyProjectiles(q.m);expect(q.m.projectiles).toHaveLength(1);expect(q.s.nails).toBe(0);
 });
 it('a heavy projectile or a projectile outside the fingers is not removed',()=>{
  const q=claw(1,650);q.ticks(8,held);const box=johnnySpinningClawBox(q.a)!;
  q.m.projectiles.push({id:1,owner:1,move:'heavy',x:box.x+20,y:box.y+15,previousX:box.x+25,previousY:box.y+15,vx:-5,vy:0,facing:-1,age:0,life:30,sprite:0,damage:100,stun:20,blockstun:14},
   {id:2,owner:1,move:'knife_light',x:box.x+20,y:box.y-80,previousX:box.x+25,previousY:box.y-80,vx:-5,vy:0,facing:-1,age:0,life:30,sprite:0,damage:20,stun:14,blockstun:10});
  interceptJohnnyProjectiles(q.m);expect(q.m.projectiles).toHaveLength(2);expect(q.s.arsenal.plan!.clawCut).not.toBe(true);
 });
 it('Time Stop freezes the anticipation and cannot grant a frozen defensive cut',()=>{
  const q=claw(1,650);q.ticks(8,held);q.m.temporal.activate(1);const p=JSON.stringify(q.s.arsenal.plan);q.ticks(25,held);
  expect(JSON.stringify(q.s.arsenal.plan)).toBe(p);expect(johnnySpinningClawBox(q.a)).toBeUndefined();
 });
 it('held cutting replays exactly after snapshot restore, including contact ownership',()=>{
  const q=claw();q.ticks(7,held);const copy=restore(snapshot(q.m));
  for(let t=0;t<70;t++){const i={...neutral(),...held};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
  expect(q.s.ammo.spent).toBe(0);
 });
 it.each(['hitstun','blockstun','grabbed','ko'] as const)('held input cannot start a free escape during %s',state=>{
  const q=arsenalCase();q.s.nails=0;q.a.input={...neutral(),...held};q.a.setState(state);expect(q.a.attack('johnnyNailBullet')).toBe(false);
 });
 it('holding J on horseback preserves the paid mounted shot',()=>{
  const q=arsenalCase(1,true);q.a.input={...neutral(),...held};q.a.attack('johnnyNailBullet');q.ticks(8,held);
  expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.plan?.claw).not.toBe(true);
 });
});
