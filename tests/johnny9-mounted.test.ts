import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyShellMask} from '../src/engine/johnny-spatial-arsenal';
import {johnnyTechniques} from '../src/engine/johnny-specials';
function setup(side=1,mounted=true){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?230:1050;b.x=a.x+side*600;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 if(mounted){expect(a.attack('johnnySlowDancer')).toBe(true);ticks(100);expect(a.johnny!.horse.phase).toBe('mounted');}
 return{m,a,b,s:a.johnny!,step,ticks};
}
describe('9.0 mounted arsenal and physical fallback',()=>{
 it.each([1,-1])('Galloping Dead Eye fires a paid precise nail while the horse advances, side %s',side=>{
  const q=setup(side),x=q.a.x;q.a.attack('johnnyNailBullet');q.ticks(10,{direction:side as 1|-1});
  expect(q.s.ammo.spent).toBe(1);expect((q.a.x-x)*side).toBeGreaterThan(0);expect(q.s.shots[0].previousY).toBeGreaterThanOrEqual(q.a.y-145);expect(q.s.shots[0].vy).toBeGreaterThan(0);expect(q.s.shots[0].arsenal?.type).toBe('deadEye');
 });
 it('Cavalry Mortar plants artillery independently while Slow Dancer moves',()=>{
  const q=setup(),x=q.a.x;q.a.input={...neutral(),direction:1};q.a.attack('johnnyNailBarrage');q.ticks(20,{direction:1});
  expect(q.a.x).toBeGreaterThan(x);expect(q.s.arsenal.mortars).toHaveLength(1);expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.mortars[0].targetX).toBeGreaterThan(q.a.x+300);
 });
 it.each(['johnnyNailBullet','johnnyGoldenDrill'])('the raised %s reaches a standing human through a fixed shallow trajectory',move=>{
  const q=setup();q.b.data=characters.samurai;q.b.x=q.a.x+280;const hp=q.b.health;
  expect(q.a.attack(move)).toBe(true);let initial:undefined|{vx:number;vy:number},contact=false;
  for(let t=0;t<100;t++){
   q.step();const p=q.s.shots.find(p=>p.move===move);
   if(p&&!initial){initial={vx:p.vx,vy:p.vy};expect(p.vy).toBeGreaterThan(0);}
   if(p&&initial){expect(p.vx).toBe(initial.vx);expect(p.vy).toBe(initial.vy);}
   contact ||=q.m.hits.some(h=>h.attacker===0&&!h.blocked);
  }
  expect(contact).toBe(true);expect(q.b.health).toBeLessThan(hp);expect(q.s.ammo.spent).toBe(1);
 });
 it('Golden Gallop Cannon spends measured horse Spin once and keeps a finite ordinary projectile',()=>{
  const q=setup();q.s.horse.spin=120;q.a.attack('johnnyGoldenDrill');q.ticks(18);const p=q.s.shots[0];
  expect(p.arsenal?.power).toBe(120);expect(p.arsenal?.budget).toBe(8);expect(q.s.horse.spin).toBe(60);expect(p.kind).toBe('drill');expect(q.m.cinematicActive).toBe(false);expect(q.s.ammo.spent).toBe(1);
 });
 it('failed emission cannot consume accumulated horse Spin when another legitimate shot used the last nail',()=>{
  const q=setup();q.s.horse.spin=120;q.s.nails=1;q.a.attack('johnnyGoldenDrill');q.ticks(10);q.s.nails=0;q.ticks(10);expect(q.s.horse.spin).toBe(120);expect(q.s.ammo.spent).toBe(0);
 });
 it('Mounted Remote Shot preserves the saddle and uses a paid remote arm with exposed rider',()=>{
  const q=setup();q.a.attack('johnnyTrackingHole');q.ticks(10);expect(q.s.horse.phase).toBe('mounted');expect(q.s.horse.fall).toBe(0);expect(q.s.ammo.spent).toBe(1);expect(johnnyShellMask(q.a)).toBeUndefined();
  expect(q.s.arsenal.spatial.upper).not.toBeNull();q.step({pressed:['light']});q.ticks(14);expect(q.s.ammo.spent).toBe(2);expect(q.s.arsenal.spatial.mines).toHaveLength(0);expect(q.s.horse.phase).toBe('mounted');
 });
 it('Dimensional Dismount shows an ordinary vulnerable descent before ground Shell can hide flesh',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(10);expect(q.s.horse.phase).not.toBe('mounted');expect(q.s.horse.fall).toBeGreaterThan(0);expect(johnnyShellMask(q.a)).toBeUndefined();expect(q.a.invulnerable).toBe(false);expect(q.s.ammo.spent).toBe(1);
  q.ticks(20);expect(q.s.horse.fall).toBe(0);expect(johnnyShellMask(q.a)).toBeDefined();expect(q.s.ammo.spent).toBe(1);
 });
 it('Moving Hole Pursuit uses supported moving exits and a manual arm while mounted',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(33);expect(q.s.arsenal.spatial.omni).not.toBeNull();expect(q.s.field.exits).toHaveLength(3);q.step({up:true,pressed:['medium']});
  for(let t=0;t<30&&q.s.ammo.spent<2;t++)q.step(); // A real earlier hit can pause every actor during hitstop.
  expect(q.s.ammo.spent).toBe(2);expect(q.s.horse.phase).toBe('mounted');expect(q.s.arsenal.spatial.remotes.filter(r=>r.fired).length).toBeGreaterThan(0);expect(q.s.arsenal.spatial.remotes.every(r=>r.part==='hand')).toBe(true);
 });
 it('Protected Dismount & Tea waits for the physical descent, while finite Gyro cover can start',()=>{
  const q=setup();q.s.nails=1;q.a.attack('johnnyTea');q.ticks(18,{nailHeld:true});expect(q.s.nails).toBe(1);expect(q.s.horse.fall).toBeGreaterThan(0);q.ticks(25,{nailHeld:true});
  expect(q.s.nails).toBeGreaterThan(1);expect(q.s.horse.phase).not.toBe('mounted');expect(q.s.powers.balls.some(b=>!!b.arsenal)).toBe(true);
 });
 it('Controlled Dismount costs no nail and returns to crawl without leaving rider attacks active',()=>{
  const q=setup();q.s.nails=0;expect(q.a.attack('johnnySlowDancer')).toBe(true);q.ticks(40);expect(q.s.horse.phase).not.toBe('mounted');expect(q.a.state).toBe('idle');expect(q.s.ammo.spent).toBe(0);expect(q.a.movementData.speed).toBe(2.35);
 });
 it('Cavalry Gambit uses the existing single Valkyrie partner and leaves Johnny in control',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');expect(q.s.assist.riding).toBe(true);q.ticks(23,{direction:1});expect(q.a.attack('stand_medium')).toBe(true);q.step({tauntHeld:true,pressed:['heavy']});expect(q.s.arsenal.gyro.visit!.order!.kind).toBe('doubleSpin');expect(q.a.moveId).toBe('stand_medium');expect(q.s.powers.balls).toHaveLength(2);
 });
 it('measured Golden Resonance retains priority over a portal command and reserves exactly one ball',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(35);q.s.horse.spin=120;const meter=q.a.meter;q.step({up:true,pressed:['heavy']});
  expect(q.s.powers.resonance).not.toBeNull();expect(q.s.powers.balls.filter(b=>b.phase==='resonance')).toHaveLength(1);expect(q.a.meter).toBe(meter-25);expect(q.s.horse.spin).toBe(0);
 });
 it('horse physical attacks remain available with no ammunition and a confirmed combo still panics it',()=>{
  const q=setup();q.s.nails=0;for(const move of ['stand_light','stand_medium','stand_heavy','crouch_medium','crouch_heavy']){q.a.setState('idle');expect(q.a.attack(move)).toBe(true);expect(q.a.move!.box.w).toBeGreaterThan(0);q.ticks(5);}
  q.a.setState('idle');q.b.x=q.a.x+60;const box={x:q.a.x-30,y:q.a.y-90,w:60,h:70};const move={startup:0,active:1,recovery:0,damage:20,stun:25,blockstun:8,push:0,launch:0,rank:1,level:'mid',box,cancels:[]};
  q.m.applyCompanionContact(q.b,move,'panic9a',box,-1);q.m.applyCompanionContact(q.b,move,'panic9b',box,-1);expect(q.s.horse.phase).toBe('panic');expect(q.s.ammo.spent).toBe(0);
 });
 it.each(Object.keys(johnnyTechniques))('mounted %s has finite deterministic restoration and cleanup',id=>{
  const q=setup();expect(q.a.attack(id)).toBe(true);q.ticks(13);const copy=restore(snapshot(q.m));
  for(let t=0;t<150;t++){const i={...neutral(),nailHeld:id==='johnnyTea'};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
  expect(q.a.state).not.toBe('grabbed');expect(q.a.state).not.toBe('grabbing');expect(q.m.cinematicActive).toBe(false);
 });
 it('ground physical fallback is faster, pays no nail and preserves slow movement and the short jump',()=>{
  const q=setup(1,false);q.s.nails=0;expect(q.a.data.moves.stand_light.startup).toBe(5);expect(q.a.data.moves.stand_medium.startup).toBe(8);expect(q.a.data.moves.crouch_heavy.box.y).toBe(-126);
  for(const id of ['stand_light','stand_medium','stand_heavy','crouch_light','crouch_medium','crouch_heavy']){q.a.setState('idle');expect(q.a.attack(id)).toBe(true);q.ticks(45);}
  expect(q.s.ammo.spent).toBe(0);expect(q.a.data.jump).toBe(-8.1);expect(q.a.data.speed).toBe(2.35);
 });
});
