import {describe,it,expect} from 'vitest';
import {arsenalCase,preparedMine} from './helpers/johnny9-regression';
import {neutral} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {emitJohnnyNail} from '../src/engine/johnny-ammo';
import {transportArsenalNail} from '../src/engine/johnny-spatial-arsenal';
describe('9.0 independent clocks and safe lifecycle boundaries',()=>{
 it.each(['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'])(
  'Time Stop freezes the live %s and replay restores its active clocks',id=>{
   const q=arsenalCase();expect(q.a.attack(id)).toBe(true);q.ticks(14,{nailHeld:true});
   expect(q.m.temporal.activate(1)).toBe(true);const frozen=JSON.stringify(q.s.arsenal),horse=JSON.stringify(q.s.horse);
   q.ticks(30);expect(JSON.stringify(q.s.arsenal)).toBe(frozen);expect(JSON.stringify(q.s.horse)).toBe(horse);
   const copy=restore(snapshot(q.m));for(let t=0;t<220;t++){q.step();copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
   expect(q.s.powers.balls).toHaveLength(2);expect(q.a.state).not.toBe('grabbed');
  });
 it('a scheduled mine chain keeps its remaining delay across Time Stop, not the global wall clock',()=>{
  const q=arsenalCase(),first=preparedMine(q,'ambush',-1),second=preparedMine(q,'ambush',1);
  q.step({up:true,direction:1,pressed:['light']});q.ticks(3);
  expect(first.phase).toBe('warning');expect(second.phase).toBe('ready');expect(q.sp.chain).toHaveLength(1);
  q.m.temporal.activate(1);const saved=JSON.stringify(q.sp.chain);q.ticks(35);expect(JSON.stringify(q.sp.chain)).toBe(saved);
  q.m.temporal.finish();q.step();expect(second.phase).toBe('ready');q.ticks(24);expect(second.phase).not.toBe('ready');
 });
 it.each(['intro','roundEnd','ko'] as const)('repeated cleanup on %s removes temporary attacks without extra damage',ending=>{
  const q=arsenalCase();preparedMine(q,'ambush');q.a.attack('johnnyCrossfire');q.ticks(20);const hp=q.b.health;
  if(ending==='ko')q.a.health=0;else q.m.phase=ending;
  q.ticks(3);expect(q.s.arsenal.spatial.mines).toHaveLength(0);expect(q.s.arsenal.spatial.remotes).toHaveLength(0);expect(q.s.arsenal.spatial.omni).toBeNull();expect(q.s.arsenal.gyro.visit).toBeNull();expect(q.s.shots).toHaveLength(0);expect(q.b.health).toBe(hp);
 });
 it('two fresh recursive orders preserve one paid ID, consume Spin and refuse a fourth transport',()=>{
  const q=arsenalCase();q.a.attack('johnnyCrossfire');q.ticks(35);q.s.shots=[];const o=q.sp.omni!;
  o.selected=o.exits.findIndex(id=>q.s.field.exits.find(e=>e.id===id)?.role==='reverse');expect(o.selected).toBeGreaterThanOrEqual(0);
  emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:o.entryX-12,y:o.entryY,previousX:o.entryX-30,previousY:o.entryY,vx:20,vy:0,direction:1,life:90});
  const original=q.s.shots.pop()!,id=original.id,spent=q.s.ammo.spent;
  expect(transportArsenalNail(q.a,original,{x:o.entryX-20,y:o.entryY-5,w:30,h:10})).toBe(true);q.ticks(10);
  const meter=q.a.meter;
  for(let pass=2;pass<=3;pass++){
   q.step({up:true,pressed:['dash']});q.ticks(14);
   const p=q.s.shots.find(p=>p.id===id);expect(p?.networkPasses).toBe(pass);expect(p!.life).toBeLessThan(original.life);
  }
  expect(q.sp.transports).toBe(3);expect(q.a.meter).toBe(meter-8);expect(q.s.ammo.spent).toBe(spent);
  q.step({up:true,pressed:['dash']});q.ticks(14);expect(q.sp.transports).toBe(3);expect(o.recursions).toBe(2);expect(q.s.shots.filter(p=>p.id===id).length).toBeLessThanOrEqual(1);
 });
});
