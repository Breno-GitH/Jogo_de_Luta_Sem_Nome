import type {Fighter} from './combat';
import type {InputFrame} from './types';

/** Rear fire changes the finger/shot direction, never the horse's facing or position. */
export function mountedShotAim(f:Fighter,input:InputFrame){
 if(input.up)return input.direction===-f.facing?-3:-2;
 if(input.down)return 1;
 return input.direction===-f.facing?2:0;
}

/** Native mounted gestures and physical muzzle use the same authoritative plan clock. */
export function johnnyMountedShotPose(f:Fighter){
 const s=f.johnny,p=s?.arsenal.plan;
 if(!s||s.horse.phase!=='mounted'||!p?.mounted||f.state!=='attack'||f.moveId!==p.move)return;
 const row=p.aim===2?1:p.aim<0?2:p.aim>0||p.move==='johnnyNailBarrage'?3:0;
 const initial=p.move==='johnnyGoldenDrill'?(p.charged?34:18):p.move==='johnnyNailBarrage'?12:6;
 const release=p.followAt||p.lastShotAt||initial;
 const age=p.age-release;
 const frame=p.age<release?p.age<2?0:p.age<release-2?1:2:age<2?2:age<5?3:age<9?4:5;
 // Calibrated on the registered 195px atlas: rear twist lowers the shoulder,
 // and the forward lean puts the downward fingertip below the reins.
 const tip=[[45,-155],[-64,-130],[45,-180],[55,-89]][row];
 const held=[[8,-142],[18,-148],tip,[tip[0]+(row===1?8:-8),tip[1]+3],[13,-143],[8,-139]][frame];
 return{clip:`horseAimPose${row*6+frame}`,tick:0,row,frame,
  direction:(row===1?-1:1)*f.facing,
  hand:{x:f.x+held[0]*f.facing,y:f.y+held[1]}};
}
