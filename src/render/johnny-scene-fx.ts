import type {Match} from "../engine/combat";
import {johnnyScene} from "../engine/johnny-scenes";
import {act4ActionAt} from "../engine/johnny-scene-data";
import {Animator} from "./animator";
import {gyroAnimations,act4SuperAnimations} from "./johnny-animations";
import {slowDancerAnimations} from "./johnny-horse-animations";
import {drawGoldenSpiral} from "./johnny-spin-fx";
type Sheets=Map<string,HTMLImageElement|HTMLCanvasElement>;
const gyro=new Animator(gyroAnimations),horse=new Animator(slowDancerAnimations),act4=new Animator(act4SuperAnimations);
export const ACT4_SCENE_SCALE=.70;
const unit=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function draw(c:CanvasRenderingContext2D,sheets:Sheets,a:Animator,clip:string,t:number,x:number,y:number,facing:number,alpha=1,scale=1){
  a.update(clip);a.seekTick(t);const s=a.sprite(),im=sheets.get(s.sheet);if(!im)return;
  c.save();c.globalAlpha*=alpha;c.translate(Math.round(x),Math.round(y));c.scale(facing*scale,scale);
  c.drawImage(im,s.x,s.y,s.width,s.height,-s.pivot.x,-s.pivot.y,s.width,s.height);c.restore();
}
function cel(c:CanvasRenderingContext2D,sheets:Sheets,name:string,index:number,x:number,y:number,dir=1,alpha=1,scale=1,w=256,h=256){
  const im=sheets.get("johnny/"+name+"-v8.png");if(!im)return;
  c.save();c.globalAlpha*=alpha;c.translate(Math.round(x),Math.round(y));c.scale(dir*scale,scale);c.imageSmoothingEnabled=false;
  c.drawImage(im,(index%6)*w,Math.floor(index/6)*h,w,h,-w/2,-h+32,w,h);c.restore();
}
export function johnnySceneCamera(m:Match){
  const s=johnnyScene(m);if(!s)return;const a=m.fighters[s.owner],b=m.fighters[s.victim],t=s.age,action=act4ActionAt(t);
  const scale=s.phase==="silence"?1.68:s.phase==="lesson"?1.42:s.phase==="horse"?1.24:s.story.memory?1.18:s.phase==="heavy"?1.16:s.phase==="thanks"?1.25:1.12;
  const half=640/scale,focus=s.phase==="silence"||s.phase==="lesson"||s.phase==="thanks"?a.x+70*s.facing:s.story.memory?s.anchor:(a.x+b.x)/2;
  const contact=action&&action.weight>0&&t>=action.contact&&t<action.contact+Math.min(3,action.weight+1);
  const halfHeight=360/scale,focusY=Math.max(halfHeight,Math.min(720-halfHeight,s.floor-240/scale));
  return {x:Math.max(half,Math.min(1280-half,focus)),y:focusY,scale,shakeX:contact?Math.sin(s.clock*2.1)*action.weight:0,shakeY:s.hold?Math.min(2,s.hold):0};
}
/** A separate memory landscape; the original arena remains intact below its final wipe. */
export function drawJohnnyLessonBackground(c:CanvasRenderingContext2D,m:Match,sheets:Sheets){
  const s=johnnyScene(m),im=sheets.get("johnny/final-lesson-landscape-v8.png");
  if(!s||!im||s.phase==="release"||s.age>=660)return;
  const t=s.age,alpha=unit(t,0,24)*(1-unit(t,600,660)),w=im.width,h=im.height,sky=Math.round(h*.58),top=s.floor-580;
  const drift=Math.sin(t*.003)*9;
  c.save();c.globalAlpha=alpha;c.imageSmoothingEnabled=false;
  c.drawImage(im,0,0,w,sky,-16+drift,top,1312,418);
  c.drawImage(im,0,sky,w,h-sky,-6+drift*.3,top+418,1292,302);
  c.restore();
}
export function drawJohnnySceneCompanions(c:CanvasRenderingContext2D,m:Match,sheets:Sheets){
  const s=johnnyScene(m);if(!s||s.phase==="release")return;
  const t=s.age,b=m.fighters[s.victim];
  for(const a of s.story.actors){
    if(a.id==="gyro"){
      if(a.clip)draw(c,sheets,gyro,a.clip,a.tick,a.x,a.y,a.facing,a.alpha);
      else cel(c,sheets,"final-lesson-acting",a.cel,a.x,a.y,a.facing,a.alpha);
    }else if(a.id==="horse"){
      if(a.clip==="lessonKick")cel(c,sheets,"slow-dancer-lesson",Math.min(5,Math.floor(a.tick/9)),a.x,a.y,a.facing,a.alpha,1,384);
      else draw(c,sheets,horse,a.clip??"gallop",a.tick,a.x,a.y,a.facing,a.alpha);
    }else cel(c,sheets,a.id==="valentine"?"valentine-story":a.id==="d4c"?"d4c-story":"ball-breaker-story",a.cel,a.x,a.y,a.facing,a.alpha);
  }
  if(s.story.ball){
    const p=s.story.ball,im=sheets.get("johnny/spin-fx-v5.png");
    if(im){c.save();c.translate(p.x,p.y);c.rotate(p.rotation);c.drawImage(im,Math.floor(t/6)%6*256,512,256,256,-128,-128,256,256);c.restore();}
  }
  if(s.story.nail){
    const p=s.story.nail,im=sheets.get("johnny/spin-fx-v5.png");
    if(im){c.save();c.translate(p.x,p.y);c.scale(p.direction,1);c.drawImage(im,Math.floor(t/3)%6*256,0,256,256,-128,-128,256,256);c.restore();}
  }
  if(t<600)return;
  if(t<660){
    const u=unit(t,600,654),x=b.x-78*s.facing;
    c.save();c.beginPath();c.rect(x-130*u,s.floor-190,260*u,195);c.clip();
    draw(c,sheets,act4,"rupture",t-600,x,s.floor,s.facing,unit(t,600,610),ACT4_SCENE_SCALE);c.restore();return;
  }
  if(t>=1138)return;
  const action=act4ActionAt(t);let clip="idle",tick=(t-660)%48,x=b.x-78*s.facing,y=t>=720?Math.min(s.floor,b.y+25):s.floor;
  if(t<690){clip="rupture";tick=57;}
  else if(action){
    clip=action.clip;const before=t<=action.contact;
    const frame=before?Math.min(3,Math.floor(3*(t-action.start)/(action.contact-action.start))):Math.min(5,3+Math.floor(3*(t-action.contact)/(action.end-action.contact)));
    const data=act4SuperAnimations.clips[clip];tick=(data.durations??[1,1,1,1,1,1]).slice(0,frame).reduce((n,x)=>n+x,0);
    const u=(t-action.start)/(action.end-action.start);x+=(Math.sin(u*Math.PI)*9-5)*s.facing;
    if(s.phase==="ora2")y-=action.clip.startsWith("pursuit")?Math.sin(u*Math.PI)*24:0;
  }else if(t>=1125){clip="heavy3";tick=5;}
  draw(c,sheets,act4,clip,tick,x,y,s.facing,Math.min(1,unit(t,660,666),1-unit(t,1132,1140)),ACT4_SCENE_SCALE);
}
export function drawJohnnySceneEffects(c:CanvasRenderingContext2D,m:Match,sheets:Sheets){
  const s=johnnyScene(m);if(!s||s.phase==="release")return;
  const t=s.age,a=m.fighters[s.owner],b=m.fighters[s.victim],action=act4ActionAt(t);
  c.save();
  if(t<300){
    // Slender, shifting Love Train seams sit in the memory space, never a hitbox.
    c.strokeStyle="#ffeeb5";c.lineWidth=2;c.globalAlpha=unit(t,8,35)*(1-unit(t,250,300))*.65;
    for(let i=0;i<5;i++){const x=s.anchor+(105+i*20+Math.sin(t*.025+i)*6)*s.facing;c.beginPath();c.moveTo(x,s.floor-255);for(let y=0;y<9;y++)c.lineTo(x+Math.sin(y*1.7+t*.018)*7,s.floor-255+y*30);c.stroke();}
  }
  if(t>=118&&t<192){
    const u=unit(t,118,174),x=s.anchor+(-35+180*u)*s.facing;
    drawGoldenSpiral(c,x,s.floor-65,t,16+u*12);
    if(t>=164){c.strokeStyle="#dfffe0";c.globalAlpha=1-unit(t,170,192);c.lineWidth=2;c.beginPath();c.arc(s.anchor+123*s.facing,s.floor-75,12+(t-164)*2,0,Math.PI*2);c.stroke();}
  }
  if(t>=378&&t<600){
    c.globalAlpha=unit(t,378,400);c.strokeStyle="#efd37c";c.lineWidth=1.5;
    const x=a.x+32*s.facing,y=a.y-45;
    for(let i=0;i<4;i++){const w=62/Math.pow(1.618,i);c.strokeRect(x-w/2,y-w/3,w,w/1.618);}
    drawGoldenSpiral(c,x,y,t,24);
    if(t>=548&&t<587){
      const hx=s.anchor-80*s.facing;
      c.globalAlpha=Math.sin(unit(t,548,587)*Math.PI);c.lineWidth=3;
      c.beginPath();c.moveTo(hx,s.floor-45);c.quadraticCurveTo((hx+x)/2,s.floor-85,x,y);c.stroke();
      drawGoldenSpiral(c,x,y,t,32);
    }
  }
  if(t>=600&&t<660){
    const im=sheets.get("johnny/spin-fx-v5.png"),u=unit(t,612,650),x=b.x-78*s.facing;
    if(im){c.save();c.translate(x,s.floor-75);c.beginPath();c.rect(-105,-125,105-u*70,250);c.rect(u*70,-125,105-u*70,250);c.clip();c.drawImage(im,Math.min(5,Math.floor((t-600)/10))*256,256,256,256,-128,-128,256,256);c.restore();}
  }
  if(action&&action.weight>0&&t>=action.contact&&t<action.contact+Math.min(4,action.weight+1)){
    const age=t-action.contact,r=12+action.weight*7+age*4;c.globalAlpha=1-age*.18;
    c.strokeStyle=action.weight>1?"#ffe8a2":"#f6e5c4";c.lineWidth=action.weight>1?3:1.5;c.beginPath();
    for(let j=0;j<6;j++){const angle=j*Math.PI/3+.3;c.moveTo(b.x+Math.cos(angle)*5,b.y-action.height+Math.sin(angle)*5);c.lineTo(b.x+Math.cos(angle)*r,b.y-action.height+Math.sin(angle)*r);}c.stroke();
    if(action.weight>1)drawGoldenSpiral(c,b.x,b.y-action.height,t,r*.7);
  }
  if(["ora","ora2"].includes(s.phase)&&action){
    c.globalAlpha=.5;c.strokeStyle="#f6dfb3";c.lineWidth=1;
    for(let i=0;i<(s.phase==="ora2"?8:4);i++){const y=b.y-30-i*12,x=b.x-90*s.facing;c.beginPath();c.moveTo(x-(24+i*4)*s.facing,y+3);c.lineTo(x+20*s.facing,y);c.stroke();}
  }
  if(t>=1005&&t<1020){
    const u=unit(t,1005,1020);c.globalAlpha=1-u;c.strokeStyle="#ceb793";c.lineWidth=2;
    for(let i=0;i<7;i++){const dir=i*Math.PI/3.5;c.beginPath();c.moveTo(b.x,s.floor);c.lineTo(b.x+Math.cos(dir)*(25+u*65),s.floor+Math.sin(dir)*7);c.stroke();}
  }
  if(t>=1080){
    c.globalAlpha=.75;const r=18+unit(t,1080,1092)*48;drawGoldenSpiral(c,b.x-15*s.facing,b.y-65,t,r);
    c.strokeStyle="#c4d6e9";c.lineWidth=1;
    for(let j=0;j<7;j++){const yy=b.y-15-j*15,dx=Math.sin(t*.35+j*.75)*12;c.beginPath();c.ellipse(b.x+dx,yy,19+j,5+j*.4,t*.03+j*.12,0,Math.PI*1.7);c.stroke();}
  }
  c.restore();
}
/** Labels only: Johnny always uses his world body, never a face close-up. */
export function drawJohnnySuperLabel(c:CanvasRenderingContext2D,m:Match){
  const s=johnnyScene(m);if(!s||s.phase==="release")return;
  const t=s.age;c.save();c.textAlign="center";c.font="bold 15px monospace";c.fillStyle="#f5deb0";
  c.fillText(s.phase==="thanks"?"ARIGATO, GYRO.":"ARIGATO GYRO — THE FINAL LESSON",640,174);
  c.font="11px monospace";c.fillStyle="#e6dcce";
  const caption=s.phase==="battle"?"THE LAST BATTLE":s.phase==="ballBreaker"?"BALL BREAKER":s.phase==="silence"?"…":s.phase==="lesson"?"A QUINTA LIÇÃO":s.phase==="horse"?"GOLDEN SPIN":s.story.returning?"DE VOLTA À ARENA · TUSK ACT4":s.phase==="thanks"?"OBRIGADO, GYRO.":s.phase==="rotation"?"INFINITE ROTATION":"";
  if(caption)c.fillText(caption,640,655);
  if(s.story.memory){c.textAlign="left";c.font="10px monospace";c.fillStyle="#f2decb";c.fillText("MEMÓRIA · STEEL BALL RUN",40,166);}
  c.restore();
}
