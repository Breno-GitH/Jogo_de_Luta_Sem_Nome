import type { Fighter, Match } from "./combat";
import { neutral, type InputFrame } from "./types";
import { mainFloorHeight } from "./arena-terrain";
import { johnnySolid } from "./johnny-powers";
import { hasMainFloor } from "./arena-layouts";
import { johnnyMounted, johnnyStageMoving } from "./johnny-horse";
import {
  johnnyRoutes,
  spinActions,
  johnnySuperBeats,
  johnnySuperDuration,
  johnnySuperId,
  type JohnnyRoute,
  type SpinAction,
  type SpinBeat,
} from "./johnny-scene-data";
export interface JohnnyRelay {
  offer: null | {
    route: JohnnyRoute;
    life: number;
    combo: number;
    mask: number;
    acceptAge: number;
  };
  cooldown: number;
  used: boolean;
  serial: number;
  scene: JohnnyScene | null;
  last: {
    route: string;
    reason: string;
    results: string[];
    damage: number;
  } | null;
}
export interface JohnnyScene {
  id: number;
  owner: number;
  victim: number;
  route: JohnnyRoute | "super";
  phase: "entry" | "prompt" | "action" | "release";
  age: number;
  clock: number;
  hold: number;
  step: number;
  grade: "PERFECT" | "GOOD" | "MISS" | null;
  results: string[];
  impacts: string[];
  damage: number;
  hits: number;
  anchor: number;
  floor: number;
  facing: number;
  arena: string;
  from: number[];
  reason: string;
  entryTicks: number;
  mounted: boolean;
  initialCombo: number;
  initialAir: number;
}
export const newJohnnyRelay = (): JohnnyRelay => ({
  offer: null,
  cooldown: 0,
  used: false,
  serial: 0,
  scene: null,
  last: null,
});
export const johnnyScene = (m: Match) =>
  m.fighters?.find((f) => f.johnny?.relay?.scene)?.johnny?.relay.scene;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const key = (m: Match) =>
  JSON.stringify([
    m.arena.id,
    m.arena.level,
    m.arena.dojo?.room,
    m.arena.anteiku?.area,
    m.arena.cairo?.area,
    m.arena.budokai?.area,
    m.arena.ben?.area,
  ]);
const roots = (a: Fighter, b: Fighter) => [
  a.x,
  a.y,
  b.x,
  b.y,
  a.johnny!.gyro.x,
  a.johnny!.gyro.y,
];
function stage(m: Match, a: Fighter) {
  const center = (a.x + a.opponent!.x) / 2;
  for (const x of [clamp(center, 490, 790), 640, 540, 740]) {
    const floor = mainFloorHeight(m.arena, x);
    if (
      [-210, -120, 0, 120, 210].every(
        (d) =>
          hasMainFloor(m.arena, x + d) &&
          !johnnySolid(m, { x: x + d - 35, y: floor - 160, w: 70, h: 155 }) &&
          Math.abs(mainFloorHeight(m.arena, x + d) - floor) < 12,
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
    b.combo + 10 <= 11 &&
    b.comboAirHits === 0 &&
    (["idle", "walk", "crouch", "dash", "landing"].includes(a.state) ||
      (a.hitConfirmed && a.canSuperCancel()))
  );
}
export function offerJohnnyRelay(
  m: Match,
  a: Fighter,
  b: Fighter,
  move: string,
  damage: number,
  blocked: boolean,
) {
  const r = a.johnny?.relay;
  if (
    !r ||
    !damage ||
    blocked ||
    r.used ||
    r.cooldown ||
    m.cinematicActive ||
    a.move?.super ||
    a.health <= 0 ||
    b.health <= 0 ||
    b.combo > 5
  )
    return;
  const route: JohnnyRoute = johnnyMounted(a)
    ? "horseback"
    : move === "johnnyCrossfire"
      ? "ambush"
      : a.input.up
        ? "launcher"
        : a.input.down
          ? "predator"
          : a.input.direction === -a.facing
            ? "spiral"
            : "ricochet";
  const data = johnnyRoutes[route];
  if (a.meter < data.cost || a.johnny!.nails < data.nails || !stage(m, a))
    return;
  r.offer = { route, life: 25, combo: b.combo, mask: 0, acceptAge: 0 };
}
export function beginJohnnyScene(
  m: Match,
  a: Fighter,
  route: JohnnyRoute | "super",
  starterConfirmed = false,
) {
  const team = a.johnny!,
    r = team.relay,
    b = a.opponent!,
    place = stage(m, a);
  if (
    route === "super" &&
    (!starterConfirmed || a.state !== "attack" || a.moveId !== johnnySuperId)
  )
    return false;
  if (
    !place ||
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m) ||
    a.health <= 0 ||
    b.health <= 0
  )
    return false;
  if (route !== "super") {
    if (
      ["hitstun", "blockstun", "grabbed", "getup", "ko"].includes(a.state) ||
      team.horse.fall
    )
      return false;
    const d = johnnyRoutes[route],
      beats = d.steps.flatMap((q) => spinActions[q.action].beats);
    if (
      !r.offer ||
      r.offer.route !== route ||
      r.used ||
      r.cooldown ||
      b.state !== "hitstun" ||
      b.combo + beats.length > 11 ||
      b.comboAirHits + beats.filter((x) => x.air).length > 6 ||
      a.meter < d.cost ||
      team.nails < d.nails
    )
      return false;
    a.meter -= d.cost;
    team.nails -= d.nails;
  }
  const from = roots(a, b),
    facing = a.facing;
  const entryTicks = Math.max(
    24,
    Math.ceil(
      Math.max(
        Math.abs(from[0] - (place.x - 145 * facing)),
        Math.abs(from[2] - (place.x + 65 * facing)),
        Math.abs(from[4] - (place.x - 180 * facing)),
      ) / 10,
    ),
  );
  r.scene = {
    id: ++r.serial,
    owner: a.id,
    victim: b.id,
    route,
    phase: route === "super" ? "action" : "entry",
    age: 0,
    clock: 0,
    hold: 0,
    step: 0,
    grade: null,
    results: [],
    impacts: [],
    damage: 0,
    hits: 0,
    anchor: place.x,
    floor: place.floor,
    facing,
    arena: key(m),
    from,
    reason: "",
    entryTicks,
    mounted: johnnyMounted(a),
    initialCombo: b.combo,
    initialAir: b.comboAirHits,
  };
  r.offer = null;
  r.used = true;
  r.cooldown = 360;
  team.shots = [];
  team.powers.holes = [];
  team.powers.portal = null;
  team.powers.crossfire = null;
  team.powers.tusk = null;
  for (const ball of team.powers.balls) {
    ball.phase = "cinematic";
    ball.age = 0;
    ball.hit = false;
  }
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
    b = m.fighters[s.victim],
    r = a?.johnny?.relay;
  if (!r || r.scene !== s) return;
  r.last = {
    route: s.route,
    reason,
    results: [...s.results],
    damage: s.damage,
  };
  r.scene = null;
  r.offer = null;
  for (const f of [a, b]) {
    f.buffer.clear();
    f.input = neutral();
    f.actionClip = "";
    f.vx = f.vy = 0;
    f.x = clamp(f.x, 45, 1235);
    f.y = mainFloorHeight(m.arena, f.x);
    f.knockedDown = false;
    if (f.health <= 0) f.setState("ko");
    else if (f === a) {
      f.setState("throwRecover");
    } else {
      f.setState("hitstun");
      f.stun = 20;
      f.vx = s.facing * (reason === "finished" ? 8 : 4);
      f.vy = reason === "finished" ? -5 : 0;
    }
  }
  const t = a.johnny!;
  for (const ball of t.powers.balls) {
    ball.phase = "return";
    ball.age = 0;
    ball.hit = true;
  }
  if (t.horse.phase === "mounted") {
    t.horse.x = a.x;
    t.horse.y = a.y;
    t.horse.facing = a.facing;
  }
  m.hitstop = 0;
}
export function auditJohnnyScenes(m: Match) {
  for (const a of m.fighters) {
    if (!a.johnny) continue;
    const r = (a.johnny.relay ??= newJohnnyRelay()),
      s = r.scene;
    if (
      s &&
      (m.phase !== "fight" ||
        s.clock > 800 ||
        key(m) !== s.arena ||
        johnnyStageMoving(m) ||
        a.health <= 0 ||
        m.fighters[s.victim]?.health <= 0 ||
        m.capture)
    )
      cleanupJohnnyScene(m, s, "interrupted");
  }
}
export function inputJohnnyRelay(m: Match, inputs: [InputFrame, InputFrame]) {
  if (johnnyScene(m)) return;
  if (
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m)
  ) {
    for (const f of m.fighters) if (f.johnny) f.johnny.relay.offer = null;
    return;
  }
  for (const a of m.fighters) {
    const r = a.johnny?.relay;
    if (!r) continue;
    if (r.cooldown > 0 && m.hitstop <= 0) r.cooldown--;
    if (!a.opponent!.combo) r.used = false;
    if (!r.offer) continue;
    if (
      --r.offer.life <= 0 ||
      a.opponent!.state !== "hitstun" ||
      a.health <= 0
    ) {
      r.offer = null;
      continue;
    }
    const input = inputs[a.id];
    if (r.offer.acceptAge > 0 && --r.offer.acceptAge === 0) r.offer.mask = 0;
    if (input.pressed.includes("light")) {
      r.offer.mask |= 1;
      r.offer.acceptAge = 6;
    }
    if (input.pressed.includes("medium")) {
      r.offer.mask |= 2;
      r.offer.acceptAge = 6;
    }
    if (r.offer.mask === 3) beginJohnnyScene(m, a, r.offer.route);
  }
}
export function sceneAction(s: JohnnyScene): SpinAction | undefined {
  return s.route === "super"
    ? undefined
    : spinActions[johnnyRoutes[s.route].steps[s.step].action];
}
export function johnnyExpected(s: JohnnyScene) {
  return s.route === "super" ? undefined : johnnyRoutes[s.route].steps[s.step];
}
export function johnnyApprovedBeat(s: JohnnyScene): SpinBeat | undefined {
  if (
    s.phase !== "action" ||
    (s.route !== "super" && s.grade !== "GOOD" && s.grade !== "PERFECT")
  )
    return;
  return (s.route === "super" ? johnnySuperBeats : sceneAction(s)!.beats).find(
    (b) => b.at === s.age,
  );
}
function sample(profile: SpinAction, t: number) {
  let hi = profile.keys.findIndex((k) => k[0] >= t);
  if (hi < 0) hi = profile.keys.length - 1;
  const a = profile.keys[Math.max(0, hi - 1)],
    b = profile.keys[hi],
    u = clamp((t - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
  return a.slice(1).map((x, i) => x + (b[i + 1] - x) * u);
}
function place(s: JohnnyScene, a: Fighter, b: Fighter, offsets: number[]) {
  const g = a.johnny!.gyro;
  a.x = s.anchor + offsets[0] * s.facing;
  a.y = s.floor - offsets[1];
  b.x = s.anchor + offsets[2] * s.facing;
  b.y = s.floor - offsets[3];
  g.x = s.anchor + offsets[4] * s.facing;
  g.y = s.floor - offsets[5];
  g.facing = s.facing;
  a.facing = s.facing;
  b.facing = -s.facing;
}
function entry(
  s: JohnnyScene,
  a: Fighter,
  b: Fighter,
  t: number,
  duration: number,
) {
  const u = clamp(t / duration, 0, 1),
    dest = [
      s.anchor - 145 * s.facing,
      s.floor,
      s.anchor + 65 * s.facing,
      s.floor,
      s.anchor - 180 * s.facing,
      s.floor,
    ];
  const p = s.from.map((v, i) => v + (dest[i] - v) * u);
  a.x = p[0];
  a.y = p[1];
  b.x = p[2];
  b.y = p[3];
  a.johnny!.gyro.x = p[4];
  a.johnny!.gyro.y = p[5];
}
export function stepJohnnyScene(
  m: Match,
  inputs: [InputFrame, InputFrame],
  impact: (s: JohnnyScene, beat: SpinBeat, final: boolean) => void,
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
    a.y += (s.floor - a.y) * 0.2;
    b.y += (s.floor - b.y) * 0.2;
    if (s.age >= 16) cleanupJohnnyScene(m, s, s.reason);
    return;
  }
  a.state = "cinematic";
  b.state = "grabbed";
  a.vx = a.vy = b.vx = b.vy = 0;
  g.tick++;
  if (s.phase === "entry") {
    for (const ball of a.johnny!.powers.balls) {
      ball.x += (g.x + 18 * s.facing - ball.x) * 0.2;
      ball.y += (g.y - 75 - ball.y) * 0.2;
    }
    entry(s, a, b, s.age, s.entryTicks);
    if (s.age >= s.entryTicks) {
      s.phase = "prompt";
      s.age = 0;
    }
    return;
  }
  if (s.phase === "prompt") {
    const q = johnnyExpected(s)!,
      i = inputs[s.owner],
      buttons = i.pressed.filter((x) =>
        ["light", "medium", "heavy"].includes(x),
      );
    const d = q.direction,
      dir =
        d === "none" ||
        (d === "up" && (i.up || i.pressed.includes("jump"))) ||
        (d === "down" && i.down) ||
        (d === "forward" && i.direction === s.facing) ||
        (d === "back" && i.direction === -s.facing);
    if (buttons.length || s.age >= 36) {
      s.grade =
        buttons.length === 1 &&
        buttons[0] === q.button &&
        dir &&
        s.age >= 3 &&
        s.age < 36
          ? Math.abs(s.age - 18) <= 3
            ? "PERFECT"
            : "GOOD"
          : "MISS";
      s.results.push(s.grade);
      if (s.grade === "MISS") {
        s.phase = "release";
        s.reason = "miss";
        s.age = 0;
      } else {
        s.phase = "action";
        s.age = 0;
        s.from = roots(a, b);
      }
    }
    return;
  }
  if (s.route === "super") {
    const t = s.age;
    if (t <= s.entryTicks) entry(s, a, b, t, s.entryTicks);
    else if (t < 150)
      place(s, a, b, [
        -145 + (t - s.entryTicks) * 0.9,
        0,
        65,
        0,
        -180 + (t - s.entryTicks) * 0.5,
        0,
      ]);
    else if (t < 198) place(s, a, b, [-80, 0, 85, 0, -160, 0]);
    else if (t < 330)
      place(s, a, b, [
        -90,
        0,
        85 + Math.sin(t * 0.17) * 24,
        95 + Math.abs(Math.sin(t * 0.11)) * 15,
        -180,
        0,
      ]);
    else if (t < 405)
      place(s, a, b, [
        -110,
        0,
        85 + Math.cos(t * 0.18) * 38,
        45 + Math.sin(t * 0.18) * 40,
        -180,
        0,
      ]);
    else {
      a.y += (s.floor - a.y) * 0.15;
      b.y += (s.floor - b.y) * 0.13;
    }
  } else {
    const p = sceneAction(s)!,
      v = sample(p, s.age),
      u = Math.min(1, s.age / 12);
    const intended = [
      s.anchor + v[0] * s.facing,
      s.floor - v[1],
      s.anchor + v[2] * s.facing,
      s.floor - v[3],
      s.anchor + v[4] * s.facing,
      s.floor - v[5],
    ];
    const pos = intended.map((x, i) => s.from[i] + (x - s.from[i]) * u);
    a.x = pos[0];
    a.y = pos[1];
    b.x = pos[2];
    b.y = pos[3];
    g.x = pos[4];
    g.y = pos[5];
  }
  const beat = johnnyApprovedBeat(s);
  if (beat) {
    const final =
      s.route === "super"
        ? beat.at === 395
        : s.step === johnnyRoutes[s.route].steps.length - 1 &&
          beat === sceneAction(s)!.beats.at(-1);
    impact(s, beat, final);
    s.hold = 3;
  }
  for (const ball of a.johnny!.powers.balls) {
    ball.previousX = ball.x;
    ball.previousY = ball.y;
    ball.age++;
    const ballBeat =
      s.route === "super"
        ? undefined
        : sceneAction(s)!.beats.find(
            (x) => x.visual === "ball" || x.visual === "joint",
          );
    const progress = ballBeat
      ? clamp((s.age - 5) / Math.max(1, ballBeat.at - 5), 0, 1)
      : 0;
    const originX = g.x + 18 * s.facing,
      originY = g.y - (s.route === "horseback" ? 154 : 75);
    const goal = ball.slot === s.step % 2 && ballBeat;
    ball.x = goal
      ? originX + (b.x - originX) * progress
      : originX + (ball.slot ? 10 : -10) * s.facing;
    ball.y = goal
      ? originY +
        (b.y - 60 - originY) * progress -
        Math.sin(progress * Math.PI) * 45
      : originY + ball.slot * 10;
  }
  const duration =
    s.route === "super" ? johnnySuperDuration : sceneAction(s)!.duration;
  if (s.age >= duration) {
    if (
      s.route === "super" ||
      s.step >= johnnyRoutes[s.route].steps.length - 1
    ) {
      s.phase = "release";
      s.reason = "finished";
      s.age = 0;
    } else {
      s.step++;
      s.phase = "prompt";
      s.age = 0;
      s.grade = null;
    }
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
  if (s.route === "super")
    return {
      clip:
        s.age < 40
          ? s.mounted
            ? "horseDrill"
            : "johnnyRelayCharge"
          : s.age < 65
            ? s.mounted
              ? "horseDrill"
              : "horseMount"
            : s.age < 150
              ? "horseDash"
              : s.age < 198
                ? "horseDrill"
                : s.mounted
                  ? "horseDrill"
                  : s.age < 222
                    ? "horseLeave"
                    : "johnnyRelayCharge",
      tick: s.age < 65 ? s.age * 0.35 : s.age,
    };
  const p = sceneAction(s)!;
  const portalTick = s.age < 14 ? s.age * 1.5 : 24 + (s.age - 14) * 2;
  return {
    clip: s.phase === "action" ? p.owner : s.mounted ? "horseIdle" : "idle",
    tick:
      s.phase === "action"
        ? p.owner === "johnnyWormhole"
          ? portalTick
          : s.age
        : 0,
  };
}
