import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyAct3BodyCel} from '../src/engine/johnny-act3';
import {johnnyGuardPushCel} from '../src/engine/johnny-defense';
import {emitJohnnyNail} from '../src/engine/johnny-ammo';
import {transportArsenalNail} from '../src/engine/johnny-spatial-arsenal';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';const[a,b]=m.fighters;
 a.x=side===1?400:880;b.x=a.x+side*65;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i);};
 const block=()=>{
  expect(b.attack('crouch_medium')).toBe(true);let found=false;for(let t=0;t<50;t++){step({direction:-side as 1|-1,down:true});if(m.hits.some(h=>h.victim===a.id&&h.blocked)){found=true;break;}}
  expect(found).toBe(true);while(m.hitstop>0)step({direction:-side as 1|-1});expect(a.state).toBe('blockstun');expect(a.johnny!.tactics.defense?.permit).toBeGreaterThan(0);
 };
 return{m,a,b,s:a.johnny!,step,ticks,block};
}
describe('10.0 — defense bought by a confirmed block',()=>{
 it.each([1,-1])('Guard Push requires real blocking, pays Spin and preserves blockstun, facing %s',side=>{
  const q=setup(side);q.block();const meter=q.a.meter,stun=q.a.stun,health=q.b.health,own=q.a.x;
  q.step({direction:-side as 1|-1,pressed:['light','medium']});expect(q.s.tactics.defense!.pushes).toBe(1);expect(q.a.meter).toBe(meter-15);expect(q.a.state).toBe('blockstun');expect(q.a.stun).toBeGreaterThanOrEqual(stun-1);expect(q.a.invulnerable).toBe(false);expect(johnnyGuardPushCel(q.a)).toBeDefined();
  q.ticks(7,{direction:-side as 1|-1});expect((q.a.x-own)*side).toBeLessThan(0);expect(q.b.health).toBe(health);expect(q.s.ammo.spent).toBe(0);expect(q.s.tactics.defense!.push).toBeNull();
 });
 it.each([1,-1])('Guard Cancel uses paid ACT3, has visible startup and finite return, facing %s',side=>{
  const q=setup(side);q.block();const meter=q.a.meter;q.step({direction:-side as 1|-1,pressed:['medium','heavy']});
  expect(q.s.tactics.defense!.cancels).toBe(1);expect(q.a.meter).toBe(meter-25);expect(q.a.moveId).toBe('johnnyWormhole');expect(q.s.arsenal.spatial.shell!.guardCancel).toBe(true);expect(q.a.invulnerable).toBe(false);expect(q.a.hurtboxes().length).toBeGreaterThan(0);
  q.ticks(8);expect(q.s.ammo.spent).toBe(1);expect(johnnyAct3BodyCel(q.a)).toBe(-1);q.ticks(36);expect(q.s.arsenal.spatial.shell).toBeNull();expect(q.a.state).toBe('idle');expect(q.a.hurtboxes().length).toBeGreaterThan(0);
 });
 it('manually setting blockstun without a real blocked contact grants no cancellation',()=>{
  const q=setup();q.a.setState('blockstun');q.a.stun=30;q.step({direction:-1,pressed:['medium','heavy']});expect(q.a.state).toBe('blockstun');expect(q.a.meter).toBe(100);expect(q.s.tactics.defense!.cancels).toBe(0);
 });
 it('an unblocked hit cannot become a Guard Push or an ACT3 escape',()=>{
  const q=setup();q.b.attack('crouch_medium');let hit=false;for(let t=0;t<50;t++){q.step();if(q.m.hits.some(h=>h.victim===q.a.id&&!h.blocked)){hit=true;break;}}expect(hit).toBe(true);while(q.m.hitstop)q.step();expect(q.a.state).toBe('hitstun');const stun=q.a.stun,meter=q.a.meter;
  q.step({direction:-1,pressed:['light','medium','heavy']});expect(q.a.state).toBe('hitstun');expect(q.a.stun).toBeGreaterThanOrEqual(stun-1);expect(q.a.meter).toBe(meter);expect(q.s.tactics.defense!.cancels).toBe(0);
 });
 it.each([14,24])('insufficient Spin %s cannot buy the corresponding response',meter=>{
  const q=setup();q.block();q.a.meter=meter;q.step({direction:-1,pressed:meter===14?['light','medium']:['medium','heavy']});expect(q.a.state).toBe('blockstun');expect(q.a.meter).toBe(meter);expect(q.s.tactics.defense!.push).toBeNull();expect(q.s.arsenal.spatial.shell).toBeNull();
 });
 it('ACT3 without a prepared opening still requires a real usable nail',()=>{
  const q=setup();q.block();q.s.nails=0;const meter=q.a.meter;q.step({direction:-1,pressed:['medium','heavy']});expect(q.a.state).toBe('blockstun');expect(q.a.meter).toBe(meter);expect(q.s.tactics.defense!.cancels).toBe(0);
 });
 it('the short ACT3 startup can be interrupted without refunding the cost',()=>{
  const q=setup();q.block();q.step({direction:-1,pressed:['medium','heavy']});q.a.setState('hitstun');q.a.stun=30;const meter=q.a.meter;q.ticks(4);expect(q.s.arsenal.spatial.shell).toBeNull();expect(q.a.meter).toBe(meter);expect(q.a.state).toBe('hitstun');
 });
 it('one blocked contact cannot fund repeated pushes',()=>{
  const q=setup();q.block();q.step({direction:-1,pressed:['light','medium']});const meter=q.a.meter;q.step({direction:-1,pressed:['light','medium']});expect(q.a.meter).toBe(meter);expect(q.s.tactics.defense!.pushes).toBe(1);expect(q.s.tactics.defense!.cooldown).toBeGreaterThan(170);
 });
 it('a two-tick chord is accepted, rather than demanding a single-frame keyboard coincidence',()=>{
  const q=setup();q.block();q.step({direction:-1,pressed:['light']});q.step({direction:-1,pressed:['medium']});expect(q.s.tactics.defense!.pushes).toBe(1);
 });
 it('a push at the wall respects actual terrain and cannot manufacture opponent damage',()=>{
  const q=setup();q.a.x=45;q.b.x=110;q.block();const health=q.b.health;q.step({direction:-1,pressed:['light','medium']});q.ticks(12,{direction:-1});expect(q.a.x).toBeGreaterThanOrEqual(45);expect(q.b.health).toBe(health);
 });
 it.each(['light','heavy'] as const)('the paid response ending in %s restores exactly across snapshots',button=>{
  const q=setup();q.block();q.step({direction:-1,pressed:['medium',button]});const copy=restore(snapshot(q.m));
  for(let t=0;t<100;t++){const i={...neutral(),direction:-1 as const};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
 it('round/KO cleanup removes every temporary defensive permission and pose',()=>{
  for(const reason of ['round','ko']){const q=setup();q.block();q.step({direction:-1,pressed:['light','medium']});if(reason==='round')q.m.phase='roundEnd';else q.a.health=0;q.step();expect(q.s.tactics.defense!.permit).toBe(0);expect(q.s.tactics.defense!.push).toBeNull();expect(johnnyGuardPushCel(q.a)).toBeUndefined();}
 });
 it('Time Stop freezes the paid recovery and pose and snapshot restore keeps that owner clock',()=>{
  const q=setup();q.block();q.step({direction:-1,pressed:['light','medium']});expect(q.m.temporal.activate(1)).toBe(true);const frozen=JSON.stringify(q.s.tactics.defense),copy=restore(snapshot(q.m));
  for(let t=0;t<24;t++){q.step();copy.step([neutral(),neutral()]);expect(JSON.stringify(q.s.tactics.defense)).toBe(frozen);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
 it.each([1,-1])('air K is a physical nail cut with zero ammunition and a real whiff at distance, facing %s',side=>{
  const q=setup(side);q.s.nails=0;q.b.x=q.a.x+side*500;expect(q.a.attack('air_medium')).toBe(true);q.ticks(15);expect(q.s.ammo.spent).toBe(0);expect(q.s.shots).toHaveLength(0);expect(q.b.health).toBe(q.b.data.health);
 });
 it.each([1,-1])('the aerial nail cut actually connects at hand range without emitting a paid nail, facing %s',side=>{
  const q=setup(side);q.s.nails=0;q.a.y=q.a.groundY-45;q.a.vy=-3;q.a.setState('air');q.a.attack('air_medium');let hit=false;
  for(let t=0;t<30;t++){q.step();hit ||=q.m.hits.some(h=>h.attacker===q.a.id&&h.move==='air_medium'&&h.damage>0);}
  expect(hit).toBe(true);expect(q.s.shots).toHaveLength(0);expect(q.s.ammo.spent).toBe(0);
 });
 it.each([1,-1])('an ACT3 rear origin snapshots its direction toward the target before release, facing %s',side=>{
  const q=setup(side);q.b.x=q.a.x+side*450;q.a.attack('johnnyCrossfire');q.ticks(30);q.step({up:true,pressed:['heavy']});const r=q.s.arsenal.spatial.remotes[0];expect(r).toBeDefined();expect(r.direction).toBe(Math.sign(q.b.x-r.x));const d=r.direction;q.b.x=r.x+300*d*-1;q.ticks(13);expect(r.direction).toBe(d);
 });
 it('a paid transported nail keeps its warned exit, saved direction, ID and remaining life when another order changes selection',()=>{
  const q=setup();q.b.x=q.a.x+450;q.a.attack('johnnyCrossfire');q.ticks(30);const o=q.s.arsenal.spatial.omni!;o.selected=2;
  emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:o.entryX-12,y:o.entryY,previousX:o.entryX-30,previousY:o.entryY,vx:20,vy:0,direction:1,life:48});const p=q.s.shots.pop()!,spent=q.s.ammo.spent;
  expect(transportArsenalNail(q.a,p,{x:o.entryX-20,y:o.entryY-5,w:30,h:10})).toBe(true);const exit=o.storedExit,d=o.releaseDirection!;expect(exit).toBe(o.exits[2]);
  o.selected=0;q.b.x=50;q.ticks(10);const routed=q.s.shots.find(n=>n.id===p.id)!;expect(routed).toBeDefined();expect(routed.direction).toBe(d);expect(Math.sign(routed.vx)).toBe(d);expect(routed.life).toBeLessThan(p.life);expect(q.s.ammo.spent).toBe(spent);expect(q.s.shots.filter(n=>n.id===p.id)).toHaveLength(1);
 });
});
