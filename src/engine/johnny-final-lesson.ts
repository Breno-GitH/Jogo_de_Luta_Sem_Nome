import type {JohnnyScene} from "./johnny-scenes";
import type {JohnnyTeam} from "./johnny-team";

export type LessonPhase="battle"|"ballBreaker"|"fall"|"silence"|"lesson"|"horse"|"rupture"|"reveal"|"upper"|"ora"|"heavy"|"ora2"|"thanks"|"rotation"|"release";
export type LessonActorId="valentine"|"d4c"|"ballBreaker"|"gyro"|"horse";
export interface LessonActor {id:LessonActorId;x:number;y:number;facing:number;cel:number;alpha:number;clip?:string;tick:number}
export interface LessonStory {actors:LessonActor[];johnnyCel:number|null;ball:{x:number;y:number;rotation:number}|null;nail?:{x:number;y:number;direction:number}|null;memory:boolean;returning:boolean}
export type JohnnySuspension=Pick<JohnnyTeam,"assist"|"gyro"|"powers"|"field"|"tactics"|"shots"|"horse">;
const unit=(t:number,a:number,b:number)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
const fixed=(n:number)=>Math.round(n*256)/256;
export function lessonPhase(t:number):LessonPhase {
  return t<90?"battle":t<192?"ballBreaker":t<300?"fall":t<378?"silence":t<480?"lesson":t<600?"horse":t<660?"rupture":t<690?"reveal":t<720?"upper":t<810?"ora":t<900?"heavy":t<1020?"ora2":t<1080?"thanks":"rotation";
}
/** Narrative actors are noncombat simulation data: they cannot create hitboxes or apply damage. */
export function stageJohnnyLesson(s:JohnnyScene):LessonStory {
  const t=s.age,d=s.facing,x=s.anchor,y=s.floor,actors:LessonActor[]=[];
  const actor=(id:LessonActorId,offset:number,cel:number,alpha=1,clip?:string,tick=t,dy=0)=>
    actors.push({id,x:fixed(x+offset*d),y:fixed(y+dy),facing:id==="valentine"||id==="d4c"?-d:d,cel,alpha:fixed(alpha),clip,tick});
  let johnnyCel:number|null=null;
  if(t<600){
    if(t<192){
      actor("valentine",145-22*unit(t,10,65),t>=164?6:t>=45?1:0,unit(t,5,28));
      actor("d4c",195,t<38?0:t<150?1:10,unit(t,20,48));
      actor("gyro",-75+40*unit(t,70,130),0,1,t<90?"forward":undefined,t,0);
      if(t>=90){
        actors[actors.length-1].cel=t<120?6:7;
        const u=unit(t,118,174);
        actor("ballBreaker",-35+180*u,Math.min(11,Math.floor((t-90)/9)),unit(t,90,110)*(1-unit(t,179,192)),undefined,t-90,-Math.sin(u*Math.PI)*35);
      }
      johnnyCel=0;
    }else if(t<378){
      const fall=unit(t,235,295),step=30*unit(t,192,220);
      actor("valentine",123-step,t<225?3:t<245?5:1,1-unit(t,294,320));
      actor("d4c",180-145*unit(t,192,230),t<210?4:t<235?5:6,1-unit(t,270,310));
      actor("gyro",-35-25*fall,fall<.22?8:fall<.5?9:fall<.85?10:11);
      johnnyCel=t<245?3:t<290?1:t<320?2:4;
    }else if(t<480){
      // The standing Gyro is explicitly a translucent memory, never a resurrection.
      actor("gyro",-95,0,unit(t,378,400)*(1-unit(t,456,480))*.65,"transfer",(t-378)%24);
      johnnyCel=t<425?4:5;
    }else{
      const u=unit(t,480,530);
      actor("horse",135-185*u,0,1,t<528?"gallop":t<579?"lessonKick":"trot",t<528?t-480:t-528);
      johnnyCel=t<548?5:t<580?3:5;
    }
  }else if(t>=1020&&t<1080){
    actor("gyro",-120,0,Math.sin(unit(t,1020,1080)*Math.PI)*.6,"transfer",t-1020);
    johnnyCel=4;
  }
  const ball=t>=112&&t<180?{x:fixed(x+(-10+135*unit(t,112,170))*d),y:fixed(y-80-Math.sin(unit(t,112,170)*Math.PI)*12),rotation:fixed((t-112)*.3)}:t>=236&&t<378?{
    x:fixed(x+(-20+90*(1-Math.exp(-(t-236)/35)))*d),
    y:fixed(y-5-Math.abs(Math.sin((t-236)*.15))*Math.max(0,14-(t-236)*.15)),
    rotation:fixed(5*(1-Math.exp(-(t-236)/40)))
  }:null;
  const nail=t>=582&&t<600?{x:fixed(x+(-100+280*unit(t,582,600))*d),y:y-51,direction:d}:null;
  return {actors,johnnyCel,ball,nail,memory:t<660,returning:t>=600&&t<690};
}
/** Freeze already-launched world entities at confirmation, without refunding ammunition or cooldowns. */
export function suspendJohnnyForLesson(s:JohnnyTeam):JohnnySuspension {
  const data:JohnnySuspension=structuredClone({assist:s.assist,gyro:s.gyro,powers:s.powers,field:s.field,tactics:s.tactics,shots:s.shots.filter(p=>p.kind!=="infinite"),horse:s.horse});
  data.field.lesson=null;data.field.plan=null;data.field.remote=null;data.field.network.self=null;
  return data;
}
