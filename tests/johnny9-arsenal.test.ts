import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyCannonBeamScreen} from '../src/engine/johnny-arsenal';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?230:1050;b.x=a.x+side*620;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s:a.johnny!,step,ticks};
}
describe('9.0 distinct projectile and artillery functions',()=>{
 it.each([-1,0,1] as const)('releasing the motion and choosing relative direction %s selects a real Mortar region',direction=>{
  const q=setup();q.a.input={...neutral(),direction:1};q.a.attack('johnnyNailBarrage');q.ticks(13,{direction});
  expect(q.s.arsenal.mortars[0].targetX).toBe(q.a.x+(direction===-1?180:direction===1?620:430));expect(q.s.ammo.spent).toBe(1);
 });
 it.each([1,-1])('Dead Eye emits quickly, with a manual second independent aim, side %s',side=>{
  const q=setup(side);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(6,{nailHeld:true});expect(q.s.ammo.spent).toBe(1);
  expect(Math.abs(q.s.shots[0].vx)).toBe(34);q.ticks(5);q.step({up:true,pressed:['light']});q.ticks(3);
  expect(q.s.ammo.spent).toBe(2);expect(q.s.shots.some(s=>s.vy<0)).toBe(true);q.ticks(60,{nailHeld:true});expect(q.s.ammo.spent).toBe(2);
 });
 it('close Dead Eye spends one nail and trades range/damage for push, without auto aim',()=>{
  const q=setup();q.b.x=q.a.x+115;q.a.attack('johnnyNailBullet');q.ticks(6);const shot=q.s.shots[0];expect(shot.arsenal?.emergency).toBe(true);expect(shot.life).toBeLessThan(12);expect(shot.arsenal?.power).toBe(34);
 });
 it('ACT2 has a paid physical seed, surface formation, warning and one contact while following the ground',()=>{
  const q=setup();q.a.input={...neutral(),direction:-1};q.a.attack('johnnyNailBarrage');q.ticks(13,{direction:-1});
  expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.mortars).toHaveLength(1);expect(q.s.shots).toHaveLength(0);
  expect(q.s.arsenal.mortars[0].phase).toBe('flight');const hits=new Set<number>();let warning=false,active=false;
  for(let t=0;t<120;t++){q.step();warning ||=q.s.arsenal.mortars.some(a=>a.phase==='warning');active ||=q.s.arsenal.mortars.some(a=>a.phase==='active');for(const h of q.m.hits)if(h.move.startsWith('johnnySurfaceHole:'))hits.add(h.serial);}
  expect(warning&&active).toBe(true);expect(hits.size).toBe(1);expect(q.s.ammo.spent).toBe(1);
 });
 it('a delayed Mortar waits for the manual order while Johnny can do other attacks',()=>{
  const q=setup();q.a.input={...neutral(),direction:-1};q.a.attack('johnnyNailBarrage');q.ticks(6,{direction:-1});q.step({direction:-1,pressed:['medium']});q.ticks(5,{direction:-1});q.ticks(60);
  expect(q.s.arsenal.mortars[0].phase).toBe('waiting');expect(q.b.health).toBe(q.b.data.health);
  q.a.attack('stand_light');q.step({up:true,pressed:['medium']});expect(q.s.arsenal.mortars[0].phase).toBe('warning');q.ticks(100);expect(q.b.health).toBeLessThan(q.b.data.health);
 });
 it('Cross Mortar pays for the second seed, caps two and never manufactures a third',()=>{
  const q=setup();q.a.attack('johnnyNailBarrage');q.ticks(17);q.step({pressed:['medium']});q.ticks(2);q.step({pressed:['medium']});
  expect(q.s.arsenal.mortars).toHaveLength(2);expect(q.s.ammo.spent).toBe(2);
  q.a.setState('idle');expect(q.a.canStartSpecial('johnnyNailBarrage')).toBe(false);
 });
 it('Sky Mortar needs an existing valid elevated exit; otherwise the basic command remains a ground Mortar',()=>{
  const q=setup();q.a.input={...neutral(),up:true};q.a.attack('johnnyNailBarrage');q.ticks(14);expect(q.s.arsenal.mortars[0].sky).toBe(false);
 });
 it('Cannon charges with deliberate S, consumes Spin once, and pays one nail only on release',()=>{
  const q=setup();q.a.attack('johnnyGoldenDrill');q.ticks(6,{down:true});expect(q.a.meter).toBe(88);q.ticks(16,{down:true});expect(q.s.ammo.spent).toBe(0);q.ticks(13,{down:true});expect(q.s.ammo.spent).toBe(1);
  expect(q.s.shots[0].arsenal?.budget).toBe(10);expect(q.s.shots[0].arsenal?.radius).toBe(10);
 });
 it('Cannon clips a physically intersecting beam and exhausts finite resistance per pulse, not every tick',()=>{
  const q=setup();q.a.attack('johnnyGoldenDrill');q.ticks(18);const shot=q.s.shots[0];shot.x=500;shot.y=500;
  const beam={id:4,owner:1,move:'kamehameha_heavy',cast:1,facing:-1,x:800,y:500,length:750,radius:25,age:0,life:40,state:'active' as const,hitIds:[],impactAge:0};
  expect(johnnyCannonBeamScreen(q.m,beam)).toBe(292);expect(shot.arsenal!.budget).toBe(4);
  expect(johnnyCannonBeamScreen(q.m,beam)).toBe(292);expect(shot.arsenal!.budget).toBe(4);
  beam.age=7;expect(johnnyCannonBeamScreen(q.m,beam)).toBe(292);expect(shot.arsenal!.budget).toBe(2);
  beam.age=14;expect(johnnyCannonBeamScreen(q.m,beam)).toBe(292);expect(shot.arsenal!.budget).toBe(0);
  beam.age=21;expect(johnnyCannonBeamScreen(q.m,beam)).toBeUndefined();expect(shot.life).toBe(0);
 });
 it('Cannon does not neutralize a beam that misses its physical volume or faces the same way',()=>{
  const q=setup();q.a.attack('johnnyGoldenDrill');q.ticks(18);const shot=q.s.shots[0];shot.x=500;shot.y=550;
  const beam={id:4,owner:1,move:'kamehameha_heavy',cast:1,facing:-1,x:800,y:300,length:750,radius:25,age:0,life:40,state:'active' as const,hitIds:[],impactAge:0};
  expect(johnnyCannonBeamScreen(q.m,beam)).toBeUndefined();expect(shot.arsenal!.budget).toBe(6);
 });
 it('interrupted Cannon cannot fire later and KO cleans all prepared artillery',()=>{
  const q=setup();q.a.attack('johnnyGoldenDrill');q.ticks(5);q.a.setState('hitstun');q.a.stun=35;q.ticks(30);expect(q.s.ammo.spent).toBe(0);
  q.a.setState('idle');q.a.attack('johnnyNailBarrage');q.ticks(20);q.a.health=0;q.step();expect(q.a.johnny!.arsenal.mortars).toHaveLength(0);
 });
 it('the actual persistent Kamehameha loop is clipped by Cannon without deleting Goku or granting invulnerability',()=>{
  const q=setup();expect(q.a.attack('johnnyGoldenDrill')).toBe(true);expect(q.b.attack('kamehameha_heavy')).toBe(true);
  let clipped=false,beamHits=0;
  for(let t=0;t<115;t++){q.step();clipped ||=q.m.beams.some(b=>b.state==='active'&&b.length<Math.abs(q.b.x-q.a.x)-80);beamHits+=q.m.hits.filter(h=>h.move==='kamehameha_heavy').length;}
  expect(q.s.arsenal.contests).toBeGreaterThan(0);expect(clipped).toBe(true);expect(q.a.invulnerable).toBe(false);expect(q.s.ammo.spent).toBe(1);expect(beamHits).toBeGreaterThan(0);
 });
 it('artillery and Cannon state replay exactly after snapshot restore',()=>{
  const q=setup();q.a.attack('johnnyNailBarrage');q.ticks(17);const saved=snapshot(q.m),copy=restore(saved);
  for(let t=0;t<95;t++){q.step();copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
});
