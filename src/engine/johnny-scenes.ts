import type { Fighter, Match } from "./combat";
import { neutral, type InputFrame } from "./types";
import { mainFloorHeight } from "./arena-terrain";
import { hasMainFloor } from "./arena-layouts";
import { johnnySolid } from "./johnny-powers";
import { johnnyMounted, johnnyStageMoving } from "./johnny-horse";
import { assistReady } from "./johnny-assist";
import { clearJohnnyNetwork } from "./johnny-network";
import {
  johnnySuperId,
  johnnySuperDuration,
  johnnySuperBeats,
  type SpinBeat,
  act4ActionAt,
  johnnySuperActions,
  johnnySuperHitBudget,
  johnnySuperAirBudget,
} from "./johnny-scene-data";
export interface JohnnyScene {
  owner: number;
  victim: number;
  phase:
    | "rupture"
    | "spin"
    | "nail"
    | "reveal"
    | "upper"
    | "ora"
    | "heavy"
    | "ora2"
    | "thanks"
    | "rotation"
    | "release";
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
    ["absent", "mounted"].includes(s.horse.phase) &&
    !a.airborne &&
    !s.horse.fall &&
    !m.capture &&
    !m.cinematicActive &&
    !johnnyStageMoving(m) &&
    stage(m, a) &&
    b.combo + johnnySuperHitBudget <= 11 &&
    b.comboAirHits + johnnySuperAirBudget <= 6 &&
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
    b.combo + johnnySuperHitBudget > 11 ||
    b.comboAirHits + johnnySuperAirBudget > 6 ||
    johnnyStageMoving(m)
  )
    return false;
  s.cinema = {
    owner: a.id,
    victim: b.id,
    phase: "rupture",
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
    mounted: s.field.lesson?.mounted ?? johnnyMounted(a),
    reason: "",
  };
  s.shots = [];
  s.tactics.echoes = [];
  s.field.remote = null;
  s.field.exits = [];
  s.field.plan = null;
  clearJohnnyNetwork(a);
  s.tactics.glide.active = false;
  s.tactics.mark = null;
  s.tactics.transfer = null;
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
  a.johnny.field.lesson = null;
  clearJohnnyNetwork(a);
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
      f.knockedDown = true;
      f.vx = s.facing * 4;
      f.vy = 0;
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
    s.clock > 480 ||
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
      b.health <= 0 && s.impacts.includes(320) ? "finished" : "interrupted",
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
    if (s.age >= 12) cleanupJohnnyScene(m, s, s.reason);
    return;
  }
  const t = s.age;
  s.phase =
    t < 34
      ? "rupture"
      : t < 58
        ? "rupture"
        : t < 76
          ? "reveal"
          : t < 94
            ? "upper"
            : t < 158
              ? "ora"
              : t < 218
                ? "heavy"
                : t < 290
                  ? "ora2"
                  : t < 308
                    ? "thanks"
                    : "rotation";
  const u = Math.min(1, t / 20),
    target = [
      s.anchor - 110 * s.facing,
      s.floor,
      s.anchor + 105 * s.facing,
      s.floor,
      s.anchor - 175 * s.facing,
      s.floor,
    ];
  if (t < 58) {
    const p = s.from.map((v, i) => v + (target[i] - v) * u);
    a.x = p[0] + Math.max(0, t - 30) * 0.9 * s.facing;
    a.y = p[1];
    b.x = p[2];
    b.y = p[3];
    g.x = p[4];
    g.y = p[5];
  } else {
    a.x = s.anchor - 88 * s.facing;
    a.y = s.floor;
    const travel =
      t >= 198 && t < 218 ? Math.min(1, (t - 208) / 10) : t >= 218 ? 1 : 0;
    b.x = s.anchor + (105 + Math.max(0, travel) * 120) * s.facing;
    b.y =
      s.floor -
      (t < 76
        ? 0
        : t < 94
          ? Math.sin((((t - 76) / 18) * Math.PI) / 2) * 85
          : t < 198
            ? 70 + Math.sin(t * 0.12) * 8
            : t < 218
              ? 70 + Math.max(0, t - 208) * 5
              : t < 268
                ? 90 + Math.sin(t * 0.19) * 8
                : t < 281
                  ? 90 * (1 - ((t - 268) / 13) ** 2)
                  : t < 308
                    ? 0
                    : 90 * Math.min(1, (t - 308) / 20));
    if (t >= 328) {
      const fall = Math.min(1, (t - 328) / 14);
      b.x = s.anchor + (225 + 70 * fall) * s.facing;
      b.y = s.floor - 90 * (1 - fall * fall);
    }
    if (t < 90) {
      g.x = s.anchor - (175 + Math.max(0, t - 70) * 8) * s.facing;
      g.y = s.floor;
    } else if (t >= 290) {
      g.x = a.x - (155 - 110 * Math.min(1, (t - 290) / 12)) * s.facing;
      g.y = s.floor;
    }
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
    impact(s, beat, beat.at === 320);
    s.hold = beat.hold ?? 0;
  }
  const visual = act4ActionAt(t);
  if (visual?.contact === t) {
    const life = visual.weight > 1 ? 9 : 4;
    m.events.push({
      kind: "hit",
      x: b.x,
      y: b.y - visual.height,
      life,
      total: life,
      blocked: false,
    });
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
      clip:
        s.age < 76
          ? (f.data.reactionClips?.damageHeavy ?? "hitHeavy")
          : s.age >= 340 || s.age >= 281 && s.age < 308
            ? "defeat"
            : (f.data.reactionClips?.damageAir ?? "hitAir"),
      tick: s.age % 12,
    };
  if (s.phase === "release")
    return { clip: s.mounted ? "horseStop" : "idle", tick: s.age };
  const t = s.age;
  return {
    clip:
      t >= 290 && t < 308
        ? "johnnyArigato"
        : s.mounted
          ? "horseIdle"
          : "johnnyRelayCharge",
    tick: t >= 290 ? t - 290 : t,
  };
}
