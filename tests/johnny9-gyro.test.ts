import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame,type Move} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyGyroBeamScreen,johnnyArsenalSkin} from '../src/engine/johnny-gyro-arsenal';
import {emitJohnnyNail} from '../src/engine/johnny-ammo';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?230:1050;b.x=a.x+side*550;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s:a.johnny!,q:a.johnny!.arsenal.gyro,step,ticks};
}
const hitMove:Move={startup:0,active:1,recovery:0,damage:100,stun:20,blockstun:10,push:5,launch:0,rank:3,level:'mid',box:{x:0,y:0,w:10,h:10},cancels:[]};
describe('9.0 independent tactical Gyro and earned tea cover',()=>{
 it('Gyro is absent in neutral and has no autonomous attack policy',()=>{
  const q=setup();q.ticks(220);expect(q.s.assist.phase).toBe('absent');expect(q.q.visit).toBeNull();expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);expect(q.b.health).toBe(q.b.data.health);
 });
 it.each([1,-1])('Master Gambit enters physically and Johnny regains normals during the visit, side %s',side=>{
  const q=setup(side);q.a.attack('johnnyGoldenTandem');const x=q.s.gyro.x;q.step();expect(Math.abs(q.s.gyro.x-x)).toBeLessThanOrEqual(20);
  q.ticks(20);expect(q.a.attack('stand_light')).toBe(true);expect(q.q.visit).not.toBeNull();q.ticks(200);expect(q.s.assist.phase).toBe('absent');expect(q.q.visit).toBeNull();
 });
 it('Spin Punch is a blockable short physical contact, not a remote guaranteed hit',()=>{
  const q=setup();q.b.x=q.a.x+90;q.a.attack('johnnyGoldenTandem');const hits=new Set<number>();for(let t=0;t<45;t++){q.step({}, {direction:1});q.m.hits.filter(h=>h.move.startsWith('johnnySpinPunch:')).forEach(h=>{expect(h.blocked).toBe(true);hits.add(h.serial)});}
  expect(hits.size).toBe(1);expect(q.b.health).toBe(q.b.data.health);expect(q.s.ammo.spent).toBe(0);
 });
 it('Scan has genuine preparation and a fresh T+Shift makes a fake without launching a ball',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});q.ticks(2);q.step({tauntHeld:true,pressed:['dash']});q.ticks(25);
  expect(q.q.fakes).toBe(1);expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(false);expect(q.b.health).toBe(q.b.data.health);expect(q.q.visit!.orders).toBe(1);
 });
 it('delayed throw differs from direct timing and still uses only a reserved physical ball',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(21,{tauntHeld:true,nailHeld:true});
  expect(q.s.powers.balls.filter(b=>b.phase==='windup')).toHaveLength(1);expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(false);
  q.ticks(20);expect(q.s.powers.balls.some(b=>['flight','return'].includes(b.phase))).toBe(true);expect(q.s.powers.balls).toHaveLength(2);
 });
 it('Scan positions a real ball, then can order its finite armed return',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});q.ticks(35);
  const ball=q.s.powers.balls.find(b=>b.arsenal?.mode==='scanFloat')!;expect(ball).toBeDefined();const x=ball.x;
  q.step({tauntHeld:true,direction:-1,pressed:['heavy']});q.ticks(13);expect(ball.phase).toBe('return');expect(ball.returnArmed).toBe(true);expect(ball.x).not.toBe(q.s.gyro.x);expect(Math.abs(ball.x-x)).toBeLessThan(150);
 });
 it('a player order while Johnny attacks changes Gyro without replacing the normal attack',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(25);q.a.attack('stand_heavy');q.step({tauntHeld:true,pressed:['heavy']});
  expect(q.a.moveId).toBe('stand_heavy');expect(q.q.visit!.order!.kind).toBe('scan');expect(q.q.visit!.orders).toBe(2);
 });
 it('compatible orders cap at three and every visit exits instead of becoming permanent',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(24);
  for(let t=0;t<140;t++){q.step(t%20===0?{tauntHeld:true,pressed:['light']}:{});expect(q.q.visit?.orders??3).toBeLessThanOrEqual(3);}
  q.ticks(70);expect(q.q.visit).toBeNull();expect(q.s.assist.phase).toBe('absent');
 });
 it('safe haven cover survives voluntarily ending tea and can support another special',()=>{
  const q=setup();q.s.nails=3;q.a.attack('johnnyTea');q.ticks(20,{nailHeld:true});const ball=q.s.powers.balls.find(b=>b.arsenal?.mode==='rolling')!;expect(ball).toBeDefined();const life=ball.arsenal!.life;
  q.step({direction:-1});q.ticks(9);expect(q.s.reload.phase).toBe('off');expect(ball.arsenal).toBeDefined();expect(q.a.attack('johnnyTrackingHole')).toBe(true);q.ticks(14);
  expect(ball.arsenal!.life).toBeLessThan(life);expect(q.s.arsenal.spatial.upper).not.toBeNull();expect(q.s.arsenal.spatial.mines).toHaveLength(0);expect(q.s.nails).toBeLessThanOrEqual(10);
 });
 it('short tea recovers only completed intervals; full held tea preserves capped healing',()=>{
  const q=setup();q.s.nails=0;q.a.health-=200;q.a.attack('johnnyTea');q.ticks(13,{nailHeld:true});expect(q.s.nails).toBe(0);q.ticks(1,{nailHeld:true});expect(q.s.nails).toBe(1);q.step({direction:-1});q.ticks(10);expect(q.s.nails).toBe(1);expect(q.a.health).toBe(q.a.data.health-200);
  q.s.assist.phase='absent';q.q.visit=null;q.a.attack('johnnyTea');q.ticks(70,{nailHeld:true});expect(q.s.nails).toBe(7);expect(q.s.healedThisRound).toBe(Math.round(q.a.data.health*.04));
 });
 it('a legacy shelter snapshot still clips only two pulses and never deletes a Super',()=>{
  const q=setup();q.a.attack('johnnyTea');q.ticks(25,{nailHeld:true});const ball=q.s.powers.balls.find(b=>b.arsenal?.mode==='rolling')!;expect(ball).toBeDefined();
  // Read compatibility only: no 10.0 command creates the former shelter mode.
  Object.assign(ball.arsenal!,{mode:'shelter',resistance:2,age:8});ball.x=500;ball.y=500;
  const beam={id:4,owner:1,move:'kamehameha_heavy',cast:1,facing:-1,x:800,y:500,length:750,radius:25,age:0,life:40,state:'active' as const,hitIds:[],impactAge:0};
  expect(johnnyGyroBeamScreen(q.m,beam)).toBe(286);expect(johnnyGyroBeamScreen(q.m,beam)).toBe(286);expect(ball.arsenal!.resistance).toBe(1);
  beam.age=7;expect(johnnyGyroBeamScreen(q.m,beam)).toBe(286);beam.age=14;expect(johnnyGyroBeamScreen(q.m,beam)).toBeUndefined();
  expect(johnnyGyroBeamScreen(q.m,{...beam,move:'gokuFury'})).toBeUndefined();
 });
 it('actual Kamehameha passes rolling cover, allowing only completed reload intervals beforehand',()=>{
  const q=setup();q.a.attack('johnnyTea');q.s.nails=0;q.b.attack('kamehameha_heavy');let clipped=false;
  for(let t=0;t<110;t++){q.step({nailHeld:true});clipped ||=q.q.interceptions>0;}
  expect(clipped).toBe(false);expect(q.a.health).toBeLessThan(q.a.data.health);expect(q.s.nails).toBeGreaterThan(0);expect(q.s.powers.balls).toHaveLength(2);
 });
 it('Golden Skin reduces exactly one eligible contact including a beam pulse, retaining stun and later damage',()=>{
  const q=setup();q.a.input={...neutral(),up:true};q.a.attack('johnnyTea');q.ticks(18,{nailHeld:true});expect(q.q.skin).not.toBeNull();
  expect(johnnyArsenalSkin(q.a,{...hitMove,beam:{range:700,radius:25,hits:4,interval:7}} as Move)).toBe(.45);
  expect(johnnyArsenalSkin(q.a,hitMove)).toBe(1);q.q.skin={life:60,used:false};expect(johnnyArsenalSkin(q.a,{...hitMove,super:true})).toBe(1);
 });
 it('interruption cancels an unlaunched deceptive throw; a previously launched physical ball remains finite',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});q.a.setState('hitstun');q.a.stun=40;q.ticks(35);
  expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(false);expect(q.q.visit).toBeNull();expect(q.b.health).toBe(q.b.data.health);
 });
 it('Spin infusion needs actual nail-ball contact and changes trajectory without buying another nail',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});q.ticks(28);const b=q.s.powers.balls.find(b=>b.arsenal)!;
  emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:b.x-8,y:b.y,previousX:b.x-16,previousY:b.y,vx:20,vy:0,direction:1,life:40});const id=q.s.shots[0].id,spent=q.s.ammo.spent;q.step();
  expect(q.q.infusions).toBe(1);expect(q.s.shots.find(n=>n.id===id)?.curve).toBeDefined();expect(q.s.ammo.spent).toBe(spent);
 });
 it('visit, hold and cover restore identically, then KO clears every manual ball source',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});q.ticks(30);const copy=restore(snapshot(q.m));
  for(let t=0;t<110;t++){q.step();copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
  q.a.health=0;q.step();expect(q.a.johnny!.arsenal.gyro.visit).toBeNull();expect(q.s.powers.balls.every(b=>!b.arsenal)).toBe(true);
 });
});
