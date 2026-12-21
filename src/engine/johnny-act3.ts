import type {Fighter} from './combat';
import type {Rect} from './types';

/** Owner-local ticks and authored cels. Rendering never decides concealment or damage. */
export interface JohnnyBodyCast {
 cast:number; age:number; prepared:boolean; selfShot:number|null; shot:boolean;
 orders:number; lastOrder:number; returnAt:number; v10:true;
 delay?:number; escape?:{x:number;y:number}; escaped?:boolean; cut?:boolean;
 mounted?:true;
 guardCancel?:true;
}
export function johnnyBodyCast(f:Fighter):JohnnyBodyCast|undefined {
 const q=f.johnny?.arsenal.spatial, p=q?.upper??q?.shell;
 if(!p?.v10||f.state!=='attack'||p.cast!==f.johnny?.cast||f.health<=0)return;
 if(f.moveId!=='johnnyTrackingHole'&&f.moveId!=='johnnyWormhole')return;
 return p as JohnnyBodyCast;
}
/** -1 is an entirely absent body; 0–5 select separately drawn absorption poses. */
export function johnnyAct3BodyCel(f:Fighter):number|undefined {
 const p=johnnyBodyCast(f);
 if(f.johnny?.horse.phase==='mounted'&&(p?.mounted||f.johnny.arsenal.spatial.omni?.mounted))return;
 if(f.johnny?.horse.fall&&(p?.mounted||f.johnny.arsenal.spatial.omni?.mounted))return;
 if(!p){
  const q=f.johnny?.arsenal.spatial;
  if(!q?.omni?.moving||!['idle','walk','crouch','landing','attack'].includes(f.state)||f.state==='attack'&&f.moveId!=='johnnyCrossfire')return;
  const r=q.remotes.find(r=>r.move==='johnnyCrossfire');
  if(!r)return q.omni.bodyReturn?Math.max(0,5-Math.floor((q.omni.bodyReturn-1)/2)):undefined;
  // The root head has already entered before a remote torso becomes visible.
  // Return poses begin only after that fragment is fully retracted.
  return Math.min(5,r.age);
 }
 const a=p.age;
 if(a>=p.returnAt)return Math.max(0,5-Math.floor((a-p.returnAt)/2));
 if(a<(p.guardCancel?2:4))return Math.floor(a/2);
 if(!(p.prepared||p.shot))return 0;
 if(f.moveId==='johnnyWormhole'&&a>=(p.guardCancel?8:12)&&a<p.returnAt-2)return -1;
 return Math.min(5,Math.floor(a/(p.guardCancel?1.5:2)));
}
export function johnnyAct3Mask(f:Fighter):Rect|undefined {
 const cel=johnnyAct3BodyCel(f);if(cel===undefined||cel<2&&cel!==-1)return;
 if(cel===-1)return {x:f.x-90,y:f.y-105,w:180,h:115};
 const hidden=[0,0,20,35,50,58][cel];
 return {x:f.x-70,y:f.y-82,w:140,h:hidden};
}
/** Anatomical volumes match the registered arm/torso atlas; no giant portal hurtbox. */
export function johnnyRemoteBox(r:{x:number;y:number;direction:number;part?:string}):Rect {
 return r.part==='torso'
  ?{x:r.x-(r.direction>0?35:75),y:r.y-68,w:110,h:70}
  :{x:r.x+(r.direction>0?0:-72),y:r.y-22,w:72,h:32};
}
