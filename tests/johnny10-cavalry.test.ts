import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {reserveGyroSpinOrder} from '../src/engine/johnny-spin-orders';
import {ballHome} from '../src/engine/johnny-powers';
function setup(side=1,gap=240){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';const[a,b]=m.fighters;
 a.x=side===1?320:960;b.x=a.x+side*gap;a.facing=side;b.facing=-side;a.meter=100;const s=a.johnny!;
 Object.assign(s.horse,{phase:'mounted',remaining:400,x:a.x,y:a.y,facing:side,spin:120});
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i,j);};
 return{m,a,b,s,step,ticks};
}
describe('10.0 — Go! Go! Valkyrie! physical cavalry',()=>{
 it('the two stored balls follow the actual mounted belt rather than floating around the horse chest',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');const g=q.s.gyro;
  expect(ballHome(q.a,0)).toEqual({x:g.x-7,y:g.y-132});expect(ballHome(q.a,1)).toEqual({x:g.x+20,y:g.y-132});
 });
 it.each([1,-1])('Cross Riders physically enters and passes while Johnny can fire independently, facing %s',side=>{
  const q=setup(side,600);q.a.attack('johnnyGoldenTandem');expect(q.s.assist.riding).toBe(true);expect(q.s.arsenal.gyro.visit!.order!.kind).toBe('crossRide');
  const entry=q.s.gyro.x;q.ticks(18);expect((q.s.gyro.x-entry)*side).toBeGreaterThan(150);expect(q.a.state).toBe('idle');
  expect(q.s.ammo.spent).toBe(0);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(8);expect(q.s.ammo.spent).toBe(1);expect(q.s.shots.length).toBeGreaterThan(0);expect(q.m.capture).toBeUndefined();
 });
 it.each([1,-1])('Winds from Mexico is a blockable hoof charge with one contact and no nail or ball, facing %s',side=>{
  const q=setup(side,240);q.a.attack('johnnyGoldenTandem');q.step({pressed:['medium']});expect(q.s.arsenal.gyro.visit!.order!.kind).toBe('winds');
  const hits=[];for(let t=0;t<95;t++){q.step();hits.push(...q.m.hits.filter(h=>h.attacker===q.a.id));}
  expect(hits.filter(h=>h.damage>0)).toHaveLength(1);expect(q.s.ammo.spent).toBe(0);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);expect(q.m.capture).toBeUndefined();
 });
 it('the cavalry can be blocked and does not impose a victim trajectory',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.step({pressed:['medium']});let blocked=0;
  for(let t=0;t<90;t++){q.step({}, {direction:1,down:true});blocked+=q.m.hits.filter(h=>h.attacker===q.a.id&&h.blocked).length;}
  expect(blocked).toBe(1);expect(q.b.health).toBeGreaterThan(q.b.data.health-25);expect(q.b.state).not.toBe('grabbed');
 });
 it.each([1,-1])('distance and air height allow a physical charge to whiff, facing %s',side=>{
  const q=setup(side,700);q.a.attack('johnnyGoldenTandem');q.step({pressed:['medium']});q.ticks(100);expect(q.b.health).toBe(q.b.data.health);
 });
 it('Mounted Double Spin reserves exactly two slots and emits them on different gestures',()=>{
  const q=setup(1,700);q.a.attack('johnnyGoldenTandem');q.step({pressed:['heavy']});const o=q.s.arsenal.gyro.visit!.order!;
  expect(o.kind).toBe('doubleSpin');expect(o.slots).toHaveLength(2);expect(new Set(o.slots).size).toBe(2);let first=false,second=false;
  for(let t=0;t<46;t++){q.step();const count=o.releases?.length??0;if(count===1){first=true;expect(q.s.powers.balls.some(b=>b.phase==='windup')).toBe(true);}if(count===2)second=true;expect(q.s.powers.balls).toHaveLength(2);}
  expect(first&&second).toBe(true);expect(q.s.ammo.spent).toBe(0);expect(q.s.shots).toHaveLength(0);expect(o.releases).toEqual([0,1]);
 });
 it('the player pays the Golden Gallop nail independently of the two Steel Balls',()=>{
  const q=setup(1,700);q.a.attack('johnnyGoldenTandem');q.step({pressed:['heavy']});q.ticks(18);expect(q.a.attack('johnnyGoldenDrill')).toBe(true);q.ticks(19);
  expect(q.s.ammo.spent).toBe(1);expect(q.s.powers.balls).toHaveLength(2);expect(q.s.shots.some(n=>n.arsenal?.type==='cannon')).toBe(true);
 });
 it('unavailable physical slots prevent double Spin without manufacturing another ball',()=>{
  const q=setup();q.s.powers.balls[1].phase='return';q.s.powers.balls[1].age=40;q.a.attack('johnnyGoldenTandem');q.step({pressed:['heavy']});
  expect(q.s.arsenal.gyro.visit!.order!.kind).toBe('crossRide');expect(q.s.powers.balls).toHaveLength(2);expect(q.s.powers.balls.some(b=>b.phase==='windup')).toBe(false);
 });
 it('interruption between throws keeps only the already emitted ball',()=>{
  const q=setup(1,700);q.a.attack('johnnyGoldenTandem');q.step({pressed:['heavy']});
  while(!q.s.arsenal.gyro.visit!.order!.releases?.length)q.step();const ball=q.s.powers.balls.find(b=>b.phase==='flight')!;expect(ball).toBeDefined();
  q.a.setState('hitstun');q.a.stun=50;q.ticks(2);expect(q.s.assist.phase).toBe('exit');expect(q.s.powers.balls.some(b=>b.phase==='windup')).toBe(false);expect(q.s.powers.balls.filter(b=>b.phase==='flight').length).toBeLessThanOrEqual(1);
 });
 it('changing a delayed double order releases its second reservation too',()=>{
  const q=setup(1,700);q.a.attack('johnnyGoldenTandem');q.step({pressed:['heavy']});q.s.arsenal.gyro.visit!.lastOrder=-30;
  expect(reserveGyroSpinOrder(q.a,'skin','direct',true)).toBe(true);expect(q.s.powers.balls.filter(b=>b.phase==='windup')).toHaveLength(1);q.ticks(90);expect(q.s.powers.balls.some(b=>b.phase==='windup')).toBe(false);
 });
 it('horse expiry and round exit release pending limbs, hits and orders',()=>{
  for(const move of ['johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyGoldenTandem']){
   const q=setup();q.s.horse.remaining=12;q.a.attack(move);q.ticks(100);expect(q.s.horse.phase).not.toBe('mounted');expect(q.a.state).not.toBe('grabbed');expect(q.s.arsenal.spatial.remotes).toHaveLength(0);if(move==='johnnyCrossfire')expect(q.s.arsenal.spatial.omni).toBeNull();
   q.m.phase='roundEnd';q.step();expect(q.s.assist.phase).toBe('absent');expect(q.s.arsenal.gyro.visit).toBeNull();
  }
 });
 it.each(['light','medium','heavy'] as const)('mounted order %s has exact snapshot restoration',button=>{
  const q=setup(1,500);q.a.attack('johnnyGoldenTandem');q.step({pressed:[button]});q.ticks(12);const copy=restore(snapshot(q.m));
  for(let t=0;t<130;t++){const i={...neutral(),direction:(t>20&&t<35?1:0) as 0|1};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
});
