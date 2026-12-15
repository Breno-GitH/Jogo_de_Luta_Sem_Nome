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
  { at: 700, damage: 45, visual: "rupture", hold: 8 },
  { at: 750, damage: 22, air: true, visual: "rush", hold: 1 },
  { at: 790, damage: 28, air: true, visual: "rush", hold: 1 },
  { at: 834, damage: 35, visual: "heavy0", hold: 4 },
  { at: 864, damage: 34, visual: "heavy1", hold: 4 },
  { at: 894, damage: 38, air: true, visual: "heavy2", hold: 4 },
  { at: 930, damage: 26, air: true, visual: "pursuit", hold: 1 },
  { at: 966, damage: 33, air: true, visual: "pursuit", hold: 1 },
  { at: 1005, damage: 35, visual: "slam", hold: 6 },
  { at: 1110, damage: 135, visual: "rotation", hold: 7 },
];
export const johnnySuperDuration = 1140;
export const johnnySuperFinalImpact = 1110;
export const johnnySuperTotalDamage = johnnySuperBeats.reduce((n,b)=>n+b.damage,0);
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
  { start: 600, end: 660, contact: 659, clip: "rupture", height: 75, weight: 0 },
  { start: 690, end: 720, contact: 700, clip: "right", height: 80, weight: 4 },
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
    start: 720 + i * 11,
    end: 731 + i * 11,
    contact: 725 + i * 11,
    clip,
    height: i % 3 === 2 ? 55 : 90,
    weight: 1,
  })),
  ...[0, 1, 2].map((i) => ({
    start: 810 + i * 30,
    end: 840 + i * 30,
    contact: 834 + i * 30,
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
  ].map((clip, i) => ({
    start: 900 + i * 9,
    end: 909 + i * 9,
    contact: 905 + i * 9,
    clip,
    height: i === 10 ? 18 : 60 + (i % 3) * 18,
    weight: i === 10 ? 3 : 1,
  })),
  { start: 990, end: 1020, contact: 1005, clip: "slam", height: 18, weight: 5 },
  { start: 1080, end: 1125, contact: 1110, clip: "heavy3", height: 88, weight: 4 },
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
