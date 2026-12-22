import type {Fighter,Match} from './combat';
import type {SteelBall} from './johnny-powers';
import type {ArsenalBall} from './johnny-gyro-arsenal';
import {johnnySolid} from './johnny-powers';
import {hasMainFloor} from './arena-layouts';
import {mainFloorHeight} from './arena-terrain';
import {overlaps,type Rect} from './types';
import {absorbJohnnyProjectile} from './johnny-tactics';

export const canonicalSpinModes=new Set(['spinThrow','rolling','rollingLift','scanFloat','scanStrike','skinTouch']);
const round=(v:number)=>Math.round(v*256)/256;
const locked=(f:Fighter)=>f.health<=0||!!f.match?.capture||!!f.match?.cinematicActive||['hitstun','blockstun','grabbed','grabbing','ko'].includes(f.state);
function returning(b:SteelBall,armed=false){b.phase='return';b.age=0;b.returnAge=0;b.returnHit=false;b.returnArmed=armed&&(b.spinBudget??0)>0;b.arsenal=undefined;}
function contact(f:Fighter,m:Match,b:SteelBall,p:ArsenalBall,box:Rect,damage:number,stage:string,level:'mid'|'low'='mid',launch=0){
 if(p.stageHit||(b.spinBudget??0)<=0)return;
 const hit=m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage,meterGain:3,stun:launch?23:19,blockstun:11,push:11,launch,rank:2,level,box,cancels:[],hitstop:4,kind:'johnnyNail'},`johnnySpinBall:${b.slot}:${b.cast}:${stage}`,box,p.facing);
 if(hit){p.stageHit=true;b.hit=true;b.spinBudget!--;if(!hit.blocked&&hit.damage>0)f.johnny!.tactics.muscle={victim:f.opponent!.id,remaining:8,direction:p.facing};}
 return hit;
}
/** Two existing slots, real trajectories and one contact per authorized stage. */
export function stepCanonicalSpinBall(f:Fighter,m:Match,b:SteelBall,p:ArsenalBall){
 if(!canonicalSpinModes.has(p.mode))return false;
 if(!['flight','orbit','ricochet'].includes(b.phase)){b.arsenal=undefined;return false;}
 b.previousX=b.x;b.previousY=b.y;b.age++;p.age++;p.life--;
 if(p.life<=0||f.health<=0){returning(b,!locked(f)&&p.mode==='spinThrow');return true;}
 if(locked(f)){b.returnArmed=false;if(p.mode==='skinTouch'){returning(b);return true;}}
 if(p.mode==='skinTouch'){
  const target=p.skinCharged?{x:f.x,y:f.y-42}:{x:f.johnny!.gyro.x+14*p.facing,y:f.johnny!.gyro.y-84};
  const dx=target.x-b.x,dy=target.y-b.y,d=Math.max(1,Math.hypot(dx,dy)),step=Math.min(16,d);
  b.x=round(b.x+dx/d*step);b.y=round(b.y+dy/d*step);b.vx=b.x-b.previousX;b.vy=b.y-b.previousY;
  const path={x:Math.min(b.x,b.previousX)-10,y:Math.min(b.y,b.previousY)-10,w:Math.abs(b.x-b.previousX)+20,h:Math.abs(b.y-b.previousY)+20};
  if(b.x<25||b.x>1255||!hasMainFloor(m.arena,b.x)||johnnySolid(m,path)){returning(b);return true;}
  if(d<=16){if(!p.skinCharged)p.skinCharged=true;else{
   f.johnny!.arsenal.gyro.skin={life:60,used:false,slot:b.slot,cast:b.cast,bodyContact:true};
   f.johnny!.impacts.push({x:f.x,y:f.y-42,kind:'ricochet',life:12});returning(b);
  }}
 }else if(p.mode==='scanFloat'){
  if(!p.settled){const dx=p.targetX-b.x,dy=p.targetY-b.y,d=Math.max(1,Math.hypot(dx,dy)),speed=Math.min(14,d);b.x=round(b.x+dx/d*speed);b.y=round(b.y+dy/d*speed);if(d<=14)p.settled=true;}
  b.vx=b.x-b.previousX;b.vy=b.y-b.previousY;
 }else if(p.mode==='rolling'){
  b.x=round(b.x+b.vx);
  const floor=mainFloorHeight(m.arena,b.x)-10;
  if(p.settled)b.y=floor;else{b.y=round(b.y+b.vy);b.vy+=.6;if(b.y>=floor){b.y=floor;p.settled=true;b.vy=0;}}
  p.travel=(p.travel??0)+Math.abs(b.x-b.previousX);
  if(p.travel>430){returning(b);return true;}
 }else{
  b.x=round(b.x+b.vx);b.y=round(b.y+b.vy);
  if(p.mode==='rollingLift')b.vy+=.42;else if(p.mode==='spinThrow'&&p.trajectory!=='low')b.vy+=.16;
 }
 const box={x:Math.min(b.x,b.previousX)-10,y:Math.min(b.y,b.previousY)-10,w:Math.abs(b.x-b.previousX)+20,h:Math.abs(b.y-b.previousY)+20};
 if(b.x<25||b.x>1255||b.y<60||!hasMainFloor(m.arena,b.x)||johnnySolid(m,box)){returning(b);return true;}
 if(p.mode==='scanStrike'&&!p.banked){
  const other=f.johnny!.powers.balls.find(x=>x!==b&&x.cast===p.targetCast&&x.slot===p.targetSlot&&x.arsenal?.mode==='scanFloat'&&['flight','orbit'].includes(x.phase));
  if(other&&overlaps(box,{x:other.x-10,y:other.y-10,w:20,h:20})){
   p.banked=true;p.mode='spinThrow';p.stageHit=false;p.life=Math.min(p.life,38);b.vx=20*p.facing;b.vy=p.bend??-4;
   returning(other);f.johnny!.field.banks++;f.johnny!.arsenal.gyro.manipulations++;
   f.johnny!.impacts.push({x:b.x,y:b.y,kind:'ricochet',life:14});
  }
 }
 if(p.mode!=='skinTouch'&&(p.contacts??0)<1&&absorbJohnnyProjectile(m,f,box,45,true)){p.contacts++;f.johnny!.arsenal.gyro.interceptions++;}
 if(p.mode==='scanFloat'&&p.infused.length<1){
  const n=f.johnny!.shots.find(n=>!p.infused.includes(n.id)&&!n.pierced&&!['self','infinite','holeSeed','mortarSeed'].includes(n.kind??'')&&(n.spinInteractions??0)<4&&overlaps(box,{x:Math.min(n.x,n.previousX)-6,y:Math.min(n.y,n.previousY??n.y)-6,w:Math.abs(n.x-n.previousX)+12,h:Math.abs(n.y-(n.previousY??n.y))+12}));
  if(n){p.infused.push(n.id);n.spinInteractions=(n.spinInteractions??0)+1;n.redirected=true;n.curve={remaining:14,bend:-.055};if(n.arsenal?.type==='cannon')n.arsenal.budget=Math.min(12,n.arsenal.budget+2);f.johnny!.arsenal.gyro.infusions++;}
 }
 if(p.mode==='rolling')contact(f,m,b,p,box,34,'floor','low');
 else if(p.mode==='rollingLift')contact(f,m,b,p,box,52,'lift','mid',-6);
 else if(p.mode==='spinThrow'){
  if(contact(f,m,b,p,box,p.banked?64:54,'flight'))returning(b,!locked(f));
  else if(b.y>=mainFloorHeight(m.arena,b.x)-10)returning(b,!locked(f));
 }else if(p.mode==='scanFloat'){
  if(contact(f,m,b,p,box,44,'scan'))returning(b);
 }else if(p.mode==='scanStrike'&&contact(f,m,b,p,box,38,'scanApproach')){
  returning(b);
 }
 return true;
}
