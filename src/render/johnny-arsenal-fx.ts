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
  const scale=p.arsenal.radius/23;
  cel(c,s,1,(f.match!.combatFrame+p.id)%6,p.x-p.direction*65*scale,p.y,p.direction,0,scale);
 }
}
