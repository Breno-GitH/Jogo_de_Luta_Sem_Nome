import {expect} from 'vitest';
import {Match} from '../../src/engine/combat';
import {characters} from '../../src/engine/characters';
import {neutral,overlaps,type InputFrame,type Button} from '../../src/engine/types';
import {snapshot,restore,hashState} from '../../src/engine/state';
import {emitJohnnyNail} from '../../src/engine/johnny-ammo';
import {johnnyShellMask,transportArsenalNail} from '../../src/engine/johnny-spatial-arsenal';
import {johnnySpatialBodyHurtboxes,johnnyNetworkHurtboxes} from '../../src/engine/johnny-network';
import {gyroReleaseHand,ballHome} from '../../src/engine/johnny-powers';
import {canJohnnyFollow} from '../../src/engine/johnny-combos';
import {Bot} from '../../src/engine/bot';

/** Shared engine harness for migrated 3.0–8.1 contracts. These are real simulation
 * steps, not renderer events. Each old case retains its own resource/geometry checks. */
export function arsenalCase(side=1,mounted=false,mode:'classico'|'interativo'='classico'){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:mode},characters.dio);m.phase='fight';
 const[a,b]=m.fighters;a.x=side===1?220:1060;b.x=a.x+side*650;a.facing=side;b.facing=-side;a.meter=100;
 const s=a.johnny!,sp=s.arsenal.spatial,g=s.arsenal.gyro;
 if(mounted)Object.assign(s.horse,{phase:'mounted',remaining:300,x:a.x,facing:side});
 const step=(i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>m.step([{...neutral(),...i},{...neutral(),...j}]);
 const ticks=(n:number,i:Partial<InputFrame>={},j:Partial<InputFrame>={})=>{for(let t=0;t<n;t++)step(i,j)};
 return{m,a,b,s,sp,g,step,ticks};
}
type Case=ReturnType<typeof arsenalCase>;
export function preparedMine(q:Case,type:'ambush'|'pursuit'|'relay'|'vertical'='ambush',direction:1|-1|0=0){
 q.a.setState('idle');q.a.input={...neutral(),down:type==='ambush',up:type==='vertical',nailHeld:true};
 expect(q.a.attack('johnnyTrackingHole')).toBe(true);
 if(type==='relay')q.step({direction,pressed:['heavy'],nailHeld:true});
 q.ticks(type==='relay'?12:13,{direction,down:type==='ambush',up:type==='vertical',nailHeld:true});q.ticks(45);
 const h=q.sp.mines.at(-1)!;expect(h).toBeDefined();expect(h.phase).toBe(type==='pursuit'?'active':'ready');return h;
}
export function mortarRegion(direction:number){
 const q=arsenalCase();q.a.attack('johnnyNailBarrage');q.ticks(13,{direction:direction as 1|-1|0});
 const h=q.s.arsenal.mortars[0];expect(h.phase).toBe('flight');
 expect(h.targetX).toBe(q.a.x+(direction<0?180:direction>0?620:430));
 expect(q.s.ammo.spent).toBe(1);expect(q.s.assist.phase).toBe('absent');
 q.ticks(230);expect(q.s.arsenal.mortars).toHaveLength(0);
}
export function mortarPattern(pattern:string,ammo=10){
 const q=arsenalCase();q.s.nails=ammo;
 if(pattern==='sky')q.s.field.exits.push({id:90,x:650,y:390,direction:-1,role:'sky',source:'hand',life:150} as never);
 q.a.input={...neutral(),up:pattern==='sky'};expect(q.a.attack('johnnyNailBarrage')).toBe(true);
 q.ticks(6,{up:pattern==='sky'});
 if(pattern==='delayed')q.step({pressed:['medium']});else q.step({up:pattern==='sky'});
 q.ticks(7,{up:pattern==='sky'});const first=q.s.arsenal.mortars[0];
 expect(first).toBeDefined();expect(first.seed.charged).toBe(true);expect(first.phase).toBe('flight');
 if(pattern==='cross'){q.ticks(3);q.step({pressed:['medium']});expect(q.s.arsenal.mortars.length).toBe(ammo>1?2:1);}
 if(pattern==='delayed'){
  q.ticks(55);expect(first.phase).toBe('waiting');const life=first.life;
  expect(q.a.attack('stand_light')).toBe(true);q.step({up:true,pressed:['medium']});expect(first.phase).toBe('warning');expect(first.life).toBeLessThan(life);
 }
 // ACT2 now adheres to a real surface; a decorative elevated exit is not a ceiling.
 if(pattern==='sky')expect(first.sky).toBe(false);
 q.ticks(120);expect(q.s.ammo.spent).toBe(pattern==='cross'&&ammo>1?2:1);
 expect(q.s.nails).toBe(ammo-q.s.ammo.spent);expect(q.s.powers.balls).toHaveLength(2);expect(q.a.state).not.toBe('attack');
}
export function mineContract(side=1,type:'ambush'|'pursuit'|'relay'|'vertical'='pursuit'){
 const q=arsenalCase(side),h=preparedMine(q,type);expect(q.s.ammo.spent).toBe(1);expect(h.seed.id).toBe(1);
 const x=h.x,life=h.life;q.ticks(12);if(type!=='pursuit')expect(h.x).toBe(x);
 q.s.nails=0;if(type!=='pursuit'){q.step({up:true,pressed:['light']});expect(h.phase).toBe('warning');}expect(q.b.health).toBe(q.b.data.health);
 q.ticks(22);if(type==='pursuit')expect((h.x-x)*side).toBeGreaterThan(0);
 expect(h.life).toBeLessThan(life);expect(q.s.ammo.spent).toBe(1);expect(h.activations).toBeLessThanOrEqual(2);
 q.ticks(450);expect(q.sp.mines).toHaveLength(0);expect(q.s.nails).toBe(0);
}
export function mineChain(){
 const q=arsenalCase(),one=preparedMine(q,'ambush',-1),two=preparedMine(q,'ambush',1);
 q.a.attack('johnnyTrackingHole');q.ticks(5);q.step({direction:1,pressed:['medium']});
 const starts:number[]=[];for(let t=0;t<80;t++){q.step();if(one.phase==='warning'&&!starts.length)starts.push(t);if(two.phase==='warning'&&starts.length===1)starts.push(t);}
 expect(starts).toHaveLength(2);expect(starts[1]-starts[0]).toBeGreaterThanOrEqual(20);
 expect(q.s.ammo.spent).toBe(2);expect(q.m.cinematicActive).toBe(false);expect(q.b.state).not.toBe('grabbed');
}
export function shellContract(side=1,prepared=false,button:Button='light'){
 const q=arsenalCase(side);const h=prepared?preparedMine(q,'relay'):undefined;
 const before=q.s.ammo.spent;q.a.input=neutral();expect(q.a.attack('johnnyWormhole')).toBe(true);q.ticks(5);
 expect(q.s.ammo.spent).toBe(before);q.ticks(5);expect(q.s.ammo.spent).toBe(before+(prepared?0:1));
 const cut=johnnyShellMask(q.a)!;expect(cut).toBeDefined();expect(q.a.invulnerable).toBe(false);
 const remaining=johnnySpatialBodyHurtboxes(q.a,[{x:q.a.x-36,y:q.a.y-70,w:73,h:65}]);
 expect(remaining.length).toBeGreaterThan(0);expect(remaining.some(b=>overlaps(b,cut))).toBe(false);
 expect(q.sp.remotes).toHaveLength(0);const x=q.a.x;q.step({pressed:[button]});
 const r=q.sp.remotes[0];expect(r).toBeDefined();expect(r.fired).toBe(false);expect(q.s.ammo.spent).toBe(before+(prepared?0:1));
 if(h&&button==='light')expect(r.x).toBe(h.x);
 q.ticks(9);expect(r.fired).toBe(false);q.ticks(4);expect(r.fired).toBe(true);
 expect(q.s.ammo.spent).toBe(before+(prepared?1:2));expect(q.a.x).toBe(x);
 q.ticks(70);expect(johnnyShellMask(q.a)).toBeUndefined();expect(q.sp.remotes).toHaveLength(0);expect(q.a.state).toBe('idle');
}
export function exposedTorso(side=1){
 const q=arsenalCase(side);q.a.attack('johnnyWormhole');q.ticks(10);q.step({pressed:['heavy']});q.ticks(6);
 const r=q.sp.remotes[0];expect(r.part).toBe('torso');const [box]=johnnyNetworkHurtboxes(q.a);
 expect(box.x).toBe(r.x-(r.direction>0?35:75));expect(box.w).toBe(110);expect(q.a.invulnerable).toBe(false);
}
export function shellInterruption(){
 const q=arsenalCase();q.a.attack('johnnyWormhole');q.ticks(10);q.step({pressed:['light']});
 const r=q.sp.remotes[0];expect(r.fired).toBe(false);
 // A legitimate physical Dio projectile contacts the exposed remote hand.
 const move=Object.keys(q.b.data.specialMoves!).find(id=>q.b.data.specialMoves![id].special==='knives')!;
 q.m.projectiles.push({id:999,owner:1,move,x:r.x+40,y:r.y,previousX:r.x+40,previousY:r.y,vx:-9,vy:0,facing:-1,age:0,life:30,sprite:0,damage:20,stun:14,blockstun:10});
 q.ticks(7);expect(q.a.health).toBeLessThan(q.a.data.health);expect(q.sp.remotes).toHaveLength(0);expect(q.s.ammo.spent).toBe(1);
}
export function omniContract(side=1,button:Button='medium'){
 const q=arsenalCase(side);q.a.attack('johnnyCrossfire');q.ticks(9);expect(q.sp.omni!.exits).toHaveLength(4);
 expect(q.s.ammo.spent).toBe(0);q.ticks(9);expect(q.sp.remotes[0].fired).toBe(false);q.ticks(17);
 expect(q.s.ammo.spent).toBe(1);expect(q.a.state).toBe('idle');const o=q.sp.omni!,life=o.life;
 expect(q.a.attack('stand_light')).toBe(true);q.step({up:true,pressed:[button]});expect(q.a.moveId).toBe('stand_light');
 const r=q.sp.remotes.at(-1)!;expect(r.fired).toBe(false);expect(o.orders).toBe(2);expect(o.life).toBeLessThan(life);
 for(let t=0;t<45&&!r.resolved;t++)q.step();expect(q.s.ammo.spent).toBe(2);expect(r.fired).toBe(true);expect(q.m.capture).toBeUndefined();
 q.ticks(260);expect(q.sp.omni).toBeNull();expect(q.s.field.exits).toHaveLength(0);
}
export function routeContract(button:Button='light',mode:'classico'|'interativo'='classico'){
 const q=arsenalCase(1,false,mode);q.a.attack('johnnyCrossfire');q.ticks(35);q.s.shots=[];const o=q.sp.omni!;
 q.step({up:true,pressed:[button]});
 emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:o.entryX-12,y:o.entryY,previousX:o.entryX-30,previousY:o.entryY,vx:20,vy:0,direction:1,life:48});
 const p=q.s.shots.pop()!,id=p.id,spent=q.s.ammo.spent;
 expect(transportArsenalNail(q.a,p,{x:0,y:0,w:4,h:4})).toBe(false);
 expect(transportArsenalNail(q.a,p,{x:o.entryX-20,y:o.entryY-5,w:30,h:10})).toBe(true);
 const copy=restore(snapshot(q.m));for(let t=0;t<10;t++){q.step();copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 const routed=q.s.shots.find(n=>n.id===id)!;expect(routed).toBeDefined();expect(routed.life).toBeLessThan(48);expect(routed.networkPasses).toBe(1);expect(q.s.ammo.spent).toBe(spent);
 q.ticks(100);expect(q.s.shots.filter(n=>n.id===id)).toHaveLength(0);expect(q.sp.transports).toBeLessThanOrEqual(3);
}
export function relayContract(){
 const q=arsenalCase(),h=preparedMine(q,'relay');
 emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:h.x-10,y:h.y-51,previousX:h.x-20,previousY:h.y-51,vx:20,vy:0,direction:1,life:40});
 const p=q.s.shots[0],id=p.id,spent=q.s.ammo.spent;
 // Relay bends the existing object in place; false means it was not stored/removed.
 expect(transportArsenalNail(q.a,p,{x:h.x-20,y:h.y-56,w:30,h:10})).toBe(false);
 expect(p.id).toBe(id);expect(p.vy).toBeLessThan(0);expect(p.life).toBe(40);expect(q.s.ammo.spent).toBe(spent);
 q.step();expect(q.s.shots.find(p=>p.id===id)?.life).toBeLessThan(40);q.ticks(100);expect(q.s.shots).toHaveLength(0);expect(h.relayUses).toBeLessThanOrEqual(2);
}
export function phantomFeint(){
 const q=arsenalCase();q.a.attack('johnnyCrossfire');q.ticks(17);q.step({pressed:['dash']});q.ticks(20);
 expect(q.sp.feints).toBe(1);expect(q.s.ammo.spent).toBe(0);expect(q.b.health).toBe(q.b.data.health);expect(q.a.x).toBe(220);
 q.ticks(260);expect(q.sp.omni).toBeNull();expect(q.sp.remotes).toHaveLength(0);
}
export function gyroOrder(button:Button='medium',side=1){
 const q=arsenalCase(side);q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:[button]});
 expect(q.g.visit!.order!.kind).toBe(button==='light'?'reversal':button==='medium'?'puppeteer':'deception');
 expect(q.g.visit!.orders).toBe(1);q.ticks(25);expect(q.a.attack('stand_light')).toBe(true);expect(q.s.ammo.spent).toBe(0);
 q.ticks(200);expect(q.s.assist.phase).toBe('absent');expect(q.g.visit).toBeNull();expect(q.s.powers.balls).toHaveLength(2);
}
export function gyroFake(){
 const q=arsenalCase();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});q.ticks(2);const meter=q.a.meter;
 q.step({pressed:['dash']});q.ticks(30);expect(q.g.fakes).toBe(1);expect(q.s.powers.balls.some(b=>b.phase==='flight')).toBe(false);expect(q.a.meter).toBe(meter);
 q.ticks(180);expect(q.s.assist.phase).toBe('absent');expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);
}
export function gyroLaunch(side=1,interrupt=false){
 const q=arsenalCase(side);q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['heavy']});
 if(interrupt){q.a.setState('hitstun');q.a.stun=30;q.ticks(150);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);expect(q.b.health).toBe(q.b.data.health);return;}
 let fired=false;const hits=new Set<number>();
 for(let t=0;t<180;t++){
  q.step();const ball=q.s.powers.balls.find(b=>b.phase==='flight'&&b.age<=1);
  if(ball&&!fired){const hand=gyroReleaseHand(q.a);expect(Math.abs(ball.previousX-hand.x)).toBeLessThan(1);expect(Math.abs(ball.previousY-hand.y)).toBeLessThan(1);fired=true;}
  q.m.hits.filter(h=>h.move.startsWith('johnnySteelBall')).forEach(h=>hits.add(h.serial));
 }
 expect(fired).toBe(true);expect(hits.size).toBeLessThanOrEqual(1);expect(q.s.powers.balls.map(b=>b.phase)).toEqual(['available','available']);
 for(const ball of q.s.powers.balls){const home=ballHome(q.a,ball.slot);expect(ball.x).toBeCloseTo(home.x,1);expect(ball.y).toBeCloseTo(home.y,1);}
}
export function gyroBank(side=1){
 const q=arsenalCase(side);q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({up:true,pressed:['medium']});q.ticks(28);
 const ball=q.s.powers.balls.find(b=>b.arsenal?.mode==='bank')!;expect(ball).toBeDefined();
 emitJohnnyNail(q.a,{move:'johnnyNailBullet',kind:'nail',cast:q.s.cast,x:ball.x-side*8,y:ball.y,previousX:ball.x-side*16,previousY:ball.y,vx:20*side,vy:0,direction:side,life:40});
 const id=q.s.shots[0].id,life=q.s.shots[0].life,spent=q.s.ammo.spent;q.step();const p=q.s.shots.find(p=>p.id===id)!;
 expect(q.g.infusions).toBe(1);expect(p.curve).toBeDefined();expect(p.life).toBeLessThan(life);expect(p.spinInteractions).toBe(1);expect(q.s.ammo.spent).toBe(spent);
 q.ticks(130);expect(q.s.shots.some(p=>p.id===id)).toBe(false);expect(q.s.powers.balls).toHaveLength(2);
}
export function gyroDoubleBank(){
 const q=arsenalCase();q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});q.ticks(28);
 q.step({down:true,direction:1,pressed:['medium']});let banked=false;
 for(let t=0;t<80;t++){q.step();banked ||=q.s.field.banks>0;expect(q.s.powers.balls).toHaveLength(2);}
 expect(banked).toBe(true);expect(q.s.ammo.spent).toBe(0);expect(q.g.visit?.orders??2).toBeGreaterThanOrEqual(2);
}
export function gyroReturn(side=1){
 const q=arsenalCase(side);q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});q.ticks(35);
 const b=q.s.powers.balls.find(b=>b.arsenal?.mode==='hold')!,id=b.slot,x=b.x;expect(b).toBeDefined();
 q.step({down:true,direction:-side as 1|-1,pressed:['medium']});q.ticks(13);
 expect(b.slot).toBe(id);expect(b.phase).toBe('return');expect(b.returnArmed).toBe(true);expect(Math.abs(b.x-x)).toBeLessThan(150);expect(b.x).not.toBe(q.s.gyro.x);
 q.ticks(150);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);expect(q.s.ammo.spent).toBe(0);
}
export function safeHaven(){
 const q=arsenalCase();q.s.nails=1;q.a.attack('johnnyTea');q.ticks(20,{nailHeld:true});
 const b=q.s.powers.balls.find(b=>b.arsenal?.mode==='shelter')!;expect(b).toBeDefined();expect(q.s.nails).toBe(2);const life=b.arsenal!.life;
 q.step({direction:-1});q.ticks(9);expect(q.s.reload.phase).toBe('off');expect(b.arsenal!.life).toBeLessThan(life);expect(q.a.invulnerable).toBe(false);
 expect(q.a.attack('johnnyNailBullet')).toBe(true);q.ticks(7);expect(q.s.ammo.spent).toBe(1);expect(q.s.powers.balls).toHaveLength(2);
}
export function muscleControl(){
 for(const blocked of [false,true]){
  const q=arsenalCase();q.b.x=q.a.x+(blocked?160:220);q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});let seen=false,contact=false;
  for(let t=0;t<120;t++){q.step({},blocked?{direction:1}:{});seen ||=!!q.s.tactics.muscle;contact ||=q.m.hits.some(h=>h.move.startsWith('johnnyArsenalBall:'));expect(q.b.state).not.toBe('grabbed');}
  expect(contact).toBe(true);expect(seen,'blocked='+blocked).toBe(!blocked);expect(q.s.tactics.muscle).toBeNull();expect(q.b.state).not.toBe('hitstun');expect(q.s.ammo.spent).toBe(0);
 }
}
export function confirmedFollow(){
 const q=arsenalCase();q.b.x=q.a.x+220;q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});let hit=false;
 for(let t=0;t<100;t++){q.step();if(q.m.hits.some(h=>h.move.startsWith('johnnyArsenalBall:')&&!h.blocked)){
  hit=true;expect(canJohnnyFollow(q.a,'special')).toBe(true);expect(q.a.attack('johnnyGoldenDrill')).toBe(true);expect(q.s.combo.used).toBe(true);expect(q.s.combo.window).toBe(0);break;
 }}expect(hit).toBe(true);expect(q.b.state).not.toBe('grabbed');
}
export function replayArsenal(mode:'classico'|'interativo'='classico'){
 const q=arsenalCase(1,false,mode);preparedMine(q,'relay');q.a.attack('johnnyCrossfire');q.ticks(18);const copy=restore(snapshot(q.m));
 for(let t=0;t<160;t++){const i:InputFrame=t===20?{...neutral(),up:true,pressed:['medium']}:t===70?{...neutral(),up:true,pressed:['heavy']}:neutral();q.m.step([i,neutral()]);copy.step([i,neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));}
 expect(q.s.ammo.spent).toBe(3);expect(q.sp.omni).not.toBeNull();expect(q.sp.mines).toHaveLength(1);
}
export function botArsenal(id:string){
 const q=arsenalCase(),bot=new Bot('hard',1731,0);q.a.attack(id);let operated=false;
 for(let t=0;t<90;t++){const i=bot.sample(q.m);q.step(i);operated ||=q.s.ammo.spent>0||!!q.sp.omni;}
 expect(operated).toBe(true);expect(q.m.capture).toBeUndefined();expect(q.s.powers.balls).toHaveLength(2);
 expect(q.s.assist.actions).toBeLessThanOrEqual(3);expect(q.s.nails).toBeGreaterThanOrEqual(0);
}
