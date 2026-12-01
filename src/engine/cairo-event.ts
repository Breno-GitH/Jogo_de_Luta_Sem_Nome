import type { ArenaEventState, EventTiming } from "./arena-events";
import type { Rect } from "./types";

export const cairoAwning = { x: 1075, y: 365, width: 245 };
export const cairoAwningDelay = 48;
export const cairoAwningFallTicks = 42;
export const cairoAwningLanded = cairoAwningDelay + cairoAwningFallTicks;
/** Registered against cairo-stardust-street: lamp base and the island's street footprint. */
export const cairoTaxiLamp = { x: 1130, y: 550 };
export const cairoStreetIsland = { x: 525, y: 474, w: 185, h: 46 };
const clamp = (p: number) => Math.max(0, Math.min(1, p));
const ease = (p: number) => ((p = clamp(p)), p * p * (3 - 2 * p));
export const cairoImpactAge = (h: ArenaEventState, t: EventTiming) =>
  h.age - t.preparation - t.warning - t.action;
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const curve = (a: number, b: number, c: number, d: number, p: number) =>
  a * (1 - p) ** 3 +
  3 * b * (1 - p) ** 2 * p +
  3 * c * (1 - p) * p * p +
  d * p ** 3;
export const cairoTaxiStop = (h: ArenaEventState) => ({
  x: h.x - 130,
  y: cairoTaxiLamp.y,
  width: 260,
});
/** Ground route around the left of the island, then a tangent turn towards the lamp. */
export function cairoTaxi(h: ArenaEventState, t: EventTiming) {
  const approach = ease(h.age / (t.preparation + t.warning));
  const action = clamp((h.age - t.preparation - t.warning) / t.action);
  const stop = cairoTaxiStop(h);
  let x = mix(h.source.x, 455, approach),
    y = mix(h.source.y, 515, approach),
    width = mix(26, 96, approach);
  if (h.age >= t.preparation + t.warning) {
    if (action < 0.58) {
      const p = action / 0.58;
      x = curve(455, 430, 480, 650, p);
      y = curve(515, 550, 573, 568, p);
      width = mix(96, 180, ease(p));
    } else {
      const p = (action - 0.58) / 0.42;
      x = curve(650, 800, stop.x - 90, stop.x, p);
      y = curve(568, 568, stop.y, stop.y, p);
      width = mix(180, stop.width, ease(p));
    }
  }
  const age = cairoImpactAge(h, t);
  if (age >= 0) {
    x = stop.x;
    y = stop.y;
    width = stop.width;
  }
  return {
    x,
    y,
    width,
    frontX: x + width / 2,
    yaw: mix(0.58, 1, ease(action / 0.7)),
    frame: age >= 0 ? 3 : 0,
    progress: action,
  };
}
/** Tyre contact belongs to the road plane, not the tall projected body silhouette. */
export function cairoTaxiFootprint(h: ArenaEventState, t: EventTiming): Rect {
  const car = cairoTaxi(h, t);
  return { x: car.x - car.width / 2, y: car.y - 16, w: car.width, h: 18 };
}
export function cairoFallingAwning(h: ArenaEventState, t: EventTiming) {
  const age = cairoImpactAge(h, t) - cairoAwningDelay,
    p = clamp(age / cairoAwningFallTicks);
  return {
    x: cairoAwning.x + (h.x - cairoAwning.x) * p,
    y: cairoAwning.y + (580 - cairoAwning.y) * p * p,
    progress: p,
    visible: age >= 0 && age < cairoAwningFallTicks,
  };
}
export function cairoAwningContact(
  h: ArenaEventState,
  t: EventTiming,
): Rect | undefined {
  const fall = cairoFallingAwning(h, t),
    age = cairoImpactAge(h, t);
  if (age < cairoAwningDelay || age >= cairoAwningLanded + 8) return;
  return { x: fall.x - 100, y: fall.y - 52, w: 200, h: 62 };
}
