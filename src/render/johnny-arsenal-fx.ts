import type {Fighter} from '../engine/combat';
import {mortarBox} from '../engine/johnny-arsenal';
type Sheets=Map<string,HTMLImageElement|HTMLCanvasElement>;
function cel(c:CanvasRenderingContext2D,s:Sheets,row:number,frame:number,x:number,y:number,direction=1,angle=0,scale=1){
 const image=s.get('johnny/arsenal-fx-v9.png');if(!image)return;
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(direction*scale,scale);c.imageSmoothingEnabled=false;
 c.drawImage(image,Math.max(0,Math.min(5,frame))*256,row*256,256,256,-128,row===0||row===3?-224:-128,256,256);c.restore();
}
/** Every phase and origin comes from the serialized arsenal. No render-side timing decisions. */
export function drawJohnnyArsenal(c:CanvasRenderingContext2D,f:Fighter,s:Sheets){
 const q=f.johnny?.arsenal;if(!q)return;
 for(const h of q.spatial.mines){
  if(h.phase==='flight'){cel(c,s,1,h.age%3,h.x,h.y,h.direction,0,.2);continue;}
  c.save();c.globalAlpha=h.phase==='spent'?Math.max(0,1-h.age/20):Math.min(1,h.age/5+.3,h.life/18);
  const vertical=h.type==='vertical'&&h.phase==='active';
  cel(c,s,3,vertical?3+Math.min(1,Math.floor(h.age/4)):h.phase==='warning'?2:h.phase==='ready'?1:0,h.x,h.y,h.direction,0,vertical?1.12:.5);
  c.font='8px monospace';c.textAlign='center';c.fillStyle='#ddc6e9';
  if(h.phase==='ready')c.fillText(h.type==='relay'?'RELAY':h.type==='vertical'?'VERTICAL':h.type==='ambush'?'AMBUSH':'PURSUIT',h.x,h.y+12);
  c.restore();
 }
 const shell=q.spatial.shell;
 if(shell&&shell.age>=5&&shell.age<30)cel(c,s,2,Math.min(5,Math.floor((shell.age-5)/4)),f.x,f.y-48,f.facing);
 const omni=q.spatial.omni;
 if(omni?.formed)cel(c,s,2,Math.floor(omni.age/5)%6,omni.entryX,omni.entryY,1,0,.55);
 for(const a of q.mortars){
  if(a.phase==='flight')cel(c,s,1,a.age%6,a.x,a.y,1,Math.atan2(a.targetY-a.y,a.targetX-a.x),.2);
  else if(a.phase==='active'){
   const b=mortarBox(a);cel(c,s,0,a.age<2?3:4,a.sky?b.x+b.w/2:a.x,a.sky?b.y:a.y,1,a.sky?Math.PI:0,a.sky ? .52 : 1);
  }else if(a.phase==='dissipate'){
   c.save();c.globalAlpha=Math.max(0,1-a.age/10);cel(c,s,0,5,a.x,a.y,1,a.sky?Math.PI:0);c.restore();
  }else{
   const frame=a.phase==='formation'?Math.min(2,Math.floor(a.age/3)):a.phase==='warning'?2:1;
   cel(c,s,0,frame,a.x,a.y,1,a.sky?Math.PI:0);
   if(a.phase==='waiting'){
    c.save();c.font='8px monospace';c.textAlign='center';c.fillStyle='#e2d3b4';c.fillText(a.infused?'SPIN +':'MORTAR',a.x,a.y+14);c.restore();
   }
  }
 }
 for(const p of f.johnny!.shots)if(p.arsenal?.type==='cannon'){
  const scale=p.arsenal.radius/23,frame=(f.match!.combatFrame+p.id)%6;
  // Opaque tip offsets measured from the six packed cels; no second crop/resize.
  const tip=[39,55,65,74,78,73][frame]*scale,vx=p.arsenal.holdVx||p.vx||p.direction,vy=p.arsenal.holdVx?(p.arsenal.holdVy??0):p.vy,length=Math.hypot(vx,vy);
  cel(c,s,1,frame,p.x+vx/length*(p.arsenal.radius-tip),p.y+vy/length*(p.arsenal.radius-tip),p.direction,Math.atan2(vy*p.direction,Math.abs(vx)),scale);
 }
}
