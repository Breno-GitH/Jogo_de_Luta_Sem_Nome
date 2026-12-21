import type {Fighter} from './combat';

export const spinOrderKinds=new Set(['spin','rolling','scan','punch','skin']);
/** Registered gesture clock and hand origin share owner-local simulation ticks. */
export function johnnyGyroSpinPose(f:Fighter){
 const s=f.johnny,v=s?.arsenal.gyro.visit,o=v?.order;if(!s||!v?.v10||!o||!spinOrderKinds.has(o.kind)||s.assist.riding)return;
 const age=o.age,release=o.releaseAt??(o.kind==='rolling'?8:o.kind==='punch'?5:10);
 let frame=o.kind==='rolling'||o.kind==='spin'&&o.variant==='low'
  ?age<2?0:age<4?1:age<release?2:age<release+2?3:age<release+5?4:5
  :o.kind==='punch'?age<2?12:age<5?13:age<9?14:age<12?15:17
  :o.kind==='skin'?age<3?12:age<6?13:age<release?15:age<release+5?16:17
  :age<3?6:age<6?7:age<release?8:age<release+3?9:age<release+5?10:11;
 const hands=[[24,-82],[35,-45],[28,-14],[30,-14],[35,-45],[25,-82],[55,-112],[28,-105],[28,-75],[62,-88],[50,-65],[25,-82],[22,-78],[28,-80],[85,-94],[25,-82],[18,-84],[25,-82]];
 const[x,y]=hands[frame];
 return{clip:'gyroSpinPose'+frame,tick:0,hand:{x:s.gyro.x+x*s.assist.facing,y:s.gyro.y+y}};
}
