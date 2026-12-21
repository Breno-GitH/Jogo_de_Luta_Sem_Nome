import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {johnnyMountedShotPose} from '../src/engine/johnny-mounted-shots';
import {johnnyMountedPose} from '../src/render/johnny-horse-animations';
import {snapshot,restore,hashState} from '../src/engine/state';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';const[a,b]=m.fighters;
 a.x=side===1?300:980;b.x=a.x+side*500;a.facing=side;b.facing=-side;a.meter=100;const s=a.johnny!;
 Object.assign(s.horse,{phase:'mounted',remaining:300,x:a.x,y:a.y,facing:side,spin:120});
 const step=(i:Partial<InputFrame>={})=>m.step([{...neutral(),...i},neutral()]);const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s,step,ticks};
}
const aims=['front','rear','up','down'] as const;
function input(aim:typeof aims[number],side:number):Partial<InputFrame>{return aim==='rear'?{direction:-side as 1|-1}:aim==='up'?{up:true}:aim==='down'?{down:true}:{direction:side as 1|-1};}
describe('10.0 mounted finger shooting — authored poses and physical muzzle',()=>{
 for(const side of [1,-1])it.each(aims)('%s shot uses its own body row and real origin, facing '+side,aim=>{
  const q=setup(side);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(6,input(aim,side));
  const p=q.s.shots[0],pose=johnnyMountedShotPose(q.a)!;expect(p).toBeDefined();expect(q.s.horse.phase).toBe('mounted');expect(q.s.ammo.spent).toBe(1);
  expect(p.direction).toBe(aim==='rear'?-side:side);
  if(aim==='rear')expect(p.vx*side).toBeLessThan(0);else expect(p.vx*side).toBeGreaterThan(0);
  if(aim==='up')expect(p.vy).toBeLessThan(0);if(aim==='down')expect(p.vy).toBeGreaterThan(0);
  expect(p.previousX).toBeCloseTo(pose.hand.x,1);expect(p.previousY).toBeCloseTo(pose.hand.y,1);
  expect(pose.row).toBe(aims.indexOf(aim));expect(johnnyMountedPose(q.a)?.clip).toBe(pose.clip);expect(q.s.nails).toBe(9);
 });
 it('rear aim does not turn or teleport the horse, and does not gain a free homing correction',()=>{
  const q=setup();q.a.attack('johnnyNailBullet');q.ticks(6,{direction:-1});const p=q.s.shots[0],vx=p.vx;expect(q.a.facing).toBe(1);expect(q.s.horse.facing).toBe(1);
  q.step({direction:1,up:true});expect(p.vx).toBe(vx);expect(p.direction).toBe(-1);expect(q.a.x).toBeGreaterThan(295);
 });
 it.each([false,true])('the rear shot can hit a real pursuer and remains blockable, guarding=%s',guarding=>{
  const q=setup();q.a.attack('johnnyNailBullet');q.b.x=q.a.x-210;q.b.facing=1;let hit=false;
  for(let t=0;t<27;t++){q.m.step([{...neutral(),direction:-1},{...neutral(),direction:guarding?-1:0}]);for(const h of q.m.hits)if(h.attacker===0){hit=true;expect(h.blocked).toBe(guarding);}}
  expect(hit).toBe(true);expect(q.b.health<q.b.data.health).toBe(!guarding);expect(q.s.ammo.spent).toBe(1);
 });
 it.each([1,-1])('mounted ACT2 travels ballistically before making one real floor opening, facing %s',side=>{
  const q=setup(side);q.b.x=side===1?1220:60;q.a.attack('johnnyNailBarrage');q.ticks(12);const seed=q.s.arsenal.mortars[0];expect(seed.mounted).toBe(true);expect(seed.phase).toBe('flight');
  const before={x:seed.x,y:seed.y,vy:seed.flightVy!};q.step();expect((seed.x-before.x)*side).toBeGreaterThan(0);expect(seed.y).toBeGreaterThan(before.y);expect(seed.flightVy).toBeGreaterThan(before.vy);
  q.ticks(20);expect(seed.surface).toBe(true);expect(seed.y).toBe(q.a.groundY-3);expect(q.s.ammo.spent).toBe(1);expect(q.s.horse.phase).toBe('mounted');
 });
 it('a second mounted ACT2 seed has preparation and spends its nail only on release',()=>{
  const q=setup();q.b.x=1220;q.a.attack('johnnyNailBarrage');q.ticks(17);q.step({pressed:['medium']});expect(q.s.ammo.spent).toBe(1);q.ticks(3);expect(q.s.ammo.spent).toBe(2);expect(q.s.arsenal.mortars).toHaveLength(2);
 });
 it('the manual second shot may choose another row, paying exactly another nail',()=>{
  const q=setup();q.a.attack('johnnyNailBullet');q.ticks(11);q.step({direction:-1,pressed:['light']});q.ticks(3);
  expect(q.s.ammo.spent).toBe(2);expect(q.s.shots.some(p=>p.direction===1)).toBe(true);expect(q.s.shots.some(p=>p.direction===-1)).toBe(true);expect(johnnyMountedShotPose(q.a)?.row).toBe(1);
 });
 it('native anticipation, release, recoil and recovery progress through distinct authored cels',()=>{
  const q=setup();q.a.attack('johnnyNailBullet');const frames=new Set<number>();for(let t=0;t<21;t++){q.step();const p=johnnyMountedShotPose(q.a);if(p)frames.add(p.frame);}
  expect([...frames].sort()).toEqual([0,1,2,3,4,5]);
 });
 it('an extended aiming arm remains vulnerable, including its raised fingertip',()=>{
  const q=setup();q.a.attack('johnnyNailBullet');q.ticks(6,{up:true});const hand=johnnyMountedShotPose(q.a)!.hand;
  expect(q.a.hurtboxes().some(b=>hand.x>=b.x&&hand.x<=b.x+b.w&&hand.y>=b.y&&hand.y<=b.y+b.h)).toBe(true);expect(q.a.invulnerable).toBe(false);
 });
 it('a mounted Golden Gallop follows the chosen direction and spends the finite gallop bonus',()=>{
  const q=setup();q.a.attack('johnnyGoldenDrill');q.ticks(18,{up:true});const p=q.s.shots[0];expect(p.vy).toBeLessThan(0);expect(q.s.horse.spin).toBe(60);expect(q.s.ammo.spent).toBe(1);expect(johnnyMountedShotPose(q.a)?.row).toBe(2);
 });
 it('mounted shooting remains deterministic after snapshot restore and preserves ammo/clock',()=>{
  const q=setup();q.a.attack('johnnyNailBullet');q.ticks(4,{direction:-1});const copy=restore(snapshot(q.m));
  for(let t=0;t<40;t++){const i={...neutral(),...(t===10?{up:true,pressed:['light' as const]}:{})};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
 it('grounded shooting keeps its approved body, facing and trajectory rules',()=>{
  const q=setup();q.s.horse.phase='absent';q.a.attack('johnnyNailBullet');q.ticks(6,{direction:-1});expect(johnnyMountedShotPose(q.a)).toBeUndefined();expect(q.s.shots[0].direction).toBe(1);expect(q.s.shots[0].vy).toBe(0);
 });
});
