import { johnnyBarrageTimes } from "../engine/johnny-field";
import { johnnyScenePose } from "../engine/johnny-scenes";
import {johnnyAct3BodyCel} from '../engine/johnny-act3';
import {johnnyGuardPushCel} from '../engine/johnny-defense';
import type { AnimationData, AnimationClip } from "./animator";
import type { Fighter } from "../engine/combat";
import { Animator } from "./animator";
import {
  johnnyMountedClips,
  johnnyMountedPose,
} from "./johnny-horse-animations";

const seq = (start: number, n = 6) =>
  Array.from({ length: n }, (_, i) => start + i);
const cel = (
  sheet: string,
  frames: number[],
  durations: number[],
  loop = false,
  version = 1,
): AnimationClip => ({
  sheet: `johnny/${sheet}-v${version}.png`,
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
    ...Object.fromEntries(Array.from({length:12},(_,i)=>['guardPushPose'+i,cel('johnny-physical',[(i<6?0:12)+i%6],[1],false,5)])),
    ...Object.fromEntries(Array.from({length:6},(_,i)=>['act3Body'+i,cel('spatial-body',[6+i],[1],false,10)])),
    ...Object.fromEntries(Array.from({length:6},(_,i)=>["lessonJohnny"+i,cel("final-lesson-acting",[i],[1],false,8)])),
    ...johnnyMountedClips,
    johnnySelfShot: {
      ...cel("self-shot", seq(0), [6, 6, 4, 6, 26, 14], false, 7),
      columns: 3,
    },
    johnnyNailGlide: cel(
      "johnny-techniques",
      seq(18),
      [3, 2, 5, 6, 6, 7],
      false,
      3,
    ),
    johnnyAimUp: cel(
      "johnny-techniques",
      seq(0),
      [4, 4, 4, 2, 10, 13],
      false,
      3,
    ),
    johnnyAimDown: cel(
      "johnny-techniques",
      seq(6),
      [4, 4, 4, 2, 10, 13],
      false,
      3,
    ),
    johnnyArigato: cel("johnny-techniques", [0, 1, 5], [6, 6, 6], false, 3),
    teaPrepare: cel("johnny-techniques", [12, 13], [6, 6], false, 3),
    teaSip: cel("johnny-techniques", [14, 15], [6, 5], true, 3),
    teaRecover: cel("johnny-techniques", [16, 17], [5, 5], false, 3),
    johnnyRelayShot: cel("johnny-relay", seq(0), [4, 5, 4, 4, 5, 6]),
    johnnyRelayLow: cel("johnny-relay", seq(6), [4, 4, 4, 4, 6, 6]),
    johnnyRelayAir: cel("johnny-relay", seq(12), [4, 4, 4, 5, 6, 7]),
    johnnyRelayCharge: cel("johnny-relay", seq(18), [5, 5, 5, 5, 6, 6]),
    johnnyInfiniteRotation: cel(
      "johnny-relay",
      seq(18),
      [10, 10, 10, 1, 21, 22],
    ),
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
    stand_light: {
      ...attack("johnny-physical", 0, 5, 4, 12),
      sheet: "johnny/johnny-physical-v5.png",
    },
    stand_medium: {
      ...attack("johnny-physical", 1, 8, 4, 16),
      sheet: "johnny/johnny-physical-v5.png",
    },
    stand_heavy: attack("combat", 4, 14, 4, 24),
    crouch_light: {
      ...attack("johnny-physical", 0, 5, 4, 12),
      sheet: "johnny/johnny-physical-v5.png",
    },
    crouch_medium: {
      ...attack("johnny-physical", 2, 8, 4, 16),
      sheet: "johnny/johnny-physical-v5.png",
    },
    crouch_heavy: attack("combat", 4, 14, 4, 24),
    air_light: {
      ...attack("johnny-physical", 3, 5, 4, 12),
      sheet: "johnny/johnny-physical-v5.png",
    },
    air_medium: attack("air", 1, 8, 4, 16),
    air_heavy: attack("air", 2, 14, 4, 24),
    throw: attack("air", 3, 9, 3, 28),
    grabbing: cel("air", seq(18), [5, 5, 6, 7, 6, 5]),
    grabbed: reaction([15]),
    throwRecover: movement(0, [3, 3, 4, 4, 4, 4], false),
    taunt: movement(0, [7, 7, 7, 7, 7, 7], false),
    victory: movement(0),
    entrance: movement(1),
    johnnyNailBullet: attack("combat", 0, 7, 1, 14),
    arsenalDeadEye:cel('arsenal-shooting',[0,1,2,4,5],[3,3,2,6,11],false,9),
    spinningClaw:cel('spatial-body',seq(0),[2,3,3,3,3,16],false,10),
    arsenalDeadEyeUp:cel('arsenal-shooting',[0,3,2,4,5],[3,3,2,6,11],false,9),
    arsenalMortar:cel('arsenal-shooting',[0,3,4,5],[6,6,6,12],false,9),
    arsenalCannon:cel('arsenal-shooting',seq(6),[9,9,2,7,7,11],false,9),
    johnnyNailBarrage: cel(
      "specials",
      [0, 1, 2, 3, 2, 3, 2, 4, 5],
      [9, 8, 2, 5, 2, 8, 2, 10, 18],
      false,
      2,
    ),
    johnnyGoldenDrill: cel(
      "specials",
      seq(6),
      [8, 9, 1, 7, 7, 8],
      false,
      2,
    ),
    johnnyTrackingHole: cel(
      "specials",
      seq(12),
      [6, 6, 1, 6, 6, 7],
      false,
      2,
    ),
    johnnyWormhole: cel(
      "portals",
      seq(0, 12),
      [5, 4, 4, 4, 3, 2, 4, 4, 5, 5, 5, 6],
      false,
      2,
    ),
    johnnyCrossfire: cel("crossfire", seq(0), [4, 4, 4, 4, 5, 5], false, 2),
    johnnyGoldenTandem: cel(
      "specials",
      seq(18),
      [3, 3, 1, 3, 4, 4],
      false,
      2,
    ),
    johnnyTea: cel("tea", seq(0), [8, 10, 10, 8, 12, 14], false, 2),
  },
};
export const gyroAnimations: AnimationData = {
  sheet: "johnny/gyro-v2.png",
  frameWidth: 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: 128, y: 224 },
  scale: 1,
  clips: {
    ...Object.fromEntries(Array.from({length:18},(_,i)=>['gyroSpinPose'+i,cel('gyro-spin',[i],[1],false,10)])),
    arsenalDeception:cel('gyro-arsenal',[0,1,2,4,5],[4,4,4,4,12],false,9),
    arsenalFake:cel('gyro-arsenal',[0,1,2,3,5],[4,4,4,4,12],false,9),
    arsenalPuppeteer:cel('gyro-arsenal',seq(6),[3,3,3,3,3,12],false,9),
    arsenalInterception:cel('gyro-arsenal',seq(12),[2,2,2,2,5,14],false,9),
    idle: cel("gyro", seq(0), [8, 8, 8, 8, 8, 8], true, 2),
    forward: cel("gyro", seq(6), [6, 6, 6, 6, 6, 6], true, 2),
    backward: cel("gyro", seq(12), [6, 6, 6, 6, 6, 6], true, 2),
    throw: cel("gyro", seq(18), [4, 5, 4, 4, 7, 8], false, 2),
    cover: cel("gyro", seq(24), [4, 4, 5, 5, 5, 6], false, 2),
    gyroRelayLow: cel("gyro-relay", seq(0), [4, 4, 4, 5, 5, 6]),
    gyroRelayUpper: cel("gyro-relay", seq(6), [4, 4, 4, 5, 5, 6]),
    gyroRelayCharge: cel("gyro-relay", seq(12), [5, 5, 5, 5, 5, 5], true),
    gyroRelayDash: cel("gyro-relay", seq(18), [4, 4, 4, 4, 4, 4], true),
    ricochet: cel("gyro-tactics", seq(0), [2, 2, 2, 2, 4, 5], false, 3),
    mark: cel("gyro-tactics", seq(6), [4, 4, 4, 4, 5, 7], false, 3),
    transfer: cel("gyro-tactics", seq(12), [3, 3, 3, 4, 5, 6], false, 3),
    recoil: cel("gyro-tactics", seq(18), [4, 4, 4, 3, 5, 7], false, 3),
    double: cel("gyro-cooperation", seq(0), [6, 6, 6, 9, 6, 6], false, 5),
    spiral: cel("gyro-cooperation", seq(6), [5, 5, 5, 5, 5, 7], false, 5),
    muscle: cel("gyro-cooperation", seq(12), [6, 6, 6, 5, 5, 7], false, 5),
    tea: cel("gyro-cooperation", seq(18), [3, 3, 6, 6, 6, 6], false, 5),
  },
};
export const tuskAnimations: AnimationData[] = [1, 2, 3, 4].map((act) => ({
  sheet: `johnny/tusk-act${act}-v2.png`,
  frameWidth: 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: 128, y: 224 },
  scale: 1,
  clips: {
    ...(act < 4
      ? {
          physical: cel(
            "tusk-physical",
            seq((act - 1) * 6),
            [6, 5, 4, 7, 7, 8],
            false,
            5,
          ),
          descending: cel(
            "tusk-physical",
            seq(18),
            [9, 8, 4, 9, 9, 10],
            false,
            5,
          ),
        }
      : {}),
    idle: cel(`tusk-act${act}`, seq(0), [7, 7, 7, 7, 7, 7], true, 2),
    appear: cel(`tusk-act${act}`, seq(6), [2, 2, 2, 2, 2, 2], false, 2),
    cast: cel(
      `tusk-act${act}`,
      seq(act === 3 ? 6 : 12),
      [4, 4, 4, 4, 4, 4],
      true,
      2,
    ),
    withdraw: cel(
      `tusk-act${act}`,
      seq(6).reverse(),
      [3, 3, 3, 3, 3, 3],
      false,
      2,
    ),
    ...(act === 4
      ? { ora: cel("tusk-act4", seq(18), [2, 2, 2, 2, 2, 2], true, 2) }
      : {}),
  },
}));
/** All animation timing follows the fixed simulation clock, including LAN restores. */
export function tickJohnnyAnimation(f: Fighter, a: Animator) {
  const scene = johnnyScenePose(f);
  if (scene) {
    a.update(scene.clip);
    a.seekTick(scene.tick);
    return;
  }
  const guard=johnnyGuardPushCel(f);if(guard!==undefined){a.update('guardPushPose'+guard);a.seekTick(0);return;}
  if(f.johnny?.horse.fall){const fall=johnnyMountedPose(f);if(fall){a.update(fall.clip);a.seekTick(fall.tick);return;}}
  const body=johnnyAct3BodyCel(f);
  if(body!==undefined){a.update('act3Body'+Math.max(0,body));a.seekTick(0);return;}
  if (
    f.johnny?.reload.phase !== "off" &&
    f.johnny?.reload &&
    f.state === "attack"
  ) {
    const r = f.johnny.reload;
    a.update(
      r.phase === "prepare"
        ? "teaPrepare"
        : r.phase === "recover"
          ? "teaRecover"
          : "teaSip",
    );
    a.seekTick(
      r.phase === "prepare"
        ? r.tick
        : r.phase === "recover"
          ? 10 - r.recovery
          : r.progress,
    );
    return;
  }
  if (
    f.state === "attack" &&
    f.moveId === "johnnyWormhole" &&
    (f.johnny?.field.network.self || f.johnny?.arsenal.spatial.shell)
  ) {
    a.update("johnnySelfShot");
    a.seekTick(f.stateFrame<6?f.stateFrame*2:f.stateFrame<16?12+(f.stateFrame-6)*2.2:34+(f.stateFrame-16)*.8);
    return;
  }
  if (f.state === "attack" && f.moveId === "johnnyInfiniteRotation") {
    a.update(
      f.johnny?.field.lesson?.mounted
        ? "horseDrill"
        : f.stateFrame < 24
          ? "johnnyRelayCharge"
          : f.stateFrame < 43
            ? "johnnyRelayAir"
            : "johnnyRelayShot",
    );
    const t = f.stateFrame;
    a.seekTick(
      f.johnny?.field.lesson?.mounted
        ? t < 48
          ? (t * 21) / 48
          : 21 + t - 48
        : t < 24
          ? t
          : t < 43
            ? t - 24
            : t - 39,
    );
    return;
  }
  const arsenal=f.johnny?.arsenal.plan;
  if(arsenal && f.state==='attack' && arsenal.cast===f.johnny!.cast && !f.johnny!.horse.castMounted){
    if(arsenal.claw||arsenal.holding&&!arsenal.fired){a.update('spinningClaw');a.seekTick(arsenal.age);return;}
    const clip=arsenal.move==='johnnyNailBullet'?(arsenal.aim<0?'arsenalDeadEyeUp':'arsenalDeadEye'):arsenal.move==='johnnyNailBarrage'?'arsenalMortar':'arsenalCannon';
    a.update(clip);a.seekTick(arsenal.charged&&arsenal.age<34?Math.min(17,arsenal.age):f.stateFrame);return;
  }
  if (f.state === "attack" && f.moveId === "johnnyNailBarrage") {
    const mode = f.johnny!.field.plan?.mode ?? "focus",
      times = johnnyBarrageTimes(mode),
      t = f.stateFrame;
    const leg = t >= times[1] ? 1 : t >= times[0] ? 0 : -1,
      refs = [17, 24, 34];
    const tick =
      leg < 0
        ? t
        : leg < 1
          ? refs[leg] +
            ((t - times[leg]) * (refs[leg + 1] - refs[leg])) /
              (times[leg + 1] - times[leg])
          : 24 + (t-times[1])*3;
    if (f.johnny!.horse.castMounted) {
      a.update("horseBarrage");
      a.seekTick(tick);
      return;
    }
    const aim = mode === "spread" && leg >= 0 ? leg - 1 : f.johnny!.aim;
    a.update(
      aim < 0 ? "johnnyAimUp" : aim > 0 ? "johnnyAimDown" : "johnnyNailBarrage",
    );
    a.seekTick(aim && leg >= 0 ? 12 + Math.min(20, t - times[leg]) : tick);
    return;
  }
  const horse = johnnyMountedPose(f);
  if (horse) {
    a.update(horse.clip);
    a.seekTick(horse.tick);
    return;
  }
  let clip: string,
    tick = f.stateFrame;
  if (f.state === "attack") {
    clip = f.moveId;
    if (f.moveId === "johnnyWormhole" && !f.johnny?.horse.castMounted) {
      clip = f.johnny?.powers.portal ? "johnnyWormhole" : "johnnyCrossfire";
    }
    if (f.moveId === "johnnyNailBullet" && f.johnny?.aim)
      { clip = f.johnny.aim < 0 ? "johnnyAimUp" : "johnnyAimDown";
        tick = f.stateFrame < 7 ? f.stateFrame * 12 / 7 : 12 + f.stateFrame - 7; }
    if (
      f.moveId === "johnnyNailBarrage" &&
      f.johnny?.aim &&
      f.stateFrame >= 22
    ) {
      clip = f.johnny.aim < 0 ? "johnnyAimUp" : "johnnyAimDown";
      tick = f.stateFrame - 22;
    }
  } else if (f.state === "walk" || f.state === "entrance")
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

export const act4SuperAnimations: AnimationData = {
  sheet: "johnny/act4-super-v1.png",
  frameWidth: 512,
  frameHeight: 384,
  columns: 6,
  pivot: { x: 256, y: 352 },
  scale: 1,
  clips: {
    rupture: { sheet: "johnny/act4-rupture-v7.png", columns: 3, frames: [0, 1, 2, 3, 4, 5], durations: [8, 8, 10, 10, 12, 10], ticks: 1, loop: false },
    ...Object.fromEntries(
      ["rush-a", "rush-b", "pursuit", "heavy"].flatMap((group) =>
        Array.from({ length: 4 }, (_, row) => [
          group === "rush-a"
            ? "rushA" + row
            : group === "rush-b"
              ? "rushB" + row
              : group + row,
          cel("act4-" + group, seq(row * 6), [1, 1, 1, 1, 1, 1], false, 3),
        ]),
      ),
    ),
    idle: cel("act4-super", seq(0), [8, 8, 8, 8, 8, 8], true),
    // Existing overhead-to-floor cels, with contact on the descending fist.
    slam: cel("act4-heavy", [0, 1, 2, 4, 4, 5], [1, 1, 1, 1, 1, 1], false, 3),
    reveal: cel("act4-super", seq(0), [8, 8, 8, 8, 8, 8]),
    right: cel("act4-super", seq(6), [3, 3, 3, 3, 3, 3], true),
    left: cel("act4-super", seq(12), [3, 3, 3, 3, 3, 3], true),
    upper: cel("act4-impact", seq(0), [2, 2, 2, 3, 3, 5], false, 2),
    finish: cel("act4-impact", seq(6), [3, 3, 3, 3, 3, 5], false, 2),
  },
};
