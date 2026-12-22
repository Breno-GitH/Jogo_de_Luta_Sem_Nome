import * as R from './helpers/johnny9-regression';
import { describe,it,expect } from 'vitest';
import { Match } from '../src/engine/combat';
import { characters } from '../src/engine/characters';
import { neutral,type InputFrame } from '../src/engine/types';
import { snapshot,restore,hashState } from '../src/engine/state';
export function setup(side=1){const m=new Match(characters.johnny,{training:true,arenaId:'dojo'},characters.samurai);m.phase='fight';const[a,b]=m.fighters;a.x=side===1?220:1060;b.x=a.x+side*650;a.facing=side;b.facing=-side;a.meter=100;const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let k=0;k<n;k++)step(i)};return {m,a,b,s:a.johnny!,step,ticks}}
describe('Johnny 8.1 shooting contracts',()=>{
 it.each([1,-1])('a tap emits by frame eight and holding after release never creates another shot, side %s',side=>{const q=setup(side);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(8);expect(q.s.ammo.spent).toBe(1);expect(q.s.shots).toHaveLength(1);expect(Math.sign(q.s.shots[0].vx)).toBe(side);q.ticks(15,{nailHeld:true});expect(q.s.ammo.spent).toBe(1)});
 it('a fresh manual second shot buys exactly one independent upward trajectory',()=>{const q=setup();q.a.attack('johnnyNailBullet');q.ticks(11);q.step({pressed:['light'],up:true});q.ticks(5);expect(q.s.ammo.spent).toBe(2);expect(q.s.shots.some(p=>p.vy<0)).toBe(true);q.ticks(40);expect(q.s.ammo.spent).toBe(2)});
 it("basic Mortar costs one seed; Cross Mortar pays the second and never auto-calls Gyro",()=>{
R.mortarPattern("ground");R.mortarPattern("cross");
});
 it('a confirmed drill causes damage without manufacturing a second-chance credit',()=>{const q=setup();q.b.x=550;q.a.attack('johnnyGoldenDrill');q.ticks(45);expect(q.b.health).toBeLessThan(q.b.data.health);expect(q.s.field.residual).toBeNull();expect(q.s.powers.holes).toHaveLength(0)});
 it('a missed drill reaches a real boundary then leaves one manually armed credit',()=>{const q=setup();q.b.x=80;q.a.attack('johnnyGoldenDrill');q.ticks(43);q.b.x=80;q.b.setState('idle');q.ticks(20);expect(q.s.field.residual).not.toBeNull();expect(q.s.powers.holes).toHaveLength(1);expect(q.s.powers.holes[0].armed).toBe(false);q.step({down:true,pressed:['heavy']});expect(q.s.field.residual).toBeNull();expect(q.s.powers.holes[0].armed).toBe(true);expect(q.s.ammo.spent).toBe(1)});
 it('shot debit and trajectory survive snapshot replay exactly',()=>{const q=setup();q.a.attack('johnnyNailBullet');q.ticks(11);const saved=snapshot(q.m);q.step({up:true,pressed:['light']});q.ticks(18);const hash=hashState(snapshot(q.m));restore(saved,q.m);q.step({up:true,pressed:['light']});q.ticks(18);expect(hashState(snapshot(q.m))).toBe(hash)});
});

import { spawnTrackingHole } from '../src/engine/johnny-powers';
describe('Johnny 8.1 spatial contracts',()=>{
 it("ACT3 pays its entry shot, keeps position and requires a manual offensive order",()=>{
R.shellContract();
});
 it("Shell needs a fresh press and separate nail for its manual retaliation",()=>{
R.shellContract(1,false,"medium");
});
 it("a placed Ambush stays fixed and cannot automatically follow an airborne enemy",()=>{
R.mineContract(1,"ambush");
});
 it("manual Minefield chain activates separate threats at least 20 ticks apart",()=>{
R.mineChain();
});
 it("Omnidirectional Execution returns control and survives a normal attack",()=>{
R.omniContract();
});
 it('spatial state survives restore and interruption cannot leave exposed remote flesh',()=>{const q=setup();q.a.attack('johnnyWormhole');q.ticks(12);const snap=snapshot(q.m);q.ticks(25);const expected=hashState(snapshot(q.m));restore(snap,q.m);q.ticks(25);expect(hashState(snapshot(q.m))).toBe(expected);q.a.setState('hitstun');q.a.stun=30;q.ticks(2);expect(q.a.johnny!.field.remote).toBeNull()});
});
describe('Johnny 8.1 reload, cavalry and independent orders',()=>{
 it('tap tea returns one nail by frame 14 and releases control without healing',()=>{const q=setup();q.s.nails=0;q.a.health-=100;q.a.attack('johnnyTea');q.ticks(14);expect(q.s.nails).toBe(1);expect(q.a.health).toBe(q.a.data.health-100);q.ticks(9);expect(q.s.reload.phase).toBe('off');expect(q.a.state).toBe('idle')});
 it('held tea restores six nails one at a time and heals only on the sixth full sip',()=>{const q=setup();q.s.nails=0;q.a.health-=100;q.a.attack('johnnyTea');q.ticks(14,{nailHeld:true});expect(q.s.nails).toBe(1);q.ticks(8,{nailHeld:true});expect(q.s.nails).toBe(2);q.ticks(31,{nailHeld:true});expect(q.a.health).toBe(q.a.data.health-100);q.ticks(1,{nailHeld:true});expect(q.s.nails).toBe(6);expect(q.a.health).toBeGreaterThan(q.a.data.health-100);expect(q.s.teaCooldown).toBeGreaterThan(0)});
 it('interrupted fractional sip restores no nail and cannot heal',()=>{const q=setup();q.s.nails=0;q.a.attack('johnnyTea');q.ticks(13,{nailHeld:true});q.a.setState('hitstun');q.a.stun=30;q.ticks(5);expect(q.s.nails).toBe(0);expect(q.s.reload.phase).toBe('off');expect(q.s.healedThisRound).toBe(0)});
 it.each([1,-1])('real horse entry boards within 44 frames, side %s',side=>{const q=setup(side);expect(q.a.attack('johnnySlowDancer')).toBe(true);q.ticks(44);expect(q.s.horse.phase).toBe('mounted');expect(q.s.horse.remaining).toBeLessThanOrEqual(300);expect(q.s.ammo.spent).toBe(0)});
 it('Master of Spin starts at zero bar and a manual independent order preserves the owner attack',()=>{const q=setup();q.a.meter=0;expect(q.a.attack('johnnyGoldenTandem')).toBe(true);q.ticks(20);expect(q.a.attack('johnnyGoldenDrill')).toBe(true);q.ticks(11);const cast=q.s.cast;q.step({down:true,pressed:['medium']});expect(q.a.moveId).toBe('johnnyGoldenDrill');expect(q.a.state).toBe('attack');expect(q.s.cast).toBe(cast);expect(q.a.meter).toBe(0);q.ticks(10);expect(q.s.ammo.spent).toBe(1)});
 it('physical hoof and rear kick have zero nail debit at zero ammo',()=>{const q=setup();q.s.horse.phase='mounted';q.s.horse.remaining=300;q.s.horse.facing=1;q.s.nails=0;for(const move of ['stand_medium','stand_heavy','crouch_medium','crouch_heavy']){q.a.setState('idle');expect(q.a.attack(move)).toBe(true);q.ticks(60)}expect(q.s.ammo.spent).toBe(0)});
});
import { inputJohnnyResonance } from '../src/engine/johnny-resonance';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
describe('Johnny 8.1 Golden Resonance and protected presentation',()=>{
 it('ordinary mounted movement prepares Spin; no stationary generation or free Ball Breaker',()=>{const q=setup();q.s.horse.phase='mounted';q.s.horse.remaining=300;q.s.horse.x=q.a.x;q.ticks(20);expect(q.s.horse.spin??0).toBe(0);expect(inputJohnnyResonance(q.a,{...neutral(),up:true,pressed:['heavy']})).toBe(false);q.ticks(30,{direction:1});expect(q.s.horse.spin).toBeGreaterThanOrEqual(120);q.a.meter=24;expect(inputJohnnyResonance(q.a,{...neutral(),up:true,pressed:['heavy']})).toBe(false)});
 it('prepared resonance reserves one real ball, spends 25 Spin and deals at most one contact',()=>{const q=setup();q.b.x=450;q.s.horse.phase='mounted';q.s.horse.remaining=300;q.s.horse.x=q.a.x;q.s.horse.spin=120;expect(inputJohnnyResonance(q.a,{...neutral(),up:true,pressed:['heavy']})).toBe(true);expect(q.a.meter).toBe(75);expect(q.s.powers.balls.filter(b=>b.phase==='resonance')).toHaveLength(1);const impacts=new Set<number>();for(let t=0;t<70;t++){q.step();for(const h of q.m.hits)if(h.attacker===q.a.id&&h.damage)impacts.add(h.serial)}expect(impacts.size).toBe(1);expect(q.s.powers.resonance).toBeNull();expect(q.s.ammo.spent).toBe(0);expect(q.s.horse.spin??0).toBeLessThan(120)});
 it('KO cleans the reserved ball and resonance entity with no follow-up hit',()=>{const q=setup();q.s.horse.spin=120;expect(inputJohnnyResonance(q.a,{...neutral(),up:true,pressed:['heavy']})).toBe(true);q.a.health=0;q.step();expect(q.a.johnny!.powers.resonance).toBeNull();expect(q.a.johnny!.powers.balls.every(b=>b.phase!=='resonance')).toBe(true)});
 it('all 49 approved PNGs and five Super/audio sources retain their exact hashes',()=>{const p=JSON.parse(readFileSync('docs/characters/johnny/evidence/rework-v81/protected-v8.json','utf8'));expect(p.files).toHaveLength(54);for(const f of p.files)expect(createHash('sha256').update(readFileSync(f.file)).digest('hex'),f.file).toBe(f.sha256)});
});

it('Time Stop freezes the new resonance, reserved ball and mounted Spin, then restores deterministically',()=>{
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo'},characters.dio);m.phase='fight';const[a,b]=m.fighters;a.x=250;b.x=1050;a.facing=1;b.facing=-1;a.meter=100;a.johnny!.horse.spin=120;
 expect(inputJohnnyResonance(a,{...neutral(),up:true,pressed:['heavy']})).toBe(true);expect(m.temporal.activate(1)).toBe(true);
 const frozen=JSON.stringify(a.johnny!.powers);for(let t=0;t<30;t++)m.step([neutral(),neutral()]);expect(JSON.stringify(a.johnny!.powers)).toBe(frozen);
 const copy=restore(snapshot(m));for(let t=0;t<220;t++){m.step([neutral(),neutral()]);copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)))}
});
it('mounted tea preserves the complete vulnerable recovery after a long six-nail reload',()=>{const q=setup();q.s.horse.phase='mounted';q.s.horse.remaining=300;q.s.horse.x=q.a.x;q.s.nails=0;q.a.health-=100;expect(q.a.attack('johnnyTea')).toBe(true);for(let t=0;t<100&&q.s.reload.phase!=='recover';t++)q.step({nailHeld:true});expect(q.s.nails).toBe(6);expect(q.s.reload.phase).toBe('recover');q.ticks(6,{nailHeld:true});expect(q.s.reload.phase).toBe('recover');q.ticks(3);expect(q.s.reload.phase).toBe('off');});
it('mounted basic Master of Spin requires no bar or nail; resonance selects a deliberate low or high trajectory',()=>{for(const high of [false,true]){const q=setup();q.s.horse.phase='mounted';q.s.horse.remaining=300;q.s.horse.x=q.a.x;q.a.meter=0;q.s.nails=0;expect(q.a.attack('johnnyGoldenTandem')).toBe(true);expect(q.a.meter).toBe(0);q.a.meter=25;q.s.horse.spin=120;expect(inputJohnnyResonance(q.a,{...neutral(),up:true,direction:high?-1:0,pressed:['heavy']})).toBe(true);expect(q.s.powers.resonance!.vy).toBe(high?0:3.2);const y=q.s.powers.resonance!.y;q.ticks(20);expect(q.s.powers.resonance).toBeTruthy();if(high)expect(q.s.powers.resonance!.y).toBe(y);else expect(q.s.powers.resonance!.y).toBeGreaterThan(y);expect(q.s.ammo.spent).toBe(0)}});
