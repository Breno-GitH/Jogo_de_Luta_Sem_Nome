import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {johnnyShellMask,transportArsenalNail,phantomMineBox} from '../src/engine/johnny-spatial-arsenal';
import {johnnySpatialBodyHurtboxes} from '../src/engine/johnny-network';
import {emitJohnnyNail} from '../src/engine/johnny-ammo';
import {spawnTrackingHole} from '../src/engine/johnny-powers';
import {legacyTerrain} from './helpers/johnny-legacy-terrain';
function setup(side=1){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?230:1050;b.x=a.x+side*620;a.facing=side;b.facing=-side;a.meter=100;
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 return{m,a,b,s:a.johnny!,q:a.johnny!.arsenal.spatial,step,ticks};
}
function mine(q:ReturnType<typeof setup>,type:'pursuit'|'ambush'|'vertical'|'relay'='ambush',distance=300){
 q.a.setState('idle');q.a.input=neutral();expect(q.a.attack('johnnyNailBarrage')).toBe(true);q.ticks(13);
 const a=q.s.arsenal.mortars.pop()!;legacyTerrain(q.a,a.seed,type,q.a.x+q.a.facing*distance);q.ticks(52);return q.q.mines.at(-1)!;
}
describe('9.0 prepared traps, partial Shell and independent remote arsenal',()=>{
 it.each([-1,0,1] as const)('ACT2 accepts the actual preparation direction %s after a back motion',direction=>{
  const q=setup();q.a.input={...neutral(),direction:-1};q.a.attack('johnnyNailBarrage');q.ticks(13,{direction});
  expect(q.s.arsenal.mortars[0].targetX).toBe(q.a.x+(direction===-1?180:direction===1?620:430));
 });
 it.each([1,-1])('physical mine seed pays one nail, travels before formation and survives another attack, side %s',side=>{
  const q=setup(side);q.a.attack('johnnyNailBarrage');q.ticks(13);expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.mortars[0].phase).toBe('flight');expect(q.b.health).toBe(q.b.data.health);
  q.ticks(30);q.a.attack('johnnyNailBullet');q.ticks(15);expect(q.s.arsenal.mortars).toHaveLength(1);expect(q.s.ammo.spent).toBe(2);
 });
 it('Ambush waits for a manual order, warns, contacts once and never gives ammunition',()=>{
  const q=setup(),h=mine(q);expect(h.phase).toBe('ready');const life=h.life;q.b.x=h.x;q.b.y=q.b.groundY;
  q.step({up:true,pressed:['light']});expect(h.phase).toBe('warning');expect(h.activations).toBe(1);expect(q.b.health).toBe(q.b.data.health);
  const hits=new Set<number>();for(let t=0;t<65;t++){q.step();q.m.hits.filter(x=>x.move.startsWith('johnnyPhantomMine:')).forEach(x=>hits.add(x.serial));}
  expect(hits.size).toBe(1);expect(q.s.ammo.spent).toBe(1);expect(h.life).toBeLessThan(life);
 });
 it('Vertical Mine has a separate high physical volume and can be blocked normally',()=>{
  const q=setup(),h=mine(q,'vertical');expect(phantomMineBox(h).h).toBe(165);q.b.x=h.x;
  q.step({up:true,pressed:['light']},{direction:1});q.ticks(11);q.step({}, {direction:1});
  const hits=q.m.hits.filter(x=>x.move.startsWith('johnnyPhantomMine:'));expect(hits).toHaveLength(1);expect(hits[0].blocked).toBe(true);expect(q.b.health).toBe(q.b.data.health);
 });
 it('manual chain keeps the chosen reverse order, spaces warnings and preserves lifetime/contact limits',()=>{
  const q=setup(),first=mine(q,'ambush',200),second=mine(q,'ambush',450);const firstLife=first.life;
  q.step({up:true,direction:-1,pressed:['light']});expect(second.phase).toBe('warning');expect(first.phase).toBe('ready');
  q.ticks(35);q.step({up:true,pressed:['light'],direction:1});
  expect(q.q.chain.length).toBeGreaterThan(0);expect(first.life).toBeLessThan(firstLife);q.ticks(100);expect(first.activations).toBeLessThanOrEqual(2);expect(second.activations).toBeLessThanOrEqual(2);
 });
 it('physical Steel Ball contact infuses a waiting trap once; an absent ball cannot do so',()=>{
  const q=setup(),h=mine(q);expect(h.infused).toBe(false);const b=q.s.powers.balls[0];b.phase='flight';b.style='spiral';b.x=h.x;b.y=h.y-20;b.vx=0;b.vy=0;
  q.step();expect(h.infused).toBe(true);expect(h.phase).toBe('warning');const count=h.activations;q.step();expect(h.activations).toBe(count);expect(q.s.powers.balls).toHaveLength(2);
 });
 it('Relay modifies an existing nail on physical contact without changing its ID or buying a new nail',()=>{
  const q=setup(),h=mine(q,'relay');emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:h.x-10,y:h.y-51,previousX:h.x-20,previousY:h.y-51,vx:20,vy:0,direction:1,life:40});
  const p=q.s.shots[0],id=p.id,spent=q.s.ammo.spent;transportArsenalNail(q.a,p,{x:h.x-20,y:h.y-56,w:30,h:10});
  expect(p.vy).toBeLessThan(0);expect(p.id).toBe(id);expect(p.life).toBe(40);expect(q.s.ammo.spent).toBe(spent);expect(h.relayUses).toBe(1);
 });
 it.each([1,-1])('Shell removes only the visible upper body and expires, side %s',side=>{
  const q=setup(side);q.a.attack('johnnyWormhole');q.ticks(8);const mask=johnnyShellMask(q.a)!;expect(mask).toBeDefined();expect(q.s.ammo.spent).toBe(1);
  const boxes=johnnySpatialBodyHurtboxes(q.a,[{x:q.a.x-36,y:q.a.y-70,w:73,h:65}]);
  expect(boxes).toEqual([{x:q.a.x-36,y:q.a.y-32,w:73,h:27}]);expect(q.a.invulnerable).toBe(false);expect(q.q.remotes).toHaveLength(0);
  q.ticks(28);expect(johnnyShellMask(q.a)).toBeUndefined();expect(q.a.state).not.toBe('grabbed');
 });
 it('prepared Shell needs no extra self shot; manual retaliation still buys a distinct nail',()=>{
  const q=setup(),h=mine(q,'relay');q.s.nails=0;q.a.input=neutral();expect(q.a.attack('johnnyWormhole')).toBe(true);q.ticks(10);
  expect(johnnyShellMask(q.a)).toBeDefined();expect(q.s.ammo.spent).toBe(1);q.s.nails=2;q.step({pressed:['light']});expect(q.q.remotes).toHaveLength(1);q.ticks(11);
  expect(q.s.ammo.spent).toBe(2);expect(q.s.shots[0].x).toBeGreaterThan(h.x);expect(q.s.shots[0].move).toBe('johnnyWormhole');
 });
 it('real Kamehameha sees the hidden region but resumes contact after Shell expires',()=>{
  const q=setup();q.b.attack('kamehameha_heavy');q.ticks(12);expect(q.a.attack('johnnyWormhole')).toBe(true);
  let avoided=false,resumed=false;
  for(let t=0;t<85;t++){q.step();if(q.m.beams.some(b=>b.state==='active')&&johnnyShellMask(q.a)&&!q.m.hits.length)avoided=true;
   if(!johnnyShellMask(q.a)&&q.m.hits.some(h=>h.move==='kamehameha_heavy'))resumed=true;}
  expect(avoided).toBe(true);expect(resumed).toBe(true);expect(q.s.ammo.spent).toBe(1);
 });
 it('Shell cannot break confirmed stun, and interruption cancels a prepared remote without charging it',()=>{
  const q=setup();q.a.setState('hitstun');q.a.stun=20;expect(q.a.attack('johnnyWormhole')).toBe(false);q.ticks(30);q.a.attack('johnnyWormhole');q.ticks(10);q.step({pressed:['medium']});expect(q.q.remotes).toHaveLength(1);
  const spent=q.s.ammo.spent;q.a.setState('hitstun');q.a.stun=30;q.ticks(25);expect(q.q.remotes).toHaveLength(0);expect(q.s.ammo.spent).toBe(spent);expect(johnnyShellMask(q.a)).toBeUndefined();
 });
 it('three finite moving origins wait for a manual warned shot and survive a normal attack',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);expect(q.q.omni!.exits).toHaveLength(3);expect(q.s.ammo.spent).toBe(1);q.ticks(9);expect(q.q.remotes).toHaveLength(0);
  q.ticks(14);expect(q.a.state).toBe('idle');expect(q.q.omni).not.toBeNull();q.a.attack('stand_light');q.ticks(25);q.step({up:true,pressed:['medium']});expect(q.q.remotes.some(r=>r.part==='hand')).toBe(true);q.ticks(14);expect(q.s.ammo.spent).toBe(2);
  q.ticks(260);expect(q.q.omni).toBeNull();expect(q.s.field.exits).toHaveLength(0);
 });
 it('a manually cancelled Phantom Hand feints, never hits and never consumes a nail',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);q.step({pressed:['light']});q.ticks(3);q.step({pressed:['dash']});expect(q.q.feints).toBe(1);q.ticks(25);expect(q.s.ammo.spent).toBe(1);expect(q.b.health).toBe(q.b.data.health);
 });
 it('an active network cannot be refreshed for free to reset its three orders',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(35);expect(q.a.canStartSpecial('johnnyCrossfire')).toBe(false);q.ticks(220);expect(q.a.canStartSpecial('johnnyCrossfire')).toBe(true);
 });
 it('losing the last nail before a remote release resolves dry and never retries after a later reload',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);q.step({pressed:['light']});q.s.nails=0;q.ticks(11);const r=q.q.remotes[0];expect(r.resolved).toBe(true);expect(r.fired).toBe(false);expect(q.s.ammo.spent).toBe(1);
  q.s.nails=3;q.ticks(8);expect(q.s.ammo.spent).toBe(1);expect(q.s.shots).toHaveLength(0);
 });
 it('remote preparation is visible before its origin produces a shot, and orders cap at three',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(30);
  // The corrected rear-facing nail can now connect: issue later manual orders
  // on active owner ticks rather than losing test inputs inside the resulting hitstop.
  for(let t=0;t<160;t++){const o=q.q.omni!;q.step(!q.m.hitstop&&o.orders<3&&o.age-o.lastOrder>=18?{up:true,pressed:['heavy']}:{});}
  expect(q.q.omni!.orders).toBe(3);expect(q.s.ammo.spent).toBe(4);expect(q.q.remotes.length).toBeLessThanOrEqual(2);
 });
 it('recursive routing preserves a physical nail ID, life and debit and requires actual entrance contact',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(35);q.s.shots=[];const o=q.q.omni!;
  emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:o.entryX-12,y:o.entryY,previousX:o.entryX-30,previousY:o.entryY,vx:20,vy:0,direction:1,life:48});const p=q.s.shots.pop()!,spent=q.s.ammo.spent;
  expect(transportArsenalNail(q.a,p,{x:0,y:0,w:5,h:5})).toBe(false);
  expect(transportArsenalNail(q.a,p,{x:o.entryX-20,y:o.entryY-5,w:30,h:10})).toBe(true);q.ticks(10);
  const routed=q.s.shots.find(n=>n.id===p.id)!;expect(routed).toBeDefined();expect(routed.life).toBeLessThan(p.life);expect(routed.networkPasses).toBe(1);expect(q.s.ammo.spent).toBe(spent);
 });
 it('a prepared terrain order remains usable with no nails, without granting a new seed',()=>{
  const q=setup(),h=mine(q);q.s.nails=0;q.step({up:true,pressed:['light']});
  expect(h.phase).toBe('warning');expect(q.q.mines).toHaveLength(1);expect(q.s.ammo.spent).toBe(1);
 });
 it('a Cannon residual can be armed without ammunition and shares the three-mine terrain cap',()=>{
  const q=setup();spawnTrackingHole(q.a,420,undefined,true);q.s.nails=0;q.step({up:true,pressed:['light']});
  expect(q.s.powers.holes[0].armed).toBe(true);expect(q.s.powers.holes[0].warning).toBeGreaterThan(0);expect(q.s.ammo.spent).toBe(0);
  q.a.setState('idle');q.s.nails=5;mine(q,'ambush',320);mine(q,'ambush',450);expect(q.q.mines.length+q.s.powers.holes.length).toBe(3);
  spawnTrackingHole(q.a,600,undefined,true);expect(q.q.mines.length+q.s.powers.holes.length).toBe(3);
 });
 it('the Glide follow-up enters current Shell safely, without accessing the retired Body Transfer state',()=>{
  const q=setup();spawnTrackingHole(q.a,420,undefined,true);q.step({down:true,pressed:['dash']});q.ticks(8);expect(q.s.tactics.glide.active).toBe(true);
  expect(()=>q.step({pressed:['medium']})).not.toThrow();expect(q.a.moveId).toBe('johnnyWormhole');expect(q.q.shell).not.toBeNull();expect(q.s.tactics.glide.active).toBe(false);expect(q.s.field.network.self).toBeNull();
 });
 it('ACT3 reuses prepared terrain without adding mines even when J is held',()=>{
  const q=setup();mine(q);const before=q.s.ammo.spent;q.a.input={...neutral(),nailHeld:true};q.a.attack('johnnyTrackingHole');q.step({nailHeld:true});q.ticks(14);expect(q.s.ammo.spent).toBe(before);
  q.a.setState('idle');q.a.input={...neutral(),nailHeld:true};q.a.attack('johnnyTrackingHole');q.ticks(14,{nailHeld:true});expect(q.s.ammo.spent).toBe(before);expect(q.q.mines).toHaveLength(1);expect(q.q.upper?.prepared).toBe(true);
 });
 it.each([1,-1])('corner exits obey the map and never guarantee a remote hit, side %s',side=>{
  const q=setup(side);q.a.x=side===1?1160:120;q.b.x=side===1?700:580;q.a.attack('johnnyCrossfire');q.ticks(80);
  expect(q.s.field.exits.every(e=>e.x>=55&&e.x<=1225)).toBe(true);expect(q.b.health).toBe(q.b.data.health);expect(q.m.capture).toBeFalsy();expect(q.m.cinematicActive).toBe(false);
 });
 it('a low strike can contact the exposed legs during a valid Shell window',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(10);const box={x:q.a.x-30,y:q.a.y-20,w:60,h:15};
  const hit=q.m.applyCompanionContact(q.b,{startup:0,active:1,recovery:0,damage:20,stun:12,blockstun:8,push:2,launch:0,rank:1,level:'low',box,cancels:[]},'shellLegCheck',box,-1);
  expect(hit).toBeDefined();expect(q.a.health).toBe(q.a.data.health-20);expect(johnnyShellMask(q.a)).toBeUndefined();
 });
 it('remote flesh can be punished before emission, without making its owner invulnerable',()=>{
  const q=setup();q.a.attack('johnnyCrossfire');q.ticks(9);q.step({pressed:['light']});q.ticks(6);const r=q.q.remotes[0];expect(r.fired).toBe(false);
  const box={x:r.x,y:r.y-18,w:55,h:35};const hit=q.m.applyCompanionContact(q.b,{startup:0,active:1,recovery:0,damage:25,stun:20,blockstun:8,push:2,launch:0,rank:1,level:'mid',box,cancels:[]},'remotePunish',box,-1);
  expect(hit?.damage).toBe(25);q.ticks(20);expect(q.s.ammo.spent).toBe(1);expect(q.q.remotes).toHaveLength(0);
 });
 it('a special buffered at the end of blockstun starts on the first legal tick',()=>{
  const q=setup();q.a.setState('blockstun');q.a.stun=4;
  q.step({down:true});q.step({down:true,direction:-1});q.step({direction:-1,pressed:['medium']});
  expect(q.a.state).toBe('blockstun');q.step();q.step();
  expect(q.a.moveId).toBe('johnnyWormhole');expect(q.a.state).toBe('attack');expect(q.s.ammo.spent).toBe(0);
 });
 it('mine and remote state restore deterministically; KO removes all temporary sources',()=>{
  const q=setup();mine(q,'relay');q.a.attack('johnnyCrossfire');q.ticks(18);const copy=restore(snapshot(q.m));
  for(let t=0;t<100;t++){const input=t===20?{...neutral(),up:true,pressed:['medium'] as InputFrame['pressed']}:neutral();q.m.step([input,neutral()]);copy.step([input,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
  q.a.health=0;q.step();expect(q.a.johnny!.arsenal.spatial.mines).toHaveLength(0);expect(q.a.johnny!.arsenal.spatial.remotes).toHaveLength(0);expect(q.a.johnny!.arsenal.spatial.omni).toBeNull();
 });
});
