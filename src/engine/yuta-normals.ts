import type { AttackShape, CharacterData, Move } from "./types";

export const yutaHurtboxes: NonNullable<CharacterData["hurtboxes"]> = {
  standing: [
    { x: -12, y: -130, w: 24, h: 25 },
    { x: -22, y: -105, w: 44, h: 60 },
    { x: -20, y: -45, w: 40, h: 45 },
  ],
  crouching: [
    { x: -11, y: -87, w: 25, h: 24 },
    { x: -25, y: -64, w: 51, h: 36 },
    { x: -28, y: -28, w: 56, h: 28 },
  ],
  air: [
    { x: -12, y: -119, w: 24, h: 25 },
    { x: -22, y: -94, w: 44, h: 57 },
    { x: -24, y: -38, w: 48, h: 38 },
  ],
};
type Stance = "stand" | "crouch" | "air";
type Button = "light" | "medium" | "heavy";
export type YutaNormalId =
  `${Stance}_${Button}` | "air_yutaLift" | "air_yutaAdvance" | "air_yutaDive";
interface Normal {
  timing: readonly [number, number, number];
  damage: number;
  stun: number;
  blade: AttackShape;
  push: number;
  launch?: number;
  knockdown?: boolean;
  airHold?: number;
}
const blade = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  r = 7,
): AttackShape => ({ a: { x: ax, y: ay }, b: { x: bx, y: by }, r });
export const yutaNormals: Record<YutaNormalId, Normal> = {
  stand_light: {
    timing: [7, 3, 12],
    damage: 32,
    stun: 20,
    push: 1.1,
    blade: blade(26, -67, 78, -68),
  },
  stand_medium: {
    timing: [10, 4, 18],
    damage: 55,
    stun: 26,
    push: 2,
    blade: blade(28, -98, 102, -30, 8),
  },
  stand_heavy: {
    timing: [16, 5, 26],
    damage: 83,
    stun: 28,
    push: 6,
    blade: blade(34, -66, 112, -64, 9),
  },
  crouch_light: {
    timing: [7, 3, 13],
    damage: 29,
    stun: 20,
    push: 1.1,
    blade: blade(25, -28, 75, -26),
  },
  crouch_medium: {
    timing: [11, 4, 20],
    damage: 49,
    stun: 23,
    push: 4,
    blade: blade(22, -17, 98, -12, 8),
    knockdown: true,
    launch: -2,
  },
  crouch_heavy: {
    timing: [13, 5, 24],
    damage: 68,
    stun: 30,
    push: 2,
    blade: blade(22, -43, 83, -132, 8),
    launch: -15.5,
  },
  air_light: {
    timing: [6, 3, 12],
    damage: 30,
    stun: 21,
    push: 1.1,
    blade: blade(24, -82, 76, -78),
    launch: -2.5,
    airHold: -2,
  },
  air_medium: {
    timing: [9, 4, 18],
    damage: 48,
    stun: 24,
    push: 3,
    blade: blade(25, -74, 94, -5, 8),
    launch: -1.5,
    airHold: -1.5,
  },
  air_heavy: {
    timing: [13, 5, 24],
    damage: 72,
    stun: 27,
    push: 5,
    blade: blade(29, -50, 94, 20, 9),
    launch: -5,
    airHold: -2,
  },
  air_yutaLift: {
    timing: [10, 4, 24],
    damage: 50,
    stun: 24,
    push: 1,
    launch: -10,
    airHold: -3,
    blade: blade(22, -40, 82, -155, 10),
  },
  air_yutaAdvance: {
    timing: [12, 5, 25],
    damage: 70,
    stun: 26,
    push: 4,
    launch: -3,
    airHold: -1,
    blade: blade(25, -84, 132, -80, 10),
  },
  air_yutaDive: {
    timing: [16, 5, 30],
    damage: 86,
    stun: 28,
    push: 7,
    launch: 7,
    knockdown: true,
    blade: blade(25, -100, 110, 30, 12),
  },
};
export const yutaNormalFrames = (id: YutaNormalId) => {
  const row = ["light", "medium", "heavy"].indexOf(id.split("_")[1]);
  return Array.from({ length: 6 }, (_, i) => row * 6 + i);
};
export const yutaNormalDurations = (id: YutaNormalId) => {
  const [startup, active, recovery] = yutaNormals[id].timing;
  const anticipation = Math.ceil(startup * 0.45),
    withdraw = Math.ceil(recovery * 0.35),
    settle = Math.ceil(recovery * 0.4);
  return [
    anticipation,
    startup - anticipation,
    active,
    withdraw,
    settle,
    recovery - withdraw - settle,
  ];
};
export const yutaNormalMoves: Record<string, Move> = Object.fromEntries(
  (Object.entries(yutaNormals) as [YutaNormalId, Normal][]).map(([id, n]) => {
    const [stance, strength] = id.split("_") as [
      Stance,
      Button | "yutaLift" | "yutaAdvance" | "yutaDive",
    ];
    const rank =
      strength === "yutaLift"
        ? 2
        : strength.startsWith("yuta")
          ? 3
          : ["light", "medium", "heavy"].indexOf(strength) + 1;
    const next =
      strength === "yutaLift"
        ? "heavy"
        : strength === "light"
          ? "medium"
          : strength === "medium"
            ? "heavy"
            : undefined;
    const hurtboxes =
      stance === "stand"
        ? yutaHurtboxes.standing
        : stance === "crouch"
          ? yutaHurtboxes.crouching
          : yutaHurtboxes.air;
    const [startup, active, recovery] = n.timing;
    return [
      id,
      {
        startup,
        active,
        recovery,
        damage: n.damage,
        stun: n.stun,
        blockstun: [9, 12, 15][rank - 1],
        push: n.push,
        launch: n.launch ?? 0,
        knockdown: n.knockdown,
        airHold: n.airHold,
        hitstop: [4, 6, 8][rank - 1],
        rank,
        kind: "strike",
        level:
          stance === "air"
            ? "high"
            : stance === "crouch" && strength !== "heavy"
              ? "low"
              : "mid",
        box: { x: 0, y: 0, w: 0, h: 0 },
        cancels: [
          ...(next ? [next] : []),
          ...(id === "crouch_heavy" ? ["jump"] : []),
          ...(stance !== "air" && rank >= 2 ? ["special"] : []),
        ],
        cancelMoves: next
          ? [
              `${stance}_${next}`,
              ...(stance === "air" && next === "heavy"
                ? ["air_yutaAdvance", "air_yutaDive"]
                : []),
              ...(stance === "air" && next === "medium"
                ? ["air_yutaLift"]
                : []),
            ]
          : [],
        cancelWindow: { fromTick: startup, toTick: startup + active + 6 },
        poses: yutaNormalDurations(id).map((ticks, i) => ({
          ticks,
          phase: i < 2 ? "startup" : i === 2 ? "active" : "recovery",
          hurtboxes,
          hitboxes: i === 2 ? [n.blade] : [],
        })),
      } satisfies Move,
    ];
  }),
);
