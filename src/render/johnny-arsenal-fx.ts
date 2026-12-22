import type {Fighter} from '../engine/combat';
import {drawJohnnyHole,drawJohnnyNail} from './johnny-canon-fx';
import {mortarBox} from '../engine/johnny-arsenal';
import {johnnySpinningClawBox} from '../engine/johnny-act1';
type Sheets=Map<string,HTMLImageElement|HTMLCanvasElement>;

/** All origins and clocks come from the serialized simulation, never render-side hit events. */
export function drawJohnnyArsenal(c:CanvasRenderingContext2D,f:Fighter,s:Sheets){
 const q=f.johnny?.arsenal;if(!q)return;
 const guard=f.johnny!.tactics.defense?.push,airCut=f.state==='attack'&&f.moveId==='air_medium'&&f.attackPhase==='active';
 if(guard||airCut){const t=guard?.age??f.stateFrame,x=f.x+f.facing*(guard?[23,35,48,61,44,25][Math.min(5,Math.max(0,t-1))]:61),y=f.y-(guard&&f.input.down?28:guard?50:40);
  c.save();c.strokeStyle='#badde6';c.globalAlpha=.8;c.lineWidth=1;c.beginPath();c.ellipse(x,y,6,9,t*.3,0,Math.PI*1.6);c.stroke();c.restore();
 }
 const claw=johnnySpinningClawBox(f);
 if(claw){const age=q.plan!.age,x=f.x+f.facing*(age<10?43:64),y=f.y-52;
  c.save();c.strokeStyle='#badde6';c.globalAlpha=.8;c.lineWidth=1;c.beginPath();c.ellipse(x,y,7,9,age*.25,0,Math.PI*1.5);c.stroke();c.restore();
 }
 for(const h of q.spatial.mines){
  if(h.phase==='flight'){
   drawJohnnyNail(c,s,{...h.seed,x:h.x,y:h.y,vx:h.targetX-h.x,vy:0},h.age);continue;
  }
  const life=h.phase==='spent'?Math.max(0,20-h.age):h.life;
  drawJohnnyHole(c,s,h.x,h.y-3,h.phase==='formation'?h.age:20,true,life,.9);
  if(h.phase==='warning'){c.save();c.strokeStyle='#b8d5df';c.globalAlpha=.6;c.lineWidth=1;c.beginPath();c.ellipse(h.x,h.y-3,22,7,0,0,Math.PI*2);c.stroke();c.restore();}
  // The legacy vertical mine still has a tall contact region: its opening must show it.
  if(h.type==='vertical'&&h.phase==='active')drawJohnnyHole(c,s,h.x,h.y-55,h.age+8,false,life,1.15);
 }
 const shell=q.spatial.shell;
 const body=q.spatial.upper??shell;
 if(body&&body.age>=3){const end=body.returnAt??27;
  const mounted=body.mounted&&f.johnny!.horse.phase==='mounted';
  drawJohnnyHole(c,s,f.x+(mounted?28*f.facing:0),f.y-(mounted?150:24),body.age-3,false,Math.max(0,end+11-body.age),mounted ? .35 : .7);
  if(body.escape&&!body.escaped)drawJohnnyHole(c,s,body.escape.x,body.escape.y-24,body.age,false,30,.7);
 }
 const omni=q.spatial.omni;
 if(omni?.moving&&!omni.mounted){const r=q.spatial.remotes.find(r=>!r.feint&&r.move==='johnnyCrossfire');
  if(r)drawJohnnyHole(c,s,f.x,f.y-24,r.age,false,Math.max(0,25-r.age),.7);
  else if(omni.bodyReturn)drawJohnnyHole(c,s,f.x,f.y-24,20,false,13-omni.bodyReturn,.7);
 }
 if(omni?.formed)drawJohnnyHole(c,s,omni.entryX,omni.entryY,omni.age,false,omni.life,omni.mounted ? .35 : .85);
 for(const a of q.mortars){
  if(a.phase==='flight'){
   drawJohnnyNail(c,s,{...a.seed,x:a.x,y:a.y,vx:a.flightVx??a.targetX-a.x,vy:a.flightVy??a.targetY-a.y},a.age);
  }else if(!(a.hit&&!a.surface&&!a.travel)){
   const box=mortarBox(a),life=a.phase==='dissipate'?Math.max(0,10-a.age):a.life;
   drawJohnnyHole(c,s,a.x,a.y,a.phase==='formation'?a.age:20,true,life,1.4);
   if(a.phase==='warning'||a.phase==='active'){
    c.save();c.strokeStyle=a.infused?'#dfc58d':'#a9c5d1';c.globalAlpha=.65;c.lineWidth=1;
    c.beginPath();c.ellipse(a.x,box.y+box.h/2,box.w/2,box.h/2,0,a.age*.2,a.age*.2+Math.PI*1.4);c.stroke();c.restore();
   }
  }
 }
 for(const p of f.johnny!.shots)if(p.arsenal?.type==='cannon')drawJohnnyNail(c,s,p,f.match?.combatFrame??0);
}
