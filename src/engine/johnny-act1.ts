import type {Fighter} from './combat';
import type {Rect} from './types';

/** Finger-level physical contact. A held command neither emits nor reserves a nail. */
export function johnnySpinningClawBox(f:Fighter):Rect|undefined{
 const p=f.johnny?.arsenal.plan;
 if(!p?.claw||p.cast!==f.johnny!.cast||f.state!=='attack'||f.moveId!=='johnnyNailBullet'||p.age<8||p.age>=13||f.health<=0||f.match?.temporal.isFrozen(f.id))return;
 return {x:f.facing>0?f.x+16:f.x-80,y:f.y-70,w:64,h:42};
}
