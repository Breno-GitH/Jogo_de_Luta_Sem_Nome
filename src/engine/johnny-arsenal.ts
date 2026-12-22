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
import {johnnySpinningClawBox} from './johnny-act1';
import {mountedShotAim,johnnyMountedShotPose} from './johnny-mounted-shots';

export interface SpinArtillery {
  id:number; cast:number; seed:JohnnyShot; x:number; y:number; targetX:number; targetY:number;
  phase:'flight'|'formation'|'waiting'|'warning'|'active'|'dissipate';
  age:number; life:number; sky:boolean; delayed:boolean; hit:boolean; infused:boolean;
  speed?:number; travel?:number; direction?:number; turns?:number; surface?:boolean;
  mounted?:true;flightVx?:number;flightVy?:number;
}
export interface JohnnyArsenal {
  gyro:JohnnyGyroArsenal;
  spatial:JohnnySpatialArsenal;
  serial:number;
  plan:null|{move:string;cast:number;age:number;fired:number;aim:number;charged:boolean;
    followAt:number;targetX:number;mode:'ground'|'sky'|'delayed';emergency:boolean;mounted:boolean;
    holding?:boolean;claw?:boolean;clawContact?:boolean;clawCut?:boolean;lastShotAt?:number};
  mortars:SpinArtillery[];
  contests:number;
}
export const newJohnnyArsenal=():JohnnyArsenal=>({gyro:newJohnnyGyroArsenal(),spatial:newJohnnySpatialArsenal(),serial:0,plan:null,mortars:[],contests:0});
export const arsenalMoves=new Set(['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire']);
const locked=(f:Fighter)=>['hitstun','blockstun','grabbed','grabbing','getup','ko','cinematic','entrance','defeat','victory'].includes(f.state)||f.health<=0||!!f.match?.capture||!!f.match?.cinematicActive;
const point=(f:Fighter)=>johnnyMountedShotPose(f)?.hand??({x:f.x+f.facing*(johnnyMounted(f)?50:36),y:f.y-(johnnyMounted(f)?145:51)});
const aim=(f:Fighter,i:InputFrame)=>johnnyMounted(f)?mountedShotAim(f,i):i.up?i.direction===f.facing?-2:i.direction===-f.facing?-3:-1:i.down?1:0;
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
  if(p.age<6&&(i.up||i.down||p.mounted&&i.direction))p.aim=aim(f,i);
   if(p.move==='johnnyNailBullet'&&!p.claw&&b==='light'&&p.fired===1&&!p.followAt&&p.age>=9&&p.age<=22&&s.nails>0){
   p.aim=aim(f,i);s.aim=p.aim;p.followAt=p.age+2;f.stateFrame=7;consume(f,'light');return true;
  }
  if(p.move==='johnnyGoldenDrill'&&i.down&&!p.charged&&p.age>=4&&p.age<=12&&f.meter>=12){p.charged=true;f.meter-=12;}
  if(p.move==='johnnyNailBarrage'){
   if(p.age<10){if(i.up)p.mode='sky';if(i.down)p.mode='delayed';p.targetX=region(f,i);}
   if(b==='medium'&&p.age>=4&&p.age<=11){p.mode='delayed';consume(f,'medium');return true;}
   if(b==='medium'&&p.fired===1&&p.age>=16&&p.age<=26&&s.nails>0&&q.mortars.length<2){
    if(p.mounted&&!p.followAt){p.aim=aim(f,i);p.followAt=p.age+3;consume(f,'medium');return true;}
    if(p.mounted)return false;
    launchMortar(f,p,p.targetX-f.facing*170);p.fired++;consume(f,'medium');return true;
   }
  }
 }
 if(i.up&&b==='medium'&&!q.spatial.omni&&q.mortars.some(m=>['waiting','active'].includes(m.phase))){
  const h=q.mortars.find(m=>['waiting','active'].includes(m.phase))!;
  if(h.phase==='waiting'){h.phase='warning';h.age=0;}
  else if(i.direction===f.facing)h.speed=Math.min(7.2,(h.speed??1.2)+1.8);
  else if(i.direction===-f.facing&&(h.turns??0)<2){h.direction=-(h.direction??h.seed.direction);h.turns=(h.turns??0)+1;h.speed=1.2;}
  else {h.phase='waiting';h.age=0;}
  consume(f,'medium');return true;
 }
 return false;
}
function launchMortar(f:Fighter,p:NonNullable<JohnnyArsenal['plan']>,selected=p.targetX){
 const s=f.johnny!,q=s.arsenal,m=f.match!,x=Math.max(65,Math.min(1215,selected));
 if(q.mortars.length>=2||!hasMainFloor(m.arena,x))return false;
 if(p.mounted)p.lastShotAt=p.age;
 const origin=point(f),targetX=x,targetY=mainFloorHeight(m.arena,x)-3;
 if(johnnySolid(m,{x:targetX-14,y:targetY-22,w:28,h:20}))return false;
 if(!emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'mortarSeed',...origin,previousX:origin.x,previousY:origin.y,vx:0,vy:0,direction:f.facing,life:220}))return false;
 const seed=s.shots.pop()!;
 if(p.mounted&&p.aim===2)seed.direction=-f.facing;
 q.mortars.push({id:++q.serial,cast:p.cast,seed,x:origin.x,y:origin.y,targetX,targetY,phase:'flight',age:0,life:220,sky:false,delayed:p.mode==='delayed',hit:false,infused:false,speed:1.2,travel:0,direction:seed.direction,turns:0,
  ...(p.mounted?{mounted:true,flightVx:(p.aim===2?-12:p.aim<0?9:10)*f.facing,flightVy:p.aim<0?-6:p.aim===2?2:7}:{})});
 return true;
}
export function stepJohnnyArsenal(f:Fighter,m:Match){
 const s=f.johnny!,q=s.arsenal,p=q.plan;
 if(p){
  if(locked(f)||f.state!=='attack'||f.moveId!==p.move||p.cast!==s.cast)q.plan=null;
  else{
   p.age++;const o=point(f);
   if(p.move==='johnnyNailBullet'&&!p.fired&&!p.mounted){
    p.holding=!!f.input.nailHeld;
    if(p.age===6&&p.holding)p.claw=true;
   }
   if(p.claw){
    // Expose the correct preparation/contact/recovery phase to the shared clock,
    // while this physical variant owns its longer active window.
    f.stateFrame=p.age<8?Math.min(f.stateFrame,5):p.age<13?6:p.age-6;
    const box=johnnySpinningClawBox(f);
    if(box&&!p.clawContact&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:38,stun:19,blockstun:12,push:16,launch:0,rank:2,level:'mid',box,cancels:[],hitstop:4,kind:'johnnyNail'},`johnnySpinningClaw:${p.cast}`,box,f.facing))p.clawContact=true;
   }
   if(p.move==='johnnyNailBullet'&&!p.claw&&(!p.fired&&p.age>=6||p.followAt&&p.age>=p.followAt&&p.fired===1)){
    if(emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'nail',...o,previousX:o.x,previousY:o.y,
      ...deadEyeVector(f.facing,p.emergency?26:34,p.aim,p.mounted),direction:p.mounted&&p.aim===2?-f.facing:f.facing,life:p.emergency?11:45,
      arsenal:{type:'deadEye',budget:1,power:p.emergency?34:46,radius:p.emergency?10:6,contest:0,lastPulse:'',holdVx:0,emergency:p.emergency}})){p.fired++;p.lastShotAt=p.age;}
    p.followAt=0;if(p.fired===2)f.stateFrame=7;
   }
   if(p.move==='johnnyNailBarrage'&&!p.fired&&p.age>=12){launchMortar(f,p);p.fired=1;}
   else if(p.move==='johnnyNailBarrage'&&p.mounted&&p.fired===1&&p.followAt&&p.age>=p.followAt){if(launchMortar(f,p))p.fired++;p.followAt=0;}
   if(p.move==='johnnyGoldenDrill'){
    const at=p.charged?34:18;
    if(p.charged&&p.age<at)f.stateFrame=Math.min(f.stateFrame,17);
    if(!p.fired&&p.age>=at){
     const gallop=p.mounted&&johnnyMounted(f)&&(s.horse.spin??0)>=60;
     const emitted=emitJohnnyNail(f,{move:p.move,cast:p.cast,kind:'drill',...o,previousX:o.x,previousY:o.y,
       ...(p.mounted?deadEyeVector(f.facing,p.charged?27:30,p.aim,true):{vx:(p.charged?27:30)*f.facing,vy:0}),direction:p.mounted&&p.aim===2?-f.facing:f.facing,life:p.charged?75:65,
       arsenal:{type:'cannon',budget:(p.charged?10:6)+(gallop?2:0),power:(p.charged?128:110)+(gallop?10:0),radius:p.charged?10:8,contest:p.charged?34:24,lastPulse:'',holdVx:0}});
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
   const x=a.mounted?a.x+(a.flightVx??0):a.x+dx/Math.max(d,1)*Math.min(speed,d);
   let y=a.mounted?a.y+(a.flightVy??0):a.y+dy/Math.max(d,1)*Math.min(speed,d),land=!a.mounted&&d<=speed;
   if(a.mounted){a.flightVy=(a.flightVy??0)+.625;
    if(x<25||x>1255||y<60||!hasMainFloor(m.arena,x))return false;
    const surface=mainFloorHeight(m.arena,x)-3;if(y>=surface&&(a.flightVy??0)>0){y=surface;a.targetX=x;a.targetY=y;land=true;}
   }
   if(johnnySolid(m,{x:Math.min(a.x,x)-4,y:Math.min(a.y,y)-4,w:Math.abs(x-a.x)+8,h:Math.abs(y-a.y)+8}))return false;
   // The physical seed and its residual opening share one contact budget.
   const path={x:Math.min(a.x,x)-5,y:Math.min(a.y,y)-5,w:Math.abs(x-a.x)+10,h:Math.abs(y-a.y)+10};
   a.x=x;a.y=y;
   if(m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:48,stun:18,blockstun:11,push:8,launch:0,rank:2,level:'mid',box:path,cancels:[],hitstop:3,kind:'johnnyNail'},`johnnySurfaceSeed:${a.cast}:${a.id}`,path,a.seed.direction)){
    a.hit=true;a.phase='dissipate';a.age=0;
   }else if(land){a.surface=true;a.phase='formation';a.age=0;}
  }else if(a.phase==='formation'&&a.age>=8){a.phase=a.delayed?'waiting':'warning';a.age=0;}
  else if(a.phase==='warning'&&a.age>=10){a.phase='active';a.age=0;}
  else if(a.phase==='active'){
   a.sky=false;a.speed=Math.min(7.2,(a.speed??1.2)+.14);
   const dx=(a.direction??a.seed.direction)*a.speed,next=a.x+dx;
   if(!hasMainFloor(m.arena,next)||johnnySolid(m,{x:next-16,y:mainFloorHeight(m.arena,next)-20,w:32,h:18})){a.phase='dissipate';a.age=0;return true;}
   a.x=next;a.y=mainFloorHeight(m.arena,next)-3;a.travel=(a.travel??0)+Math.abs(dx);
   const box=mortarBox(a);
   if(!a.hit&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:72,stun:23,blockstun:14,push:10,launch:-4,rank:3,level:'low',box,cancels:[],hitstop:4,kind:'johnnyNail'},`johnnySurfaceHole:${a.cast}:${a.id}`,box,a.direction??a.seed.direction))a.hit=true;
   if(a.hit||a.age>=90||(a.travel??0)>=430){a.phase='dissipate';a.age=0;}
  }else if(a.phase==='dissipate'&&a.age>=10)return false;
  // A Steel Ball must physically cross the prepared concentration to infuse it.
  if(!a.infused&&['formation','waiting','warning'].includes(a.phase)){
   const ball=s.powers.balls.find(b=>['flight','return','ricochet'].includes(b.phase)&&Math.hypot(b.x-a.x,b.y-a.y)<42);
   if(ball){a.infused=true;a.speed=3;a.phase='warning';a.age=5;s.impacts.push({x:a.x,y:a.y,kind:'ricochet',life:12});}
  }
  return true;
 });
}
/** A fixed shallow downward mounted shot reaches standing bodies from the raised hand.
 * Explicit aim overrides it. Neither release nor flight reads the target position. */
export function deadEyeVector(facing:number,speed:number,aim:number,mounted:boolean){
 if(mounted&&aim===2)return{vx:-Math.round(speed*.98*facing*256)/256,vy:Math.round(speed*.19*256)/256};
 return mounted&&aim===0?{vx:Math.round(speed*.98*facing*256)/256,vy:Math.round(speed*.19*256)/256}:johnnyAimVector(facing,speed,aim);
}
export function mortarBox(a:SpinArtillery):Rect{
 return {x:a.x-18,y:a.y-19,w:36,h:22};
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
 const a=p.arsenal;if(a?.type!=='cannon')return;
 // Read compatibility for a restored 9.0 nail. Do not retain its old energy-ball radius.
 if(a.radius===23)a.radius=8;else if(a.radius===30)a.radius=10;
 if(!a.holdVx)return;
 const live=m.beams.some(b=>b.state==='active'&&b.owner!==m.fighters.find(f=>f.johnny?.shots.includes(p))?.id&&Math.abs(p.y-b.y)<b.radius+a.radius&&(p.x-b.x)*b.facing>0);
 if(live){if(--a.contest<=0)p.life=0;}
 else{p.vx=a.holdVx;p.vy=a.holdVy??0;a.holdVx=0;a.holdVy=0;}
}
