import type { Fighter, Match } from "./combat";
import type { Move, Rect } from "./types";
import { offerRelay } from "./combo-relay";

export const pureLoveBeamId = "yutaPureLoveBeam";
export interface YutaBeamCast {
  serial: number;
  full: boolean;
  age: number;
  facing: number;
  fromX: number;
  fromY: number;
  pulses: number[];
  contacts: {
    pulse: number;
    target: number;
    blocked: boolean;
    damage: number;
  }[];
}
export interface YutaBeamState {
  serial: number;
  cooldown: number;
  active: YutaBeamCast | null;
}
export const newYutaBeam = (): YutaBeamState => ({
  serial: 0,
  cooldown: 0,
  active: null,
});
export const beamProfile = (full: boolean) =>
  full
    ? {
        startup: 25,
        active: 24,
        recovery: 42,
        cost: 30,
        range: 540,
        radius: 28,
        pulses: [25, 32, 40, 47],
        damage: [23, 23, 23, 47],
        cooldown: 180,
      }
    : {
        startup: 34,
        active: 18,
        recovery: 38,
        cost: 24,
        range: 480,
        radius: 22,
        pulses: [34, 41, 50],
        damage: [22, 22, 46],
        cooldown: 150,
      };
export function yutaBeamMove(f: Fighter, id: string): Move | undefined {
  if (id !== pureLoveBeamId || !f.yuta) return;
  const p = beamProfile(
    f.yuta.beam?.active?.full ?? f.yuta.manifest.remaining > 0,
  );
  return {
    special: "yuta",
    kind: "yutaTechnique",
    startup: p.startup,
    active: p.active,
    recovery: p.recovery,
    damage: 0,
    stun: 0,
    blockstun: 0,
    push: 0,
    launch: 0,
    rank: 2,
    level: "mid",
    cost: p.cost,
    box: { x: 0, y: 0, w: 0, h: 0 },
    cancels: [],
    meterGain: 0,
  };
}
export function canBeginYutaBeam(f: Fighter) {
  const s = f.yuta;
  return (
    !!s &&
    !s.beam.active &&
    !s.beam.cooldown &&
    !s.rika.holding &&
    ["hidden", "following", "returning", "duo"].includes(s.rika.phase)
  );
}
export function beginYutaBeam(f: Fighter, id: string) {
  if (id !== pureLoveBeamId || !f.yuta) return;
  const s = f.yuta,
    r = s.rika,
    full = s.manifest.remaining > 0;
  s.manifest.duo = null;
  s.manifest.pending = null;
  s.relay.offer = null;
  s.beam.active = {
    serial: ++s.beam.serial,
    full,
    age: 0,
    facing: f.facing,
    fromX: r.phase === "hidden" ? f.x - f.facing * 65 : r.x,
    fromY: r.phase === "hidden" ? f.y - 5 : r.y,
    pulses: [],
    contacts: [],
  };
  s.beam.cooldown = beamProfile(full).cooldown;
  r.phase = "beam";
  r.tick = 0;
  r.struck = true;
  r.facing = f.facing;
}
export function finishYutaBeam(f: Fighter) {
  const s = f.yuta;
  if (!s?.beam?.active) return;
  s.beam.active = null;
  if (s.rika.phase === "beam") {
    s.rika.phase = "returning";
    s.rika.tick = 0;
  }
}
/** Lifecycle cleanup also runs when ordinary combat is paused by round or stage ownership. */
export function auditYutaBeams(m: Match) {
  for (const f of m.fighters)
    if (
      f.yuta?.beam.active &&
      (m.phase !== "fight" ||
        f.health <= 0 ||
        f.opponent!.health <= 0 ||
        f.state !== "attack" ||
        f.moveId !== pureLoveBeamId ||
        m.capture ||
        m.cinematicActive)
    )
      finishYutaBeam(f);
}
export function beamPhase(cast: YutaBeamCast) {
  const p = beamProfile(cast.full);
  return cast.age < p.startup
    ? "charge"
    : cast.age < p.startup + p.active
      ? "fire"
      : "recovery";
}
/** One anchor is shared by the mouth sprite, the visible beam and its finite collision. */
export function beamMouth(f: Fighter, cast = f.yuta?.beam.active) {
  if (!cast) return;
  const p = beamProfile(cast.full),
    recoil =
      cast.age >= p.startup && cast.age < p.startup + p.active
        ? Math.sin(((cast.age - p.startup) * Math.PI) / 4) * 3
        : 0;
  return {
    x: Math.round((f.yuta!.rika.x + cast.facing * (108 - recoil)) * 256) / 256,
    y: f.y - 92,
  };
}
export function beamVolume(
  f: Fighter,
  cast = f.yuta?.beam.active,
): Rect | undefined {
  if (!cast || beamPhase(cast) !== "fire") return;
  const p = beamProfile(cast.full),
    o = beamMouth(f, cast)!;
  const range = Math.max(
    0,
    Math.min(p.range, cast.facing > 0 ? 1280 - o.x : o.x),
  );
  return {
    x: cast.facing > 0 ? o.x : o.x - range,
    y: o.y - p.radius,
    w: range,
    h: p.radius * 2,
  };
}
export function stepYutaBeam(m: Match, f: Fighter) {
  const s = f.yuta;
  if (!s) return;
  if (s.beam.cooldown > 0) s.beam.cooldown--;
  const b = s.beam.active;
  if (!b) return;
  if (
    f.state !== "attack" ||
    f.moveId !== pureLoveBeamId ||
    f.health <= 0 ||
    f.opponent!.health <= 0 ||
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive
  ) {
    finishYutaBeam(f);
    return;
  }
  const p = beamProfile(b.full),
    r = s.rika;
  b.age = f.stateFrame;
  r.phase = "beam";
  r.tick = b.age;
  r.facing = b.facing;
  f.vx = 0;
  const progress = Math.min(1, b.age / (b.full ? 14 : 23)),
    ease = progress * progress * (3 - 2 * progress);
  r.x =
    Math.round((b.fromX + (f.x - b.facing * 32 - b.fromX) * ease) * 256) / 256;
  r.y = Math.round((b.fromY + (f.y - 5 - b.fromY) * ease) * 256) / 256;
  const pulse = p.pulses.indexOf(b.age),
    volume = beamVolume(f, b);
  if (pulse >= 0 && volume && !b.pulses.includes(pulse)) {
    // A spent pulse stays spent even if it misses or is blocked. Rendering never authorizes damage.
    b.pulses.push(pulse);
    const final = pulse === p.pulses.length - 1;
    const move: Move = {
      startup: 0,
      active: 1,
      recovery: 0,
      damage: p.damage[pulse],
      stun: final ? 25 : 12,
      blockstun: final ? 13 : 9,
      push: final ? 8 : 0,
      launch: final ? -3 : 0,
      rank: 2,
      level: "mid",
      kind: "yutaBeam",
      special: "yuta",
      box: { x: 0, y: 0, w: 0, h: 0 },
      cancels: [],
      hitstop: final ? 5 : 2,
      meterGain: 0,
    };
    const hit = m.applyYutaContact(
      f,
      move,
      `${pureLoveBeamId}:${b.serial}:${pulse}`,
      volume,
      b.facing,
    );
    if (hit) {
      b.contacts.push({
        pulse,
        target: hit.victim,
        blocked: hit.blocked,
        damage: hit.damage,
      });
      if (
        final &&
        !hit.blocked &&
        !s.manifest.remaining &&
        Math.abs(f.x - f.opponent!.x) <= 330
      ) {
        offerRelay(s.relay, {
          initiator: "yuta",
          partner: "rika",
          type: "finish",
          duration: 26,
          source: `${s.relay.cast}:${pureLoveBeamId}`,
          choices: [{ choice: "light", command: "J + K", cost: 20 }],
        });
      }
    }
  }
}
