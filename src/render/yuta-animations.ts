import type { AnimationClip, AnimationData } from "./animator";
import { yutaTechniques, yutaSpecialHolds } from "../engine/yuta-specials";
import {
  yutaNormalDurations,
  yutaNormalFrames,
  yutaNormals,
  type YutaNormalId,
} from "../engine/yuta-normals";

const frames = (start: number, count: number) =>
  Array.from({ length: count }, (_, i) => start + i);
const cel = (
  sheet: string,
  sequence: number[],
  ticks = 5,
  loop = false,
  durations?: number[],
): AnimationClip => ({
  sheet: `yuta/${sheet}-v3.png`,
  frames: sequence,
  ticks,
  loop,
  durations,
});
const reaction = (
  sequence: number[],
  ticks = 5,
  loop = false,
  durations?: number[],
) => cel("reactions", sequence, ticks, loop, durations);
const movement = (
  sequence: number[],
  ticks = 5,
  loop = true,
  durations?: number[],
) => cel("movement", sequence, ticks, loop, durations);
export const yutaAnimations: AnimationData = {
  sheet: "yuta/movement-v3.png",
  frameWidth: 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: 128, y: 224 },
  scale: 1,
  clips: {
    yutaManifestLight: {
      ...cel(
        "call",
        frames(0, 6),
        1,
        false,
        yutaNormalDurations("stand_light"),
      ),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestCross: {
      ...cel("call", frames(0, 6), 1, false, [6, 7, 6, 6, 8, 10]),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestHeavy: {
      ...cel(
        "call",
        [18, 21, 22, 22, 22, 23],
        1,
        false,
        yutaNormalDurations("stand_heavy"),
      ),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestAirLight: {
      ...cel(
        "call",
        [6, 7, 9, 10, 10, 11],
        1,
        false,
        yutaNormalDurations("air_light"),
      ),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestAirCross: {
      ...cel(
        "call",
        frames(12, 6),
        1,
        false,
        yutaNormalDurations("air_medium"),
      ),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestAirHeavy: {
      ...cel(
        "call",
        [18, 19, 21, 22, 22, 23],
        1,
        false,
        yutaNormalDurations("air_heavy"),
      ),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaLaunchAcrobatics: {
      ...cel("call", frames(6, 6), 1, false, [6, 7, 7, 8, 8, 10]),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaVault: {
      ...cel("call", frames(12, 6), 1, false, [7, 8, 8, 10, 10, 10]),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaAcroFinish: {
      ...cel("call", frames(18, 6), 1, false, [7, 8, 7, 10, 9, 10]),
      sheet: "yuta/acrobatics-v8.png",
    },
    yutaManifestStrike: {
      ...cel("call", frames(18, 6), 1, false, [7, 11, 5, 10, 10, 12]),
      sheet: "yuta/acrobatics-v8.png",
    },
    ...Object.fromEntries(
      Object.entries(yutaTechniques)
        .filter(([id]) => id !== "yutaPureLoveBeam")
        .map(([id, t]) => [
          id,
          {
            ...cel(
              "specials",
              frames(
                (t.row -
                  (["yutaCursedSpeech", "yutaDhruv"].includes(id) ? 3 : 0)) *
                  6,
                6,
              ),
              1,
              false,
              yutaSpecialHolds(id),
            ),
            sheet: ["yutaCursedSpeech", "yutaDhruv"].includes(id)
              ? "yuta/copied-body-v4.png"
              : "yuta/katana-v4.png",
          },
        ]),
    ),
    yutaPureLoveBeam: {
      ...cel(
        "call",
        frames(0, 12),
        1,
        false,
        [5, 5, 6, 6, 6, 6, 6, 6, 6, 12, 12, 14],
      ),
      sheet: "yuta/beam-body-v10.png",
    },
    yutaPureLoveBeamFull: {
      ...cel(
        "call",
        frames(12, 12),
        1,
        false,
        [4, 4, 4, 4, 4, 5, 8, 8, 8, 14, 14, 14],
      ),
      sheet: "yuta/beam-body-v10.png",
    },
    yutaBeamCinematic: {
      ...cel(
        "call",
        frames(0, 12),
        1,
        false,
        [6, 6, 6, 6, 6, 6, 8, 8, 8, 5, 5, 6],
      ),
      sheet: "yuta/beam-body-v10.png",
    },
    yutaBeamGuard: {
      ...cel("call", [0, 1, 2, 3, 4, 5], 1, false, [10, 10, 10, 10, 10, 14]),
      sheet: "yuta/beam-body-v10.png",
    },
    yutaCycloneSword: {
      ...cel("call", frames(0, 6), 1, false, [8, 10, 13, 13, 10, 8]),
      sheet: "yuta/extreme-body-v50.png",
    },
    yutaCatapultLaunch: {
      ...cel("call", frames(6, 6), 1, false, [10, 12, 8, 12, 10, 8]),
      sheet: "yuta/extreme-body-v50.png",
    },
    yutaPredatorCross: {
      ...cel("call", [6, 8, 9, 8, 10, 11], 1, false, [12, 12, 12, 12, 10, 10]),
      sheet: "yuta/extreme-body-v50.png",
    },
    yutaSwordReversal: {
      ...cel("call", frames(12, 6), 1, false, [10, 11, 10, 14, 9, 8]),
      sheet: "yuta/extreme-body-v50.png",
    },
    yutaFallingExecution: {
      ...cel("call", frames(18, 6), 1, false, [10, 10, 12, 12, 16, 12]),
      sheet: "yuta/extreme-body-v50.png",
    },
    yutaRikaPunch: cel("call", frames(0, 6), 1, false, [5, 5, 4, 1, 12, 8]),
    yutaRikaGrab: cel("call", frames(0, 6), 1, false, [5, 5, 4, 1, 12, 8]),
    yutaRikaBoost: cel("reactions", [6, 6, 7, 8, 9, 10], 3),
    yutaManifest: cel("call", frames(6, 6), 1, false, [9, 9, 12, 12, 10, 8]),
    yutaDomain: {
      ...cel("call", frames(18, 6), 1, false, [6, 10, 10, 16, 3, 45]),
      sheet: "yuta/relay-body-v5.png",
    },
    yutaMelee: {
      ...cel("call", frames(0, 6), 1, false, [5, 5, 4, 4, 5, 5]),
      sheet: "yuta/cinema-body-v6.png",
    },
    yutaAerialSpin: {
      ...cel("call", frames(6, 6), 1, false, [5, 5, 5, 5, 5, 5]),
      sheet: "yuta/cinema-body-v6.png",
    },
    yutaJointCut: {
      ...cel("call", frames(12, 6), 1, false, [5, 5, 4, 4, 5, 5]),
      sheet: "yuta/cinema-body-v6.png",
    },
    yutaDomainSeal: {
      ...cel("call", frames(18, 6), 1, false, [8, 8, 8, 8, 12, 8]),
      sheet: "yuta/relay-body-v5.png",
    },
    yutaDomainDraw: {
      ...cel("call", frames(0, 6), 1, false, [6, 6, 6, 6, 6, 6]),
      sheet: "yuta/domain-body-v5.png",
    },
    yutaDomainCuts: {
      ...cel("call", frames(6, 6), 1, false, [5, 5, 5, 5, 5, 5]),
      sheet: "yuta/domain-body-v5.png",
    },
    yutaJacob: {
      ...cel("call", frames(12, 6), 1, false, [7, 7, 7, 9, 30, 12]),
      sheet: "yuta/domain-body-v5.png",
    },
    idle: movement(frames(0, 6), 9),
    walkForward: movement(frames(6, 6), 5),
    walkBack: movement(frames(12, 6), 5),
    dashForward: movement([18, 19, 20], 1, false, [3, 6, 3]),
    backdash: movement([21, 22, 23], 1, false, [3, 5, 3]),
    crouchStart: reaction([0, 1, 2], 2),
    crouchIdle: reaction([2, 3], 10, true),
    crouchEnd: reaction([4, 5], 2),
    jumpStart: reaction([6], 5),
    jumpRise: reaction([7, 8], 5),
    jumpApex: reaction([9], 5, true),
    jumpFall: reaction([10], 5, true),
    landing: reaction([11, 4, 5], 1, false, [3, 2, 2]),
    guardHigh: reaction([12, 13, 14], 3),
    guardLow: reaction([15, 16, 17], 3),
    hitHigh: reaction([18, 19], 5),
    hitMedium: reaction([19, 20], 5),
    hitHeavy: reaction([20, 24], 5),
    hitLow: reaction([21], 6),
    hitAir: reaction([22, 23], 6),
    launched: reaction([22, 23], 6),
    downed: reaction([26], 8),
    ko: reaction([24, 25, 26], 1, false, [10, 10, 40]),
    defeat: reaction([26], 60),
    getup: reaction([27, 28, 29], 1, false, [8, 8, 7]),
    throw: reaction([30, 31], 6),
    grabbing: reaction([30, 31, 32, 33], 1, false, [8, 12, 10, 8]),
    grabHold: reaction([30, 31, 32, 33], 1, false, [8, 12, 10, 8]),
    grabbed: reaction([19], 6),
    throwRecover: reaction([32, 33, 29], 6),
    taunt: reaction([33, 34, 33], 1, false, [14, 24, 14]),
    victory: reaction([33, 34], 1, false, [14, 45]),
    entrance: movement(frames(0, 6), 12, false),
    ultimateRecover: movement([0], 12, false),
    ...Object.fromEntries(
      (Object.keys(yutaNormals) as YutaNormalId[]).map((id) => [
        id,
        id.includes("yuta")
          ? {
              ...cel(
                "air",
                frames(
                  ["air_yutaLift", "air_yutaAdvance", "air_yutaDive"].indexOf(
                    id,
                  ) * 6,
                  6,
                ),
                1,
                false,
                yutaNormalDurations(id),
              ),
              sheet: "yuta/relay-body-v5.png",
            }
          : cel(
              id.startsWith("stand_")
                ? "standing"
                : id.startsWith("crouch_")
                  ? "crouch"
                  : "air",
              yutaNormalFrames(id),
              1,
              false,
              yutaNormalDurations(id),
            ),
      ]),
    ),
  },
};

/** One scale per atlas, referenced to an upright body; crouches are never stretched to 130px. */
export const yutaSheetLayout: Record<
  string,
  { rows: number; reference: number; airborne?: boolean }
> = {
  "yuta/beam-body-v10.png": { rows: 4, reference: 235 },
  "yuta/extreme-body-v50.png": { rows: 4, reference: 225 },
  "yuta/acrobatics-v8.png": { rows: 4, reference: 220 },
  "yuta/katana-v4.png": { rows: 5, reference: 220 },
  "yuta/relay-body-v5.png": { rows: 4, reference: 235, airborne: false },
  "yuta/domain-body-v5.png": { rows: 3, reference: 296 },
  "yuta/cinema-body-v6.png": { rows: 3, reference: 282 },
  "yuta/copied-body-v4.png": { rows: 4, reference: 247 },
  "yuta/call-v3.png": { rows: 2, reference: 426 },
  "yuta/movement-v3.png": { rows: 4, reference: 235 },
  "yuta/reactions-v3.png": { rows: 6, reference: 171 },
  "yuta/standing-v3.png": { rows: 3, reference: 283 },
  "yuta/crouch-v3.png": { rows: 3, reference: 291 },
  "yuta/air-v3.png": { rows: 3, reference: 290, airborne: true },
};
