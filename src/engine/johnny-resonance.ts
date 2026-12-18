import type { Fighter,Match } from './combat';
import type { InputFrame } from './types';
import { assistHand,requestJohnnyAssist } from './johnny-assist';
import { johnnyInterrupted } from './johnny-tactics';
import { johnnySolid } from './johnny-powers';
import { mainFloorHeight } from './arena-terrain';
import { johnnyCommand } from './johnny-specials';
/** One brief Ball Breaker tied to a reserved physical ball and measured mounted travel. */
export function inputJohnnyResonance(f:Fighter,input:InputFrame){
 const s=f.johnny!,p=s.powers,h=s.horse;
 if(!input.up||!input.pressed.includes('heavy')||johnnyInterrupted(f)||f.move?.super||
   f.match?.capture||f.match?.cinematicActive||p.resonance||p.resonanceCooldown||
   (h.spin??0)<120||f.meter<25||johnnyCommand(f.buffer,'heavy'))return false;
 const ball=p.balls.find(b=>b.phase==='available');if(!ball)return false;
 if(s.assist.phase==='absent'&&!requestJohnnyAssist(f,'transfer'))return false;
 if(s.assist.phase==='exit')return false;
 const hand=assistHand(f);ball.phase='resonance';ball.x=hand.x;ball.y=hand.y;ball.hit=false;
 p.resonance={age:0,x:hand.x,y:hand.y,direction:f.facing,vy:input.direction===-f.facing?0:3.2,ball:ball.slot,sourceCast:s.cast,hit:false};
 p.resonanceCooldown=360;h.spin=0;f.meter-=25;f.buffer.consume('heavy');return true;
}
export function stepJohnnyResonance(f:Fighter,m:Match){
 const p=f.johnny!.powers;if(p.resonanceCooldown)p.resonanceCooldown--;
 const r=p.resonance;if(!r)return;const ball=p.balls[r.ball];
 const release=()=>{ball.phase='return';ball.age=0;ball.returnArmed=false;p.resonance=null;};
 if(johnnyInterrupted(f)||m.phase!=='fight'||m.capture||m.cinematicActive){release();return;}
 r.age++;if(r.age<10){const hand=assistHand(f);r.x=hand.x;r.y=hand.y;}
 else {const old=r.x,oldY=r.y;r.x=Math.round((r.x+12.8*r.direction)*256)/256;
   r.y=Math.min(mainFloorHeight(m.arena,r.x)-65,Math.round((r.y+(r.vy??0))*256)/256);
   const box={x:Math.min(old,r.x)-24,y:Math.min(oldY,r.y)-65,w:Math.abs(r.x-old)+48,h:Math.abs(r.y-oldY)+105};
   if(johnnySolid(m,box)){release();return;}
   if(!r.hit&&r.age>=14)r.hit=!!m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:72,meterGain:0,
     stun:24,blockstun:13,push:15,launch:-4,rank:3,level:'mid',box,cancels:[],hitstop:6},
     `johnnyResonance:${r.sourceCast}`,box,r.direction);
 }
 ball.x=r.x;ball.y=r.y;
 if(r.age>=38||r.x<25||r.x>1255)release();
}
