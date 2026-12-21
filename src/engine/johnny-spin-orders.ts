import type {Fighter,Match} from './combat';
import type {InputFrame} from './types';
import type {OrderKind,ArsenalBall} from './johnny-gyro-arsenal';
import {assistHand} from './johnny-assist';
import {johnnyCommand} from './johnny-specials';
import {johnnySolid} from './johnny-powers';
import {mainFloorHeight} from './arena-terrain';
import {hasMainFloor} from './arena-layouts';
const cavalry=new Set(['crossRide','winds','doubleSpin']);
const kinds=new Set(['spin','rolling','scan','punch','skin','return',...cavalry]);
const clamp=(x:number)=>Math.max(60,Math.min(1220,x));
const locked=(f:Fighter)=>f.health<=0||!!f.match?.capture||!!f.match?.cinematicActive||['hitstun','blockstun','grabbed','grabbing','ko','getup'].includes(f.state);
type Order=NonNullable<NonNullable<NonNullable<Fighter['johnny']>['arsenal']['gyro']['visit']>['order']>;
type Variant=Order['variant'];
function consume(f:Fighter,i:InputFrame){for(const b of i.pressed)if(['light','medium','heavy','taunt','dash'].includes(b))f.buffer.consume(b);}
export function canonicalGyroOrder(kind:string){return kinds.has(kind);}
/** Reserve only one of the two physical slots; nothing is emitted by selection. */
export function reserveGyroSpinOrder(f:Fighter,requested:OrderKind,variant:Variant='direct',selecting=false){
 const s=f.johnny!,q=s.arsenal.gyro,v=q.visit,a=s.assist;
 if(!v?.v10||locked(f)||a.phase==='exit'||!selecting&&(v.orders>=3||v.age-v.lastOrder<18||!!v.order?.launched&&v.order.age<16))return false;
 if(cavalry.has(requested)){
  if(!a.riding)return false;
  const previous=v.order,held=previous?.slots??(previous&&previous.slot>=0?[previous.slot]:[]);
  const balls=s.powers.balls.filter(b=>b.phase==='available'||selecting&&held.includes(b.slot)&&b.phase==='windup');
  if(requested==='doubleSpin'&&balls.length<2)return false;
  const chosen=requested==='doubleSpin'?balls.slice(0,2):[];
  for(const slot of held){const b=s.powers.balls[slot];if(b?.phase==='windup'&&!chosen.includes(b)){b.phase='return';b.age=0;b.returnArmed=false;}}
  for(const b of chosen)Object.assign(b,{phase:'windup',cast:++a.sequence,sourceCast:s.cast,age:0,hit:false,returnHit:false,returnArmed:false,arsenal:undefined,spinBudget:2,x:s.gyro.x,y:s.gyro.y-154,previousX:s.gyro.x,previousY:s.gyro.y-154});
  if(!selecting)v.orders++;v.lastOrder=v.age;v.order={kind:requested,age:0,variant,slot:chosen[0]?.slot??-1,slots:chosen.map(b=>b.slot),releases:[],launched:false,done:false,travel:0};
  a.kind=requested==='doubleSpin'?'double':'cavalry';a.actions=v.orders;a.slots=chosen.map(b=>b.slot);a.facing=s.gyro.facing=f.facing;
  if(a.phase==='recover'){a.phase='action';a.tick=0;}return true;
 }
 let kind=requested;
 if(kind==='spin'&&Math.abs(f.opponent!.x-a.target)<130&&variant==='direct')kind='punch';
 const previousSlots=v.order?.slots??(v.order&&v.order.slot>=0?[v.order.slot]:[]);
 const prior=v.order&&!v.order.launched&&v.order.slot>=0?s.powers.balls[v.order.slot]:undefined;
 const available=selecting&&prior?.phase==='windup'?prior:s.powers.balls.find(b=>b.phase==='available');
 const roller=s.powers.balls.find(b=>b.arsenal?.mode==='rolling'&&b.arsenal.settled&&b.arsenal.manualLift);
 const beacon=s.powers.balls.find(b=>b.arsenal?.mode==='scanFloat'&&b.arsenal.settled);
 const active=s.powers.balls.find(b=>['flight','orbit','ricochet'].includes(b.phase));
 const chosen=kind==='punch'?undefined:kind==='return'?active:kind==='rolling'&&roller?roller:available;
 if(kind!=='punch'&&!chosen)return false;
 if(kind==='skin'&&f.meter<8)return false;
 if(a.phase!=='enter'){a.facing=Math.sign(f.opponent!.x-s.gyro.x)||f.facing;s.gyro.facing=a.facing;}
 for(const slot of previousSlots){const old=s.powers.balls[slot];if(old?.phase==='windup'&&old!==chosen){old.phase='return';old.age=0;old.returnArmed=false;}}
 if(chosen&&!(kind==='return'||kind==='rolling'&&chosen===roller)){
  Object.assign(chosen,{phase:'windup',cast:++a.sequence,sourceCast:s.cast,age:0,hit:false,returnHit:false,returnArmed:false,returnVia:undefined,arsenal:undefined,spinBudget:2,
   x:s.gyro.x,y:s.gyro.y-83,previousX:s.gyro.x,previousY:s.gyro.y-83});
 }
 if(kind==='skin')f.meter-=8;
 if(!selecting)v.orders++;
 v.lastOrder=v.age;v.order={kind,age:0,variant:kind==='rolling'&&chosen===roller?'burst':variant,slot:chosen?.slot??-1,launched:false,done:false,
  beaconSlot:kind==='scan'?beacon?.slot:undefined,beaconCast:kind==='scan'?beacon?.cast:undefined};
 v.pose='interception';v.poseTick=0;a.kind=kind==='punch'?'recoil':kind==='scan'?'transfer':'ground';a.actions=v.orders;
 a.slots=chosen?[chosen.slot]:[];
 if(a.phase==='recover'){a.phase='action';a.tick=0;}
 return true;
}
/** Initial J/K/L or held taunt + J/K/L during ordinary combat, including USB gamepads. */
export function inputGyroSpinOrders(f:Fighter,i:InputFrame){
 const s=f.johnny!,v=s.arsenal.gyro.visit;if(!v?.v10||locked(f))return false;
 const b=i.pressed.find(b=>['light','medium','heavy'].includes(b));
 if(b&&(['idle','walk','crouch','landing'].includes(f.state)||f.canSpecialCancel())&&johnnyCommand(f.buffer,b))return false;
 const o=v.order,initial=f.state==='attack'&&['johnnyGoldenTandem','johnnyTea'].includes(f.moveId)&&v.age<12;
 if(i.tauntHeld&&i.pressed.includes('dash')){
  if(o&&!o.launched&&!o.done&&o.age<10){o.variant='fake';consume(f,i);return true;}
  if(reserveGyroSpinOrder(f,'skin')){consume(f,i);return true;}
 }
 if(o?.kind==='spin'&&!o.launched&&o.age>=6&&i.tauntHeld&&i.nailHeld)o.releaseAt=24;
 if(o?.releaseAt===24&&(!i.tauntHeld||!i.nailHeld)&&!o.launched)o.releaseAt=Math.max(10,o.age+1);
 if(!b||!initial&&!i.tauntHeld&&s.reload.phase==='off'){
  if(i.tauntHeld&&i.pressed.includes('taunt')){f.buffer.consume('taunt');return true;}
  if(i.tauntHeld)return true;
  return false;
 }
 const returning=i.direction===-f.facing&&b==='heavy';
 const kind:OrderKind=returning?'return':s.assist.riding&&v.purpose==='gambit'?b==='light'?'crossRide':b==='medium'?'winds':'doubleSpin':b==='light'?'spin':b==='medium'?'rolling':v.purpose==='haven'&&s.reload.phase!=='off'?'skin':'scan';
 const variant:Variant=i.direction===f.facing?'up':i.direction===-f.facing?'low':i.up?'up':'direct';
 const selecting=initial&&!!o&&!o.launched&&o.age<6;
 if(reserveGyroSpinOrder(f,kind,variant,selecting)){consume(f,i);return true;}
 if(i.tauntHeld){consume(f,i);return true;}
 return false;
}
function ballData(mode:ArsenalBall['mode'],f:Fighter,life:number):ArsenalBall{
 return{mode,age:0,life,targetX:0,targetY:0,settled:false,resistance:0,lastPulse:'',contacts:0,infused:[],banked:false,facing:f.johnny!.assist.facing};
}
function emit(f:Fighter,o:Order){
 const s=f.johnny!,b=s.powers.balls[o.slot],hand=assistHand(f),d=s.assist.facing;if(!b)return false;
 if(o.kind==='return'){
  if(!['flight','orbit','ricochet'].includes(b.phase))return false;
  b.arsenal=undefined;b.phase='return';b.age=0;b.returnAge=0;b.returnHit=false;b.returnArmed=(b.spinBudget??1)>0;b.returnVia={x:clamp(f.x+90*d),y:f.y-65};return true;
 }
 if(o.kind==='rolling'&&o.variant==='burst'){
  if(b.arsenal?.mode!=='rolling'||!b.arsenal.settled)return false;
  b.arsenal.mode='rollingLift';b.arsenal.age=0;b.arsenal.life=22;b.arsenal.stageHit=false;b.vx=1.5*d;b.vy=-8.5;b.hit=false;return true;
 }
 if(b.phase!=='windup')return false;
 Object.assign(b,{phase:'flight',x:hand.x,y:hand.y,previousX:hand.x,previousY:hand.y,age:0,vx:17*d,vy:-.4,style:'ground',spinBudget:2,returnArmed:false,returnHit:false});
 if(o.kind==='spin'){
  b.arsenal=ballData('spinThrow',f,48);b.arsenal.trajectory=o.variant==='low'?'low':o.variant==='up'?'up':'straight';
  if(o.variant==='up'){b.vx=14*d;b.vy=-6;}else if(o.variant==='low'){b.y=mainFloorHeight(f.match!.arena,b.x)-13;b.previousY=b.y;b.vy=0;}
 }else if(o.kind==='rolling'){
  b.arsenal=ballData('rolling',f,88);b.arsenal.manualLift=true;b.vx=7.5*d;b.vy=2;
 }else if(o.kind==='skin'){
  b.arsenal=ballData('skinTouch',f,38);b.spinBudget=0;
 }else if(o.kind==='scan'){
  const beacon=s.powers.balls.find(p=>p.slot===o.beaconSlot&&p.cast===o.beaconCast&&p.arsenal?.mode==='scanFloat');
  if(beacon){
   const dx=beacon.x-hand.x,dy=beacon.y-hand.y,dist=Math.max(1,Math.hypot(dx,dy));b.vx=dx/dist*22;b.vy=dy/dist*22;
   b.arsenal=ballData('scanStrike',f,50);b.arsenal.targetSlot=beacon.slot;b.arsenal.targetCast=beacon.cast;b.arsenal.bend=o.variant==='up'?-6:o.variant==='low'?4:-2;
  }else{
   b.arsenal=ballData('scanFloat',f,95);b.arsenal.targetX=clamp(s.gyro.x+240*d);b.arsenal.targetY=s.gyro.y-85;b.spinBudget=1;
  }
 }
 return true;
}
/** Called by the existing single Gyro visit, after his physical entry has completed. */
export function stepGyroSpinOrder(f:Fighter,m:Match,o:Order){
 const s=f.johnny!,v=s.arsenal.gyro.visit!;if(!v.v10||!canonicalGyroOrder(o.kind))return false;
 if(cavalry.has(o.kind))return stepCavalryOrder(f,m,o);
 const at=o.releaseAt??(o.kind==='rolling'?8:o.kind==='punch'?5:10);o.releaseAt=at;
 if(o.variant==='fake'){
  if(o.age>=10&&!o.done){const b=s.powers.balls[o.slot];if(b?.phase==='windup'){b.phase='return';b.age=0;b.returnArmed=false;}o.done=true;s.arsenal.gyro.fakes++;s.assist.phase='recover';s.assist.tick=0;v.order=null;}return true;
 }
 if(o.kind==='punch'&&o.age>=5&&o.age<10&&!o.launched){
  const g=s.gyro,d=s.assist.facing,box={x:g.x+(d>0?20:-115),y:g.y-108,w:95,h:72};
  if(!johnnySolid(m,box)&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:44,stun:19,blockstun:11,push:25,launch:-2,rank:2,level:'mid',box,cancels:[],hitstop:5,kind:'johnnyNail'},`johnnySpinPunch:${v.cast}:${v.orders}`,box,d))o.launched=true;
 }else if(o.age>=at&&!o.launched&&!o.done){o.launched=emit(f,o);if(!o.launched)o.done=true;}
 if(o.age>=at+12||o.done){s.assist.phase='recover';s.assist.tick=0;v.order=null;}
 return true;
}

/** Cavalry occupies the actual arena: hoof charge or two paid physical slots, never a captured victim. */
function stepCavalryOrder(f:Fighter,m:Match,o:Order){
 const s=f.johnny!,a=s.assist,g=s.gyro,v=s.arsenal.gyro.visit!,double=o.kind==='doubleSpin',start=double?5:8,end=double?34:o.kind==='winds'?28:25;
 if(o.variant==='fake'){
  if(o.age>=10){for(const slot of o.slots??[]){const b=s.powers.balls[slot];if(b?.phase==='windup'){b.phase='return';b.age=0;b.returnArmed=false;}}s.arsenal.gyro.fakes++;a.phase='recover';a.tick=0;v.order=null;}return true;
 }
 if(o.age>=start&&o.age<end){
  const speed=double?2.2:o.kind==='winds'?14:10,previous=g.x,next=previous+speed*a.facing;
  const sweep={x:Math.min(previous,next)-60,y:g.y-190,w:Math.abs(next-previous)+120,h:185};
  if(next<60||next>1220||!hasMainFloor(m.arena,next-60)||!hasMainFloor(m.arena,next+60)||johnnySolid(m,sweep)){
   for(const slot of o.slots??[]){const b=s.powers.balls[slot];if(b?.phase==='windup'){b.phase='return';b.age=0;}}a.phase='recover';a.tick=0;v.order=null;return true;
  }
  g.x=next;g.y=mainFloorHeight(m.arena,next);o.travel=(o.travel??0)+speed;
  if(!double&&o.age>=12){
   o.launched=true;
   const box={x:Math.min(previous,next)+(a.facing>0?20:-90),y:g.y-106,w:Math.abs(next-previous)+70,h:98};
   if(!o.contact&&!johnnySolid(m,box)&&m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:o.kind==='winds'?52:38,stun:21,blockstun:12,push:17,launch:-3,rank:2,level:'mid',box,cancels:[],hitstop:5,kind:'johnnyNail'},`johnnyCavalry:${v.cast}:${v.orders}`,box,a.facing))o.contact=true;
  }
 }
 if(double){
  for(const [index,at]of [12,27].entries())if(o.age>=at&&!o.releases?.includes(index)){
   const slot=o.slots?.[index];if(slot===undefined)continue;const b=s.powers.balls[slot];if(b?.phase!=='windup')continue;
   const hand=assistHand(f);Object.assign(b,{phase:'flight',x:hand.x,y:hand.y,previousX:hand.x,previousY:hand.y,age:0,vx:(index?18:16)*a.facing,vy:index?4:3,style:'ground',hit:false,returnHit:false,returnArmed:false,spinBudget:2});
   b.arsenal=ballData('spinThrow',f,44);o.releases??=[];o.releases.push(index);o.launched=o.releases.length===2;
  }
 }
 if(o.age>=end+8){a.phase='recover';a.tick=0;v.order=null;}
 return true;
}
