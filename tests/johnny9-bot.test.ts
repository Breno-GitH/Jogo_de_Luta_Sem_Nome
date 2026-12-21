import {describe,it,expect} from 'vitest';
import {Match} from '../src/engine/combat';
import {characters} from '../src/engine/characters';
import {neutral,type InputFrame} from '../src/engine/types';
import {snapshot,restore,hashState} from '../src/engine/state';
import {Bot,type Observation} from '../src/engine/bot';
import {johnnyBotTactic} from '../src/engine/johnny-bot';
import profiles from '../src/data/bot-profiles.json';
function setup(){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const[a,b]=m.fighters;a.x=230;b.x=850;a.facing=1;b.facing=-1;a.meter=100;
 const step=(i:Partial<InputFrame>={})=>m.step([{...neutral(),...i},neutral()]);
 const ticks=(n:number,i:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i)};
 const view=(x=b.x):Observation=>({frame:m.combatFrame-profiles.hard.reaction,x,y:b.y,vx:0,airborne:false,state:'idle',remaining:0,connected:false});
 const tactic=(e=view())=>johnnyBotTactic(m,a,e,profiles.hard);
 return{m,a,b,s:a.johnny!,step,ticks,view,tactic};
}
describe('9.0 Johnny-only BOT observes and orders the actual arsenal',()=>{
 it('has no instantaneous opponent response before its delayed public history exists',()=>{
  const q=setup(),bot=new Bot('hard',3417,0);q.b.y-=90;q.b.vy=-4;q.a.attack('johnnyNailBullet');q.ticks(3);
  expect(johnnyBotTactic(q.m,q.a,undefined,profiles.hard)).toBeUndefined();const i=bot.sample(q.m);expect(i.up).not.toBe(true);expect(i.pressed).toHaveLength(0);
 });
 it('Mortar chooses a region and fires instead of blindly asking for the removed Barrage assistance',()=>{
  const q=setup();q.a.attack('johnnyNailBarrage');let active=false,seedHit=false;
  for(let t=0;t<80;t++){const i=q.tactic()?.input??neutral();if(t<9){expect(i.pressed).not.toContain('medium');expect(i.direction).toBe(1);}q.step(i);active ||=q.s.arsenal.mortars.some(a=>a.phase==='active');seedHit ||=q.m.hits.some(h=>h.move.startsWith('johnnySurfaceSeed:'));}
  expect(active||seedHit).toBe(true);expect(q.s.ammo.spent).toBe(1);expect(q.s.assist.phase).toBe('absent');
 });
 it('prepared Mortar activation is manual and works with no remaining ammunition',()=>{
  const q=setup();q.b.x=1100;q.a.attack('johnnyNailBarrage');q.ticks(6,{direction:1});q.step({direction:1,pressed:['medium']});q.ticks(5,{direction:1});q.ticks(50);q.b.x=q.s.arsenal.mortars[0].x;q.s.nails=0;
  const i=q.tactic()!;expect(i.input.up).toBe(true);expect(i.input.pressed).toEqual(['medium']);q.step(i.input);expect(q.s.arsenal.mortars[0].phase).toBe('warning');
 });
 it('surface activation follows the delayed public position, not the opponent private decision',()=>{
  const q=setup();q.a.attack('johnnyNailBarrage');q.ticks(8);q.step({pressed:['medium']});q.ticks(50);const h=q.s.arsenal.mortars[0];q.b.x=h.x;
  expect(h.phase).toBe('waiting');expect(q.tactic(q.view(1100))).toBeUndefined();const i=q.tactic(q.view(h.x))!;expect(i.input.pressed).toEqual(['medium']);expect(i.input.up).toBe(true);
 });
 it('Shell retaliation selects an actual independent origin and pays another nail on emission',()=>{
  const q=setup();q.b.x=610;q.a.attack('johnnyWormhole');q.ticks(10);const i=q.tactic()!;expect(i.input.pressed).toEqual(['heavy']);q.step(i.input);q.ticks(15);
  expect(q.s.ammo.spent).toBe(2);expect(q.s.arsenal.spatial.remotes.some(r=>r.fired)).toBe(true);
 });
 it('an existing arsenal receives a fresh manual order within the same three-order limit',()=>{
  const q=setup();q.b.x=610;q.a.attack('johnnyCrossfire');q.ticks(35);
  for(let t=0;t<30&&(q.m.hitstop||q.s.arsenal.spatial.omni!.age<34);t++)q.step();
  const before=q.s.arsenal.spatial.omni!.orders;const i=q.tactic()!;expect(i.input.up).toBe(true);q.step(i.input);expect(q.s.arsenal.spatial.omni!.orders).toBe(before+1);
 });
 it('Gyro receives a compatible initial order based on a public airborne pose',()=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(5);const e={...q.view(500),airborne:true,y:q.a.y-120};const i=q.tactic(e)!;expect(i.input.pressed).toEqual(['light']);expect(i.input.up).toBe(true);q.step(i.input);expect(q.s.arsenal.gyro.visit!.order!.kind).toBe('spin');expect(q.s.arsenal.gyro.visit!.order!.variant).toBe('up');
 });
 it('tea decisions use completed ingestion and perceived danger without granting free health or nails',()=>{
  const q=setup();q.s.nails=1;q.a.attack('johnnyTea');q.ticks(8,{nailHeld:true});const safe=q.tactic(q.view(850))!;expect(safe.input.nailHeld).toBe(true);
  const danger=q.tactic(q.view(300))!;expect(danger.input.direction).toBe(-1);q.step(danger.input);expect(q.s.nails).toBe(1);expect(q.s.reload.phase).toBe('recover');
 });
 it.each(['hitstun','blockstun','grabbed','ko'] as const)('never issues a new assist or cinematic breaker during %s',state=>{
  const q=setup();q.a.attack('johnnyGoldenTandem');q.ticks(5);q.a.setState(state);expect(q.tactic()).toBeUndefined();expect(q.s.powers.balls).toHaveLength(2);
 });
 it('does not inspect opponent keyboard input or command-buffer contents',()=>{
  const q=setup();q.a.attack('johnnyWormhole');q.ticks(10);const e=q.view();
  Object.defineProperty(q.b,'input',{get(){throw Error('private input read')},configurable:true});
  Object.defineProperty(q.b,'buffer',{get(){throw Error('private buffer read')},configurable:true});
  expect(()=>q.tactic(e)).not.toThrow();expect(q.tactic(e)?.input.pressed).toEqual(['light']);
 });
 it('ordinary input decisions replay with the same seed and immutable difficulty profiles',()=>{
  const q=setup(),copy=restore(snapshot(q.m)),left=new Bot('hard',3417,0),right=new Bot('hard',3417,0),before=JSON.stringify(profiles);
  const kinds=new Set<string>();
  for(let t=0;t<1000;t++){const a=left.sample(q.m),b=right.sample(copy);expect(a).toEqual(b);q.m.step([a,neutral()]);copy.step([b,neutral()]);if(q.a.moveId)kinds.add(q.a.moveId);if(t%50===0)expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
  expect(kinds.size).toBeGreaterThan(2);expect(JSON.stringify(profiles)).toBe(before);expect(left.profile).toEqual(profiles.hard);expect(q.s.nails).toBeGreaterThanOrEqual(0);expect(q.s.nails).toBeLessThanOrEqual(10);
 });
});
