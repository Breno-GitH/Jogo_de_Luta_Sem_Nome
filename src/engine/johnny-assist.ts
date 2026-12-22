import type { Fighter, Match } from "./combat";
import {johnnyGyroSpinPose} from './johnny-spin-poses';
import {stepJohnnyGyroVisit} from './johnny-gyro-arsenal';
import { mainFloorHeight } from "./arena-terrain";
import { johnnyStageMoving } from "./johnny-horse";
import { johnnySolid } from "./johnny-powers";
import { johnnyInterrupted } from "./johnny-tactics";
import { hasMainFloor } from "./arena-layouts";
export type AssistKind =
  | "spinRicochet"
  | "ground"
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
  | "double"
  | SupportKind;
export type SupportKind = "tea" | "mount" | "muscle" | "cavalry";
export interface JohnnyAssist {
  delay?: number;
  phase: "absent" | "enter" | "action" | "recover" | "exit";
  kind: AssistKind | SupportKind;
  actions: number;
  sequence: number;
  originCast?: number;
  context: "tandem" | "other";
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
  actions: 0,
  sequence: 0,
  context: "other",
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
const needsBall = (kind: AssistKind | SupportKind) =>
  ![
    "coach",
    "retreat",
    "recoil",
    "transfer",
    "tea",
    "mount",
    "cavalry",
  ].includes(kind);
export function assistReady(f: Fighter, coach = false) {
  const s = f.johnny;
  return !!(
    s &&
    s.assist.phase === "absent" &&
    !s.assist.cooldown &&
    (coach || s.powers.balls.some((b) => b.phase === "available"))
  );
}
export function requestJohnnyAssist(
  f: Fighter,
  kind: AssistKind | SupportKind,
) {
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
  const available = s.powers.balls.filter((b) => b.phase === "available");
  if (kind === "double" && available.length !== 2) return false;
  const coordinated = false;
  const facing = f.facing;
  let target = Math.max(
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
  if (["ground", "spinRicochet", "spiral", "double"].includes(kind)) {
    const gap = Math.abs(f.opponent!.x - f.x),
      range = s.field.coverage <= 110 ? 20 : s.field.coverage >= 300 ? 140 : 75;
    const candidate = Math.max(
      70,
      Math.min(1210, f.x + facing * Math.max(0, Math.min(range, gap - 95))),
    );
    if (
      hasMainFloor(m.arena, candidate) &&
      !johnnySolid(m, { x: candidate - 25, y: f.groundY - 130, w: 50, h: 125 })
    )
      target = candidate;
  }
  if (johnnySolid(m, { x: target - 25, y: f.groundY - 130, w: 50, h: 125 }))
    return false;
  const selected = needsBall(kind)
    ? available.slice(0, kind === "double" || kind === "ricochet" && f.moveId === "johnnyNailBarrage" ? 2 : 1)
    : [];
  Object.assign(a, {
    phase: "enter",
    kind,
    tick: 0,
    age: 0,
    cooldown: ["guard", "retreat"].includes(kind) ? 100 : 90,
    cast: ++a.sequence,
    originCast:s.cast,
    actions: 1,
    context: f.moveId === "johnnyGoldenTandem" ? "tandem" : "other",
    slot: selected[0]?.slot ?? -1,
    target,
    facing,
    launched: false,
    riding: kind === "horseback" || kind === "cavalry",
    coordinated,
    delay: 0,
    slots: selected.map((b) => b.slot),
    releases: [],
  });
  // Preserve the user's short 155px physical approach rather than traversing the arena.
  Object.assign(s.gyro, {
    x: target - facing * (["recoil","transfer"].includes(kind) ? 54 : 155),
    y: mainFloorHeight(m.arena, target),
    facing,
    mode: "forward",
    tick: 0,
  });
  for (const ball of selected)
    Object.assign(ball, {
      phase: "windup",
      cast: a.cast,
      sourceCast: s.cast,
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
      projectilesStopped: 0,
      pulses: [],
      returnArmed: false,
      returnAge: 0,
      returnHit: false,
      returnVia: undefined,
      spinBudget: undefined,
      arsenal: undefined,
      nailRedirected: false,
      banked: false,
      zoneAge: 0,
      zoneX: 0,
      zoneY: 0,
    });
  return true;
}
/** A new player decision inside one bounded visit; never a second Gyro or automatic follow-up. */
export function continueJohnnyAssist(
  f: Fighter,
  kind: AssistKind | SupportKind,
) {
  const s = f.johnny!,
    a = s.assist,
    m = f.match;
  if (
    !m ||
    johnnyInterrupted(f) ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m) ||
    a.phase === "absent" ||
    a.phase === "exit" ||
    a.age > 180 ||
    Math.abs(s.gyro.x - f.x) > 260
  )
    return false;
  const selecting =
    !a.launched && !a.releases.length && (a.phase === "enter" || a.tick < 10);
  if (
    !selecting &&
    (!["action", "recover"].includes(a.phase) ||
      (a.phase === "action" && a.tick < 20) ||
      a.actions >= 3)
  )
    return false;
  if (needsBall(kind)) {
    const candidates = s.powers.balls.filter(
      (b) =>
        b.phase === "available" ||
        (selecting && b.phase === "windup" && a.slots.includes(b.slot)),
    );
    if (candidates.length < (kind === "double" ? 2 : 1)) return false;
  }
  if (selecting)
    for (const b of s.powers.balls)
      if (b.phase === "windup" && a.slots.includes(b.slot))
        b.phase = "available";
  const balls = needsBall(kind)
    ? s.powers.balls
        .filter((b) => b.phase === "available")
        .slice(0, kind === "double" || kind === "ricochet" && f.moveId === "johnnyNailBarrage" ? 2 : 1)
    : [];
  a.kind = kind;
  a.cast = ++a.sequence;
  a.slots = balls.map((b) => b.slot);
  a.slot = balls[0]?.slot ?? -1;
  a.releases = [];
  a.launched = false;
  a.coordinated = kind === "launcher" && f.opponent?.state === "hitstun";
  a.riding =
    kind === "horseback" ||
    kind === "cavalry" ||
    (s.horse.phase === "mounted" && a.riding);
  if (!selecting) {
    a.actions++;
    a.phase = "action";
    a.tick = 0;
  }
  a.cooldown = Math.max(a.cooldown, 55);
  for (const b of balls)
    Object.assign(b, {
      spinBudget: undefined,
      arsenal: undefined,
      phase: "windup",
      age: 0,
      x: s.gyro.x,
      y: s.gyro.y - 70,
      previousX: s.gyro.x,
      previousY: s.gyro.y - 70,
      cast: a.cast,
      sourceCast: s.cast,
      style: kind,
      hit: false,
      bounces: 0,
      crossed: false,
      crossfire: false,
      covered: false,
      projectilesStopped: 0,
      pulses: [],
      returnArmed: false,
      returnAge: 0,
      returnHit: false,
      returnVia: undefined,
      nailRedirected: false,
      banked: false,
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
          ? a.context === "tandem"
            ? 12
            : 8.7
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
  b.zoneX = Math.max(50, Math.min(1230, f.x + s.field.coverage * a.facing));
  if (a.kind === "ground") {
    b.y = f.groundY - 22;
    b.previousY = b.y;
    b.vy = 0;
  }
  if (a.kind === "double" && s.field.ballBank) {
    b.vx = (index ? 22 : 6) * a.facing;
    b.vy = 0;
    b.y = f.groundY - 65;
    b.previousY = b.y;
  }
  b.zoneY = f.groundY - (a.kind === "ricochet" ? 51 : 65);
  if(a.kind === "ricochet"){
    b.zoneX += index*50*a.facing;b.zoneY -= index*30;
    const travel=Math.max(1,Math.abs((b.zoneX-b.x)/b.vx));
    b.vy=(b.zoneY-b.y-.06*travel*(travel-1))/travel;
  }
}
/** Every request originates from a Johnny action, never from partner AI. */
export function stepJohnnyAssist(f: Fighter, m: Match) {
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro;
  if (a.cooldown) a.cooldown--;
  if(stepJohnnyGyroVisit(f,m))return;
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
    const next =
      g.x + Math.sign(dx) * Math.min(Math.abs(dx), a.riding ? 23 : 19);
    if (
      next >= 45 &&
      next <= 1235 &&
      (!hasMainFloor(m.arena, next) ||
        johnnySolid(m, { x: next - 23, y: g.y - 120, w: 46, h: 115 }))
    ) {
      cancelJohnnyAssist(f);
      return;
    }
    g.x = next;
    if (next >= 45 && next <= 1235) g.y = mainFloorHeight(m.arena, next);
    if (Math.abs(g.x - a.target) < 1) {
      g.x = a.target;
      a.phase = "action";
      a.tick = 0;
    }
  } else if (a.phase === "action") {
    if (a.riding && a.kind !== "cavalry" && a.tick >= 7 && a.tick < 28) {
      const next = g.x + 2.2 * a.facing;
      const volume = {
        x: Math.min(next, g.x) - 60,
        y: g.y - 110,
        w: Math.abs(next - g.x) + 120,
        h: 105,
      };
      if (
        next > 70 &&
        next < 1210 &&
        hasMainFloor(m.arena, next - 60) &&
        hasMainFloor(m.arena, next + 60) &&
        !johnnySolid(m, volume)
      ) {
        g.x = next;
        g.y = mainFloorHeight(m.arena, next);
      }
    }
    g.mode = ["coach", "transfer", "guard"].includes(a.kind)
      ? "cover"
      : "throw";
    g.tick = a.tick;
    if (a.kind === "transfer" && a.tick === 8) {
      const v = s.tactics.variant;
      s.tactics.transfer = {
        property:
          v === "up"
            ? "angle"
            : v === "back"
              ? "pierce"
              : v === "down"
                ? "confirm"
                : "stabilize",
        life: 90,
      };
      a.launched = true;
    } else if (a.kind === "cavalry") {
      if (a.tick >= 7 && a.tick < 26) {
        const next = g.x + 6.2 * a.facing,
          volume = {
            x: Math.min(g.x, next) - 60,
            y: g.y - 110,
            w: Math.abs(next - g.x) + 120,
            h: 105,
          };
        if (
          !hasMainFloor(m.arena, next - 60) ||
          !hasMainFloor(m.arena, next + 60) ||
          johnnySolid(m, volume)
        ) {
          a.phase = "recover";
          a.tick = 0;
        } else {
          g.x = next;
          if (
            a.tick >= 12 &&
            !a.launched &&
            m.applyCompanionContact(
              f,
              {
                startup: 0,
                active: 1,
                recovery: 0,
                damage: 28,
                stun: 20,
                blockstun: 12,
                push: 7,
                launch: -3,
                rank: 2,
                level: "mid",
                box: volume,
                cancels: [],
                hitstop: 5,
              },
              `johnnyCavalry:${a.cast}`,
              volume,
              a.facing,
            )
          )
            a.launched = true;
        }
      }
    } else if (
      ["retreat", "recoil"].includes(a.kind) &&
      a.tick >= (a.kind === "recoil" ? 5 : 10) &&
      a.tick <= (a.kind === "recoil" ? 9 : 15) &&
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
            damage: 36,
            meterGain: 3,
            stun: 18,
            blockstun: 10,
            push: 17,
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
      ![
        "coach",
        "transfer",
        "retreat",
        "recoil",
        "guard",
        "tea",
        "mount",
        "cavalry",
      ].includes(a.kind)
    ) {
      for (let i = 0; i < a.slots.length; i++) {
        const at =
          a.kind === "launcher" && a.coordinated
            ? 7
            : a.kind === "ricochet"
              ? 8+i*2
              : a.kind === "double"
                ? i
                  ? 27
                  : 12
                : a.kind === "spiral"
                  ? 15
                  : 18;
        if (a.tick >= at + (a.delay ?? 0) && !a.releases.includes(i)) {
          a.releases.push(i);
          release(f, a.slots[i], i);
          a.launched = true;
        }
      }
    }
    if (a.tick > (a.kind === "double" ? 46 : a.kind === "spiral" ? 64 : a.kind === "guard" ? 28 : ["tea","mount","coach"].includes(a.kind) ? 22 : 38)) {
      a.phase = "recover";
      a.tick = 0;
    }
  } else if (a.phase === "recover") {
    g.mode = "cover";
    g.tick = a.tick;
    if (
      a.tick >=
      (a.context === "tandem" && a.actions < 3 && a.age < 180 ? 36 : 7)
    ) {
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
  const spinPose=johnnyGyroSpinPose(f);if(spinPose)return spinPose.hand;
  const s = f.johnny!,
    a = s.assist,
    g = s.gyro,
    t = a.coordinated ? a.tick * 2 : a.tick;
  if (a.riding) return { x: g.x + 45 * a.facing, y: g.y - 154 };
  const order=s.arsenal.gyro.visit?.order;
  if(order)return {x:g.x+(order.kind==='deception'?(order.age<12?-15:60):order.kind==='puppeteer'?20:45)*a.facing,y:g.y-(order.kind==='deception'?75:83)};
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
