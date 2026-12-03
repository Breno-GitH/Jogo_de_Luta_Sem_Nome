import type { ArenaEventState, EventTiming } from "./arena-events";
import type { Rect } from "./types";

export const isArenaVehicle = (kind: string) => kind === "cargo-cart" || kind === "delivery-cart";
/** A mixed deterministic seed gives a 10% full traversal; no health/position weighting. */
export function vehicleCrosses(seed: number) {
  let value = Math.imul(seed ^ seed >>> 16, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) % 10 === 0;
}
export const vehicleOrigin = (event: ArenaEventState) => event.source.x < 640 ? -240 : 1520;
export function vehicleCargoAt(event: ArenaEventState, timing: EventTiming) {
  const start = timing.preparation + timing.warning;
  if (!event.vehicleCross) return start + timing.action;
  const origin = vehicleOrigin(event), exit = origin < 0 ? 1520 : -240;
  return start + Math.round((event.x - origin) / (exit - origin) * timing.action);
}
export function vehicleMotion(event: ArenaEventState, timing: EventTiming) {
  const origin = vehicleOrigin(event), start = timing.preparation + timing.warning, t = event.age - start;
  const direction = origin < 0 ? 1 : -1;
  if (t < 0) return { x: origin, visible: false, reversing: false, direction };
  if (event.vehicleCross) {
    const p = Math.min(1, t / timing.action);
    return { x: origin + ((direction > 0 ? 1520 : -240) - origin) * p, visible: t < timing.action, reversing: false, direction };
  }
  if (t < timing.action) return { x: origin + (event.x - origin) * (t / timing.action), visible: true, reversing: false, direction };
  if (t < timing.action + timing.impact) return { x: event.x, visible: true, reversing: false, direction };
  const reverse = (t - timing.action - timing.impact) / 100;
  return { x: event.x + (origin - event.x) * Math.min(1, reverse), visible: reverse < 1, reversing: true, direction: -direction };
}
export function vehicleCargo(event: ArenaEventState, timing: EventTiming) {
  const age = event.age - vehicleCargoAt(event, timing), direction = event.source.x < 640 ? 1 : -1;
  return [0, 1].flatMap(index => {
    const tick = age - index * 7, p = tick / 34;
    return p < 0 || p > 1 ? [] : [{ x: event.x + direction * (140 + index * 45) * p,
      y: 365 + 215 * p - Math.sin(p * Math.PI) * 110, rotation: direction * p * 1.4, size: index ? 49 : 62 }];
  });
}
export function vehicleContactVolumes(event: ArenaEventState, timing: EventTiming, radius: number): Rect[] {
  const motion = vehicleMotion(event, timing);
  return [...(motion.visible ? [{ x: motion.x - radius + 12, y: event.kind==='cargo-cart'?480:405, w: radius * 2 - 24, h: event.kind==='cargo-cart'?100:175 }] : []),
    ...vehicleCargo(event, timing).map(cargo => ({ x: cargo.x - cargo.size / 2, y: cargo.y - cargo.size, w: cargo.size, h: cargo.size }))];
}
