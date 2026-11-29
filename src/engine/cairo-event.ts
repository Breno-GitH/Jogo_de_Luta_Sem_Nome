import type { ArenaEventState, EventTiming } from "./arena-events";
import type { Rect } from "./types";

export const cairoAwning = { x: 1075, y: 365, width: 245 };
export const cairoAwningDelay = 48;
export const cairoAwningFallTicks = 42;
export const cairoAwningLanded = cairoAwningDelay + cairoAwningFallTicks;
const clamp = (p: number) => Math.max(0, Math.min(1, p));
const ease = (p: number) => (p = clamp(p), p * p * (3 - 2 * p));
export const cairoImpactAge = (h: ArenaEventState, t: EventTiming) => h.age - t.preparation - t.warning - t.action;
/** A fixed approach from the distant street into the cafe frontage. No player targeting. */
export function cairoTaxi(h: ArenaEventState, t: EventTiming) {
  const warning = clamp((h.age - t.preparation) / t.warning), action = ease((h.age - t.preparation - t.warning) / t.action);
  const x = 640 + warning * 70 + (h.x - 710) * action;
  const y = 388 + warning * 48 + 109 * action;
  const width = 58 + warning * 55 + action * 217;
  const age = cairoImpactAge(h, t);
  return { x, y, width, frame: age >= 12 ? 3 : age >= 0 ? 2 : action > .7 ? 1 : 0, progress: action };
}
export function cairoFallingAwning(h: ArenaEventState, t: EventTiming) {
  const age = cairoImpactAge(h, t) - cairoAwningDelay, p = clamp(age / cairoAwningFallTicks);
  return { x: cairoAwning.x + (h.x - cairoAwning.x) * p, y: cairoAwning.y + (580 - cairoAwning.y) * p * p,
    progress: p, visible: age >= 0 && age < cairoAwningFallTicks };
}
export function cairoAwningContact(h: ArenaEventState, t: EventTiming): Rect | undefined {
  const fall = cairoFallingAwning(h, t), age = cairoImpactAge(h, t);
  if (age < cairoAwningDelay || age >= cairoAwningLanded + 8) return;
  return { x: fall.x - 100, y: fall.y - 52, w: 200, h: 62 };
}
