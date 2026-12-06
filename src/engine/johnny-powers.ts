import type { Fighter, Match } from "./combat";
import type { Rect, Move } from "./types";
import { overlaps } from "./types";
import { hasMainFloor } from "./arena-layouts";
import { mainFloorHeight, resolveArenaObstacles } from "./arena-terrain";
import { johnnyTechniques, isJohnnySpecial } from "./johnny-specials";
import type { JohnnyShot } from "./johnny-team";
import {
  mountedJohnnyAttack,
  johnnyMounted,
  mountedNailVector,
} from "./johnny-horse";

export interface SteelBall {
  slot: 0 | 1;
  phase:
    "available" | "windup" | "flight" | "return" | "recovery" | "cinematic";
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  vx: number;
  vy: number;
  age: number;
  bounces: number;
  cast: number;
  hit: boolean;
  crossed: boolean;
  crossfire: boolean;
}
export interface TrackingHole {
  id: number;
  x: number;
  y: number;
  origin: number;
  age: number;
  direction: number;
  life: number;
}
export interface JohnnyPortal {
  cast: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  direction: number;
  up: boolean;
  committed: boolean;
}
export interface JohnnyPowers {
  balls: [SteelBall, SteelBall];
  holes: TrackingHole[];
  portal: JohnnyPortal | null;
  crossfire: {
    x: number;
    y: number;
    entryX: number;
    direction: number;
    life: number;
  } | null;
  tusk: {
    act: 1 | 2 | 3 | 4;
    mode: "idle" | "appear" | "cast" | "withdraw";
    tick: number;
    life: number;
  } | null;
  cast: { serial: number; move: string; released: number[]; ball: boolean };
  wormholeCooldown: number;
  tandemCooldown: number;
  tandem: { remaining: number; bonusLeft: number };
}
export function newJohnnyPowers(): JohnnyPowers {
  const ball = (slot: 0 | 1): SteelBall => ({
    slot,
    phase: "available",
    x: 0,
    y: 0,
    previousX: 0,
    previousY: 0,
    vx: 0,
    vy: 0,
    age: 0,
    bounces: 0,
    cast: 0,
    hit: false,
    crossed: false,
    crossfire: false,
  });
  return {
    balls: [ball(0), ball(1)],
    holes: [],
    portal: null,
    crossfire: null,
    tusk: null,
    cast: { serial: 0, move: "", released: [], ball: false },
    wormholeCooldown: 0,
    tandemCooldown: 0,
    tandem: { remaining: 0, bonusLeft: 0 },
  };
}
const clamp = (x: number) => Math.max(45, Math.min(1235, x));
const round = (n: number) => Math.round(n * 256) / 256;
export function ballHome(f: Fighter, slot: 0 | 1) {
  const g = f.johnny!.gyro;
  return { x: g.x + g.facing * (slot === 0 ? -7 : 20), y: g.y - 58 };
}
export function gyroReleaseHand(f: Fighter) {
  const g = f.johnny!.gyro,
    t = g.mode === "throw" ? g.tick : 99;
  const [x, y] =
    t < 4
      ? [0, -65]
      : t < 9
        ? [-28, -88]
        : t < 13
          ? [-26, -123]
          : t < 17
            ? [53, -87]
            : t < 24
              ? [65, -87]
              : [28, -76];
  return { x: g.x + g.facing * x, y: g.y + y };
}
export function johnnySolid(match: Match, volume: Rect) {
  return (
    match.companionObstacle(volume) ||
    match.arena.terrain.some(
      (t) =>
        [
          "lamp",
          "beam",
          "rubble",
          "market-wreck",
          "patio-wreck",
          "awning-wreck",
          "naval-debris",
        ].includes(t.kind) &&
        t.h > 40 &&
        overlaps(volume, { x: t.x, y: t.y - t.h, w: t.w, h: t.h }),
    )
  );
}
export function safeJohnnyExit(f: Fighter, requested: number) {
  const match = f.match;
  if (!match) return clamp(requested);
  let valid = f.x;
  const target = clamp(requested),
    distance = target - f.x,
    steps = Math.max(1, Math.ceil(Math.abs(distance) / 7));
  for (let i = 1; i <= steps; i++) {
    const next = f.x + (distance * i) / steps;
    if (
      !hasMainFloor(match.arena, next - 37) ||
      !hasMainFloor(match.arena, next + 37)
    )
      break;
    const probe = Object.create(f) as Fighter;
    probe.x = next;
    probe.y = f.y;
    probe.vx = 0;
    resolveArenaObstacles(match.arena, probe, valid);
    const body = probe.pushbox();
    if (
      Math.abs(probe.x - next) > 0.01 ||
      johnnySolid(match, body) ||
      overlaps(body, f.opponent!.pushbox())
    )
      break;
    valid = next;
  }
  return round(valid);
}
export function beginJohnnyPower(f: Fighter, id: string) {
  const s = f.johnny!,
    p = s.powers;
  p.cast = { serial: s.cast, move: id, released: [], ball: false };
  const wantsBall =
    ["johnnyNailBarrage", "johnnyCrossfire", "johnnyGoldenTandem"].includes(
      id,
    ) ||
    (p.tandem.remaining > 0 &&
      p.tandem.bonusLeft > 0 &&
      /^(stand|crouch|air)_/.test(id));
  if (wantsBall) {
    const ball = p.balls.find((b) => b.phase === "available");
    if (ball) {
      const home = ballHome(f, ball.slot);
      Object.assign(ball, {
        phase: "windup",
        x: home.x,
        y: home.y,
        cast: s.cast,
        age: 0,
      });
    }
  }
  if (id === "johnnyTea") return;
  const act = isJohnnySpecial(id) ? johnnyTechniques[id].act : 1;
  p.tusk = { act, mode: "appear", tick: 0, life: 65 };
  if (id === "johnnyWormhole") {
    const direction = f.input.direction === -f.facing ? -f.facing : f.facing;
    p.portal = {
      cast: s.cast,
      fromX: f.x,
      fromY: f.y,
      toX: safeJohnnyExit(f, f.x + direction * 180),
      toY: f.y,
      direction,
      up: !!f.input.up,
      committed: false,
    };
    p.wormholeCooldown = 110;
  }
  if (id === "johnnyCrossfire")
    p.crossfire = {
      entryX: f.x + 30 * f.facing,
      x: safeJohnnyExit(f, f.x + 180 * f.facing),
      y: f.y - 49,
      direction: f.facing,
      life: 76,
    };
}
function throwSteelBall(f: Fighter, crossfire = false) {
  const s = f.johnny!,
    p = s.powers,
    ball = p.balls.find((b) => b.phase === "windup" && b.cast === s.cast);
  if (!ball) return false;
  const g = s.gyro,
    hand = gyroReleaseHand(f);
  Object.assign(ball, {
    phase: "flight",
    x: hand.x,
    y: hand.y,
    previousX: hand.x,
    previousY: hand.y,
    vx: 12 * g.facing,
    vy: -0.5,
    age: 0,
    bounces: 0,
    cast: s.cast,
    hit: false,
    crossed: false,
    crossfire,
  });
  return true;
}
export function spawnTrackingHole(f: Fighter, x: number) {
  const p = f.johnny!.powers,
    m = f.match!;
  if (p.holes.length >= 2 || !hasMainFloor(m.arena, x) || x < 40 || x > 1240)
    return;
  p.holes.push({
    id: f.johnny!.cast,
    x,
    y: mainFloorHeight(m.arena, x),
    origin: x,
    age: 0,
    direction: f.facing,
    life: 125,
  });
}
function firePowerNail(f: Fighter, id: string, index: number) {
  const s = f.johnny!,
    p = s.powers,
    portal = p.crossfire;
  const kind =
    id === "johnnyTrackingHole"
      ? "holeSeed"
      : id === "johnnyGoldenDrill"
        ? "drill"
        : id === "johnnyCrossfire"
          ? "crossfire"
          : "nail";
  const x =
    kind === "crossfire" && portal
      ? portal.x + f.facing * 32
      : f.x + f.facing * (johnnyMounted(f) ? 50 : 36);
  const y =
    kind === "crossfire" && portal
      ? portal.y
      : f.y - (johnnyMounted(f) ? 145 : 51);
  const speed = kind === "drill" ? 15 : 13;
  s.shots.push({
    id: s.cast * 10 + index,
    cast: s.cast,
    move: id,
    kind,
    x,
    y,
    previousX: x,
    direction: f.facing,
    ...(johnnyMounted(f)
      ? mountedNailVector(f, x, y, speed)
      : { vx: speed * f.facing, vy: kind === "holeSeed" ? 5.2 : 0 }),
    life: kind === "drill" ? 38 : 40,
  });
}
export function stepJohnnyPowers(f: Fighter, match: Match) {
  const s = f.johnny!,
    p = s.powers;
  if (p.wormholeCooldown > 0) p.wormholeCooldown--;
  if (p.tandemCooldown > 0) p.tandemCooldown--;
  if (p.tandem.remaining > 0) p.tandem.remaining--;
  const active =
    f.state === "attack" &&
    p.cast.serial === s.cast &&
    p.cast.move === f.moveId;
  if (active && isJohnnySpecial(f.moveId)) {
    const t = johnnyTechniques[f.moveId];
    if (f.moveId !== "johnnyNailBullet")
      for (let i = 0; i < t.releases.length; i++) {
        if (f.stateFrame >= t.releases[i] && !p.cast.released.includes(i)) {
          p.cast.released.push(i);
          firePowerNail(f, f.moveId, i);
        }
      }
    if (
      f.moveId === "johnnyGoldenTandem" &&
      f.stateFrame >= t.startup &&
      !p.cast.released.includes(99)
    ) {
      p.cast.released.push(99);
      p.tandem = { remaining: 240, bonusLeft: 4 };
      p.tandemCooldown = 720;
    }
    if (
      !p.cast.ball &&
      f.stateFrame >= t.startup + 4 &&
      ["johnnyNailBarrage", "johnnyCrossfire", "johnnyGoldenTandem"].includes(
        f.moveId,
      )
    ) {
      p.cast.ball = true;
      throwSteelBall(f, f.moveId === "johnnyCrossfire");
    }
  }
  if (
    active &&
    p.tandem.remaining > 0 &&
    p.tandem.bonusLeft > 0 &&
    !p.cast.ball &&
    /^(stand|crouch|air)_/.test(f.moveId) &&
    f.stateFrame >= (f.move?.startup ?? 999) + 4
  ) {
    p.cast.ball = true;
    if (throwSteelBall(f)) p.tandem.bonusLeft--;
  }
  if (p.portal) {
    const q = p.portal;
    if (!active || f.moveId !== "johnnyWormhole") {
      p.portal = null;
    } else {
      f.vx = 0;
      if (f.stateFrame >= 12 && f.stateFrame < 24) f.vy = 0;
      if (f.stateFrame < 11) {
        q.direction = f.input.direction || f.facing;
        q.up = !!f.input.up;
        q.toX = safeJohnnyExit(f, q.fromX + q.direction * 180);
        q.toY = mainFloorHeight(match.arena, q.toX);
      }
      if (f.stateFrame >= 22 && !q.committed) {
        q.committed = true;
        f.x = safeJohnnyExit(f, q.toX);
        f.y = q.toY - (q.up ? 42 : 0);
        f.vy = q.up ? 0.2 : 0;
      }
      if (f.stateFrame > 38) p.portal = null;
    }
  }
  if (p.crossfire && --p.crossfire.life <= 0) p.crossfire = null;
  if (p.tusk) {
    const t = p.tusk;
    t.tick++;
    if (t.life > 0) t.life--;
    if (t.mode === "appear" && t.tick >= 12) {
      t.mode = "cast";
      t.tick = 0;
    }
    if (t.life === 0 && t.mode !== "withdraw") {
      t.mode = "withdraw";
      t.tick = 0;
    }
    if (t.mode === "withdraw" && t.tick >= 18) p.tusk = null;
  }
  for (const ball of p.balls) {
    const home = ballHome(f, ball.slot),
      hand = gyroReleaseHand(f);
    if (ball.phase === "available") {
      ball.x = home.x;
      ball.y = home.y;
      continue;
    }
    if (ball.phase === "recovery") {
      ball.x = round(ball.x + (home.x - ball.x) * 0.35);
      ball.y = round(ball.y + (home.y - ball.y) * 0.35);
      if (--ball.age <= 0) ball.phase = "available";
      continue;
    }
    if (ball.phase === "windup") {
      if (!active || ball.cast !== s.cast) {
        ball.phase = "return";
        ball.age = 0;
        continue;
      }
      const dx = hand.x - ball.x,
        dy = hand.y - ball.y,
        distance = Math.hypot(dx, dy),
        ratio = Math.min(1, 18 / (distance || 1));
      ball.x = round(ball.x + dx * ratio);
      ball.y = round(ball.y + dy * ratio);
      continue;
    }
    ball.previousX = ball.x;
    ball.previousY = ball.y;
    ball.age++;
    if (ball.phase === "return") {
      const distance = Math.hypot(hand.x - ball.x, hand.y - ball.y);
      if (distance <= 15) {
        ball.phase = "recovery";
        ball.age = 13;
        ball.x = hand.x;
        ball.y = hand.y;
        continue;
      }
      ball.x = round(ball.x + ((hand.x - ball.x) / distance) * 14);
      ball.y = round(ball.y + ((hand.y - ball.y) / distance) * 14);
      continue;
    }
    ball.x = round(ball.x + ball.vx);
    ball.y = round(ball.y + ball.vy);
    ball.vy += 0.12;
    const portal = p.crossfire;
    if (
      ball.crossfire &&
      !ball.crossed &&
      portal &&
      Math.abs(ball.x - portal.entryX) < 18
    ) {
      ball.crossed = true;
      ball.x = portal.x + portal.direction * 16;
      ball.y = portal.y;
      ball.previousX = ball.x;
      ball.previousY = ball.y;
    }
    const volume = {
      x: Math.min(ball.x, ball.previousX) - 8,
      y: Math.min(ball.y, ball.previousY) - 8,
      w: Math.abs(ball.x - ball.previousX) + 16,
      h: Math.abs(ball.y - ball.previousY) + 16,
    };
    if (ball.x < 12 || ball.x > 1268 || johnnySolid(match, volume)) {
      if (ball.bounces++ === 0) {
        ball.x = ball.previousX;
        ball.vx *= -0.8;
      } else {
        ball.phase = "return";
        ball.age = 0;
      }
      continue; // A reflected sweep must not hit through the obstacle it just struck.
    }
    if (ball.age > 48 || ball.y > f.groundY - 5) {
      ball.phase = "return";
      ball.age = 0;
    }
    if (ball.phase !== "flight" || ball.hit) continue;
    const move: Move = {
      startup: 0,
      active: 1,
      recovery: 0,
      damage: p.tandem.remaining ? 31 : 24,
      stun: 17,
      blockstun: 11,
      push: 6,
      launch: 0,
      level: "mid",
      rank: 2,
      cancels: [],
      box: volume,
      hitstop: 4,
    };
    if (
      match.applyCompanionContact(
        f,
        move,
        `johnnySteelBall:${ball.slot}:${ball.cast}`,
        volume,
        Math.sign(ball.vx) || f.facing,
      )
    ) {
      ball.hit = true;
      ball.phase = "return";
      ball.age = 0;
    }
  }
  p.holes = p.holes.filter((h) => {
    h.age++;
    h.life--;
    if (h.life <= 0 || !hasMainFloor(match.arena, h.x)) return false;
    const old = h.x,
      dx = f.opponent!.x - h.x;
    if (h.age > 12 && Math.abs(dx) > 5 && Math.abs(h.x - h.origin) < 245)
      h.x = round(clamp(h.x + Math.sign(dx) * 3.2));
    h.y = mainFloorHeight(match.arena, h.x);
    const volume = {
      x: Math.min(old, h.x) - 15,
      y: h.y - 22,
      w: Math.abs(h.x - old) + 30,
      h: 25,
    };
    if (johnnySolid(match, volume)) return false;
    if (h.age < 12) return true;
    const move: Move = {
      startup: 0,
      active: 1,
      recovery: 0,
      damage: 32,
      stun: 18,
      blockstun: 12,
      push: 4,
      launch: 0,
      level: "low",
      rank: 2,
      cancels: [],
      box: volume,
      hitstop: 4,
    };
    return !match.applyCompanionContact(
      f,
      move,
      `johnnyHole:${h.id}`,
      volume,
      h.direction,
    );
  });
}
export function stepJohnnyNails(f: Fighter, match: Match) {
  const s = f.johnny!;
  s.shots = s.shots.filter((p: JohnnyShot) => {
    p.previousX = p.x;
    p.previousY = p.y;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    const move =
      (p.variant === "mounted" ? mountedJohnnyAttack(p.move) : undefined) ??
      f.data.moves[p.move] ??
      f.data.specialMoves?.[p.move] ??
      f.data.superMoves?.[p.move];
    if (!move || p.life <= 0 || p.x < 0 || p.x > 1280) return false;
    if (
      move.super &&
      (f.state !== "attack" || f.moveId !== p.move || p.id !== s.cast)
    )
      return false;
    if (
      p.kind === "holeSeed" &&
      hasMainFloor(match.arena, p.x) &&
      p.y >= mainFloorHeight(match.arena, p.x) - 3
    ) {
      spawnTrackingHole(f, p.x);
      return false;
    }
    const radius = p.kind === "drill" ? 9 : 5,
      volume = {
        x: Math.min(p.previousX, p.x) - radius,
        y: Math.min(p.previousY, p.y) - radius,
        w: Math.abs(p.x - p.previousX) + radius * 2,
        h: Math.abs(p.y - p.previousY) + radius * 2,
      };
    if (johnnySolid(match, volume)) return false;
    if (p.pierced) return true;
    const contact = {
      ...move,
      kind: move.super ? move.kind : "johnnyNail",
      box: volume,
      cancels: [],
    };
    const hit = match.applyCompanionContact(
      f,
      contact,
      (p.cast ?? p.id) === s.cast ? p.move : `johnnyNail:${p.id}`,
      volume,
      p.direction,
    );
    if (hit && p.kind === "holeSeed") {
      p.pierced = true;
      return true;
    }
    return !hit && !s.relay.scene;
  });
}
