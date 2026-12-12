import type { Fighter, Match } from "./combat";
import { mainFloorHeight } from "./arena-terrain";
import { johnnyStageMoving } from "./johnny-horse";
import { johnnySolid } from "./johnny-powers";
import { johnnyInterrupted } from "./johnny-tactics";
export type AssistKind =
  | "ricochet"
  | "ambush"
  | "launcher"
  | "predator"
  | "horseback"
  | "spiral"
  | "retreat"
  | "coach"
  | "mark"
  | "transfer"
  | "guard"
  | "recoil"
  | "double";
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
  slots: number[];
  releases: number[];
  coordinated?: boolean;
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
  slots: [],
  releases: [],
});
const needsBall = (kind: AssistKind) =>
  !["coach", "retreat", "recoil", "transfer"].includes(kind);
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
    !assistReady(f, !needsBall(kind)) ||
    johnnyInterrupted(f) ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m)
  )
    return false;
  if (kind !== "coach" && Math.abs(f.x - f.opponent!.x) > 440) return false;
  const available = s.powers.balls.filter((b) => b.phase === "available");
  if (kind === "double" && available.length !== 2) return false;
  const coordinated =
    kind === "launcher" &&
    !!s.tactics.upper?.hit &&
    f.opponent?.state === "hitstun";
  const facing = f.facing,
    target = Math.max(
      70,
      Math.min(
        1210,
        f.x +
          facing *
            (["retreat", "recoil", "guard"].includes(kind)
              ? 20
              : coordinated
                ? -20
                : -65),
      ),
    );
  if (johnnySolid(m, { x: target - 25, y: f.groundY - 130, w: 50, h: 125 }))
    return false;
  const selected = needsBall(kind)
    ? available.slice(0, kind === "double" ? 2 : 1)
    : [];
  Object.assign(a, {
    phase: "enter",
    kind,
    tick: 0,
    age: 0,
    cooldown: ["guard", "retreat", "recoil"].includes(kind) ? 210 : 170,
    cast: s.cast,
    slot: selected[0]?.slot ?? -1,
    target,
    facing,
    launched: false,
    riding: kind === "horseback",
    coordinated,
    slots: selected.map((b) => b.slot),
    releases: [],
  });
  // Preserve the user's short 155px physical approach rather than traversing the arena.
  Object.assign(s.gyro, {
    x: target - facing * 155,
    y: mainFloorHeight(m.arena, target),
    facing,
    mode: "forward",
    tick: 0,
  });
  for (const ball of selected)
    Object.assign(ball, {
      phase: "windup",
      cast: s.cast,
      age: 0,
      x: s.gyro.x,
      y: s.gyro.y - 70,
      previousX: s.gyro.x,
      previousY: s.gyro.y - 70,
      style: kind,
      hit: false,
      bounces: 0,
      crossed: false,
      crossfire: false,
      covered: false,
      pulses: [],
      zoneAge: 0,
      zoneX: 0,
      zoneY: 0,
    });
  return true;
}
export function cancelJohnnyAssist(f: Fighter) {
  const s = f.johnny;
  if (!s || s.assist.phase === "absent") return;
  for (const b of s.powers.balls)
    if (b.phase === "windup") {
      b.phase = "return";
      b.age = 0;
    }
  s.assist.phase = "exit";
  s.assist.tick = 0;
  s.gyro.mode = "backward";
}
function release(f: Fighter, slot: number, index: number) {
  const s = f.johnny!,
    a = s.assist,
    b = s.powers.balls[slot];
  if (!b || b.phase !== "windup") return;
  const hand = assistHand(f);
  Object.assign(b, {
    phase: "flight",
    x: hand.x,
    y: hand.y,
    previousX: hand.x,
    previousY: hand.y,
    age: 0,
    hit: false,
    vx:
      (a.coordinated
        ? 14.5
        : a.kind === "launcher"
          ? 8.7
          : a.kind === "ricochet"
            ? 18
            : 11.5) * a.facing,
    vy: a.coordinated
      ? -0.8
      : a.kind === "launcher"
        ? -5.5
        : a.kind === "ricochet"
          ? 1.8
          : a.kind === "mark"
            ? 5.5
            : a.kind === "double"
              ? index
                ? 1.5
                : -1.5
              : a.kind === "predator"
                ? -0.8
                : -1.4,
  });
  b.zoneX = Math.max(50, Math.min(1230, f.x + 180 * a.facing));
  b.zoneY = f.groundY - (a.kind === "ricochet" ? 51 : 65);
}
/** Every request originates from a Johnny action, never from partner AI. */
export function stepJohnnyAssist(f: Fighter, m: Match) {
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro;
  if (a.cooldown) a.cooldown--;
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
  if ((johnnyInterrupted(f) || a.age > 230) && a.phase !== "exit")
    cancelJohnnyAssist(f);
  if (a.phase === "enter") {
    const dx = a.target - g.x;
    g.mode = "forward";
    g.tick = a.tick;
    g.x += Math.sign(dx) * Math.min(Math.abs(dx), a.riding ? 23 : 19);
    if (Math.abs(g.x - a.target) < 1) {
      g.x = a.target;
      a.phase = "action";
      a.tick = 0;
    }
  } else if (a.phase === "action") {
    g.mode = ["coach", "transfer", "guard"].includes(a.kind)
      ? "cover"
      : "throw";
    g.tick = a.tick;
    if (a.kind === "transfer" && a.tick === 10) {
      const v = s.tactics.variant;
      s.tactics.transfer = {
        property:
          v === "up"
            ? "angle"
            : v === "back"
              ? "pierce"
              : v === "down"
                ? "confirm"
                : "guard",
        life: 90,
      };
      a.launched = true;
    } else if (
      ["retreat", "recoil"].includes(a.kind) &&
      a.tick >= 12 &&
      a.tick <= 16 &&
      !a.launched
    ) {
      const volume = {
        x: g.x + (a.facing > 0 ? 22 : -90),
        y: g.y - 95,
        w: 68,
        h: 65,
      };
      if (
        !johnnySolid(m, volume) &&
        m.applyCompanionContact(
          f,
          {
            startup: 0,
            active: 1,
            recovery: 0,
            damage: 18,
            stun: 13,
            blockstun: 10,
            push: 13,
            launch: -2,
            rank: 2,
            level: "mid",
            box: volume,
            cancels: [],
            hitstop: 5,
          },
          `johnnySpinRecoil:${a.cast}`,
          volume,
          a.facing,
        )
      )
        a.launched = true;
    } else if (
      !["coach", "transfer", "retreat", "recoil", "guard"].includes(a.kind)
    ) {
      for (let i = 0; i < a.slots.length; i++) {
        const at =
          a.kind === "launcher" && a.coordinated
            ? 7
            : a.kind === "ricochet"
              ? 8
              : a.kind === "double"
                ? i
                  ? 27
                  : 12
                : a.kind === "spiral"
                  ? 15
                  : 18;
        if (a.tick >= at && !a.releases.includes(i)) {
          a.releases.push(i);
          release(f, a.slots[i], i);
          a.launched = true;
        }
      }
    }
    if (a.tick > (a.kind === "double" ? 38 : a.kind === "guard" ? 28 : 30)) {
      a.phase = "recover";
      a.tick = 0;
    }
  } else if (a.phase === "recover") {
    g.mode = "cover";
    g.tick = a.tick;
    if (a.tick >= 7) {
      for (const ball of s.powers.balls)
        if (ball.phase === "windup") {
          ball.phase = "return";
          ball.age = 0;
        }
      a.phase = "exit";
      a.tick = 0;
    }
  } else if (a.phase === "exit") {
    g.mode = "backward";
    g.tick = a.tick;
    g.x -= a.facing * (a.riding ? 23 : 18);
    if (Math.abs(g.x - a.target) >= 155) {
      a.phase = "absent";
      a.tick = 0;
    }
  }
}
export function assistHand(f: Fighter) {
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro,
    t = a.coordinated ? a.tick * 2 : a.tick;
  if (a.riding) return { x: g.x + 45 * a.facing, y: g.y - 154 };
  if (a.coordinated) return { x: g.x + 54 * a.facing, y: g.y - 70 };
  if (a.kind === "launcher")
    return {
      x: g.x + (t < 8 ? -18 : t < 13 ? 8 : 35) * a.facing,
      y: g.y - (t < 8 ? 58 : t < 13 ? 86 : 115),
    };
  if (["ricochet", "predator", "retreat", "mark"].includes(a.kind))
    return {
      x: g.x + (t < 8 ? -22 : t < 13 ? 14 : 54) * a.facing,
      y: g.y - (t < 8 ? 57 : t < 13 ? 47 : 70),
    };
  return { x: g.x + (t < 10 ? 5 : 42) * a.facing, y: g.y - 83 };
}
