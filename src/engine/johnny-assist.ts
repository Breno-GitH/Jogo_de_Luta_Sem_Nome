import type { Fighter, Match } from "./combat";
import { mainFloorHeight } from "./arena-terrain";
import { johnnyMounted, johnnyStageMoving } from "./johnny-horse";
import { johnnySolid } from "./johnny-powers";
export type AssistKind =
  | "ricochet"
  | "ambush"
  | "launcher"
  | "predator"
  | "horseback"
  | "spiral"
  | "retreat"
  | "coach";
export interface JohnnyAssist {
  phase: "absent" | "enter" | "action" | "recover" | "exit";
  kind: AssistKind;
  tick: number;
  age: number;
  cooldown: number;
  cast: number;
  slot: number;
  target: number;
  facing: number;
  launched: boolean;
  riding: boolean;
}
export const newJohnnyAssist = (): JohnnyAssist => ({
  phase: "absent",
  kind: "ricochet",
  tick: 0,
  age: 0,
  cooldown: 0,
  cast: 0,
  slot: -1,
  target: 0,
  facing: 1,
  launched: false,
  riding: false,
});
const interrupted = (f: Fighter) =>
  f.health <= 0 ||
  [
    "hitstun",
    "blockstun",
    "grabbed",
    "grabbing",
    "ko",
    "getup",
    "defeat",
    "victory",
    "cinematic",
  ].includes(f.state);
export function assistReady(f: Fighter, coach = false) {
  const s = f.johnny;
  return !!(
    s &&
    s.assist.phase === "absent" &&
    !s.assist.cooldown &&
    (coach || s.powers.balls.some((b) => b.phase === "available"))
  );
}
export function requestJohnnyAssist(f: Fighter, kind: AssistKind) {
  const s = f.johnny!,
    m = f.match,
    a = s.assist;
  if (
    !m ||
    !assistReady(f, kind === "coach") ||
    interrupted(f) ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m)
  )
    return false;
  if (kind !== "coach" && Math.abs(f.x - f.opponent!.x) > 440) return false;
  const facing = f.facing,
    target = Math.max(
      90,
      Math.min(1190, f.x - facing * (kind === "retreat" ? 8 : 65)),
    );
  if (johnnySolid(m, { x: target - 25, y: f.groundY - 130, w: 50, h: 125 }))
    return false;
  const ball =
    kind === "coach"
      ? undefined
      : s.powers.balls.find((b) => b.phase === "available");
  Object.assign(a, {
    phase: "enter",
    kind,
    tick: 0,
    age: 0,
    cooldown: kind === "retreat" ? 210 : 170,
    cast: s.cast,
    slot: ball?.slot ?? -1,
    target,
    facing,
    launched: false,
    riding: kind === "horseback",
  });
  const g = s.gyro;
  // Start just outside Johnny's immediate reach instead of crossing 1280px.
  // The 155px approach still has a visible dash and deterministic startup.
  g.x = target - facing * 155;
  g.y = mainFloorHeight(m.arena, target);
  g.facing = facing;
  g.mode = "forward";
  g.tick = 0;
  if (ball)
    Object.assign(ball, {
      phase: "windup",
      cast: s.cast,
      age: 0,
      x: g.x,
      y: g.y - 70,
      previousX: g.x,
      previousY: g.y - 70,
      style: kind,
      hit: false,
      bounces: 0,
      crossed: false,
      crossfire: false,
    });
  return true;
}
export function cancelJohnnyAssist(f: Fighter) {
  const s = f.johnny;
  if (!s) return;
  const a = s.assist;
  if (a.phase === "absent") return;
  for (const b of s.powers.balls)
    if (b.phase === "windup") {
      b.phase = "return";
      b.age = 0;
    }
  a.phase = "exit";
  a.tick = 0;
  s.gyro.mode = "backward";
}
/** The caller is a Johnny move/backdash, never an independent partner AI. */
export function stepJohnnyAssist(f: Fighter, m: Match) {
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro;
  if (a.cooldown > 0) a.cooldown--;
  if (
    f.state === "dash" &&
    f.dashDirection === -f.facing &&
    f.stateFrame <= 1 &&
    Math.abs(f.x - f.opponent!.x) < 360 &&
    f.meter >= 8 &&
    requestJohnnyAssist(f, "retreat")
  )
    f.meter -= 8;
  if (a.phase === "absent") return;
  a.age++;
  a.tick++;
  g.facing = a.facing;
  if (interrupted(f) && a.phase !== "exit") cancelJohnnyAssist(f);
  if (a.age > 240 && a.phase !== "exit") cancelJohnnyAssist(f);
  if (a.phase === "enter") {
    const dx = a.target - g.x;
    g.mode = "forward";
    g.tick = a.tick;
    g.x += Math.sign(dx) * Math.min(Math.abs(dx), a.riding ? 23 : 19);
    if (Math.abs(dx) < 20) {
      g.x = a.target;
      a.phase = "action";
      a.tick = 0;
    }
  } else if (a.phase === "action") {
    g.mode = a.kind === "coach" ? "cover" : "throw";
    g.tick = a.tick;
    if (a.tick >= (a.kind === "spiral" ? 20 : 18) && !a.launched) {
      a.launched = true;
      const b = s.powers.balls[a.slot];
      if (b && b.phase === "windup") {
        const hand = assistHand(f);
        Object.assign(b, {
          phase: "flight",
          x: hand.x,
          y: hand.y,
          previousX: hand.x,
          previousY: hand.y,
          age: 0,
          hit: false,
          vx: (a.kind === "launcher" ? 8.7 : 11.5) * a.facing,
          vy:
            a.kind === "launcher"
              ? -5.5
              : a.kind === "ricochet"
                ? 3.2
                : a.kind === "predator"
                  ? -0.8
                  : -1.4,
        });
      }
    }
    if (a.tick > (a.kind === "coach" ? 35 : 30)) {
      a.phase = "recover";
      a.tick = 0;
    }
  } else if (a.phase === "recover") {
    g.mode = "cover";
    g.tick = a.tick;
    if (a.tick >= 10 && s.powers.balls.every((b) => b.phase === "available")) {
      a.phase = "exit";
      a.tick = 0;
    }
  } else if (a.phase === "exit") {
    // Return targets remain physical while Gyro withdraws; no invisible replacement balls.
    g.mode = "backward";
    g.tick = a.tick;
    if (s.powers.balls.some((b) => b.phase !== "available")) return;
    g.x -= a.facing * (a.riding ? 23 : 18);
    // A short 155px withdrawal closes the assist instead of keeping Gyro
    // on screen until he traverses the full stage.
    if (Math.abs(g.x - a.target) >= 155) {
      a.phase = "absent";
      a.tick = 0;
      g.x = a.facing === 1 ? -100 : 1380;
    }
  }
}
export function assistHand(f: Fighter) {
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro,
    t = a.tick;
  if (a.riding) return { x: g.x + 45 * a.facing, y: g.y - 154 };
  if (a.kind === "launcher")
    return {
      x: g.x + (t < 8 ? -18 : t < 13 ? 8 : 35) * a.facing,
      y: g.y - (t < 8 ? 58 : t < 13 ? 86 : 115),
    };
  if (["ricochet", "predator", "retreat"].includes(a.kind))
    return {
      x: g.x + (t < 8 ? -22 : t < 13 ? 14 : 54) * a.facing,
      y: g.y - (t < 8 ? 57 : t < 13 ? 47 : 70),
    };
  return { x: g.x + (t < 10 ? 5 : 42) * a.facing, y: g.y - 83 };
}
