import type {Fighter,Match} from "./combat";
import {neutral,type InputFrame} from "./types";
import {mainFloorHeight} from "./arena-terrain";
import {hasMainFloor} from "./arena-layouts";
import {johnnySolid} from "./johnny-powers";
import {johnnyMounted,johnnyStageMoving} from "./johnny-horse";
import {clearJohnnyNetwork} from "./johnny-network";
import {lessonPhase,stageJohnnyLesson,suspendJohnnyForLesson,type LessonPhase,type LessonStory,type JohnnySuspension} from "./johnny-final-lesson";
import {johnnySuperId,johnnySuperDuration,johnnySuperFinalImpact,johnnySuperBeats,type SpinBeat,act4ActionAt,johnnySuperHitBudget,johnnySuperAirBudget} from "./johnny-scene-data";

export interface JohnnyScene {
  owner:number;victim:number;phase:LessonPhase;age:number;clock:number;hold:number;
  anchor:number;floor:number;facing:number;arena:string;from:number[];impacts:number[];
  damage:number;initialCombo:number;mounted:boolean;reason:string;
  story:LessonStory;suspended:JohnnySuspension;acts:LessonPhase[];
}
export const johnnyScene=(m:Match)=>m.fighters?.find(f=>f.johnny?.cinema)?.johnny?.cinema;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const unit=(t:number,a:number,b:number)=>clamp((t-a)/(b-a),0,1);
const key=(m:Match)=>JSON.stringify([m.arena.id,m.arena.level,m.arena.dojo?.room,m.arena.cairo?.area,m.arena.budokai?.area,m.arena.ben?.area,m.arena.anteiku?.area]);
function stage(m:Match,a:Fighter){
  const center=(a.x+a.opponent!.x)/2;
  for(const x of [clamp(center,450,830),640,540,740]){
    const floor=mainFloorHeight(m.arena,x);
    if([-180,-90,0,90,180].every(d=>hasMainFloor(m.arena,x+d)&&Math.abs(mainFloorHeight(m.arena,x+d)-floor)<12&&!johnnySolid(m,{x:x+d-25,y:floor-160,w:50,h:155})))return {x,floor};
  }
}
export function canJohnnySuper(a:Fighter){
  const m=a.match,s=a.johnny,b=a.opponent;
  return !!(m&&s&&b&&a.meter>=100&&["absent","mounted"].includes(s.horse.phase)&&!a.airborne&&!s.horse.fall&&!m.capture&&!m.cinematicActive&&!johnnyStageMoving(m)&&stage(m,a)&&b.combo+johnnySuperHitBudget<=11&&b.comboAirHits+johnnySuperAirBudget<=6&&(["idle","walk","crouch","dash","landing"].includes(a.state)||(a.hitConfirmed&&a.canSuperCancel())));
}
/** Only the unblocked, physically colliding starter may create this scene. */
export function beginJohnnyScene(m:Match,a:Fighter,starterConfirmed=false){
  const s=a.johnny!,b=a.opponent!,p=stage(m,a);
  if(!starterConfirmed||!p||a.state!=="attack"||a.moveId!==johnnySuperId||m.phase!=="fight"||m.capture||m.cinematicActive||a.health<=0||b.health<=0||b.combo+johnnySuperHitBudget>11||b.comboAirHits+johnnySuperAirBudget>6||johnnyStageMoving(m))return false;
  const scene:JohnnyScene={owner:a.id,victim:b.id,phase:"battle",age:0,clock:0,hold:0,anchor:p.x,floor:p.floor,facing:a.facing,arena:key(m),from:[a.x,a.y,b.x,b.y,s.gyro.x,s.gyro.y],impacts:[],damage:0,initialCombo:b.combo,mounted:s.field.lesson?.mounted??johnnyMounted(a),reason:"",story:{actors:[],johnnyCel:0,ball:null,memory:true,returning:false},suspended:suspendJohnnyForLesson(s),acts:["battle"]};
  scene.story=stageJohnnyLesson(scene);s.cinema=scene;
  s.shots=[];s.tactics.echoes=[];s.field.remote=null;s.field.exits=[];s.field.plan=null;
  clearJohnnyNetwork(a);s.tactics.glide.active=false;s.tactics.mark=null;s.tactics.transfer=null;
  s.powers.holes=[];s.powers.portal=null;s.powers.crossfire=null;s.powers.tusk=null;
  s.combo.window=0;s.reload.phase="off";s.prelude=null;
  a.setState("cinematic");b.setState("grabbed");a.vx=a.vy=b.vx=b.vy=0;
  a.buffer.clear();b.buffer.clear();a.input=neutral();b.input=neutral();m.hitstop=0;return true;
}
/** Idempotent release is driven by simulation and a timeout, never a render/audio event. */
export function cleanupJohnnyScene(m:Match,s:JohnnyScene,reason="finished"){
  const a=m.fighters[s.owner],b=m.fighters[s.victim];
  if(a?.johnny?.cinema!==s)return;
  const team=a.johnny;team.cinema=null;
  team.lastSuper={reason,damage:s.damage,hits:s.impacts.length,clock:s.clock,acts:[...s.acts]};
  const sameArena=key(m)===s.arena&&!johnnyStageMoving(m);
  if(s.suspended){
    Object.assign(team,structuredClone(s.suspended));
    if(reason!=="finished"||!sameArena||a.health<=0){
      clearJohnnyNetwork(a);team.field.exits=[];team.field.remote=null;team.field.plan=null;
      team.shots=[];team.powers.holes=[];team.powers.portal=null;team.powers.crossfire=null;
      team.tactics.echoes=[];team.tactics.muscle=null;team.assist.phase="exit";team.assist.tick=0;
      for(const ball of team.powers.balls)if(ball.phase!=="available"&&ball.phase!=="recovery"){
        ball.phase="return";ball.age=0;ball.hit=true;ball.returnArmed=false;
      }
    }
  }
  team.prelude=null;team.field.lesson=null;
  for(const f of [a,b]){
    f.buffer.clear();f.input=neutral();f.actionClip="";f.vx=f.vy=0;
    if(f===a&&sameArena)f.x=s.from[0];
    f.x=clamp(f.x,45,1235);f.y=mainFloorHeight(m.arena,f.x);f.knockedDown=false;
    if(f.health<=0)f.setState("ko");
    else if(f===a)f.setState("throwRecover");
    else {f.setState("hitstun");f.stun=20;f.knockedDown=true;f.vx=s.facing*4;}
  }
  if(team.horse.phase==="mounted"){team.horse.x=a.x;team.horse.y=a.y;}
  m.hitstop=0;
}
export function auditJohnnyScenes(m:Match){
  const s=johnnyScene(m);if(!s)return;
  const a=m.fighters[s.owner],b=m.fighters[s.victim];
  if(m.phase!=="fight"||s.clock>1320||key(m)!==s.arena||johnnyStageMoving(m)||a.health<=0||b.health<=0||m.capture||a.state!=="cinematic"||b.state!=="grabbed")
    cleanupJohnnyScene(m,s,b.health<=0&&s.impacts.includes(johnnySuperFinalImpact)?"finished":"interrupted");
}
export function johnnyApprovedBeat(s:JohnnyScene):SpinBeat|undefined {
  return s.phase==="release"?undefined:johnnySuperBeats.find(x=>x.at===s.age);
}
export function stepJohnnyScene(m:Match,_inputs:[InputFrame,InputFrame],impact:(s:JohnnyScene,b:SpinBeat,final:boolean)=>void){
  const s=johnnyScene(m);if(!s)return;const a=m.fighters[s.owner],b=m.fighters[s.victim];
  s.clock++;if(s.hold>0){s.hold--;return;}
  s.age++;
  if(s.phase==="release"){
    b.y+=(s.floor-b.y)*.3;
    if(s.age>=12)cleanupJohnnyScene(m,s,s.reason);return;
  }
  const t=s.age;s.phase=lessonPhase(t);if(s.acts.at(-1)!==s.phase)s.acts.push(s.phase);
  s.story=stageJohnnyLesson(s);
  a.x=s.anchor+(-200+70*unit(t,250,320))*s.facing;a.y=s.floor;
  if(t>=480&&t<600){
    a.x=s.anchor+(-130-25*unit(t,545,567)+40*unit(t,567,595))*s.facing;
    a.y=s.floor-Math.sin(unit(t,550,595)*Math.PI)*38;
  }else if(t>=600){a.x=s.anchor-88*s.facing;a.y=s.floor;}
  b.x=s.anchor+(105+120*unit(t,885,930))*s.facing;b.y=s.floor;
  if(t>=720&&t<990)b.y-=65+Math.sin(t*.15)*9+Math.sin(unit(t,885,930)*Math.PI)*45;
  if(t>=990&&t<1005)b.y-=75*(1-unit(t,990,1005)**2);
  if(t>=1080&&t<1120)b.y-=80*unit(t,1080,1106);
  if(t>=1120){const u=unit(t,1120,1140);b.x=s.anchor+(225+65*u)*s.facing;b.y=s.floor-80*(1-u*u);}
  a.facing=s.facing;b.facing=-s.facing;a.vx=a.vy=b.vx=b.vy=0;
  const beat=johnnyApprovedBeat(s);
  if(beat){impact(s,beat,beat.at===johnnySuperFinalImpact);s.hold=beat.hold??0;}
  const action=act4ActionAt(t);
  if(action&&action.weight>0&&action.contact===t){const life=action.weight>1?9:4;m.events.push({kind:"hit",x:b.x,y:b.y-action.height,life,total:life,blocked:false});}
  if(t>=johnnySuperDuration){s.phase="release";s.reason="finished";s.age=0;s.story={actors:[],johnnyCel:null,ball:null,memory:false,returning:false};}
}
export function johnnyScenePose(f:Fighter){
  const s=f.match&&johnnyScene(f.match);if(!s)return;
  if(f.id!==s.owner)return {clip:s.age>=1005&&s.age<1080||s.age>=1138?"defeat":f.data.reactionClips?.damageAir??"hitAir",tick:s.age%12};
  if(s.phase==="release")return {clip:s.mounted?"horseStop":"idle",tick:s.age};
  if(s.story.johnnyCel!==null)return {clip:"lessonJohnny"+s.story.johnnyCel,tick:0};
  return {clip:s.mounted&&s.age>=660?"horseIdle":"johnnyRelayCharge",tick:s.age};
}
