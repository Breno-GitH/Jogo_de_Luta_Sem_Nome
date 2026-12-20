import { preparedJohnnyBody } from "./johnny-network";
import type { Fighter } from "./combat";
import type { JohnnyShot } from "./johnny-team";

/** Entry checks one usable nail, not a reservation for every possible follow-up. */
export function johnnyEntryNails(f: Fighter, id: string, _reuse = false) {
  if (id === "johnnyInfiniteRotation") return 0;
  if (id === "johnnyNailBullet" && f.input.nailHeld && f.johnny?.horse.phase!=="mounted") return 0;
  if (id === "johnnyTrackingHole" && (f.johnny?.powers.holes.some(h=>!h.contacts?.length) || f.johnny?.arsenal.spatial?.mines.some(h=>!h.contacted&&h.phase!=='spent')))
    return 0;
  if (id === "johnnyCrossfire") return 0;
  if (id === "johnnyWormhole")
    return preparedJohnnyBody(f)?0:1;
  if (
    [
      "johnnyNailBullet",
      "johnnyNailBarrage",
      "johnnyGoldenDrill",
      "johnnyTrackingHole",
      "johnnyCrossfire",
      "johnnyInfiniteRotation",
    ].includes(id)
  )
    return 1;
  if (f.johnny?.horse.phase === "mounted") return id === "crouch_light" ? 1 : 0;
  return id === "air_medium" ? 1 : 0;
}
/** The ONLY debit point. Failed/interrupted preparations and redirected IDs never debit. */
export function emitJohnnyNail(f: Fighter, shot: Omit<JohnnyShot, "id">) {
  const s = f.johnny;
  if (!s) return false;
  if(s.nails<1){
    // The meter-paid Fifth Lesson emits one exclusive emergency starter.
    if(shot.kind!=="infinite"||shot.move!=="johnnyInfiniteRotation"||f.state!=="attack"||
       f.moveId!==shot.move||shot.cast!==s.cast||s.field.lesson?.cast!==s.cast||
       !s.field.lesson.launched||s.ammo.emergencyCast===s.cast)return false;
    s.ammo.emergency=(s.ammo.emergency??0)+1;s.ammo.emergencyCast=s.cast;
  }else{s.nails--;s.ammo.spent++;}
  s.shots.push({ ...shot, id: ++s.ammo.serial, charged: true });
  return true;
}
