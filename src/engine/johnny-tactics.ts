import type { Fighter, Match } from "./combat";
import type { InputFrame, Rect } from "./types";
import { overlaps } from "./types";
import type { JohnnyShot } from "./johnny-team";
import { requestJohnnyAssist, continueJohnnyAssist } from "./johnny-assist";
import { johnnySolid, safeJohnnyExit } from "./johnny-powers";
import { mainFloorHeight } from "./arena-terrain";
import { hasMainFloor } from "./arena-layouts";
import { canJohnnyFollow } from "./johnny-combos";
import { johnnyMounted } from "./johnny-horse";

export type SpinProperty = "angle" | "guard" | "pierce" | "confirm";
export interface JohnnyTactics {
  cast: number;
  hold: number;
  direction: number;
  variant: "neutral" | "up" | "down" | "back" | "forward";
  reuse: boolean;
  recent: { nail: JohnnyShot; life: number }[];
  echoes: {
    nail: JohnnyShot;
    x: number;
    y: number;
    age: number;
    aim: number;
    direction: number;
  }[];
  mark: { x: number; y: number; life: number } | null;
  upper: {
    x: number;
    y: number;
    facing: number;
    age: number;
    cast: number;
    hit: boolean;
  } | null;
  transfer: { property: SpinProperty; life: number } | null;
  muscle: { victim: number; remaining: number; direction: number } | null;
  glide: { age: number; direction: number; cooldown: number; active: boolean };
  redirects: number;
  guards: number;
}
export const newJohnnyTactics = (): JohnnyTactics => ({
  cast: 0,
  hold: 0,
  direction: 0,
  variant: "neutral",
  reuse: false,
  recent: [],
  echoes: [],
  mark: null,
  upper: null,
  transfer: null,
  muscle: null,
  glide: { age: 0, direction: 1, cooldown: 0, active: false },
  redirects: 0,
  guards: 0,
});
const free = (f: Fighter) =>
  ["idle", "walk", "crouch", "dash", "landing"].includes(f.state);
export const johnnyInterrupted = (f: Fighter) =>
  f.health <= 0 ||
  [
    "hitstun",
    "blockstun",
    "grabbed",
    "grabbing",
    "cinematic",
    "ko",
    "getup",
    "defeat",
    "victory",
  ].includes(f.state);
const eligible = (p: JohnnyShot) =>
  !p.redirected &&
  !p.pierced &&
  !p.move.includes("InfiniteRotation") &&
  p.kind !== "holeSeed" &&
  p.kind !== "wormhole" &&
  p.kind !== "drill";
export function redirectableNail(f: Fighter) {
  const s = f.johnny;
  if (!s || !f.match || !f.opponent || s.tactics.echoes.length >= 2) return;
  const gap = Math.abs(f.opponent.x - f.x),
    x =
      s.tactics.mark?.x ??
      Math.max(
        45,
        Math.min(1235, f.x + Math.min(180, Math.max(85, gap - 60)) * f.facing),
      ),
    y = mainFloorHeight(f.match.arena, x) - (f.input.up ? 150 : 23);
  if (!validJohnnyPortal(f, x, y)) return;
  return (
    s.shots.find(eligible) ??
    s.tactics.recent.find((x) => x.life > 0 && eligible(x.nail))?.nail
  );
}
export function rememberJohnnyMiss(f: Fighter, p: JohnnyShot) {
  if (!eligible(p)) return;
  const t = f.johnny!.tactics;
  if (t.recent.some((x) => x.nail.id === p.id)) return;
  t.recent.push({ nail: { ...p }, life: 70 });
  if (t.recent.length > 3) t.recent.shift();
}
export function validJohnnyPortal(f: Fighter, x: number, y: number) {
  const m = f.match!;
  if (
    x < 45 ||
    x > 1235 ||
    Math.abs(x - f.x) > 340 ||
    !hasMainFloor(m.arena, x)
  )
    return false;
  if (johnnySolid(m, { x: x - 14, y: y - 24, w: 28, h: 48 })) return false;
  const steps = Math.ceil(Math.abs(x - f.x) / 10);
  for (let i = 1; i <= steps; i++) {
    const px = f.x + ((x - f.x) * i) / steps;
    if (
      !hasMainFloor(m.arena, px) ||
      johnnySolid(m, {
        x: px - 5,
        y: mainFloorHeight(m.arena, px) - 65,
        w: 10,
        h: 60,
      })
    )
      return false;
  }
  return true;
}
export function queueWormholeNail(
  f: Fighter,
  nail: JohnnyShot,
  x?: number,
  y?: number,
) {
  const s = f.johnny!,
    t = s.tactics,
    m = f.match!,
    gap = Math.abs(f.opponent!.x - f.x);
  const px =
    x ??
    t.mark?.x ??
    Math.max(
      45,
      Math.min(1235, f.x + Math.min(180, Math.max(85, gap - 60)) * f.facing),
    );
  const py =
    y ??
    (t.variant === "up"
      ? mainFloorHeight(m.arena, px) - 150
      : mainFloorHeight(m.arena, px) - 23);
  if (t.echoes.length >= 2 || !validJohnnyPortal(f, px, py)) return false;
  t.echoes.push({
    nail: { ...nail, redirected: true },
    x: px,
    y: py,
    age: 0,
    aim: t.variant === "up" ? 1 : t.variant === "down" ? 0 : -1,
    direction: f.facing,
  });
  if (x === undefined) t.mark = null;
  return true;
}
export function beginJohnnyTactics(f: Fighter, id: string) {
  const s = f.johnny!,
    t = s.tactics;
  t.cast = s.cast;
  t.hold = 0;
  t.direction = 0;
  t.reuse = false;
  t.variant = f.input.up ? "up" : f.input.down ? "down" : "neutral";
  if (id === "johnnyTrackingHole") {
    const source = redirectableNail(f);
    if (source && queueWormholeNail(f, source)) {
      t.reuse = true;
      s.shots = s.shots.filter((x) => x !== source);
      t.recent = t.recent.filter(
        (x) => x.nail !== source && x.nail.id !== source.id,
      );
    }
  }
}
/** Contextual manual calls use the existing combat buttons; no prompt, capture or second player. */
export function inputJohnnyTactics(f: Fighter, input: InputFrame) {
  const s = f.johnny!,
    t = s.tactics;
  if (johnnyInterrupted(f) || f.match?.capture || f.match?.cinematicActive)
    return false;
  if (
    input.down &&
    input.pressed.includes("dash") &&
    free(f) &&
    !f.airborne &&
    !johnnyMounted(f) &&
    !t.glide.cooldown &&
    f.meter >= 6
  ) {
    if (f.attack("johnnyNailGlide")) {
      t.glide = {
        age: 0,
        direction: input.direction || -f.facing,
        cooldown: 100,
        active: true,
      };
      f.buffer.clear();
      return true;
    }
  }
  if (
    f.state === "dash" &&
    input.pressed.includes("medium") &&
    s.assist.kind === "retreat" &&
    s.assist.phase === "enter"
  ) {
    const ball = s.powers.balls.find((b) => b.phase === "available");
    if (ball) {
      s.assist.kind = "guard";
      s.assist.slot = ball.slot;
      s.assist.slots = [ball.slot];
      ball.x = s.gyro.x;
      ball.previousX = ball.x;
      ball.y = s.gyro.y - 70;
      ball.previousY = ball.y;
      ball.phase = "windup";
      ball.style = "guard";
      ball.cast = s.cast;
      ball.age = 0;
      f.buffer.consume("medium");
    }
  }
  const pressed = (button: "light" | "medium" | "heavy") =>
    input.pressed.includes(button) ||
    f.buffer.actions.some(
      (a) => a.button === button && f.match!.combatFrame - a.frame <= 8,
    );
  const call = (
    button: "light" | "medium" | "heavy",
    kind: Parameters<typeof requestJohnnyAssist>[1],
  ) => {
    if (
      !pressed(button) ||
      f.meter < 8 ||
      !(s.assist.phase === "absent"
        ? requestJohnnyAssist(f, kind)
        : continueJohnnyAssist(f, kind))
    )
      return false;
    f.meter -= 8;
    f.buffer.consume(button);
    return true;
  };
  if (f.state === "attack" && f.stateFrame >= 4 && f.stateFrame <= 16) {
    if (["johnnyNailBarrage", "johnnyNailBullet"].includes(f.moveId))
      call("medium", "ricochet");
    if (f.moveId === "johnnyGoldenDrill" && pressed("light")) {
      t.variant = input.up
        ? "up"
        : input.down
          ? "down"
          : input.direction === -f.facing
            ? "back"
            : "neutral";
      call("light", "transfer");
    }
    if (f.moveId === "johnnyTrackingHole") call("medium", "mark");
    if (f.moveId === "johnnyCrossfire") {
      if (
        s.powers.balls.every(
          (b) =>
            b.phase === "available" ||
            (b.phase === "windup" && s.assist.slots.includes(b.slot)),
        ) &&
        input.pressed.includes("heavy")
      )
        call("heavy", "double");
      else call("medium", "ambush");
    }
  }
  if (t.upper?.hit && pressed("medium")) call("medium", "launcher");
  if (
    f.state === "attack" &&
    /^(stand|crouch)_/.test(f.moveId) &&
    f.hitConfirmed &&
    input.down &&
    pressed("medium")
  )
    call("medium", "launcher");
  if (
    s.assist.phase !== "absent" &&
    s.assist.phase !== "exit" &&
    s.assist.age < 145 &&
    s.assist.context === "tandem"
  ) {
    if (input.pressed.includes("light")) {
      t.variant = input.up
        ? "up"
        : input.down
          ? "down"
          : input.direction === -f.facing
            ? "back"
            : "neutral";
      call(
        "light",
        Math.abs(s.gyro.x - f.opponent!.x) < 130 ? "recoil" : "transfer",
      );
    } else if (input.pressed.includes("medium"))
      call(
        "medium",
        input.down
          ? "muscle"
          : s.powers.balls.filter(
                (b) => b.phase === "available" || b.phase === "windup",
              ).length === 2
            ? "double"
            : "launcher",
      );
    else if (
      input.pressed.includes("heavy") &&
      f.hitConfirmed &&
      canJohnnyFollow(f, "heavy")
    )
      f.attack("stand_heavy");
  } else if (
    s.assist.phase === "recover" &&
    input.down &&
    input.pressed.includes("light")
  )
    call("light", "mark");
  if (
    t.glide.active &&
    t.glide.age >= 8 &&
    t.glide.age <= 18 &&
    input.pressed.includes("light") &&
    s.nails > 0
  ) {
    const direction = t.glide.direction;
    f.setState("idle");
    f.buffer.clear();
    if (f.attack("johnnyNailBullet")) {
      t.glide.active = true;
      t.glide.direction = direction;
      t.glide.age = 9;
    }
    return true;
  }
  // One explicitly selected Barrage cancel: only emitted nails have been spent.
  if (
    f.moveId === "johnnyNailBarrage" &&
    f.state === "attack" &&
    [22, 29, 39].some((n) => Math.abs(n - f.stateFrame) <= 1) &&
    input.pressed.includes("dash")
  ) {
    f.buffer.clear();
    f.setState("throwRecover");
    return true;
  }
  return false;
}
export function stepJohnnyTactics(f: Fighter, m: Match) {
  const s = f.johnny!,
    t = s.tactics;
  t.recent = t.recent.filter((x) => --x.life > 0);
  if (t.mark && --t.mark.life <= 0) t.mark = null;
  if (t.transfer && --t.transfer.life <= 0) t.transfer = null;
  if (t.muscle) {
    const v = m.fighters[t.muscle.victim];
    if (
      --t.muscle.remaining <= 0 ||
      !v ||
      v.state !== "hitstun" ||
      v.health <= 0 ||
      johnnyInterrupted(f)
    )
      t.muscle = null;
    else if (!v.airborne) v.vx = 1.6 * t.muscle.direction;
  }
  if (t.glide.cooldown) t.glide.cooldown--;
  if (t.glide.active) {
    t.glide.age++;
    if (
      f.state !== "attack" ||
      !["johnnyNailGlide", "johnnyNailBullet"].includes(f.moveId)
    )
      t.glide.active = false;
  }
  if (johnnyInterrupted(f)) {
    t.upper = null;
    t.glide.active = false;
    // Already launched nails remain physical; unfinished portals do not produce a free shot.
    t.echoes = [];
  }
  if (f.state === "attack" && f.stateFrame <= 8 && s.cast === t.cast) {
    if (f.input.up) t.variant = "up";
    else if (f.input.down) t.variant = "down";
    const d = f.input.direction;
    t.hold = d && d === t.direction ? t.hold + 1 : d ? 1 : 0;
    t.direction = d;
    if (t.hold >= 4) t.variant = d === -f.facing ? "back" : "forward";
    if (f.moveId === "johnnyNailBullet" || f.moveId === "johnnyNailBarrage")
      s.aim = t.variant === "up" ? -1 : t.variant === "down" ? 1 : 0;
  }
  if (
    f.state === "attack" &&
    f.moveId === "johnnyWormhole" &&
    !johnnyMounted(f) &&
    f.stateFrame === 8 &&
    !s.powers.portal
  ) {
    if (t.variant === "back" || t.variant === "forward") {
      const direction = t.variant === "back" ? -f.facing : f.facing;
      s.powers.wormholeCooldown = 110;
      s.powers.portal = {
        cast: s.cast,
        fromX: f.x,
        fromY: f.y,
        toX: safeJohnnyExit(
          f,
          f.x + direction * (t.variant === "back" ? 150 : 100),
        ),
        toY: f.y,
        direction,
        up: false,
        committed: false,
      };
    } else {
      const x =
        f.x +
        f.facing *
          Math.min(100, Math.max(45, Math.abs(f.opponent!.x - f.x) - 30));
      if (validJohnnyPortal(f, x, f.y - 55))
        t.upper = {
          x,
          y: mainFloorHeight(m.arena, x),
          facing: f.facing,
          age: 0,
          cast: s.cast,
          hit: false,
        };
    }
  }
  if (t.upper) {
    const u = t.upper;
    u.age++;
    if (u.age >= 10 && u.age <= 16 && !u.hit) {
      const volume = { x: u.x - 32, y: u.y - 135, w: 64, h: 125 };
      if (
        !johnnySolid(m, volume) &&
        m.applyCompanionContact(
          f,
          {
            startup: 0,
            active: 1,
            recovery: 0,
            damage: 48,
            stun: 28,
            blockstun: 15,
            push: 4,
            launch: -8,
            rank: 3,
            level: "mid",
            box: volume,
            cancels: [],
            hitstop: 6,
          },
          `johnnyUppercut:${u.cast}`,
          volume,
          u.facing,
        )
      )
        u.hit = true;
    }
    if (u.age > 32) t.upper = null;
  }
  t.echoes = t.echoes.filter((e) => {
    e.age++;
    if (e.age < 14) return true;
    if (!validJohnnyPortal(f, e.x, e.y)) return false;
    const vx = 12.4 * e.direction,
      vy = e.aim > 0 ? 5.5 : e.aim < 0 ? -4.2 : 0;
    s.shots.push({
      ...e.nail,
      cast: s.cast,
      move: "johnnyTrackingHole",
      kind: "wormhole",
      x: e.x,
      y: e.y,
      previousX: e.x,
      previousY: e.y,
      vx,
      vy,
      direction: e.direction,
      life: 35,
      redirected: true,
      low: e.aim === 0,
    });
    t.redirects++;
    return false;
  });
}
export function driveJohnnyGlide(f: Fighter) {
  const t = f.johnny?.tactics;
  if (!t?.glide.active) return;
  if (f.moveId === "johnnyNailBullet") {
    f.vx =
      f.stateFrame < 17
        ? safeJohnnyExit(f, f.x + 2.5 * t.glide.direction) - f.x
        : 0;
    return;
  }
  const a = f.stateFrame,
    speed = a >= 5 && a < 16 ? 6.5 : a >= 16 && a < 20 ? 2 : 0;
  f.vx = safeJohnnyExit(f, f.x + speed * t.glide.direction) - f.x;
  f.vy = 0;
}
/** Explicit allow-list. No beams, supers, grabs or giant waves can be cancelled by Golden Guard. */
export function absorbJohnnyProjectile(m: Match, f: Fighter, volume: Rect) {
  const knife = m.projectiles.find(
    (p) =>
      p.owner !== f.id &&
      p.damage <= 40 &&
      !m.fighters[p.owner].data.superMoves?.[p.move]?.super &&
      overlaps(volume, {
        x: Math.min(p.x, p.x + p.vx) - 14,
        y: p.y - 4,
        w: Math.abs(p.vx) + 28,
        h: 8,
      }),
  );
  if (knife) {
    m.projectiles = m.projectiles.filter((x) => x !== knife);
    return true;
  }
  const ki = m.kiProjectiles.find(
    (p) =>
      p.owner !== f.id &&
      p.state === "flight" &&
      p.move === "ki" &&
      !p.wave &&
      overlaps(volume, {
        x: Math.min(p.x, p.x + p.vx) - p.radius,
        y: p.y - p.radius,
        w: Math.abs(p.vx) + 2 * p.radius,
        h: 2 * p.radius,
      }),
  );
  if (ki) {
    ki.state = "impact";
    ki.impactAge = 0;
    ki.vx = ki.vy = 0;
    return true;
  }
  for (const enemy of m.fighters) {
    if (enemy === f || !enemy.johnny) continue;
    const nail = enemy.johnny.shots.find(
      (p) =>
        eligible(p) &&
        overlaps(volume, {
          x: Math.min(p.x, p.x + p.vx) - 5,
          y: p.y - 5,
          w: Math.abs(p.vx) + 10,
          h: 10,
        }),
    );
    if (nail) {
      enemy.johnny.shots = enemy.johnny.shots.filter((x) => x !== nail);
      return true;
    }
  }
  return false;
}
export function interceptJohnnyProjectiles(m: Match) {
  for (const f of m.fighters) {
    const s = f.johnny;
    if (!s || johnnyInterrupted(f)) continue;
    const a = s.assist,
      g = s.gyro;
    if (
      a.kind === "guard" &&
      a.phase === "action" &&
      a.tick >= 8 &&
      a.tick <= 25 &&
      !a.launched &&
      absorbJohnnyProjectile(m, f, { x: g.x - 28, y: g.y - 125, w: 74, h: 120 })
    ) {
      a.launched = true;
      s.tactics.guards++;
      s.impacts.push({ x: g.x, y: g.y - 70, life: 16, kind: "guard" });
    }
    for (const ball of s.powers.balls)
      if (
        ball.phase === "orbit" &&
        !ball.covered &&
        absorbJohnnyProjectile(m, f, {
          x: ball.x - 12,
          y: ball.y - 12,
          w: 24,
          h: 24,
        })
      )
        ball.covered = true;
    for (const nail of s.shots)
      if (
        nail.property === "pierce" &&
        !nail.propertySpent &&
        absorbJohnnyProjectile(m, f, {
          x: nail.x - 12,
          y: nail.y - 12,
          w: 24,
          h: 24,
        })
      )
        nail.propertySpent = true;
  }
}
