import type { Move } from "./types";
export const johnnySuperId = "johnnyInfiniteRotation";
export const johnnySuperMove: Move = {
  kind: johnnySuperId,
  super: true,
  cost: 100,
  startup: 48,
  active: 1,
  recovery: 66,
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
  visual: string;
  hold?: number;
}
export const johnnySuperBeats: SpinBeat[] = [
  { at: 58, damage: 35, visual: "rupture", hold: 8 },
  { at: 88, damage: 30, air: true, visual: "upper", hold: 3 },
  { at: 114, damage: 18, air: true, visual: "rush", hold: 0 },
  { at: 146, damage: 22, air: true, visual: "rush", hold: 0 },
  { at: 168, damage: 25, visual: "heavy0", hold: 3 },
  { at: 188, damage: 25, visual: "heavy1", hold: 3 },
  { at: 208, damage: 30, air: true, visual: "heavy2", hold: 3 },
  { at: 245, damage: 20, air: true, visual: "pursuit", hold: 0 },
  { at: 281, damage: 25, visual: "slam", hold: 5 },
  { at: 320, damage: 105, visual: "rotation", hold: 6 },
];
export const johnnySuperDuration = 342;
export const johnnySuperHitBudget = 10;
export const johnnySuperAirBudget = 6;
export interface Act4Action {
  start: number;
  end: number;
  contact: number;
  clip: string;
  height: number;
  weight: number;
}
export const johnnySuperActions: Act4Action[] = [
  { start: 48, end: 76, contact: 58, clip: "rupture", height: 75, weight: 3 },
  { start: 76, end: 94, contact: 88, clip: "upper", height: 95, weight: 2 },
  ...[
    "rushA0",
    "rushA1",
    "rushA2",
    "rushA3",
    "rushB0",
    "rushB1",
    "rushB2",
    "rushB3",
  ].map((clip, i) => ({
    start: 94 + i * 8,
    end: 102 + i * 8,
    contact: 98 + i * 8,
    clip,
    height: i % 3 === 2 ? 55 : 90,
    weight: 1,
  })),
  ...[0, 1, 2].map((i) => ({
    start: 158 + i * 20,
    end: 178 + i * 20,
    contact: 168 + i * 20,
    clip: "heavy" + i,
    height: i === 0 ? 105 : i === 1 ? 50 : 80,
    weight: 3,
  })),
  ...[
    "pursuit0",
    "pursuit1",
    "pursuit2",
    "pursuit3",
    "rushA2",
    "rushB3",
    "rushA1",
    "rushB1",
    "right",
    "left",
    "slam",
    "finish",
  ].map((clip, i) => ({
    start: 218 + i * 6,
    end: 224 + i * 6,
    contact: 221 + i * 6,
    clip,
    height: i === 10 ? 18 : 60 + (i % 3) * 18,
    weight: i === 10 ? 3 : 1,
  })),
  { start: 308, end: 330, contact: 320, clip: "heavy3", height: 88, weight: 4 },
];
export const act4ActionAt = (t: number) =>
  johnnySuperActions.find((a) => t >= a.start && t < a.end);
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
