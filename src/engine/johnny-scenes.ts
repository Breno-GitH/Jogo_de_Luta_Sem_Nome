import type { Fighter, Match } from "./combat";
import { neutral, type InputFrame } from "./types";
import { mainFloorHeight } from "./arena-terrain";
import { hasMainFloor } from "./arena-layouts";
import { johnnySolid } from "./johnny-powers";
import { johnnyMounted, johnnyStageMoving } from "./johnny-horse";
import { assistReady } from "./johnny-assist";
import {
  johnnySuperId,
  johnnySuperDuration,
  johnnySuperBeats,
  type SpinBeat,
} from "./johnny-scene-data";
export interface JohnnyScene {
  owner: number;
  victim: number;
  phase: "spin" | "reveal" | "ora" | "rotation" | "release";
  age: number;
  clock: number;
  hold: number;
  anchor: number;
  floor: number;
  facing: number;
  arena: string;
  from: number[];
  impacts: number[];
  damage: number;
  initialCombo: number;
  mounted: boolean;
  reason: string;
}
export const johnnyScene = (m: Match) =>
  m.fighters?.find((f) => f.johnny?.cinema)?.johnny?.cinema;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const key = (m: Match) =>
  JSON.stringify([
    m.arena.id,
    m.arena.level,
    m.arena.dojo?.room,
    m.arena.cairo?.area,
    m.arena.budokai?.area,
    m.arena.ben?.area,
    m.arena.anteiku?.area,
  ]);
function stage(m: Match, a: Fighter) {
  const center = (a.x + a.opponent!.x) / 2;
  for (const x of [clamp(center, 450, 830), 640, 540, 740]) {
    const floor = mainFloorHeight(m.arena, x);
    if (
      [-180, -90, 0, 90, 180].every(
        (d) =>
          hasMainFloor(m.arena, x + d) &&
          Math.abs(mainFloorHeight(m.arena, x + d) - floor) < 12 &&
          !johnnySolid(m, { x: x + d - 25, y: floor - 160, w: 50, h: 155 }),
      )
    )
      return { x, floor };
  }
}
export function canJohnnySuper(a: Fighter) {
  const m = a.match,
    s = a.johnny,
    b = a.opponent;
  return !!(
    m &&
    s &&
    b &&
    a.meter >= 100 &&
    s.nails >= 1 &&
    assistReady(a, true) &&
    ["absent", "mounted"].includes(s.horse.phase) &&
    !a.airborne &&
    !s.horse.fall &&
    !m.capture &&
    !m.cinematicActive &&
    !johnnyStageMoving(m) &&
    stage(m, a) &&
    b.combo + 8 <= 11 &&
    b.comboAirHits + 5 <= 6 &&
    (["idle", "walk", "crouch", "dash", "landing"].includes(a.state) ||
      (a.hitConfirmed && a.canSuperCancel()))
  );
}
export function beginJohnnyScene(
  m: Match,
  a: Fighter,
  starterConfirmed = false,
) {
  const s = a.johnny!,
    b = a.opponent!,
    p = stage(m, a);
  if (
    !starterConfirmed ||
    !p ||
    a.state !== "attack" ||
    a.moveId !== johnnySuperId ||
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive ||
    a.health <= 0 ||
    b.health <= 0 ||
    b.combo + 8 > 11 ||
    b.comboAirHits + 5 > 6 ||
    johnnyStageMoving(m)
  )
    return false;
  s.cinema = {
    owner: a.id,
    victim: b.id,
    phase: "spin",
    age: 0,
    clock: 0,
    hold: 0,
    anchor: p.x,
    floor: p.floor,
    facing: a.facing,
    arena: key(m),
    from: [a.x, a.y, b.x, b.y, s.gyro.x, s.gyro.y],
    impacts: [],
    damage: 0,
    initialCombo: b.combo,
    mounted: johnnyMounted(a),
    reason: "",
  };
  s.shots = [];
  s.powers.holes = [];
  s.powers.portal = null;
  s.powers.crossfire = null;
  s.powers.tusk = null;
  s.combo.window = 0;
  s.reload.phase = "off";
  a.setState("cinematic");
  b.setState("grabbed");
  a.vx = a.vy = b.vx = b.vy = 0;
  a.buffer.clear();
  b.buffer.clear();
  a.input = neutral();
  b.input = neutral();
  m.hitstop = 0;
  return true;
}
export function cleanupJohnnyScene(
  m: Match,
  s: JohnnyScene,
  reason = "finished",
) {
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim];
  if (a?.johnny?.cinema !== s) return;
  a.johnny.cinema = null;
  a.johnny.lastSuper = {
    reason,
    damage: s.damage,
    hits: s.impacts.length,
    clock: s.clock,
  };
  a.johnny.assist.phase = "exit";
  a.johnny.assist.tick = 0;
  a.johnny.prelude = null;
  for (const f of [a, b]) {
    f.buffer.clear();
    f.input = neutral();
    f.actionClip = "";
    f.vx = f.vy = 0;
    f.x = clamp(f.x, 45, 1235);
    f.y = mainFloorHeight(m.arena, f.x);
    f.knockedDown = false;
    if (f.health <= 0) f.setState("ko");
    else if (f === a) f.setState("throwRecover");
    else {
      f.setState("hitstun");
      f.stun = 20;
      f.vx = s.facing * 8;
      f.vy = -4;
    }
  }
  for (const ball of a.johnny.powers.balls)
    if (ball.phase !== "available") {
      ball.phase = "return";
      ball.age = 0;
      ball.hit = true;
    }
  if (a.johnny.horse.phase === "mounted") {
    a.johnny.horse.x = a.x;
    a.johnny.horse.y = a.y;
  }
  m.hitstop = 0;
}
export function auditJohnnyScenes(m: Match) {
  const s = johnnyScene(m);
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim];
  if (
    m.phase !== "fight" ||
    s.clock > 300 ||
    key(m) !== s.arena ||
    johnnyStageMoving(m) ||
    a.health <= 0 ||
    b.health <= 0 ||
    m.capture ||
    a.state !== "cinematic" ||
    b.state !== "grabbed"
  )
    cleanupJohnnyScene(
      m,
      s,
      b.health <= 0 && s.impacts.includes(174) ? "finished" : "interrupted",
    );
}
export function johnnyApprovedBeat(s: JohnnyScene): SpinBeat | undefined {
  return s.phase === "release"
    ? undefined
    : johnnySuperBeats.find((x) => x.at === s.age);
}
export function stepJohnnyScene(
  m: Match,
  _inputs: [InputFrame, InputFrame],
  impact: (s: JohnnyScene, b: SpinBeat, final: boolean) => void,
) {
  const s = johnnyScene(m);
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    g = a.johnny!.gyro;
  s.clock++;
  if (s.hold > 0) {
    s.hold--;
    return;
  }
  s.age++;
  if (s.phase === "release") {
    a.y += (s.floor - a.y) * 0.3;
    b.y += (s.floor - b.y) * 0.3;
    if (s.age >= 10) cleanupJohnnyScene(m, s, s.reason);
    return;
  }
  s.phase =
    s.age < 47
      ? "spin"
      : s.age < 71
        ? "reveal"
        : s.age < 157
          ? "ora"
          : "rotation";
  const t = s.age,
    u = Math.min(1, t / 22),
    run = t < 47 ? Math.max(0, t - 22) * 1.3 : 32;
  const target = [
    s.anchor - 120 * s.facing + run * s.facing,
    s.floor,
    s.anchor + 80 * s.facing,
    s.floor,
    s.anchor - 175 * s.facing,
    s.floor,
  ];
  if (t < 47) {
    const p = s.from.map((v, i) => v + (target[i] - v) * u);
    a.x = p[0];
    a.y = p[1];
    b.x = p[2];
    b.y = p[3];
    g.x = p[4];
    g.y = p[5];
  } else {
    a.x = s.anchor - 88 * s.facing;
    a.y = s.floor;
    g.x = s.anchor - 175 * s.facing;
    g.y = s.floor;
    b.x =
      s.anchor +
      (80 + (t >= 157 ? Math.cos(t * 0.3) * 22 : Math.sin(t * 0.2) * 10)) *
        s.facing;
    b.y =
      s.floor -
      (t < 71
        ? 0
        : t < 157
          ? 62 + Math.abs(Math.sin(t * 0.14)) * 18
          : 45 + Math.sin(t * 0.3) * 22);
  }
  a.facing = s.facing;
  b.facing = -s.facing;
  g.facing = s.facing;
  a.vx = a.vy = b.vx = b.vy = 0;
  if (a.johnny!.prelude) {
    a.johnny!.prelude!.x = a.x;
    a.johnny!.prelude!.y = s.floor;
  }
  const beat = johnnyApprovedBeat(s);
  if (beat) {
    impact(s, beat, beat.at === 174);
    s.hold = 2;
  }
  if (t >= johnnySuperDuration) {
    s.phase = "release";
    s.reason = "finished";
    s.age = 0;
  }
}
export function johnnyScenePose(f: Fighter) {
  const s = f.match && johnnyScene(f.match);
  if (!s) return;
  if (f.id !== s.owner)
    return {
      clip: f.data.reactionClips?.damageAir ?? "hitAir",
      tick: s.age % 12,
    };
  if (s.phase === "release")
    return { clip: s.mounted ? "horseStop" : "idle", tick: s.age };
  const t = s.age;
  return {
    clip: s.mounted
      ? t < 47
        ? "horseDash"
        : "horseDrill"
      : t < 14
        ? "johnnyRelayCharge"
        : t < 36
          ? "horseMount"
          : t < 62
            ? "horseDash"
            : t < 80
              ? "horseLeave"
              : "johnnyRelayCharge",
    tick: t >= 14 && t < 36 ? t - 14 : t >= 62 && t < 80 ? t - 62 : t,
  };
}
