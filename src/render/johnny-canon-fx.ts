import type {JohnnyShot} from '../engine/johnny-team';

type Sheets=Map<string,HTMLImageElement|HTMLCanvasElement>;
export const johnnyCanonSheets=['johnny/nails-canon-v10.png','johnny/holes-canon-v10.png'] as const;

function cel(c:CanvasRenderingContext2D,s:Sheets,name:string,row:number,frame:number,x:number,y:number,scale=1){
 const image=s.get(name);if(!image)return;
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.imageSmoothingEnabled=false;
 c.drawImage(image,Math.max(0,Math.min(5,frame))*256,row*256,256,256,-128,-128,256,256);c.restore();
}

/** The physical nail is independent from its short rotation trail. All clocks are simulation ticks. */
export function drawJohnnyNail(c:CanvasRenderingContext2D,s:Sheets,p:Pick<JohnnyShot,'x'|'y'|'vx'|'vy'|'direction'|'kind'> & {id?:number;arsenal?:JohnnyShot['arsenal']},tick:number){
 const vx=p.arsenal?.holdVx||p.vx||p.direction,vy=p.arsenal?.holdVx?(p.arsenal.holdVy??0):p.vy;
 const act2=['drill','holeSeed','mortarSeed','wormhole'].includes(p.kind??'nail'),power=p.arsenal?.type==='cannon';
 const frame=(Math.floor(tick/2)+(p.id??0))%6,r=power?(p.arsenal!.radius):act2?8:6;
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(Math.atan2(vy,vx));c.imageSmoothingEnabled=false;
 // Rotation has a thin edge and transparent centre, never a luminous projectile body.
 for(let i=2;i>=0;i--){
  const length=power?22:14;
  c.globalAlpha=.2+(2-i)*.13;c.fillStyle=power?'#d8bd75':'#92bbcd';
  c.fillRect(-length-i*4,-1+(i%2)*2,Math.max(3,length-4),1);
 }
 c.globalAlpha=.65;c.strokeStyle=power?'#e8d69d':'#bbdce4';c.lineWidth=1;
 c.beginPath();c.ellipse(-2,0,Math.max(2,r*.45),r,(tick%6-3)*.11,Math.PI*.15,Math.PI*1.65);c.stroke();
 c.globalAlpha=1;
 cel(c,s,johnnyCanonSheets[0],act2?1:0,frame,0,0);
 c.restore();
}

/** Use the already foreshortened ACT2 art on surfaces; ACT3 is a black spiral with open gaps.
 * Hold the full opening between entry and exit. Replaying the appearance loop would blink it closed. */
export function drawJohnnyHole(c:CanvasRenderingContext2D,s:Sheets,x:number,y:number,age:number,ground=false,life=120,scale=1){
 if(life<=0)return;
 const entry=age<4?0:age<8?1:2,exit=life<4?5:life<8?4:3;
 const frame=life<12?exit:entry===2?2+(Math.floor(age/8)%2):entry;
 c.save();c.globalAlpha*=Math.min(1,Math.max(.25,age/5),Math.max(0,life/8));
 cel(c,s,johnnyCanonSheets[1],ground?0:1,frame,x,y,scale);c.restore();
}
