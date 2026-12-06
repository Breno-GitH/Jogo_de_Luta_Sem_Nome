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
export const johnnyMountedClips: Record<string, AnimationClip> = {
  horseIdle: mounted(0, [7, 7, 7, 7, 7, 7], true),
  horseWalk: mounted(1, [4, 4, 4, 4, 4, 4], true),
  horseDash: mounted(1, [2, 2, 2, 2, 2, 2], true),
  horseLight: mounted(2, [6, 4, 1, 6, 6, 6]),
  horseMedium: mounted(3, [9, 9, 7, 1, 13, 14]),
  horseHeavy: mounted(4, [9, 9, 8, 9, 9, 10]),
  horseBullet: mounted(2, [6, 6, 1, 8, 8, 8]),
  horseBarrage: clip(
    "mounted",
    [18, 19, 20, 21, 20, 21, 22, 23],
    [10, 9, 7, 7, 3, 4, 11, 13],
  ),
  horseDrill: mounted(2, [14, 13, 1, 12, 12, 12]),
  horseTandem: mounted(3, [12, 11, 5, 4, 16, 19]),
  horseGuard: clip("mounted-reactions", row(0), [3, 3, 4, 5, 5, 6]),
  horseHit: clip("mounted-reactions", row(1), [4, 4, 4, 4, 4, 5]),
  horseStop: clip("mounted-reactions", row(2), [4, 4, 4, 4, 4, 4]),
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
  gallop: clip("valkyrie", row(0), [3, 3, 3, 3, 3, 3], true),
  throw: clip("valkyrie", row(1), [5, 5, 5, 5, 5, 5]),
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
  if (h.phase === "mounting") return { clip: "horseMount", tick: h.tick };
  if (h.phase === "approach") return { clip: "idle", tick: f.stateFrame };
  if (h.phase !== "mounted") return;
  let id =
    f.state === "walk"
      ? "horseWalk"
      : f.state === "dash"
        ? "horseDash"
        : f.state === "hitstun"
          ? "horseHit"
          : f.state === "blockstun" || f.guardIntent
            ? "horseGuard"
            : "horseIdle";
  if (f.state === "attack")
    id = /^(stand|crouch|air)_/.test(f.moveId)
      ? f.moveId.endsWith("light")
        ? "horseLight"
        : f.moveId.endsWith("medium")
          ? "horseMedium"
          : "horseHeavy"
      : ({
          johnnyInfiniteRotation: "horseDrill",
          johnnyNailBullet: "horseBullet",
          johnnyNailBarrage: "horseBarrage",
          johnnyGoldenDrill: "horseDrill",
          johnnyGoldenTandem: "horseTandem",
        }[f.moveId] ?? "horseIdle");
  return { clip: id, tick: f.stateFrame };
}
export function johnnyBodyYOffset(f: Fighter) {
  const scene = f.match && johnnyScene(f.match);
  if (scene) {
    if (
      scene.owner !== f.id ||
      scene.route !== "super" ||
      scene.mounted ||
      scene.phase !== "action"
    )
      return 0;
    if (scene.age >= 40 && scene.age < 65) return (-70 * (scene.age - 40)) / 25;
    if (scene.age >= 198 && scene.age < 222)
      return (-70 * (222 - scene.age)) / 24;
    return 0;
  }
  const h = f.johnny?.horse;
  return !h
    ? 0
    : h.fall
      ? (-70 * h.fall) / 24
      : h.phase === "mounting"
        ? (-70 * h.tick) / 24
        : 0;
}
