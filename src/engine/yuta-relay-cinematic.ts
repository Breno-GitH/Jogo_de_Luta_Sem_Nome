import type { Fighter, Match } from "./combat";
import type { InputFrame } from "./types";
import {
  createRelayQte,
  currentQte,
  evaluateRelayQte,
  nextRelayQte,
  tickRelayQte,
} from "./combo-relay-qte";
import {
  cinematicSteps,
  relayActions,
  type RelayAction,
  type RelayFamily,
} from "./yuta-relay-cinematic-data";
import { releaseRikaCapture } from "./yuta-capture";
export interface YutaRelayScene {
  id: number;
  owner: number;
  victim: number;
  route: RelayFamily;
  phase: "entry" | "prompt" | "action" | "release";
  age: number;
  clock: number;
  hold: number;
  anchor: number;
  floor: number;
  facing: number;
  qteFacing: number;
  arena: string;
  from: number[];
  impacts: string[];
  hits: number;
  damage: number;
  reason: string;
  results: { index: number; grade: string; action: string }[];
  initialCombo: number;
  initialAir: number;
  energyReserved: number;
  energySpent: number;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const arenaKey = (m: Match) =>
  JSON.stringify([m.arena.id, m.arena.cairo?.area, m.arena.budokai?.area]);
const positions = (a: Fighter, b: Fighter) => [
  a.x,
  a.y,
  b.x,
  b.y,
  a.yuta!.rika.x,
  a.yuta!.rika.y,
];
export function beginYutaRelayScene(
  m: Match,
  a: Fighter,
  route: RelayFamily,
  needsSpeech = false,
) {
  const s = a.yuta!,
    b = a.opponent!;
  if (
    m.yutaRelayScene ||
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive ||
    s.relay.cinematicUsed ||
    s.manifest.remaining > 0 ||
    !s.relay.offer ||
    !["hitstun", "grabbed"].includes(b.state) ||
    a.health <= 0 ||
    b.health <= 0
  )
    return false;
  if (b.state === "grabbed" && s.rika.capture?.victim !== b.id) return false;
  const steps = cinematicSteps(route, needsSpeech);
  const energy = route === "loveBurst" ? 24 : 0;
  if (a.meter < energy) return false;
  if (route.startsWith("manifest") && !s.manifest.remaining) return false;
  const budget = (action: string) => {
    const beats = relayActions[action as RelayAction].beats.filter(
      (b) => b.damage > 0,
    );
    return (
      b.combo + beats.length <= a.data.combatLimits!.maxHits &&
      b.comboAirHits + beats.filter((b) => b.air).length <=
        a.data.combatLimits!.maxAirHits
    );
  };
  if (s.relay.resource < steps[0].cost || !budget(steps[0].action))
    return false;
  const from = positions(a, b),
    floor = Math.max(a.groundY, b.groundY);
  releaseRikaCapture(a, "relay-handoff");
  a.meter -= energy;
  s.manifest.duo = null;
  s.relay.qte = createRelayQte(
    route,
    steps,
    s.relay.offer?.initiator ?? "yuta",
    ++s.relay.serial,
  );
  s.relay.offer = null;
  s.relay.cinematicUsed = true;
  s.relay.count = 0;
  m.yutaRelayScene = {
    id: s.relay.serial,
    owner: a.id,
    victim: b.id,
    route,
    phase: "entry",
    age: 0,
    clock: 0,
    hold: 0,
    anchor: clamp((a.x + b.x) / 2, 350, 930),
    floor,
    facing: a.facing,
    qteFacing: a.facing,
    arena: arenaKey(m),
    from,
    impacts: [],
    hits: 0,
    damage: 0,
    reason: "",
    results: [],
    initialCombo: b.combo,
    initialAir: b.comboAirHits,
    energyReserved: energy,
    energySpent: 0,
  };
  for (const f of [a, b]) {
    f.setState(f === a ? "grabbing" : "grabbed");
    f.buffer.clear();
    f.vx = f.vy = 0;
    f.knockedDown = false;
    f.actionClip = "";
  }
  s.rika.phase = "following";
  s.rika.tick = 0;
  s.rika.struck = true;
  m.hitstop = 0;
  return true;
}
function place(m: Match, s: YutaRelayScene, values: number[]) {
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    r = a.yuta!.rika;
  [a.x, a.y, b.x, b.y, r.x, r.y] = values.map((n) => Math.round(n * 256) / 256);
  a.facing = Math.sign(b.x - a.x) || s.facing;
  b.facing = -a.facing;
  r.facing = Math.sign(b.x - r.x) || s.facing;
  a.vx = a.vy = b.vx = b.vy = 0;
  r.tick = s.age;
}
function absolute(s: YutaRelayScene, key: number[]) {
  return [
    s.anchor + key[1] * s.facing,
    s.floor - key[2],
    s.anchor + key[3] * s.facing,
    s.floor - key[4],
    s.anchor + key[5] * s.facing,
    s.floor - key[6],
  ];
}
function motion(m: Match, s: YutaRelayScene, keys: number[][]) {
  let prev = [0, ...s.from],
    next = keys[keys.length - 1];
  for (const key of keys) {
    if (s.age <= key[0]) {
      next = key;
      break;
    }
    prev = [key[0], ...absolute(s, key)];
  }
  const target = absolute(s, next),
    p = clamp((s.age - prev[0]) / Math.max(1, next[0] - prev[0]), 0, 1),
    ease = p * p * (3 - 2 * p);
  place(
    m,
    s,
    target.map((n, i) => prev[i + 1] + (n - prev[i + 1]) * ease),
  );
}
/** Idempotent simulation cleanup; no visual callback is needed to release a captured fighter. */
export function finishYutaRelayScene(m: Match, reason = "finished") {
  const c = m.yutaRelayScene;
  if (!c) return;
  const a = m.fighters[c.owner],
    b = m.fighters[c.victim],
    state = a.yuta;
  if (state) {
    a.meter = Math.min(
      a.meterMaximum,
      a.meter + (c.energyReserved ?? 0) - (c.energySpent ?? 0),
    );
    releaseRikaCapture(a, reason);
    state.relay.lastCinematic = {
      route: c.route,
      reason,
      results: c.results,
      hits: c.hits,
      damage: c.damage,
    };
    state.relay.qte = null;
    state.relay.offer = null;
    state.rika.phase = "returning";
    state.rika.tick = 0;
    state.rika.cooldown = Math.max(100, state.rika.cooldown);
  }
  for (const f of [a, b]) {
    f.buffer.clear();
    f.actionClip = "";
    f.vx = f.vy = 0;
    f.knockedDown = false;
    f.setState(
      f.health <= 0
        ? "ko"
        : f === a
          ? f.y < c.floor
            ? "air"
            : "throwRecover"
          : "hitstun",
    );
    f.stun = f === a ? 0 : 20;
    f.y = Math.min(c.floor, f.y);
  }
  if (b.health > 0) {
    b.vx = c.facing * 5;
    b.vy = b.y < c.floor ? -2 : -4;
  }
  m.hitstop = 0;
  m.yutaRelayScene = undefined;
}
function release(s: YutaRelayScene, reason: string) {
  s.phase = "release";
  s.age = 0;
  s.reason = reason;
}
export function auditYutaRelayScene(m: Match) {
  const c = m.yutaRelayScene;
  if (!c) return;
  const a = m.fighters[c.owner],
    b = m.fighters[c.victim];
  if (
    m.phase !== "fight" ||
    !a?.yuta ||
    !b ||
    a.health <= 0 ||
    b.health <= 0 ||
    !a.yuta.relay.qte ||
    !Number.isFinite(c.clock) ||
    !Number.isFinite(c.age) ||
    (c.phase === "action" &&
      (!a.yuta.relay.qte?.resolved ||
        a.yuta.relay.qte.phase !== "executing" ||
        !a.yuta.relay.qte.accepted)) ||
    arenaKey(m) !== c.arena ||
    c.clock > 750 ||
    !["grabbing", "cinematic"].includes(a.state) ||
    b.state !== "grabbed"
  )
    finishYutaRelayScene(m, "interrupted");
}
/** Fixed-step cinematic ownership begins only after a real starter contact. */
export function stepYutaRelayScene(
  m: Match,
  inputs: [InputFrame, InputFrame],
  impact: (
    s: YutaRelayScene,
    key: string,
    damage: number,
    air: boolean,
    final: boolean,
  ) => void,
) {
  const s = m.yutaRelayScene!;
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    state = a.yuta!,
    q = state.relay.qte!;
  s.clock++;
  q.clock++;
  if (q.result) q.resultAge++;
  for (const f of [a, b]) {
    f.buffer.clear();
    f.input = inputs[f.id];
  }
  if (s.hold > 0) {
    s.hold--;
    return;
  }
  s.age++;
  if (s.phase === "entry") {
    const lifted = s.route === "catapult" || s.route === "aerial";
    motion(m, s, [
      [24, -100, 0, 45, lifted ? 180 : 65, -65, lifted ? 100 : 30],
    ]);
    if (s.age >= 24) {
      s.phase = "prompt";
      s.age = q.age = 0;
      s.qteFacing = a.facing;
    }
    return;
  }
  if (s.phase === "release") {
    if (s.age >= 18) finishYutaRelayScene(m, s.reason);
    else {
      a.y += (s.floor - a.y) * 0.16;
      b.y += (s.floor - b.y) * 0.16;
      state.rika.y += (s.floor - state.rika.y) * 0.12;
    }
    return;
  }
  if (s.phase === "prompt") {
    q.age++;
    const grade = evaluateRelayQte(q, inputs[s.owner], s.qteFacing ?? s.facing);
    if (grade) {
      const step = currentQte(q);
      s.results.push({ index: q.index, grade, action: step.action });
      if (grade === "MISS") {
        release(s, "miss");
        return;
      }
      // Resource and branch availability were settled before presenting this input.
      state.relay.resource = Math.max(0, state.relay.resource - step.cost);
      if (step.action === "loveBurst") s.energySpent = s.energyReserved;
      if (step.actor !== q.actor) state.relay.count++;
      q.actor = step.actor;
      s.phase = "action";
      s.age = 0;
      s.from = positions(a, b);
      return;
    }
    if (q.age >= currentQte(q).duration) {
      tickRelayQte(q);
      s.results.push({
        index: q.index,
        grade: "MISS",
        action: currentQte(q).action,
      });
      release(s, "miss");
    }
    return;
  }
  const step = currentQte(q),
    profile = relayActions[step.action as RelayAction];
  if (!profile) {
    release(s, "invalid-action");
    return;
  }
  q.age = s.age;
  motion(m, s, profile.keys);
  for (const beat of profile.beats)
    if (beat.at === s.age) {
      const key = `${q.index}:${beat.at}`;
      if (!s.impacts.includes(key)) {
        impact(
          s,
          key,
          beat.damage,
          beat.air,
          !!step.finish && beat === profile.beats.at(-1),
        );
        q.contact = true;
        s.hold = beat.damage ? 4 : 2;
        if (step.action === "speech") {
          state.relay.speechUsed = true;
          state.copy.speechMark = 26;
          state.copy.cooldowns.speech = Math.max(
            240,
            state.copy.cooldowns.speech,
          );
        }
      }
    }
  if (s.age >= profile.duration) {
    if (step.finish || q.index === q.steps.length - 1) {
      release(s, "finished");
      return;
    }
    nextRelayQte(q);
    const next = currentQte(q),
      maxSwaps =
        s.route === "manifestLaunch"
          ? 4
          : s.route.startsWith("manifest") ||
              s.route === "capture" ||
              s.route === "catapult" ||
              s.route === "loveBurst" ||
              s.route === "total" ||
              (s.route === "speech" && q.steps.length === 4)
            ? 3
            : 2;
    const budget = (action: string) => {
      const beats = relayActions[action as RelayAction].beats.filter(
        (b) => b.damage > 0,
      );
      return (
        b.combo + beats.length <= a.data.combatLimits!.maxHits &&
        b.comboAirHits + beats.filter((b) => b.air).length <=
          a.data.combatLimits!.maxAirHits
      );
    };
    if (next.options)
      next.options = next.options.filter(
        (o) =>
          state.relay.count + (o.actor !== q.actor ? 1 : 0) <= maxSwaps &&
          budget(o.action),
      );
    if (
      state.relay.resource < next.cost ||
      (!next.options &&
        (state.relay.count + (next.actor !== q.actor ? 1 : 0) > maxSwaps ||
          !budget(next.action))) ||
      next.options?.length === 0
    ) {
      release(s, "resource-limit");
      return;
    }
    s.phase = "prompt";
    s.qteFacing = a.facing;
    s.age = q.age = 0;
    s.from = positions(a, b);
  }
}
export function yutaRelayPose(m: Match, f: Fighter) {
  const s = m.yutaRelayScene;
  if (!s) return;
  if (f.id !== s.owner)
    return {
      clip:
        f.data.reactionClips?.[
          f.y < s.floor - 35 ? "damageAir" : "damageHeavy"
        ] ?? (f.y < s.floor - 35 ? "damageAir" : "damageHeavy"),
      tick: s.age % 12,
    };
  const q = f.yuta!.relay.qte!,
    step = currentQte(q),
    t = s.age;
  if (s.phase !== "action")
    return { clip: f.y < s.floor - 30 ? "jumpApex" : "idle", tick: 0 };
  const profile = relayActions[step.action as RelayAction];
  if (profile?.yutaClip) return { clip: profile.yutaClip, tick: t };
  const clips: Record<string, string> = {
    boost:
      s.route.startsWith("manifest") && t >= 25
        ? "yutaLaunchAcrobatics"
        : t < 25
          ? "dashForward"
          : "jumpRise",
    doubleCut: t < 24 ? "yutaCursedRush" : "yutaRushReturn",
    uppercut: step.actor === "yuta" ? "yutaRisingCut" : "jumpApex",
    bladeLift: "yutaRisingCut",
    airDouble: t < 24 ? "air_yutaLift" : "air_yutaAdvance",
    airSpin: "yutaAerialSpin",
    directional: "air_yutaAdvance",
    downFinal: "air_yutaDive",
    joint: s.route.startsWith("manifest") ? "yutaAcroFinish" : "yutaJointCut",
    speech: "yutaCursedSpeech",
    vault: "yutaVault",
    twinCross: "yutaManifestCross",
    carousel: "yutaLaunchAcrobatics",
  };
  return {
    clip: clips[step.action] ?? "idle",
    tick: Math.max(
      0,
      step.action === "doubleCut"
        ? t < 24
          ? t * 0.65
          : t - 22
        : step.action === "airDouble" && t >= 24
          ? t - 20
          : t,
    ),
  };
}
