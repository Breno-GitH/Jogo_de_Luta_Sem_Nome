import { preparedJohnnyBody } from "./johnny-network";
import type { Fighter } from "./combat";
import type { JohnnyShot } from "./johnny-team";

/** Entry checks one usable nail, not a reservation for every possible follow-up. */
export function johnnyEntryNails(f: Fighter, id: string, reuse = false) {
  if (id === "johnnyTrackingHole" && (reuse || f.johnny?.powers.holes.length))
    return 0;
  if (id === "johnnyCrossfire") return 0;
  if (id === "johnnyWormhole" && f.johnny?.horse.phase !== "mounted")
    return preparedJohnnyBody(f) ? 0 : 1;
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
  if (!s || s.nails < 1) return false;
  s.nails--;
  s.ammo.spent++;
  s.shots.push({ ...shot, id: ++s.ammo.serial, charged: true });
  return true;
}
