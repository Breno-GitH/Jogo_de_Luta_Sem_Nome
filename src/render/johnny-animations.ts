import type { AnimationData, AnimationClip } from "./animator";
import type { Fighter } from "../engine/combat";
import { Animator } from "./animator";

const seq = (start: number, n = 6) =>
  Array.from({ length: n }, (_, i) => start + i);
const cel = (
  sheet: string,
  frames: number[],
  durations: number[],
  loop = false,
): AnimationClip => ({
  sheet: `johnny/${sheet}-v1.png`,
  frames,
  durations,
  ticks: 1,
  loop,
});
const movement = (row: number, durations = [7, 7, 7, 7, 7, 7], loop = true) =>
  cel("movement", seq(row * 6), durations, loop);
const reaction = (
  frames: number[],
  durations = frames.map(() => 5),
  loop = false,
) => cel("reactions", frames, durations, loop);
const attack = (
  sheet: string,
  row: number,
  startup: number,
  active: number,
  recovery: number,
) =>
  cel(sheet, seq(row * 6), [
    Math.ceil(startup / 2),
    Math.floor(startup / 2),
    active,
    Math.ceil(recovery / 3),
    Math.ceil(recovery / 3),
    recovery - 2 * Math.ceil(recovery / 3),
  ]);
export const johnnyAnimations: AnimationData = {
  sheet: "johnny/movement-v1.png",
  frameWidth: 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: 128, y: 224 },
  scale: 1,
  clips: {
    idle: movement(0),
    walkForward: movement(1, [5, 5, 5, 5, 5, 5]),
    walkBack: movement(2, [6, 6, 6, 6, 6, 6]),
    dash: movement(3, [2, 2, 2, 2, 2, 2], false),
    backdash: movement(4, [2, 2, 2, 2, 2, 2], false),
    crouch: movement(1, [1, 1, 1, 1, 1, 1], false),
    guardHigh: reaction(seq(0), [3, 3, 4, 4, 4, 5]),
    guardLow: reaction(seq(6), [3, 3, 4, 4, 4, 5]),
    hitHigh: reaction([12]),
    hitMedium: reaction([13]),
    hitHeavy: reaction([14]),
    hitLow: reaction([13]),
    hitAir: reaction([15]),
    ko: reaction([14, 15, 16, 17], [6, 6, 8, 30]),
    defeat: reaction([17]),
    getup: reaction(seq(18), [4, 5, 5, 5, 4, 4]),
    jumpStart: reaction([24, 25], [3, 3]),
    jumpRise: reaction([26]),
    jumpApex: reaction([27]),
    jumpFall: reaction([28]),
    landing: reaction([28, 29], [4, 5]),
    stand_light: attack("combat", 0, 7, 4, 14),
    stand_medium: attack("combat", 1, 11, 4, 19),
    stand_heavy: attack("combat", 4, 17, 4, 28),
    crouch_light: attack("combat", 2, 7, 4, 14),
    crouch_medium: attack("combat", 3, 11, 4, 19),
    crouch_heavy: attack("combat", 4, 17, 4, 28),
    air_light: attack("air", 0, 7, 4, 14),
    air_medium: attack("air", 1, 11, 4, 19),
    air_heavy: attack("air", 2, 17, 4, 28),
    throw: attack("air", 3, 9, 3, 28),
    grabbing: cel("air", seq(18), [5, 5, 6, 7, 6, 5]),
    grabbed: reaction([15]),
    throwRecover: movement(0, [3, 3, 4, 4, 4, 4], false),
    taunt: movement(0, [7, 7, 7, 7, 7, 7], false),
    victory: movement(0),
    entrance: movement(1),
    johnnyNailBullet: attack("combat", 0, 12, 1, 24),
    johnnyTea: cel("tea", seq(0), [8, 10, 10, 8, 12, 14]),
  },
};
export const gyroAnimations: AnimationData = {
  sheet: "johnny/gyro-v1.png",
  frameWidth: 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: 128, y: 224 },
  scale: 1,
  clips: {
    idle: cel("gyro", seq(0), [8, 8, 8, 8, 8, 8], true),
    forward: cel("gyro", seq(6), [6, 6, 6, 6, 6, 6], true),
    backward: cel("gyro", seq(12), [6, 6, 6, 6, 6, 6], true),
    throw: cel("gyro", seq(18), [4, 5, 4, 4, 7, 8]),
    cover: cel("gyro", seq(24), [4, 4, 5, 5, 5, 6]),
    tea: cel("tea", seq(6), [8, 10, 10, 8, 12, 14]),
  },
};
/** All animation timing follows the fixed simulation clock, including LAN restores. */
export function tickJohnnyAnimation(f: Fighter, a: Animator) {
  let clip: string,
    tick = f.stateFrame;
  if (f.state === "attack") clip = f.moveId;
  else if (f.state === "walk" || f.state === "entrance")
    clip = f.vx * f.facing < 0 ? "walkBack" : "walkForward";
  else if (f.state === "dash")
    clip = f.dashDirection === f.facing ? "dash" : "backdash";
  else if (f.state === "air")
    clip = f.vy < -1.5 ? "jumpRise" : f.vy > 1.5 ? "jumpFall" : "jumpApex";
  else if (f.state === "hitstun")
    clip =
      f.knockedDown && !f.airborne
        ? "defeat"
        : f.airborne
          ? "hitAir"
          : f.reactionStrength > 2
            ? "hitHeavy"
            : "hitMedium";
  else if (f.state === "blockstun" || f.guardIntent)
    clip = f.crouching ? "guardLow" : "guardHigh";
  else clip = f.state;
  if (!a.hasClip(clip)) clip = "idle";
  a.update(clip);
  a.seekTick(tick);
}
