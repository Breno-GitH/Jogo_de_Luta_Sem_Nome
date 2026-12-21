import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame,type Button} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {validInput} from '../src/net/protocol';
import {johnnyGyroSpinPose} from '../src/engine/johnny-spin-poses';
import {johnnyArsenalSkin} from '../src/engine/johnny-gyro-arsenal';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?230:1050;b.x=a.x+side*650;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s:a.johnny!,g:a.johnny!.arsenal.gyro,step,ticks};
}
function start(q:ReturnType<typeof setup>,button?:Button){expect(q.a.attack('johnnyGoldenTandem')).toBe(true);q.ticks(2);if(button)q.step({pressed:[button]});}
describe('10.0 Go! Go! Zeppeli! — physical, independent orders',()=>{
 it.each([1,-1])('Scan requires a second reserved ball and an actual collision, facing %s',side=>{
  const q=setup(side);start(q,'heavy');q.ticks(30);
  const first=q.s.powers.balls.find(b=>b.arsenal?.mode==='scanFloat')!;expect(first).toBeDefined();expect(first.arsenal!.settled).toBe(true);
  expect(q.s.field.banks).toBe(0);const firstCast=first.cast;
  q.step({tauntHeld:true,pressed:['heavy']});expect(q.g.visit!.order!.kind).toBe('scan');
  const second=q.s.powers.balls.find(b=>b!==first)!;expect(second.phase).toBe('windup');expect(first.cast).toBe(firstCast);
  let banked=false;for(let t=0;t<60;t++){q.step();banked ||= q.s.field.banks>0;expect(q.s.powers.balls).toHaveLength(2);}
  expect(banked).toBe(true);expect(q.s.ammo.spent).toBe(0);q.ticks(180);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);
 });
 it.each([1,-1])('Raaaaugh rolls on the floor and manual lift starts at that ball, facing %s',side=>{
  const q=setup(side);start(q,'medium');q.ticks(30);const b=q.s.powers.balls.find(b=>b.arsenal?.mode==='rolling')!;
  expect(b.arsenal!.settled).toBe(true);const x=b.x,cast=b.cast;q.step({tauntHeld:true,pressed:['medium']});
  expect(q.g.visit!.order!.variant).toBe('burst');q.ticks(9);expect(b.arsenal!.mode).toBe('rollingLift');expect(b.cast).toBe(cast);
  expect((b.x-x)*side).toBeGreaterThan(0);expect(Math.abs(b.x-x)).toBeLessThan(90);expect(b.y).toBeLessThan(q.a.groundY-10);
  q.ticks(160);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);
 });
 it('a fake returns the reserved ball without launching, consuming ammo or waiting forever',()=>{
  const q=setup();start(q);q.step({tauntHeld:true,pressed:['dash']});q.ticks(40);
  expect(q.g.fakes).toBe(1);expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(false);expect(q.s.ammo.spent).toBe(0);q.ticks(180);expect(q.g.visit).toBeNull();
 });
 it('held T+J delays one throw for at most 24 action ticks, no repeated order',()=>{
  const q=setup();start(q);q.ticks(19,{tauntHeld:true,nailHeld:true});
  expect(q.s.powers.balls.filter(b=>b.phase==='windup')).toHaveLength(1);expect(q.g.visit!.orders).toBe(1);
  q.ticks(16,{tauntHeld:true,nailHeld:true});expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(true);expect(q.g.visit!.orders).toBe(1);
 });
 it.each(['stand_light','stand_medium','stand_heavy','crouch_light','crouch_medium','crouch_heavy'])('normal %s remains usable during a visit',move=>{
  const q=setup();start(q,'heavy');q.ticks(24);expect(q.a.attack(move)).toBe(true);q.step();expect(q.a.moveId).toBe(move);expect(q.g.visit!.orders).toBe(1);
 });
 it('an order does not replace or stall Johnny’s own attack, or mutate the raw LAN input',()=>{
  const q=setup();start(q,'heavy');q.ticks(27);expect(q.a.attack('stand_heavy')).toBe(true);const clock=q.a.stateFrame;
  const i:InputFrame={...neutral(),tauntHeld:true,pressed:['medium']},saved=JSON.stringify(i);q.m.step([i,neutral()]);
  expect(JSON.stringify(i)).toBe(saved);expect(q.a.moveId).toBe('stand_heavy');expect(q.a.stateFrame).toBe(clock+1);expect(q.g.visit!.order!.kind).toBe('rolling');
 });
 it('T orders preserve movement and jump input rather than consuming the whole fighter tick',()=>{
  const q=setup();start(q,'heavy');q.ticks(27);q.step({tauntHeld:true,direction:1,up:true,pressed:['medium','jump']});
  expect(['jumpStart','air']).toContain(q.a.state);expect(q.g.visit!.orders).toBe(2);expect(q.a.moveId).not.toBe('stand_medium');
 });
 it('outside a visit T does not change Johnny’s ordinary up+attack interpretation',()=>{
  const q=setup();q.step({tauntHeld:true,up:true,pressed:['light','jump']});expect(q.a.moveId).toBe('stand_light');expect(q.a.airborne).toBe(false);expect(q.s.assist.phase).toBe('absent');
 });
 it('T+J orders Gyro during a nail recovery without spending the second-shot credit or rewinding Johnny',()=>{
  const q=setup();start(q,'heavy');q.ticks(27);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(10);const spent=q.s.ammo.spent,frame=q.a.stateFrame;
  q.step({tauntHeld:true,nailHeld:true,pressed:['light']});expect(q.g.visit!.order!.kind).toBe('spin');expect(q.s.arsenal.plan!.followAt).toBe(0);expect(q.a.stateFrame).toBe(frame+1);expect(q.s.ammo.spent).toBe(spent);
 });
 it('close Spin Punch is blockable; a distant punch never becomes guaranteed damage',()=>{
  const q=setup();q.b.x=q.a.x+90;start(q);let contact=0;for(let t=0;t<45;t++){q.step({}, {direction:1});contact+=q.m.hits.filter(h=>h.move.startsWith('johnnySpinPunch:')).length;}
  expect(contact).toBe(1);expect(q.b.health).toBe(q.b.data.health);expect(q.s.ammo.spent).toBe(0);
 });
 it('Golden Skin needs successive physical body contacts and reduces only one legitimate strike',()=>{
  const q=setup();q.a.input={...neutral(),up:true};q.a.health-=120;q.a.attack('johnnyTea');q.ticks(10,{nailHeld:true});expect(q.g.skin).toBeNull();
  q.ticks(24,{nailHeld:true});expect(q.g.skin?.bodyContact).toBe(true);expect(q.s.powers.balls).toHaveLength(2);
  const hit={...characters.johnny.moves.stand_heavy,damage:100};expect(johnnyArsenalSkin(q.a,hit)).toBe(.45);expect(johnnyArsenalSkin(q.a,hit)).toBe(1);expect(q.a.stun).toBe(0);
 });
 it('interruption before emission cancels the order and cannot create an offensive return',()=>{
  const q=setup();start(q,'heavy');q.a.setState('hitstun');q.a.stun=40;q.ticks(120);
  expect(q.s.powers.balls.some(b=>b.returnArmed||b.arsenal)).toBe(false);expect(q.b.health).toBe(q.b.data.health);expect(q.g.visit).toBeNull();
 });
 it('a failed Scan does not manufacture a third ball when both physical slots are occupied',()=>{
  const q=setup();start(q,'heavy');q.ticks(30);q.step({tauntHeld:true,pressed:['heavy']});q.ticks(20);const casts=q.s.powers.balls.map(b=>b.cast);
  q.step({tauntHeld:true,pressed:['heavy']});expect(q.s.powers.balls).toHaveLength(2);expect(q.s.powers.balls.map(b=>b.cast)).toEqual(casts);q.ticks(220);expect(q.g.visit).toBeNull();
 });
 it('new native gestures have distinct poses and mirrored hand pivots',()=>{
  const q=setup();start(q,'medium');q.ticks(3);const a=johnnyGyroSpinPose(q.a)!;expect(a.clip).toMatch(/^gyroSpinPose/);
  const x=q.s.gyro.x,d=q.s.assist.facing;q.s.assist.facing=-d;const b=johnnyGyroSpinPose(q.a)!;expect(a.hand.x-x).toBe(-(b.hand.x-x));expect(a.hand.y).toBe(b.hand.y);
 });
 it('snapshots replay delay, rolling and Scan decisions identically including held modifiers',()=>{
  const q=setup();start(q,'heavy');q.ticks(27);const copy=restore(snapshot(q.m));
  for(let t=0;t<180;t++){const i={...neutral(),tauntHeld:t<60,pressed:t===0?['heavy' as const]:t===30?['medium' as const]:[]};q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 });
 it('LAN accepts only a boolean physical modifier',()=>{
  expect(validInput({...neutral(),tauntHeld:true})).toBe(true);expect(validInput({...neutral(),tauntHeld:'yes'})).toBe(false);expect(validInput({...neutral(),tauntHeld:true,helperAI:true})).toBe(false);
 });
});
