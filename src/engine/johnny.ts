import type { CharacterData, Move, Rect } from "./types";

export const johnnyId = "johnny";
/** Low, arm-driven movement. W is a short evasive impulse, never a superjump. */
export const johnnyMovement = {
  speed: 2.35,
  jump: -8.1,
  gravity: 0.72,
  locomotion: {
    backSpeed: 1.8,
    airSpeed: 2.15,
    jumpStartup: 6,
    landingTicks: 9,
    dashForward: [1, 2, 4, 6, 7, 7, 6, 4, 2, 1, 0.5, 0],
    backdash: [1, 3, 5, 6, 6, 5, 3, 2, 1, 0.5, 0, 0],
  },
};
export const johnnyHurtboxes = {
  standing: [{ x: -36, y: -70, w: 73, h: 65 }],
  crouching: [{ x: -43, y: -47, w: 87, h: 42 }],
  air: [{ x: -33, y: -62, w: 67, h: 57 }],
};
function normal(rank: number, box: Rect, level = "mid", launch = 0): Move {
  return {
    startup: [0, 7, 11, 17][rank],
    active: 4,
    recovery: [0, 14, 19, 28][rank],
    damage: [0, 25, 39, 62][rank],
    stun: [0, 15, 20, 25][rank],
    blockstun: [0, 10, 13, 17][rank],
    push: [0, 3, 5, 8][rank],
    launch,
    rank,
    level,
    box,
    cancels:
      rank === 1
        ? ["medium", "heavy", "special"]
        : rank === 2
          ? ["heavy", "special"]
          : [],
    hitstop: rank + 3,
  };
}
/** Projectile normals have no invisible melee hitbox; their real shots resolve separately. */
const nailNormal = (rank: number, level = "mid"): Move => ({
  ...normal(rank, { x: 0, y: 0, w: 0, h: 0 }, level),
});
export const johnnyNailCosts: Record<string, number> = {
  stand_light: 1,
  stand_medium: 1,
  crouch_medium: 1,
  air_light: 1,
  air_medium: 1,
  johnnyNailBullet: 1,
};
export const johnny: CharacterData = {
  id: johnnyId,
  name: "Johnny Joestar & Gyro Zeppeli",
  health: 980,
  ...johnnyMovement,
  meterMaximum: 100,
  hurtboxes: johnnyHurtboxes,
  combatLimits: { maxHits: 11, maxAirHits: 6, maxTicks: 240 },
  lifecycle: {
    entranceDistance: 45,
    entranceWalkTicks: 36,
    entranceSpeed: 1.25,
    tauntTicks: 42,
    getupTicks: 27,
    koTicks: 54,
  },
  reactionClips: {
    guardStand: "guardHigh",
    guardImpactStand: "guardHigh",
    guardCrouch: "guardLow",
    guardImpactCrouch: "guardLow",
    damageLight: "hitHigh",
    damageMedium: "hitMedium",
    damageHeavy: "hitHeavy",
    damageCrouch: "hitLow",
    damageAir: "hitAir",
    falling: "hitAir",
  },
  moves: {
    stand_light: nailNormal(1),
    stand_medium: nailNormal(2),
    stand_heavy: normal(3, { x: 17, y: -92, w: 63, h: 68 }, "mid", -5),
    crouch_light: normal(1, { x: 16, y: -41, w: 45, h: 34 }, "low"),
    crouch_medium: nailNormal(2, "low"),
    crouch_heavy: normal(3, { x: 13, y: -97, w: 58, h: 79 }, "mid", -10),
    air_light: nailNormal(1),
    air_medium: nailNormal(2),
    air_heavy: normal(3, { x: 17, y: -44, w: 61, h: 48 }, "high", 4),
    throw: {
      ...normal(2, { x: 15, y: -71, w: 42, h: 65 }, "throw"),
      kind: "grab",
      damage: 0,
      startup: 9,
      active: 3,
      recovery: 28,
      cancels: [],
    },
  },
  specialMoves: {
    johnnyNailBullet: {
      ...nailNormal(2),
      special: "johnny",
      commandClip: "johnnyNailBullet",
      startup: 12,
      active: 1,
      recovery: 24,
      damage: 35,
      stun: 20,
      push: 7,
      rank: 3,
      cancels: [],
    },
    johnnyTea: {
      ...nailNormal(1),
      special: "johnny",
      commandClip: "johnnyTea",
      startup: 35,
      active: 1,
      recovery: 26,
      damage: 0,
      cancels: [],
    },
  },
  grabSequence: {
    startFromContact: true,
    duration: 34,
    hitTick: 23,
    damage: 82,
    recoveryTicks: 22,
    victimTrack: [
      { tick: 0, x: 47, y: 0, clip: "grabbed" },
      { tick: 10, x: 39, y: -15, clip: "grabbed" },
      { tick: 23, x: 65, y: -31, clip: "launched" },
      { tick: 34, x: 98, y: -10, clip: "launched" },
    ],
    release: { vx: 7, vy: -5, stun: 21 },
  },
};
