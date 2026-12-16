import { describe,it,expect } from 'vitest';
import { Match } from '../src/engine/combat';
import { characters } from '../src/engine/characters';
import { neutral,type InputFrame } from '../src/engine/types';
import { snapshot,restore,hashState } from '../src/engine/state';
export function setup(side=1){const m=new Match(characters.johnny,{training:true,arenaId:'dojo'},characters.samurai);m.phase='fight';const[a,b]=m.fighters;a.x=side===1?220:1060;b.x=a.x+side*650;a.facing=side;b.facing=-side;a.meter=100;const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let k=0;k<n;k++)step(i)};return {m,a,b,s:a.johnny!,step,ticks}}
describe('Johnny 8.1 shooting contracts',()=>{
 it.each([1,-1])('first shot is emitted by frame eight despite held J, side %s',side=>{const q=setup(side);expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(8,{nailHeld:true});expect(q.s.ammo.spent).toBe(1);expect(q.s.shots).toHaveLength(1);expect(Math.sign(q.s.shots[0].vx)).toBe(side);q.ticks(15,{nailHeld:true});expect(q.s.ammo.spent).toBe(1)});
 it('a fresh manual second shot buys exactly one independent upward trajectory',()=>{const q=setup();q.a.attack('johnnyNailBullet');q.ticks(11);q.step({pressed:['light'],up:true});q.ticks(5);expect(q.s.ammo.spent).toBe(2);expect(q.s.shots.some(p=>p.vy<0)).toBe(true);q.ticks(40);expect(q.s.ammo.spent).toBe(2)});
 it('default ambush costs two nails and zero redundant Spin, false barrage costs one',()=>{for(const short of [false,true]){const q=setup();q.a.meter=0;expect(q.a.attack('johnnyNailBarrage')).toBe(true);q.ticks(5);if(short)q.step({pressed:['light']});q.ticks(30);expect(q.s.ammo.spent).toBe(short?1:2);expect(q.a.meter).toBe(0);expect(q.s.assist.phase).not.toBe('absent')}});
 it('a confirmed drill causes damage without manufacturing a second-chance credit',()=>{const q=setup();q.b.x=550;q.a.attack('johnnyGoldenDrill');q.ticks(45);expect(q.b.health).toBeLessThan(q.b.data.health);expect(q.s.field.residual).toBeNull();expect(q.s.powers.holes).toHaveLength(0)});
 it('a missed drill reaches a real boundary then leaves one manually armed credit',()=>{const q=setup();q.b.x=80;q.a.attack('johnnyGoldenDrill');q.ticks(43);q.b.x=80;q.b.setState('idle');q.ticks(20);expect(q.s.field.residual).not.toBeNull();expect(q.s.powers.holes).toHaveLength(1);expect(q.s.powers.holes[0].armed).toBe(false);q.step({down:true,pressed:['heavy']});expect(q.s.field.residual).toBeNull();expect(q.s.powers.holes[0].armed).toBe(true);expect(q.s.ammo.spent).toBe(1)});
 it('shot debit and trajectory survive snapshot replay exactly',()=>{const q=setup();q.a.attack('johnnyNailBullet');q.ticks(11);const saved=snapshot(q.m);q.step({up:true,pressed:['light']});q.ticks(18);const hash=hashState(snapshot(q.m));restore(saved,q.m);q.step({up:true,pressed:['light']});q.ticks(18);expect(hashState(snapshot(q.m))).toBe(hash)});
});

