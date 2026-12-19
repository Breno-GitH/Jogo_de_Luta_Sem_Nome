import type { Fighter, Match } from './combat';
import type { InputFrame, Move, Rect } from './types';
import { overlaps } from './types';
import type { KiBeam } from './goku-specials';
import type { JohnnyShot } from './johnny-team';
import { emitJohnnyNail } from './johnny-ammo';
import { johnnyAimVector } from './johnny-combos';
import { johnnyMounted } from './johnny-horse';
import { mainFloorHeight } from './arena-terrain';
import { hasMainFloor } from './arena-layouts';
import { johnnySolid } from './johnny-powers';
import { johnnyCommand } from './johnny-specials';
import {newJohnnySpatialArsenal,type JohnnySpatialArsenal} from './johnny-spatial-arsenal';
import {newJohnnyGyroArsenal,type JohnnyGyroArsenal} from './johnny-gyro-arsenal';

export interface SpinArtillery {
  id:number; cast:number; seed:JohnnyShot; x:number; y:number; targetX:number; targetY:number;
  phase:'flight'|'formation'|'waiting'|'warning'|'active'|'dissipate';
  age:number; life:number; sky:boolean; delayed:boolean; hit:boolean; infused:boolean;
}
export interface JohnnyArsenal {
  gyro:JohnnyGyroArsenal;
  spatial:JohnnySpatialArsenal;
  serial:number;
  plan:null|{move:string;cast:number;age:number;fired:number;aim:number;charged:boolean;
    followAt:number;targetX:number;mode:'ground'|'sky'|'delayed';emergency:boolean;mounted:boolean};
  mortars:SpinArtillery[];
  contests:number;
}
export const newJohnnyArsenal=():JohnnyArsenal=>({gyro:newJohnnyGyroArsenal(),spatial:newJohnnySpatialArsenal(),serial:0,plan:null,mortars:[],contests:0});
export const arsenalMoves=new Set(['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire']);
const locked=(f:Fighter)=>['hitstun','blockstun','grabbed','grabbing','getup','ko','cinematic','entrance','defeat','victory'].includes(f.state)||f.health<=0||!!f.match?.capture||!!f.match?.cinematicActive;
const point=(f:Fighter)=>({x:f.x+f.facing*(johnnyMounted(f)?50:36),y:f.y-(johnnyMounted(f)?145:51)});
const aim=(f:Fighter,i:InputFrame)=>i.up?i.direction===f.facing?-2:i.direction===-f.facing?-3:-1:i.down?1:0;
const region=(f:Fighter,i:InputFrame)=>Math.max(65,Math.min(1215,f.x+f.facing*(i.direction===-f.facing?180:i.direction===f.facing?620:430)));
function consume(f:Fighter,b:'light'|'medium'|'heavy'){f.buffer.consume(b);f.buffer.consume('jump');}
export function beginJohnnyArsenal(f:Fighter,id:string){
 const s=f.johnny!,q=s.arsenal;
 q.plan=null;
 if(!['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill'].includes(id))return;
 q.plan={move:id,cast:s.cast,age:0,fired:0,aim:aim(f,f.input),charged:false,followAt:0,
   targetX:region(f,f.input),mode:f.input.up?'sky':'ground',emergency:id==='johnnyNailBullet'&&Math.abs(f.opponent!.x-f.x)<150,mounted:johnnyMounted(f)};
}
export function clearJohnnyArsenal(f:Fighter){if(f.johnny){for(const b of f.johnny.powers.balls)delete b.arsenal;f.johnny.arsenal=newJohnnyArsenal();}}
/** Orders are explicit inputs, not a render event or autonomous partner decision. */
export function inputJohnnyArsenal(f:Fighter,i:InputFrame){
 const s=f.johnny,q=s?.arsenal;if(!s||!q||locked(f))return false;
 const b=i.pressed.find(x=>x==='light'||x==='medium'||x==='heavy');
 if(b&&['idle','walk','crouch','landing'].includes(f.state)&&johnnyCommand(f.buffer,b))return false;
 const p=q.plan;
 if(p&&f.state==='attack'&&f.moveId===p.move&&p.cast===s.cast){
  if(p.age<6&&(i.up||i.down))p.aim=aim(f,i);
  if(p.move==='johnnyNailBullet'&&b==='light'&&p.fired===1&&!p.followAt&&p.age>=9&&p.age<=22&&s.nails>0){
   p.aim=aim(f,i);s.aim=p.aim;p.followAt=p.age+2;f.stateFrame=7;consume(f,'light');return true;
  }
  if(p.move==='johnnyGoldenDrill'&&i.down&&!p.charged&&p.age>=4&&p.age<=12&&f.meter>=12){p.charged=true;f.meter-=12;}
  if(p.move==='johnnyNailBarrage'){
   if(p.age<10){if(i.up)p.mode='sky';if(i.down)p.mode='delayed';p.targetX=region(f,i);}
   if(b==='medium'&&p.age>=4&&p.age<=11){p.mode='delayed';consume(f,'medium');return true;}
   if(b==='medium'&&p.fired===1&&p.age>=16&&p.age<=26&&s.nails>0&&q.mortars.length<2){
    launchMortar(f,p,p.targetX-f.facing*170);p.fired++;consume(f,'medium');return true;
   }
  }
 }
 if(i.up&&b==='medium'&&(!q.spatial.omni||i.direction===-f.facing)&&q.mortars.some(m=>m.phase==='waiting')){
  const list=q.mortars.filter(m=>m.phase==='waiting'),m=i.direction===-f.facing?list.at(-1)!:list[0];
  m.phase='warning';m.age=0;consume(f,'medium');return true;
 }
 return false;
}
function launchMortar(f:Fighter,p:NonNullable<JohnnyArsenal['plan']>,selected=p.targetX){
 const s=f.johnny!,q=s.arsenal,m=f.match!,x=Math.max(65,Math.min(1215,selected));
 if(q.mortars.length>=2||!hasMainFloor(m.arena,x))return false;
 const origin=point(f),portal=p.mode==='sky'?s.field.exits.find(e=>e.life>30&&e.y<mainFloorHeight(m.arena,e.x)-110):undefined;
 const targetX=portal?.x??x,targetY=portal?.y??mainFloorHeight(m.arena,x)-3;
 if(johnnySolid(m,{x:targetX-14,y:targetY-22,w:28,h:20}))return false;
 if(!emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'mortarSeed',...origin,previousX:origin.x,previousY:origin.y,vx:0,vy:0,direction:f.facing,life:220}))return false;
 const seed=s.shots.pop()!;
 q.mortars.push({id:++q.serial,cast:p.cast,seed,x:origin.x,y:origin.y,targetX,targetY,phase:'flight',age:0,life:220,sky:!!portal,delayed:p.mode==='delayed',hit:false,infused:false});
 return true;
}
export function stepJohnnyArsenal(f:Fighter,m:Match){
 const s=f.johnny!,q=s.arsenal,p=q.plan;
 if(p){
  if(locked(f)||f.state!=='attack'||f.moveId!==p.move||p.cast!==s.cast)q.plan=null;
  else{
   p.age++;const o=point(f);
   if(p.move==='johnnyNailBullet'&&(!p.fired&&p.age>=6||p.followAt&&p.age>=p.followAt&&p.fired===1)){
    if(emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'nail',...o,previousX:o.x,previousY:o.y,
      ...deadEyeVector(f.facing,p.emergency?26:34,p.aim,p.mounted),direction:f.facing,life:p.emergency?11:45,
      arsenal:{type:'deadEye',budget:1,power:p.emergency?34:46,radius:p.emergency?10:6,contest:0,lastPulse:'',holdVx:0,emergency:p.emergency}}))p.fired++;
    p.followAt=0;if(p.fired===2)f.stateFrame=7;
   }
   if(p.move==='johnnyNailBarrage'&&!p.fired&&p.age>=12){launchMortar(f,p);p.fired=1;}
   if(p.move==='johnnyGoldenDrill'){
    const at=p.charged?34:18;
    if(p.charged&&p.age<at)f.stateFrame=Math.min(f.stateFrame,17);
    if(!p.fired&&p.age>=at){
     const gallop=p.mounted&&johnnyMounted(f)&&(s.horse.spin??0)>=60;
     const emitted=emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'drill',...o,previousX:o.x,previousY:o.y,
       ...(p.mounted?deadEyeVector(f.facing,p.charged?27:30,0,true):{vx:(p.charged?27:30)*f.facing,vy:0}),direction:f.facing,life:p.charged?75:65,
       arsenal:{type:'cannon',budget:(p.charged?10:6)+(gallop?2:0),power:(p.charged?128:110)+(gallop?10:0),radius:p.charged?30:23,contest:p.charged?34:24,lastPulse:'',holdVx:0}});
     if(emitted&&gallop)s.horse.spin!-=60;
     p.fired=1;f.stateFrame=18;
    }
   }
  }
 }
 q.mortars=q.mortars.filter(a=>{
  a.life--;a.age++;if(a.life<=0||!hasMainFloor(m.arena,a.targetX))return false;
  if(a.phase==='flight'){
   const dx=a.targetX-a.x,dy=a.targetY-a.y,d=Math.hypot(dx,dy),speed=30;
   const x=a.x+dx/Math.max(d,1)*Math.min(speed,d),y=a.y+dy/Math.max(d,1)*Math.min(speed,d);
   if(johnnySolid(m,{x:Math.min(a.x,x)-4,y:Math.min(a.y,y)-4,w:Math.abs(x-a.x)+8,h:Math.abs(y-a.y)+8}))return false;
   a.x=x;a.y=y;if(d<=speed){a.phase='formation';a.age=0;}
  }else if(a.phase==='formation'&&a.age>=8){a.phase=a.delayed?'waiting':'warning';a.age=0;}
  else if(a.phase==='warning'&&a.age>=10){a.phase='active';a.age=0;}
  else if(a.phase==='active'){
   const box=mortarBox(a);
   if(!a.hit&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:a.sky?76:72,stun:23,blockstun:14,push:10,launch:a.sky?3:-5,rank:3,level:'mid',box,cancels:[],hitstop:4,kind:'johnnyNail'},`johnnyMortar:${a.cast}:${a.id}`,box,a.seed.direction))a.hit=true;
   if(a.age>=9){a.phase='dissipate';a.age=0;}
  }else if(a.phase==='dissipate'&&a.age>=10)return false;
  // A Steel Ball must physically cross the prepared concentration to infuse it.
  if(!a.infused&&['formation','waiting','warning'].includes(a.phase)){
   const ball=s.powers.balls.find(b=>['flight','return','ricochet'].includes(b.phase)&&Math.hypot(b.x-a.x,b.y-a.y)<42);
   if(ball){a.infused=true;a.phase='warning';a.age=5;s.impacts.push({x:a.x,y:a.y,kind:'ricochet',life:12});}
  }
  return true;
 });
}
/** A fixed shallow downward mounted shot reaches standing bodies from the raised hand.
 * Explicit aim overrides it. Neither release nor flight reads the target position. */
export function deadEyeVector(facing:number,speed:number,aim:number,mounted:boolean){
 return mounted&&aim===0?{vx:Math.round(speed*.98*facing*256)/256,vy:Math.round(speed*.19*256)/256}:johnnyAimVector(facing,speed,aim);
}
export function mortarBox(a:SpinArtillery):Rect{
 const height=a.age<2?137:174;
 return a.sky?{x:a.x-24+a.seed.direction*a.age*3,y:a.y+a.age*10,w:48,h:90}:{x:a.x-42,y:a.y-height,w:84,h:height+2};
}
export function johnnyArsenalShotMove(p:JohnnyShot,move:Move):Move{
 return !p.arsenal?move:{...move,damage:p.arsenal.power,push:p.arsenal.emergency?23:p.arsenal.type==='cannon'?17:11,
  launch:p.arsenal.type==='cannon'?-4:0,stun:p.arsenal.type==='cannon'?29:19,blockstun:p.arsenal.type==='cannon'?19:11};
}
/** Returns a real beam-length clip. Only this opposed Cannon's finite resistance buys space. */
export function johnnyCannonBeamScreen(m:Match,b:KiBeam):number|undefined{
 if(b.state!=='active')return;
 const f=m.fighters[1-b.owner],s=f.johnny;if(!s||f.health<=0)return;
 const move=m.fighters[b.owner].data.specialMoves?.[b.move];if(!move?.beam||move.super)return;
 const p=s.shots.find(p=>p.arsenal?.type==='cannon'&&p.life>0&&(p.x-b.x)*b.facing>0&&(f.x-p.x)*b.facing>=-30&&
  Math.abs(p.x-b.x)<b.length&&Math.abs(p.y-b.y)<b.radius+p.arsenal.radius&&p.direction===-b.facing);
 if(!p)return;const a=p.arsenal!,pulse=`${b.id}:${Math.floor(b.age/move.beam.interval)}`;
 if(a.contest<=0||a.budget<0){p.life=0;return;}
 if(a.lastPulse!==pulse){a.budget-=2;a.lastPulse=pulse;if(a.budget<0){p.life=0;return;}s.arsenal.contests++;}
 if(!a.holdVx){a.holdVx=p.vx;a.holdVy=p.vy;}p.vx=0;p.vy=0;
 s.impacts.push({x:p.x,y:p.y,kind:'drill',life:4});
 return Math.max(0,Math.abs(p.x-b.x)-a.radius);
}
/** The contested nail is held physically, and cannot renew its life or resistance. */
export function stepJohnnyCannon(p:JohnnyShot,m:Match){
 const a=p.arsenal;if(a?.type!=='cannon'||!a.holdVx)return;
 const live=m.beams.some(b=>b.state==='active'&&b.owner!==m.fighters.find(f=>f.johnny?.shots.includes(p))?.id&&Math.abs(p.y-b.y)<b.radius+a.radius&&(p.x-b.x)*b.facing>0);
 if(live){if(--a.contest<=0)p.life=0;}
 else{p.vx=a.holdVx;p.vy=a.holdVy??0;a.holdVx=0;a.holdVy=0;}
}
