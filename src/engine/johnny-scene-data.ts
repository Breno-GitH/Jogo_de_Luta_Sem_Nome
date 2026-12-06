import type { Move } from "./types";
export const johnnySuperId = "johnnyInfiniteRotation";
export const johnnySuperMove: Move = {
  kind: johnnySuperId,
  super: true,
  cost: 100,
  startup: 28,
  active: 1,
  recovery: 38,
  damage: 0,
  stun: 18,
  blockstun: 18,
  push: 6,
  launch: 0,
  rank: 4,
  level: "mid",
  cancels: [],
  box: { x: 0, y: 0, w: 0, h: 0 },
  hitstop: 4,
};
export interface SpinBeat {
  at: number;
  damage: number;
  air?: boolean;
  visual: "nail" | "right" | "left" | "upper" | "finish" | "rotation";
}
export const johnnySuperBeats: SpinBeat[] = [
  { at: 70, damage: 45, visual: "nail" },
  { at: 90, damage: 24, air: true, visual: "right" },
  { at: 103, damage: 24, air: true, visual: "left" },
  { at: 116, damage: 30, air: true, visual: "upper" },
  { at: 129, damage: 24, air: true, visual: "right" },
  { at: 142, damage: 24, air: true, visual: "left" },
  { at: 153, damage: 40, visual: "finish" },
  { at: 174, damage: 124, visual: "rotation" },
];
export const johnnySuperDuration = 188;
/** Normal gameplay concepts, never captive routes or prescribed inputs. */
export const johnnyMixups = {
  ricochet: {
    name: "Golden Ricochet",
    starter: "johnnyNailBarrage",
    follow: "johnnyNailBullet",
  },
  ambush: {
    name: "Wormhole Ambush",
    starter: "johnnyCrossfire",
    follow: "johnnyNailBullet",
  },
  launcher: {
    name: "Steel Ball Launcher",
    starter: "crouch_heavy",
    follow: "johnnyGoldenDrill",
  },
  predator: {
    name: "Ground Predator",
    starter: "crouch_medium",
    follow: "johnnyTrackingHole",
  },
  horseback: {
    name: "Horseback Crossfire",
    starter: "johnnyNailBarrage",
    follow: "johnnyGoldenDrill",
  },
  spiral: {
    name: "Golden Spiral",
    starter: "johnnyGoldenTandem",
    follow: "johnnyGoldenDrill",
  },
} as const;
