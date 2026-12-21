import type {Fighter,Match} from './combat';
import type {InputFrame,Move,Rect} from './types';
import {overlaps} from './types';
import type {KiBeam} from './goku-specials';
import type {SteelBall} from './johnny-powers';
import {johnnySolid} from './johnny-powers';
import {requestJohnnyAssist,assistHand,cancelJohnnyAssist} from './johnny-assist';
import {mainFloorHeight} from './arena-terrain';
import {hasMainFloor} from './arena-layouts';
import {johnnyCommand} from './johnny-specials';
import {absorbJohnnyProjectile} from './johnny-tactics';
import {johnnyMounted} from './johnny-horse';
import {stepCanonicalSpinBall} from './johnny-spin-ball';
import {reserveGyroSpinOrder,inputGyroSpinOrders,stepGyroSpinOrder} from './johnny-spin-orders';

export type OrderKind='spin'|'rolling'|'scan'|'punch'|'reversal'|'puppeteer'|'deception'|'interception'|'shelter'|'screen'|'skin'|'return'|'crossRide'|'winds'|'doubleSpin';
type Deception='direct'|'delay'|'fake'|'rebound'|'reverse'|'repulse'|'up'|'low'|'burst';
export interface ArsenalBall {
 mode:'hold'|'shelter'|'screen'|'intercept'|'bank'|'doubleBank'|'spinThrow'|'rolling'|'rollingLift'|'scanFloat'|'scanStrike'|'skinTouch';age:number;life:number;
 targetX:number;targetY:number;settled:boolean;resistance:number;lastPulse:string;
 contacts:number;infused:number[];banked:boolean;facing:number;
 stageHit?:boolean;travel?:number;targetSlot?:number;targetCast?:number;bend?:number;skinCharged?:boolean;
 manualLift?:boolean;trajectory?:'straight'|'up'|'low';
}
export interface JohnnyGyroArsenal {
 visit:null|{cast:number;purpose:'gambit'|'haven';age:number;orders:number;lastOrder:number;v10?:true;
   order:null|{kind:OrderKind;age:number;variant:Deception;slot:number;launched:boolean;done:boolean;releaseAt?:number;beaconSlot?:number;beaconCast?:number;slots?:number[];releases?:number[];contact?:boolean;travel?:number};
   pose:'deception'|'puppeteer'|'interception';poseTick:number};
 skin:null|{life:number;used:boolean;slot?:number;cast?:number;bodyContact?:true};
 interceptions:number;infusions:number;fakes:number;manipulations:number;
}
export const newJohnnyGyroArsenal=():JohnnyGyroArsenal=>({visit:null,skin:null,interceptions:0,infusions:0,fakes:0,manipulations:0});
const state=(f:Fighter)=>f.johnny!.arsenal.gyro;
const locked=(f:Fighter)=>f.health<=0||!!f.match?.capture||!!f.match?.cinematicActive||['hitstun','blockstun','grabbed','grabbing','ko','getup','victory','defeat'].includes(f.state);
const round=(v:number)=>Math.round(v*256)/256;
const clamp=(v:number)=>Math.max(55,Math.min(1225,v));
function consume(f:Fighter,i:InputFrame){for(const b of i.pressed)f.buffer.consume(b);f.buffer.consume('jump');}
function releaseReserved(f:Fighter,slot:number){const b=f.johnny!.powers.balls[slot];if(b?.phase==='windup'){b.phase='return';b.age=0;}}
function order(f:Fighter,kind:OrderKind,variant:Deception='direct',selecting=false){
 const q=state(f),v=q.visit,s=f.johnny!,a=s.assist;
 if(!v||locked(f)||a.phase==='exit'||!selecting&&(v.orders>=3||v.age-v.lastOrder<16))return false;
 const ball=s.powers.balls.find(b=>b.phase==='available');
 const active=s.powers.balls.find(b=>['flight','return','orbit','ricochet'].includes(b.phase));
 if(['shelter','screen','interception','deception'].includes(kind)&&!ball&&!(selecting&&v.order?.slot!==-1))return false;
 if(kind==='puppeteer'&&!ball&&!active)return false;
 if(kind==='return'&&!active)return false;
 if(['interception','skin'].includes(kind)&&f.meter<8||kind==='shelter'&&f.meter<4)return false;
 const previous=v.order&&!v.order.launched?s.powers.balls[v.order.slot]:undefined;
 const held=previous?.phase==='windup'?previous:undefined;
 const slot:number=kind==='puppeteer'?active?.slot??held?.slot??ball?.slot??-1:['shelter','screen','interception','deception'].includes(kind)?held?.slot??ball?.slot??-1:-1;
 if(previous&&previous.slot!==slot)releaseReserved(f,previous.slot);
 if(slot>=0&&kind!=='puppeteer'&&s.powers.balls[slot]!==held){
  const b=s.powers.balls[slot];
  Object.assign(b,{phase:'windup',style:'muscle',cast:++a.sequence,sourceCast:s.cast,age:0,hit:false,returnHit:false,returnArmed:false,returnVia:undefined,arsenal:undefined,
   x:s.gyro.x,y:s.gyro.y-83,previousX:s.gyro.x,previousY:s.gyro.y-83});
 }
 if(['interception','skin'].includes(kind))f.meter-=8;
 if(kind==='shelter')f.meter-=4;
 if(!selecting)v.orders++;
 v.lastOrder=v.age;v.order={kind,age:0,variant,slot,launched:false,done:false};
 v.pose=kind==='deception'?'deception':kind==='puppeteer'?'puppeteer':'interception';v.poseTick=0;
 a.kind=kind==='reversal'?'recoil':kind==='deception'?'ricochet':kind==='puppeteer'?'transfer':'guard';
 if(a.phase==='recover'){a.phase='action';a.tick=0;}
 a.actions=v.orders;return true;
}
export function beginJohnnyGyroArsenal(f:Fighter,id:string){
 const q=state(f),s=f.johnny!;
 if(id!=='johnnyGoldenTandem'&&id!=='johnnyTea')return;
 if(q.visit&&s.assist.phase!=='absent')return;
 if(!requestJohnnyAssist(f,'recoil'))return;
 const purpose=id==='johnnyTea'?'haven':'gambit';
 q.visit={cast:s.assist.cast,purpose,age:0,orders:0,lastOrder:-30,order:null,pose:'interception',poseTick:0,v10:true};
 s.assist.context='other';
 s.assist.riding=johnnyMounted(f);
 if(s.assist.riding)s.gyro.x=s.assist.target-s.assist.facing*155;
 if(purpose==='haven'){
  // The tea remains useful if no ball is available: this is earned cover, not a mandatory gate.
  const choice=f.input.up?'skin':f.input.direction===f.facing?'spin':'rolling';
  if(!reserveGyroSpinOrder(f,choice))reserveGyroSpinOrder(f,'punch');
 }else if(s.assist.riding)reserveGyroSpinOrder(f,'crossRide');
 else if(!reserveGyroSpinOrder(f,'spin'))reserveGyroSpinOrder(f,'punch');
}
/** No partner AI. Initial J/K/L select an order; held taunt modifies ordinary combat buttons. */
export function inputJohnnyGyroArsenal(f:Fighter,i:InputFrame){
 const q=state(f),v=q.visit;if(!v||locked(f))return false;
 if(v.v10)return inputGyroSpinOrders(f,i);
 const b=i.pressed.find(b=>['light','medium','heavy'].includes(b));
 if(b&&['idle','walk','crouch','landing'].includes(f.state)&&johnnyCommand(f.buffer,b))return false;
 const o=v.order,initial=f.state==='attack'&&['johnnyGoldenTandem','johnnyTea'].includes(f.moveId)&&v.age<12;
 if(o?.kind==='deception'&&!o.launched&&o.age<10){
  if(i.pressed.includes('dash')){o.variant='fake';consume(f,i);return true;}
  if(i.up)o.variant='reverse';else if(i.direction===-f.facing)o.variant='delay';else if(i.direction===f.facing)o.variant='rebound';
  if(b){o.variant=b==='light'?'repulse':b==='medium'?'rebound':'delay';consume(f,i);return true;}
 }
 if(i.down&&i.pressed.includes('dash')&&order(f,'interception')){consume(f,i);return true;}
 if(!b||!initial&&!i.down&&!i.up&&f.johnny!.reload.phase==='off')return false;
 const kind=v.purpose==='haven'&&f.johnny!.reload.phase!=='off'
  ?b==='light'?'screen':b==='medium'?'shelter':i.direction===-f.facing?'return':'skin'
  :b==='light'?'reversal':b==='medium'?'puppeteer':'deception';
 const select=initial&&!!o&&!o.launched&&o.age<6;
 if(order(f,kind,'direct',select)){
  const current=v.order!;
  if(kind==='puppeteer')current.variant=i.pressed.includes('heavy')?'rebound':i.up?'reverse':i.direction===-f.facing?'delay':i.direction===f.facing?'rebound':'direct';
  consume(f,i);return true;
 }
 return false;
}
function throwBall(f:Fighter,o:NonNullable<NonNullable<JohnnyGyroArsenal['visit']>['order']>,mode?:ArsenalBall['mode']){
 const s=f.johnny!,a=s.assist,b=s.powers.balls[o.slot];if(!b||b.phase!=='windup')return false;
 const hand=assistHand(f),d=a.facing;
 Object.assign(b,{phase:'flight',x:hand.x,y:hand.y,previousX:hand.x,previousY:hand.y,age:0,vx:16*d,vy:-.6,
  style:o.variant==='rebound'?'ricochet':o.variant==='reverse'?'muscle':'ground',zoneX:clamp(f.x+320*d),zoneY:f.y-65,
  returnArmed:o.variant==='reverse',returnAge:0,returnHit:false});
 if(o.variant==='rebound'){b.vx=12*d;b.vy=3;b.zoneX=clamp(f.x+430*d);}
 if(mode){const x=clamp(f.x+d*(mode==='hold'||mode==='bank'?220:mode==='screen'?230:90)),y=f.groundY-(mode==='hold'?65:78);
  b.arsenal={mode,age:0,life:mode==='intercept'?45:82,targetX:x,targetY:y,settled:false,resistance:mode==='shelter'||mode==='intercept'?2:0,lastPulse:'',contacts:0,infused:[],banked:false,facing:d};
 }
 s.assist.slots=[b.slot];return true;
}
function manipulate(f:Fighter,o:NonNullable<NonNullable<JohnnyGyroArsenal['visit']>['order']>){
 const s=f.johnny!,q=state(f),b=s.powers.balls[o.slot];if(!b)return;
 if(b.phase==='available'||b.phase==='windup'){
  const hand=assistHand(f);Object.assign(b,{phase:'windup',cast:++s.assist.sequence,sourceCast:s.cast,x:hand.x,y:hand.y,previousX:hand.x,previousY:hand.y,age:0,hit:false,returnHit:false});
  throwBall(f,o,o.variant==='reverse'?'bank':'hold');
 }else if(['flight','orbit','return','ricochet'].includes(b.phase)){
  if(o.variant==='delay'){
   b.arsenal=undefined;b.phase='return';b.age=0;b.returnArmed=true;b.returnAge=0;b.returnVia={x:clamp(f.x+90*f.facing),y:f.y-65};
  }else if(o.variant==='rebound'){
   const other=s.powers.balls.find(x=>x!==b&&x.phase==='available');
   if(other){const hand=assistHand(f),dx=b.x-hand.x,dy=b.y-hand.y,d=Math.max(1,Math.hypot(dx,dy));
    Object.assign(other,{phase:'flight',style:'muscle',cast:++s.assist.sequence,sourceCast:s.cast,x:hand.x,y:hand.y,previousX:hand.x,previousY:hand.y,vx:dx/d*22,vy:dy/d*22,age:0,hit:false,returnHit:false,
     arsenal:{mode:'doubleBank',age:0,life:50,targetX:b.x,targetY:b.y,settled:false,resistance:0,lastPulse:'',contacts:0,infused:[],banked:false,facing:f.facing}});
   }else{b.arsenal=undefined;b.phase='flight';b.vx=18*f.facing;b.vy=f.input.up?-6:2;}
  }else{
   b.phase='flight';b.arsenal={mode:o.variant==='reverse'?'bank':'hold',age:0,life:62,targetX:b.x+b.vx*3,targetY:b.y+b.vy*3,settled:false,resistance:0,lastPulse:'',contacts:0,infused:[],banked:false,facing:f.facing};
  }
 }
 q.manipulations++;
}
/** Owns one existing Gyro instance; entering and leaving remain physical and obstacle-aware. */
export function stepJohnnyGyroVisit(f:Fighter,m:Match){
 const q=state(f),v=q.visit,s=f.johnny!,a=s.assist,g=s.gyro;if(!v||v.cast!==a.cast)return false;
 v.age++;a.age++;a.tick++;g.tick=a.tick;g.facing=a.facing;
 if((locked(f)||v.age>180)&&a.phase!=='exit'){if(v.order&&!v.order.launched)releaseReserved(f,v.order.slot);v.order=null;cancelJohnnyAssist(f);}
 if(a.phase==='enter'){
  const dx=a.target-g.x,x=g.x+Math.sign(dx)*Math.min(Math.abs(dx),a.riding?23:20),half=a.riding?60:23;
  if(x>=45&&x<=1235&&(!hasMainFloor(m.arena,x-half)||!hasMainFloor(m.arena,x+half)||johnnySolid(m,{x:x-half,y:g.y-(a.riding?190:120),w:half*2,h:a.riding?185:115}))){cancelJohnnyAssist(f);return true;}
  g.x=round(x);if(x>=45&&x<=1235)g.y=mainFloorHeight(m.arena,x);g.mode='forward';
  if(Math.abs(dx)<=20){a.phase='action';a.tick=0;}
 }else if(a.phase==='action'){
  g.mode='throw';const o=v.order;
  if(o){o.age++;v.poseTick=o.age;
   if(v.v10&&stepGyroSpinOrder(f,m,o))return true;
   const at=o.kind==='deception'&&o.variant==='delay'?30:o.kind==='reversal'?5:12;
   if(o.kind==='deception'&&o.variant==='fake'&&o.age>=10&&!o.done){releaseReserved(f,o.slot);o.done=true;q.fakes++;}
   if(o.age>=at&&!o.launched&&!o.done){
    if(o.kind==='reversal'||o.kind==='deception'&&o.variant==='repulse'){
     releaseReserved(f,o.slot);const box={x:g.x+(a.facing>0?15:-115),y:g.y-(a.riding?135:103),w:100,h:a.riding?120:88};
     // A short physical active window, not an inevitable response to proximity.
     if(o.age<at+5&&!johnnySolid(m,box)&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:44,stun:19,blockstun:11,push:25,launch:-2,rank:2,level:'mid',box,cancels:[],hitstop:5,kind:'johnnyNail'},`johnnyReversal:${v.cast}:${v.orders}`,box,a.facing))o.launched=true;
     if(o.age>=at+5)o.done=true;
    }else if(o.kind==='skin'){
     if(Math.abs(g.x-f.x)<150)q.skin={life:60,used:false};o.launched=true;
    }else if(o.kind==='puppeteer'){manipulate(f,o);o.launched=true;}
    else if(o.kind==='return'){
     const b=s.powers.balls.find(b=>['flight','orbit','ricochet'].includes(b.phase));
     if(b){b.arsenal=undefined;b.phase='return';b.age=0;b.returnArmed=true;b.returnAge=0;b.returnVia={x:clamp(f.x+90*a.facing),y:f.y-65};}o.launched=true;
    }else{o.launched=throwBall(f,o,o.kind==='shelter'?'shelter':o.kind==='interception'?'intercept':o.kind==='screen'?'screen':undefined);o.done=!o.launched;}
   }
   if(o.age>=at+14||o.done){a.phase='recover';a.tick=0;v.order=null;}
  }else{a.phase='recover';a.tick=0;}
 }else if(a.phase==='recover'){
  g.mode='cover';if(a.tick>34||v.orders>=3&&a.tick>8||v.age>150){a.phase='exit';a.tick=0;}
 }else if(a.phase==='exit'){
  g.mode=a.riding?'forward':'backward';
  const next=g.x+a.facing*(a.riding?23:-20);
  if(a.riding&&next>60&&next<1220&&(!hasMainFloor(m.arena,next-60)||!hasMainFloor(m.arena,next+60)||johnnySolid(m,{x:Math.min(next,g.x)-60,y:g.y-190,w:Math.abs(next-g.x)+120,h:185}))){
   a.facing*=-1;g.facing=a.facing;
  }else{g.x=next;if(a.riding&&next>=60&&next<=1220)g.y=mainFloorHeight(m.arena,next);}
  // A blocked passage cannot leave a partner alive forever; renderer retracts the exit over its final ten ticks.
  if(a.riding&&a.tick>=70)a.launched=false;
  if(a.riding?g.x < -170||g.x > 1450||a.tick>=80:Math.abs(g.x-a.target)>=155){a.phase='absent';a.tick=0;a.cooldown=Math.max(a.cooldown,45);q.visit=null;}
 }else q.visit=null;
 return true;
}
/** Bounded, visible circular motion. An order never teleports an already active ball. */
export function stepJohnnyArsenalBall(f:Fighter,m:Match,b:SteelBall){
 const p=b.arsenal;if(!p)return false;
 if(['spinThrow','rolling','rollingLift','scanFloat','scanStrike','skinTouch'].includes(p.mode))return stepCanonicalSpinBall(f,m,b,p);
 if(!['flight','orbit','ricochet'].includes(b.phase)){b.arsenal=undefined;return false;}
 p.age++;p.life--;b.age++;b.previousX=b.x;b.previousY=b.y;
 if(p.life<=0){b.arsenal=undefined;b.phase='return';b.age=0;return true;}
 if(p.mode==='doubleBank'){b.x=round(b.x+b.vx);b.y=round(b.y+b.vy);}
 else{
  const phase=p.age*.24,tx=p.targetX+(p.settled?Math.cos(phase)*18:0),ty=p.targetY+(p.settled?Math.sin(phase)*14:0),dx=tx-b.x,dy=ty-b.y,d=Math.max(1,Math.hypot(dx,dy)),speed=Math.min(17,d);
  b.x=round(b.x+dx/d*speed);b.y=round(b.y+dy/d*speed);b.vx=b.x-b.previousX;b.vy=b.y-b.previousY;
  if(d<20)p.settled=true;
 }
 const volume={x:Math.min(b.x,b.previousX)-10,y:Math.min(b.y,b.previousY)-10,w:Math.abs(b.x-b.previousX)+20,h:Math.abs(b.y-b.previousY)+20};
 if(b.x<20||b.x>1260||johnnySolid(m,volume)){b.arsenal=undefined;b.phase='return';b.age=0;return true;}
 if(p.mode==='doubleBank'&&!p.banked){
  const other=f.johnny!.powers.balls.find(x=>x!==b&&['flight','orbit','ricochet'].includes(x.phase)&&overlaps(volume,{x:x.x-10,y:x.y-10,w:20,h:20}));
  if(other){p.banked=true;other.arsenal=undefined;other.phase='flight';other.vx=20*p.facing;other.vy=-5;
   f.johnny!.field.banks++;f.johnny!.impacts.push({x:b.x,y:b.y,kind:'ricochet',life:14});b.phase='return';b.age=0;b.arsenal=undefined;}
 }
 if(['bank','shelter'].includes(p.mode)){
  const n=f.johnny!.shots.find(n=>!p.infused.includes(n.id)&&!n.pierced&&!['self','infinite','holeSeed','mortarSeed'].includes(n.kind??'')&&(n.spinInteractions??0)<4&&
    overlaps(volume,{x:Math.min(n.previousX,n.x)-8,y:Math.min(n.previousY??n.y,n.y)-8,w:Math.abs(n.x-n.previousX)+16,h:Math.abs(n.y-(n.previousY??n.y))+16}));
  if(n&&p.infused.length<1){p.infused.push(n.id);n.spinInteractions=(n.spinInteractions??0)+1;n.redirected=true;n.curve={remaining:14,bend:-.055};
   if(n.arsenal?.type==='cannon')n.arsenal.budget=Math.min(12,n.arsenal.budget+2);
   state(f).infusions++;f.johnny!.impacts.push({x:b.x,y:b.y,kind:'ricochet',life:14});}
 }
 if(p.contacts<2&&absorbJohnnyProjectile(m,f,volume,p.mode==='intercept'?100:50)){p.contacts++;state(f).interceptions++;}
 if(!b.hit&&p.age>=8){
  const hit=m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:p.mode==='screen'?32:24,stun:17,blockstun:10,push:9,launch:0,rank:2,level:'mid',box:volume,cancels:[],hitstop:3,kind:'johnnyNail'},`johnnyArsenalBall:${b.slot}:${b.cast}`,volume,p.facing);
  if(hit){b.hit=true;if(!hit.blocked&&hit.damage>0)f.johnny!.tactics.muscle={victim:f.opponent!.id,remaining:10,direction:p.facing};}
 }
 return true;
}
/** A physical Shelter/Interception buys at most two beam pulses; supers are excluded. */
export function johnnyGyroBeamScreen(m:Match,beam:KiBeam):number|undefined{
 if(beam.state!=='active')return;const f=m.fighters[1-beam.owner],s=f.johnny;if(!s||f.health<=0)return;
 const move=m.fighters[beam.owner].data.specialMoves?.[beam.move];if(!move?.beam||move.super)return;
 const b=s.powers.balls.find(b=>b.arsenal&&['shelter','intercept'].includes(b.arsenal.mode)&&b.arsenal.age>=6&&b.arsenal.resistance>=0&&
  (b.x-beam.x)*beam.facing>0&&Math.abs(b.x-beam.x)<beam.length&&(f.x-b.x)*beam.facing>=-25&&Math.abs(b.y-beam.y)<beam.radius+14);
 if(!b)return;const p=b.arsenal!,stamp=`${beam.id}:${Math.floor(beam.age/move.beam.interval)}`;
 if(p.lastPulse!==stamp){if(p.resistance===0){p.resistance=-1;return;}p.resistance--;p.lastPulse=stamp;state(f).interceptions++;}
 return Math.max(0,Math.abs(b.x-beam.x)-14);
}
export function johnnyArsenalSkin(f:Fighter,move:Move){
 const skin=f.johnny?.arsenal.gyro.skin;
 if(!skin||!skin.bodyContact||skin.used||skin.life<=0||move.super||move.kind==='grab'||move.level==='throw'||move.damage>130)return 1;
 skin.used=true;f.johnny!.impacts.push({x:f.x,y:f.y-45,kind:'guard',life:14});return .45;
}
export function stepJohnnyArsenalSkin(f:Fighter){const q=state(f);if(q.skin&&--q.skin.life<=0)q.skin=null;if(locked(f))for(const b of f.johnny!.powers.balls)b.returnArmed=false;}
