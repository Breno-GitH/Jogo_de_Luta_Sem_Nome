import { johnnyScene } from "../engine/johnny-scenes";
import type { AnimationData, AnimationClip } from "./animator";
import type { Fighter } from "../engine/combat";
const row = (r: number) => Array.from({ length: 6 }, (_, i) => r * 6 + i);
const clip = (
  sheet: string,
  frames: number[],
  durations: number[],
  loop = false,
): AnimationClip => ({
  sheet: `johnny/${sheet}-v${sheet === "mount-transitions" ? 2 : 1}.png`,
  frames,
  durations,
  loop,
  ticks: 1,
});
const mounted = (r: number, durations: number[], loop = false) =>
  clip("mounted", row(r), durations, loop);
const v5 = (
  sheet: string,
  r: number,
  durations: number[],
  loop = false,
): AnimationClip => ({
  sheet: `johnny/${sheet}-v5.png`,
  frames: row(r),
  durations,
  ticks: 1,
  loop,
  frameWidth: 384,
  frameHeight: 320,
  pivot: { x: 192, y: 288 },
});
export const johnnyMountedClips: Record<string, AnimationClip> = {
  horseIdle: mounted(0, [7, 7, 7, 7, 7, 7], true),
  horseWalk: v5("mounted-motion", 0, [5, 5, 5, 5, 5, 5], true),
  horseBack: v5("mounted-rider", 3, [5, 5, 5, 5, 5, 5], true),
  horseDash: v5("mounted-motion", 1, [3, 3, 3, 3, 3, 3], true),
  horseTurn: v5("mounted-motion", 3, [2, 2, 2, 2, 2, 2]),
  horseLight: v5("mounted-rider", 0, [4, 4, 4, 5, 5, 6]),
  horseMedium: v5("mounted-strikes", 0, [8, 7, 6, 8, 8, 9]),
  horseRear: v5("mounted-strikes", 1, [9, 8, 5, 9, 9, 9]),
  horseLow: v5("mounted-strikes", 0, [7, 6, 5, 7, 7, 8]),
  horseStomp: v5("mounted-strikes", 2, [12, 12, 6, 10, 11, 11]),
  horseHeavy: v5("mounted-strikes", 3, [9, 9, 8, 9, 9, 10]),
  horseLowShot: v5("mounted-rider", 1, [5, 5, 1, 7, 7, 8]),
  horseEvasion: v5("mounted-rider", 2, [5, 5, 14, 8, 9, 9]),
  horseBullet: mounted(2, [5, 4, 1, 5, 5, 6]),
  horseBarrage: clip(
    "mounted",
    [18, 19, 20, 21, 20, 21, 20, 22, 23],
    [9, 8, 2, 5, 2, 8, 2, 10, 18],
  ),
  horseDrill: mounted(2, [11, 10, 1, 8, 8, 9]),
  horseTandem: v5("mounted-strikes", 3, [11, 11, 10, 11, 11, 12]),
  horseGuard: clip("mounted-reactions", row(0), [3, 3, 4, 5, 5, 6]),
  horseHit: clip("mounted-reactions", row(1), [4, 4, 4, 4, 4, 5]),
  horseStop: v5("mounted-motion", 3, [4, 4, 4, 4, 4, 4]),
  horseMount: clip("mount-transitions", row(0), [4, 4, 4, 4, 4, 4]),
  horseFall: clip("mount-transitions", row(1), [4, 4, 4, 4, 4, 4]),
  horseLeave: clip("mount-transitions", row(2), [4, 4, 4, 4, 4, 4]),
};
const library = (
  sheet: string,
  clips: Record<string, AnimationClip>,
): AnimationData => ({
  sheet: `johnny/${sheet}-v1.png`,
  frameWidth: sheet === "slow-dancer" ? 384 : 256,
  frameHeight: 256,
  columns: 6,
  pivot: { x: sheet === "slow-dancer" ? 192 : 128, y: 224 },
  scale: 1,
  clips,
});
export const slowDancerAnimations = library("slow-dancer", {
  trot: clip("slow-dancer", row(0), [4, 4, 4, 4, 4, 4], true),
  gallop: clip("slow-dancer", row(1), [3, 3, 3, 3, 3, 3], true),
  panic: clip("slow-dancer", row(2), [3, 3, 3, 3, 3, 3], true),
  rear: clip("slow-dancer", row(3), [2, 2, 2, 2, 2, 2]),
});
export const valkyrieAnimations = library("valkyrie", {
  gallop: v5("valkyrie-actions", 0, [3, 3, 3, 3, 3, 3], true),
  throw: v5("valkyrie-actions", 1, [6, 6, 6, 9, 6, 6]),
  exit: v5("valkyrie-actions", 2, [3, 3, 3, 3, 3, 3]),
  cavalry: v5("valkyrie-actions", 3, [4, 4, 4, 4, 4, 6]),
});
export function johnnyMountedPose(
  f: Fighter,
): { clip: string; tick: number } | undefined {
  const h = f.johnny?.horse;
  if (!h) return;
  if (h.fall > 0)
    return {
      clip: h.phase === "panic" ? "horseFall" : "horseLeave",
      tick: 24 - h.fall,
    };
  if (h.phase === "mounting") return { clip: "horseMount", tick: h.tick*24/16 };
  if (h.phase === "approach") return { clip: "idle", tick: f.stateFrame };
  if (h.phase !== "mounted") return;
  let id =
    f.state === "walk"
      ? f.vx * f.facing < 0
        ? "horseBack"
        : "horseWalk"
      : f.state === "dash"
        ? "horseDash"
        : f.state === "hitstun"
          ? "horseHit"
          : f.state === "blockstun" || f.guardIntent
            ? "horseGuard"
            : "horseIdle";
  if (h.turn > 0 && f.state !== "attack")
    return { clip: "horseTurn", tick: 10 - h.turn };
  if (f.state === "attack")
    id = /^(stand|crouch|air)_/.test(f.moveId)
      ? ((
          {
            jab: "horseLight",
            frontKick: "horseMedium",
            rearKick: "horseRear",
            lowShot: "horseLowShot",
            lowHoof: "horseLow",
            stomp: "horseStomp",
            charge: "horseHeavy",
          } as Record<string, string>
        )[h.action ?? "jab"] ?? "horseHeavy")
      : ({
          johnnyInfiniteRotation: "horseDrill",
          johnnyNailBullet: "horseBullet",
          johnnyNailBarrage: "horseBarrage",
          johnnyGoldenDrill: "horseDrill",
          johnnyGoldenTandem: "horseTandem",
          johnnyTrackingHole: "horseBullet",
          johnnyWormhole: "horseEvasion",
          johnnyCrossfire: "horseBarrage",
        }[f.moveId] ?? "horseIdle");
  const tick=f.moveId==='johnnyTrackingHole' ? f.stateFrame<16 ? f.stateFrame*9/16 : 9+f.stateFrame-16 : f.stateFrame;
  return { clip: id, tick };
}
export function johnnyBodyYOffset(f: Fighter) {
  const scene = f.match && johnnyScene(f.match);
  if (scene) return 0;
  if (
    f.state === "attack" &&
    f.moveId === "johnnyInfiniteRotation" &&
    !f.johnny?.field.lesson?.mounted
  ) {
    const t = f.stateFrame;
    return t >= 24 && t < 44 ? -Math.sin(((t - 24) / 20) * Math.PI) * 42 : 0;
  }
  const spatial=f.johnny?.field.network?.self;
  if(spatial?.mode === "transfer" && f.state === "attack" && spatial.age >= 16 && spatial.age < 40) return spatial.age<28?(spatial.age-16)*6:(40-spatial.age)*6;
  const h = f.johnny?.horse;
  return !h
    ? 0
    : h.fall
      ? (-70 * h.fall) / 24
      : h.phase === "mounting"
        ? (-70 * h.tick) / 16
        : 0;
}
