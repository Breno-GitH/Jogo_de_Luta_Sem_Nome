import type {Fighter,Match} from './combat';
import type {InputFrame} from './types';
import {overlaps} from './types';
import {johnnyStageMoving,johnnyMounted} from './johnny-horse';
import {safeJohnnyExit} from './johnny-powers';
import {johnnyCommand} from './johnny-specials';
import {cancelJohnnyAssist} from './johnny-assist';

export interface JohnnyDefense {
 permit:number; cooldown:number; lastContact:number; lastBlock:number;
 push:null|{age:number;direction:number;contacted:boolean}; pushes:number;cancels:number;
}
export const newJohnnyDefense=():JohnnyDefense=>({permit:0,cooldown:0,lastContact:0,lastBlock:0,push:null,pushes:0,cancels:0});
function data(f:Fighter){return f.johnny!.tactics.defense??=newJohnnyDefense();}
export function clearJohnnyDefense(f:Fighter){const d=f.johnny?.tactics.defense;if(d){d.permit=0;d.push=null;d.lastContact=0;d.lastBlock=0;}}
/** Read the authoritative collision ledger before Match clears it. Animation cannot mint permission. */
export function auditJohnnyDefense(m:Match,f:Fighter){
 if(!f.johnny)return;const d=data(f);
 if(m.phase!=='fight'||f.health<=0||m.capture||m.cinematicActive||johnnyStageMoving(m)){clearJohnnyDefense(f);return;}
 for(const h of m.hits){
  if(h.victim!==f.id||h.serial<=d.lastContact)continue;d.lastContact=h.serial;
  if(!h.blocked){d.permit=0;d.push=null;continue;}
  d.lastBlock=h.serial;if(!d.cooldown&&f.state==='blockstun')d.permit=10;
 }
}
const ready=(f:Fighter)=>f.match?.phase==='fight'&&f.health>0&&f.state==='blockstun'&&!f.airborne&&!johnnyMounted(f)&&!f.johnny!.horse.fall&&!f.match.capture&&!f.match.cinematicActive&&!johnnyStageMoving(f.match);
/** A paid answer to a real block; no hitstun breaker, passive armor or free projectile destruction. */
export function inputJohnnyDefense(f:Fighter,i:InputFrame){
 const d=data(f),m=f.match!;if(!ready(f)||!d.permit||d.cooldown||i.direction!==-f.facing||i.tauntHeld||m.hitstop)return false;
 const pressed=i.pressed.filter(b=>['light','medium','heavy'].includes(b));if(!pressed.length||pressed.some(b=>johnnyCommand(f.buffer,b)))return false;
 const recent=(b:'light'|'medium'|'heavy')=>pressed.includes(b)||f.buffer.actions.some(a=>a.button===b&&m.combatFrame-a.frame<=2);
 const cancel=recent('medium')&&recent('heavy'),push=recent('light')&&recent('medium');if(!cancel&&!push)return false;
 if(f.meter<(cancel?25:15))return false;
 if(cancel){
  // Only this paid, ledger-backed path temporarily opens the existing ACT3 command gate.
  const previous=f.state;f.state='idle';
  if(!f.attack('johnnyWormhole')){f.state=previous;return false;}
  const shell=f.johnny!.arsenal.spatial.shell!;shell.guardCancel=true;shell.returnAt=16;f.stun=0;f.vx=0;d.cancels++;cancelJohnnyAssist(f);
 }else{d.push={age:0,direction:f.facing,contacted:false};d.pushes++;}
 f.meter-=cancel?25:15;d.permit=0;d.cooldown=cancel?240:180;
 for(const b of ['light','medium','heavy'] as const)f.buffer.consume(b);
 return true;
}
export function stepJohnnyDefense(f:Fighter,m:Match){
 const d=data(f);if(d.cooldown)d.cooldown--;if(d.permit)d.permit--;
 const p=d.push;if(!p)return;
 if(f.state!=='blockstun'||f.health<=0||m.phase!=='fight'||m.capture||m.cinematicActive||johnnyStageMoving(m)){d.push=null;return;}
 p.age++;
 // Real collision-constrained movement. The remaining blockstun and the opponent's attack stay intact.
 const x=safeJohnnyExit(f,f.x-p.direction*3.5);f.vx=x-f.x;
 const low=f.input.down,box={x:f.x+(p.direction>0?15:-85),y:f.y-(low?44:67),w:70,h:low?37:58},b=f.opponent!;
 if(!p.contacted&&p.age>=2&&b.hurtboxes().some(h=>overlaps(box,h))){
  p.contacted=true;const tx=safeJohnnyExit(b,b.x+p.direction*6);b.vx=tx-b.x;
  f.johnny!.impacts.push({x:f.x+p.direction*55,y:f.y-50,kind:'guard',life:9});
 }
 if(p.age>=7)d.push=null;
}
/** Six existing, approved palm poses, with a distinct defensive simulation clock. */
export function johnnyGuardPushCel(f:Fighter){
 const p=f.johnny?.tactics.defense?.push;if(!p||f.state!=='blockstun')return;
 return Math.min(5,Math.max(0,p.age-1))+(f.input.down?6:0);
}
