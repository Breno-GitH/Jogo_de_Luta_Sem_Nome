import {arsenalMoves,johnnyArsenalShotMove,stepJohnnyCannon} from './johnny-arsenal';
import {stepJohnnyArsenalBall,type ArsenalBall} from './johnny-gyro-arsenal';
import {
  transportJohnnyNail,
  deflectJohnnyNetworkNail,
} from "./johnny-network";
import { absorbJohnnyProjectile } from "./johnny-tactics";
import { fieldSpecials, residualJohnnySpin } from "./johnny-field";
import {
  rememberJohnnyMiss,
  queueWormholeNail,
  validJohnnyPortal,
} from "./johnny-tactics";
import { johnnyAimVector } from "./johnny-combos";
import {
  requestJohnnyAssist,
  assistHand,
  type AssistKind,
  type SupportKind,
} from "./johnny-assist";
import type { Fighter, Match } from "./combat";
import { emitJohnnyNail } from "./johnny-ammo";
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
  arsenal?:ArsenalBall;
  spinBudget?:number;
  projectilesStopped?: number;
  returnArmed?: boolean;
  returnAge?: number;
  returnHit?: boolean;
  returnVia?: { x: number; y: number };
  nailRedirected?: boolean;
  turnAt?: number;
  banked?: boolean;
  zoneAge: number;
  zoneX: number;
  zoneY: number;
  pulses: number[];
  covered: boolean;
  slot: 0 | 1;
  style?: AssistKind;
  sourceCast?: number;
  phase:
    | "available"
    | "windup"
    | "flight"
    | "return"
    | "recovery"
    | "cinematic"
    | "resonance"
    | "orbit"
    | "ricochet";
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
  landing?: boolean;
  warning?: number;
  speed?: number;
  mode?: "advance" | "retreat" | "park";
  armed?: boolean;
  ready?: boolean;
  turns?: number;
  contacts?: number[];
  sourceCast?: number;
  nail?: JohnnyShot;
  released?: boolean;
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
  resonance?: null | {age:number;x:number;y:number;direction:number;vy?:number;ball:0|1;sourceCast:number;hit:boolean};
  resonanceCooldown?: number;
  balls: [SteelBall, SteelBall];
  holes: TrackingHole[];
  portal: JohnnyPortal | null;
  crossfire: {
    x: number;
    y: number;
    down?: boolean;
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
    zoneAge: 0,
    zoneX: 0,
    zoneY: 0,
    pulses: [],
    covered: false,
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
  const s=f.johnny!,g=s.gyro,riding=s.assist.riding&&s.assist.phase!=='absent';
  return { x: g.x + g.facing * (slot === 0 ? -7 : 20), y: g.y - (riding?132:58) };
}
export function gyroReleaseHand(f: Fighter) {
  return assistHand(f);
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
  if (johnnyMounted(f) && /^(stand|crouch|air)_/.test(id)) {
    p.tusk = null;
    return;
  }
  let kind: AssistKind | SupportKind | undefined;
  if (id === "johnnyInfiniteRotation") {
    // An unavailable Gyro never blocks the Super or refunds/rewinds a ball.
    if (s.assist.phase === "absent") requestJohnnyAssist(f, "coach");
    p.tusk = null;
    return;
  } else if (id === "johnnyNailBarrage" && !arsenalMoves.has(id))
    kind = johnnyMounted(f) ? "horseback" : "ground";
  else if (id === "johnnyCrossfire" && !arsenalMoves.has(id))
    kind = johnnyMounted(f) ? "horseback" : undefined;
  else if (id === "johnnySlowDancer" && !f.johnny!.horse.castMounted)
    kind = "mount";
  else if (id === "crouch_heavy") kind = "launcher";
  else if (id === "crouch_medium") kind = "predator";
  if (kind && requestJohnnyAssist(f, kind) && id === "johnnyNailBarrage") {
    s.assist.context = "tandem";
    s.assist.riding = johnnyMounted(f);
  }
  if (id === "johnnyTea") return;
  if (id === "johnnyWormhole") p.wormholeCooldown = 30;
  const act = isJohnnySpecial(id)
    ? johnnyTechniques[id].act
    : id.endsWith("heavy")
      ? 3
      : id.endsWith("medium")
        ? 2
        : 1;
  p.tusk =
    id === "johnnyWormhole" || (johnnyMounted(f) && id !== "johnnyTrackingHole")
      ? null
      : { act, mode: "appear", tick: 0, life: 65 };
}
export function spawnTrackingHole(
  f: Fighter,
  x: number,
  nail?: JohnnyShot,
  residual = false,
) {
  const p = f.johnny!.powers,
    m = f.match!;
  if (p.holes.length + f.johnny!.arsenal.spatial.mines.length >= 3 || !hasMainFloor(m.arena, x) || x < 40 || x > 1240)
    return;
  p.holes.push({
    id: ++f.johnny!.field.serial,
    mode: residual ? "park" : "advance",
    armed: !residual,
    ready: residual,
    turns: 0,
    contacts: [],
    sourceCast:nail?.cast??f.johnny!.cast,
    nail: nail ? { ...nail, redirected: true } : undefined,
    released: false,
    x,
    y: mainFloorHeight(m.arena, x),
    origin: x,
    age: 0,
    direction: f.facing,
    life: 420,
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
      ? portal.x + portal.direction * 32
      : f.x + f.facing * (johnnyMounted(f) ? 50 : 36);
  const y =
    kind === "crossfire" && portal
      ? portal.y
      : f.y - (johnnyMounted(f) ? 145 : 51);
  const speed = kind === "drill" ? 15 : 13;
  const property = kind === "drill" ? s.tactics.transfer?.property : undefined;
  if (property) s.tactics.transfer = null;
  const aim =
    id === "johnnyNailBarrage" && index < 2
      ? 0
      : kind === "drill"
        ? property === "angle"
          ? -1
          : 0
        : s.aim;
  emitJohnnyNail(f, {
    property,
    low: aim > 0,
    cast: s.cast,
    move: id,
    kind,
    x,
    y,
    previousX: x,
    direction: kind === "crossfire" && portal ? portal.direction : f.facing,
    ...(johnnyMounted(f)
      ? mountedNailVector(f, x, y, speed)
      : kind === "crossfire" && portal
        ? { vx: speed * portal.direction, vy: portal.down ? 5 : 0 }
        : kind === "holeSeed"
          ? { vx: speed * f.facing, vy: 5.2 }
          : johnnyAimVector(f.facing, speed, aim)),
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
    if (
      !fieldSpecials.has(f.moveId) &&
      !(f.moveId === "johnnyTrackingHole" && s.tactics.reuse)
    )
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
      p.tandem = { remaining: 0, bonusLeft: 0 };
      p.tandemCooldown = johnnyMounted(f) ? 65 : 30;
    }
  }
  if (
    active &&
    f.moveId === "johnnyCrossfire" &&
    f.stateFrame === 8 &&
    p.crossfire
  ) {
    const q = p.crossfire,
      v = s.tactics.variant,
      target = f.opponent!,
      gap = Math.abs(target.x - f.x);
    const x =
      v === "back" && gap >= 90 && gap <= 240
        ? target.x + 75 * f.facing
        : f.x + Math.min(180, Math.max(70, gap / 2)) * f.facing;
    const y = f.y - (v === "up" ? 160 : 49);
    if (validJohnnyPortal(f, x, y)) {
      q.x = x;
      q.y = y;
      q.direction = x > target.x ? -1 : 1;
      q.down = v === "up";
    }
  }
  if (p.portal) {
    const q = p.portal;
    if (!active || f.moveId !== "johnnyWormhole") {
      p.portal = null;
    } else {
      f.vx = 0;
      if (f.stateFrame >= 12 && f.stateFrame < 24) f.vy = 0;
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
    if(stepJohnnyArsenalBall(f,match,ball))continue;
    const home = ballHome(f, ball.slot),
      hand = gyroReleaseHand(f);
    if(ball.phase==="cinematic"||ball.phase==="resonance")continue;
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
      if (s.assist.phase !== "enter" && s.assist.phase !== "action") {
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
      ball.returnAge = (ball.returnAge ?? 0) + 1;
      if (ball.returnArmed && ball.returnAge <= 18) continue;
      const distance = Math.hypot(hand.x - ball.x, hand.y - ball.y);
      if (distance <= 15) {
        ball.phase = "recovery";
        ball.age = 13;
        ball.x = hand.x;
        ball.y = hand.y;
        continue;
      }
      if (
        ball.returnVia &&
        Math.hypot(ball.returnVia.x - ball.x, ball.returnVia.y - ball.y) < 16
      )
        ball.returnVia = undefined;
      const destination = ball.returnVia ?? hand;
      const reach =
        Math.hypot(destination.x - ball.x, destination.y - ball.y) || 1;
      const nextX = round(
          ball.x + ((destination.x - ball.x) / reach) * Math.min(14, reach),
        ),
        nextY = round(
          ball.y + ((destination.y - ball.y) / reach) * Math.min(14, reach),
        );
      const volume = {
        x: Math.min(ball.x, nextX) - 8,
        y: Math.min(ball.y, nextY) - 8,
        w: Math.abs(nextX - ball.x) + 16,
        h: Math.abs(nextY - ball.y) + 16,
      };
      if (johnnySolid(match, volume)) {
        ball.returnArmed = false;
        ball.y = round(ball.y - 10);
        continue;
      }
      ball.x = nextX;
      ball.y = nextY;
      if (ball.returnArmed && !ball.returnHit && (ball.spinBudget??1)>0) {
        const move: Move = {
          startup: 0,
          active: 1,
          recovery: 0,
          damage: 12,
          meterGain:2,
          stun: 12,
          blockstun: 9,
          push: 5,
          launch: 0,
          rank: 2,
          level: "mid",
          box: volume,
          cancels: [],
          hitstop: 3,
          kind: "johnnyNail",
        };
        if (
          match.applyCompanionContact(
            f,
            move,
            `johnnySteelBall:return:${ball.slot}:${ball.cast}`,
            volume,
            Math.sign(nextX - ball.previousX) || -f.facing,
          )
        ){
          ball.returnHit = true;if(ball.spinBudget!==undefined)ball.spinBudget--;
        }
      }
      continue;
    }
    if (ball.phase === "orbit" || ball.phase === "ricochet") {
      ball.zoneAge++;
      const angle = ball.zoneAge * 0.32;
      ball.x = round(
        ball.zoneX + Math.cos(angle) * (ball.phase === "orbit" ? 22 : 5),
      );
      ball.y = round(
        ball.zoneY + Math.sin(angle) * (ball.phase === "orbit" ? 16 : 5),
      );
      if (ball.phase === "ricochet") {
        const nail = s.shots.find(
          (n) =>
            !n.pierced && (n.deflections ?? 0) < 2 && (n.spinInteractions ?? 0) < 3 &&
            n.cast === (ball.sourceCast ?? ball.cast) &&
            Math.min(n.previousX, n.x) - 12 <= ball.x + 10 &&
            Math.max(n.previousX, n.x) + 12 >= ball.x - 10 &&
            Math.min(n.previousY ?? n.y, n.y) - 12 <= ball.y + 10 &&
            Math.max(n.previousY ?? n.y, n.y) + 12 >= ball.y - 10,
        );
        if (nail) {
          nail.redirected = true;
          nail.deflections=(nail.deflections??0)+1;
          nail.spinInteractions=(nail.spinInteractions??0)+1;
          nail.vy = nail.deflections === 2 || s.tactics.variant === "down" ? 5 : -7;
          nail.vx = (nail.kind === "drill" ? 20 : 14) * nail.direction;
          s.tactics.redirects++;
          s.impacts.push({ x: ball.x, y: ball.y, life: 14, kind: "ricochet" });
          ball.phase = "return";
          ball.age = 0;
        } else if (ball.zoneAge > 24) {
          ball.phase = "return";
          ball.age = 0;
        }
        continue;
      }
      const pulse = Math.floor(ball.zoneAge / 28);
      const volume = {
        x: Math.min(ball.x, ball.previousX) - 8,
        y: Math.min(ball.y, ball.previousY) - 8,
        w: Math.abs(ball.x - ball.previousX) + 16,
        h: Math.abs(ball.y - ball.previousY) + 16,
      };
      if (ball.zoneAge > 112 || johnnySolid(match, volume)) {
        ball.phase = "return";
        ball.age = 0;
        continue;
      }
      if ((ball.projectilesStopped ?? 0) < 3 && absorbJohnnyProjectile(match, f, volume)) {
        ball.covered = true;ball.projectilesStopped=(ball.projectilesStopped??0)+1;
      }
      if (
        pulse < 4 &&
        !ball.pulses.includes(pulse) &&
        match.applyCompanionContact(
          f,
          {
            startup: 0,
            active: 1,
            recovery: 0,
            damage: 29,
            meterGain: 2,
            stun: 12,
            blockstun: 9,
            push: 4,
            launch: 0,
            rank: 2,
            level: "mid",
            cancels: [],
            box: volume,
            hitstop: 3,
          },
          `johnnyWhirl:${ball.slot}:${ball.cast}:${pulse}`,
          volume,
          s.assist.facing,
        )
      )
        ball.pulses.push(pulse);
      continue;
    }
    if (
      ball.returnArmed &&
      ball.hit &&
      ball.turnAt !== undefined &&
      ball.age >= ball.turnAt
    ) {
      ball.phase = "return";
      ball.age = 0;
      ball.returnAge = 0;
      continue;
    }
    ball.x = round(ball.x + ball.vx);
    ball.y = round(ball.y + ball.vy);
    if (
      ball.style !== "ground" &&
      !(ball.style === "double" && s.field.ballBank)
    )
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
    if (
      ["spiral", "ricochet"].includes(ball.style ?? "") &&
      Math.abs(ball.x - ball.zoneX) < Math.abs(ball.vx) + 1
    ) {
      ball.phase = ball.style === "spiral" ? "orbit" : "ricochet";
      ball.x = ball.zoneX;
      ball.y = ball.zoneY;
      ball.zoneAge = 0;
      continue;
    }
    if (
      ball.style === "mark" &&
      ball.y >= mainFloorHeight(match.arena, ball.x) - 10
    ) {
      const y = mainFloorHeight(match.arena, ball.x) - 23;
      if (validJohnnyPortal(f, ball.x, y))
        s.tactics.mark = { x: ball.x, y, life: 160 };
      ball.phase = "return";
      ball.age = 0;
      continue;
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
    if (
      ball.style === "ricochet" &&
      ball.y > mainFloorHeight(match.arena, ball.x) - 10 &&
      ball.bounces === 0
    ) {
      ball.y = mainFloorHeight(match.arena, ball.x) - 10;
      ball.previousY = ball.y;
      ball.vy = -5.7;
      ball.bounces++;
    }
    if (ball.age > 48 || ball.y > f.groundY - 5) {
      ball.phase = "return";
      ball.age = 0;
    }
    if (
      ball.phase !== "flight" ||
      ball.hit ||
      ["ricochet", "mark", "guard", "spiral"].includes(ball.style ?? "")
    )
      continue;
    const move: Move = {
      startup: 0,
      active: 1,
      recovery: 0,
      damage: ball.style === "spiral" ? 31 : 24,
      meterGain:4,
      stun: ball.style === "launcher" ? 29 : ball.style === "spiral" ? 25 : 17,
      blockstun: 11,
      push: ball.style === "retreat" ? 10 : 6,
      launch: ball.style === "launcher" ? -8 : 0,
      level: ball.style === "predator" ? "high" : "mid",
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
      if (ball.style === "muscle" && f.opponent?.state === "hitstun")
        s.tactics.muscle = {
          victim: f.opponent.id,
          remaining: 10,
          direction: Math.sign(ball.vx) || f.facing,
        };
      ball.hit = true;
      if (ball.returnArmed) ball.turnAt = ball.age + 10;
      else {
        ball.phase = "return";
        ball.age = 0;
      }
    }
  }

  for (const ball of p.balls) deflectJohnnyNetworkNail(f, ball);
  const [ba, bb] = p.balls;
  if (
    s.field.ballBank &&
    ba.phase === "flight" &&
    bb.phase === "flight" &&
    !ba.banked &&
    !bb.banked &&
    ba.style === "double" &&
    bb.style === "double"
  ) {
    const rx = ba.previousX - bb.previousX,
      ry = ba.previousY - bb.previousY;
    const dx = ba.x - ba.previousX - (bb.x - bb.previousX),
      dy = ba.y - ba.previousY - (bb.y - bb.previousY);
    const t = Math.max(
      0,
      Math.min(1, -(rx * dx + ry * dy) / (dx * dx + dy * dy || 1)),
    );
    if ((rx + t * dx) ** 2 + (ry + t * dy) ** 2 <= 16 ** 2) {
      ba.banked = bb.banked = true;
      ba.vx = 12 * s.assist.facing;
      ba.vy = -5;
      bb.vx = 10 * s.assist.facing;
      bb.vy = 3;
      s.field.banks++;
      s.impacts.push({
        x: (ba.x + bb.x) / 2,
        y: (ba.y + bb.y) / 2,
        life: 14,
        kind: "ricochet",
      });
    }
  }
}
export function stepJohnnyNails(f: Fighter, match: Match) {
  const s = f.johnny!;
  s.shots = s.shots.filter((p: JohnnyShot) => {
    stepJohnnyCannon(p,match);
    if (p.curve && p.curve.remaining-- > 0) {
      const angle = p.curve.bend * p.direction, x = p.vx, y = p.vy;
      p.vx = Math.round((x*Math.cos(angle)-y*Math.sin(angle))*256)/256;
      p.vy = Math.round((x*Math.sin(angle)+y*Math.cos(angle))*256)/256;
    }
    p.previousX = p.x;
    p.previousY = p.y;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.kind === "self") return p.life > 0;
    const sourceMove =
      (p.variant === "mounted" ? mountedJohnnyAttack(p.move) : undefined) ??
      f.data.moves[p.move] ??
      f.data.specialMoves?.[p.move] ??
      f.data.superMoves?.[p.move];
    const move=sourceMove?johnnyArsenalShotMove(p,sourceMove):undefined;
    if (!move || p.life <= 0 || p.x < 0 || p.x > 1280) {
      if (p.kind === "drill" && !p.pierced && (p.x<0||p.x>1280||p.y>=mainFloorHeight(match.arena,p.x)-6) && hasMainFloor(match.arena,Math.max(46,Math.min(1234,p.x))))
        residualJohnnySpin(f, Math.max(46,Math.min(1234,p.x)), mainFloorHeight(match.arena,Math.max(46,Math.min(1234,p.x))), p.property);
      rememberJohnnyMiss(f, p);
      return false;
    }
    if (
      move.super &&
      (f.state !== "attack" || f.moveId !== p.move || p.cast !== s.cast)
    )
      return false;
    if (
      p.kind === "holeSeed" &&
      hasMainFloor(match.arena, p.x) &&
      p.y >= mainFloorHeight(match.arena, p.x) - 3
    ) {
      spawnTrackingHole(f, p.x, p);
      return false;
    }
    const radius = p.arsenal?.radius??(p.kind === "drill" ? 9 : 5),
      volume = {
        x: Math.min(p.previousX, p.x) - radius,
        y: Math.min(p.previousY, p.y) - radius,
        w: Math.abs(p.x - p.previousX) + radius * 2,
        h: Math.abs(p.y - p.previousY) + radius * 2,
      };
    if (transportJohnnyNail(f, p, volume)) return false;
    if (johnnySolid(match, volume)) {
      if (p.kind === "drill")
        residualJohnnySpin(
          f,
          p.previousX,
          mainFloorHeight(match.arena, p.previousX),
          p.property,
        );
      rememberJohnnyMiss(f, p);
      return false;
    }
    if (p.y >= mainFloorHeight(match.arena, p.x) && p.vy > 0) {
      if (p.kind === "drill")
        residualJohnnySpin(
          f,
          p.x,
          mainFloorHeight(match.arena, p.x),
          p.property,
        );
      rememberJohnnyMiss(f, p);
      return false;
    }
    if (p.pierced) return true;
    const contact = {
      ...move,
      kind: move.super ? move.kind : "johnnyNail",
      level: p.low ? "low" : move.level,
      push: p.property === "confirm" ? 3 : move.push,
      launch: p.property === "confirm" ? 0 : move.launch,
      knockdown: p.property === "confirm" ? false : move.knockdown,
      blockstun: move.blockstun + (p.property === "guard" ? 4 : 0),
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
    return !hit && !s.cinema;
  });
}
