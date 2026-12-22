import {describe,it,expect} from 'vitest';
import {arsenalCase} from './helpers/johnny9-regression';
import {neutral} from '../src/engine/types';
import {mortarBox,johnnyCannonBeamScreen} from '../src/engine/johnny-arsenal';
import {snapshot,restore,hashState} from '../src/engine/state';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';

describe('10.0 physical nails and surface openings',()=>{
 it.each([1,-1])('one paid ACT2 seed cannot also deal residual damage, facing %s',side=>{
  const q=arsenalCase(side);q.b.x=q.a.x+side*330;q.a.attack('johnnyNailBarrage');
  const hits=[];for(let t=0;t<180;t++){q.step();hits.push(...q.m.hits.filter(h=>h.move.startsWith('johnnySurface')));}
  expect(hits).toHaveLength(1);expect(hits[0].move).toContain('Seed');expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.mortars).toHaveLength(0);
 });
 it('a ground opening accelerates, can wait, resume, and reverse only twice',()=>{
  const q=arsenalCase();q.b.x=1180;q.a.attack('johnnyNailBarrage');q.ticks(45,{direction:-1});
  const h=q.s.arsenal.mortars[0];expect(h.phase).toBe('active');const speed=h.speed!;
  q.ticks(6);expect(h.speed).toBeGreaterThan(speed);expect(mortarBox(h).h).toBe(22);
  q.step({up:true,pressed:['medium']});expect(h.phase).toBe('waiting');const x=h.x,life=h.life;q.ticks(12);expect(h.x).toBe(x);expect(h.life).toBeLessThan(life);
  q.step({up:true,pressed:['medium']});q.ticks(11);expect(h.phase).toBe('active');
  q.step({up:true,direction:1,pressed:['medium']});expect(h.speed).toBeGreaterThan(2);
  for(let t=0;t<3;t++)q.step({up:true,direction:-1,pressed:['medium']});
  expect(h.turns).toBe(2);expect(q.s.ammo.spent).toBe(1);expect(q.m.cinematicActive).toBe(false);
 });
 it('a surface opening does not hit a target held above the ground and expires without renewing life',()=>{
  const q=arsenalCase();q.b.x=620;q.a.attack('johnnyNailBarrage');
  let active=false;for(let t=0;t<250;t++){q.b.y=q.a.y-190;q.b.vy=0;q.step({direction:-1});active ||=q.s.arsenal.mortars.some(h=>h.phase==='active');}
  expect(active).toBe(true);expect(q.b.health).toBe(q.b.data.health);expect(q.s.arsenal.mortars).toHaveLength(0);
 });
 it('a compact Golden Rectangle nail cannot contest a beam beyond its visible rotation radius',()=>{
  const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
  const a=m.fighters[0];a.x=220;a.meter=100;a.attack('johnnyGoldenDrill');for(let t=0;t<18;t++)m.step([neutral(),neutral()]);
  const p=a.johnny!.shots[0];p.x=500;p.y=542;expect(p.arsenal!.radius).toBe(8);
  const beam={id:4,owner:1,move:'kamehameha_heavy',cast:1,facing:-1,x:800,y:500,length:750,radius:25,age:0,life:40,state:'active' as const,hitIds:[],impactAge:0};
  expect(johnnyCannonBeamScreen(m,beam)).toBeUndefined();expect(p.arsenal!.budget).toBe(6);
  p.y=532;expect(johnnyCannonBeamScreen(m,beam)).toBe(292);expect(p.arsenal!.budget).toBe(4);
 });
 it('manual surface movement and finite resources replay exactly after restoring a snapshot',()=>{
  const q=arsenalCase();q.b.x=1180;q.a.attack('johnnyNailBarrage');q.ticks(45,{direction:-1});const copy=restore(snapshot(q.m));
  for(let t=0;t<220;t++){
   const i={...neutral(),up:[10,30,60].includes(t),direction:t===60?-1 as const:0 as const,pressed:[10,30,60].includes(t)?['medium' as const]:[]};
   q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
  }
  expect(q.s.ammo.spent).toBe(1);expect(q.s.arsenal.mortars).toHaveLength(0);
 });
});
