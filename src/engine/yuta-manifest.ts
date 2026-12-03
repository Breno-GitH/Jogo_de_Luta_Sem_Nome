import type { Fighter, Match } from "./combat";
import type { Move } from "./types";
export type DuoKind =
  | "jab"
  | "cross"
  | "heavy"
  | "overhead"
  | "aerial"
  | "rush"
  | "launch"
  | "fold"
  | "sweep"
  | "twin";
export interface YutaDuoAction {
  id: number;
  source: string;
  kind: DuoKind;
  age: number;
  duration: number;
  at: number[];
  hits: number[];
  confirmed: boolean;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  facing: number;
}
export interface YutaManifestState {
  remaining: number;
  cooldown: number;
  duo: YutaDuoAction | null;
  duoCooldown: number;
  serial: number;
  exclusiveCooldown: number;
  pending: { source: string; age: number; cast: number } | null;
  exhaustion: number;
}
export const newYutaManifest = (): YutaManifestState => ({
  remaining: 0,
  cooldown: 0,
  duo: null,
  duoCooldown: 0,
  serial: 0,
  exclusiveCooldown: 0,
  pending: null,
  exhaustion: 0,
});
export const manifestStrikeId = "yutaManifestStrike";
export const manifestStrike: Move = {
  special: "yuta",
  kind: "yuta",
  startup: 18,
  active: 5,
  recovery: 32,
  damage: 72,
  stun: 28,
  blockstun: 13,
  push: 6,
  launch: -8,
  rank: 3,
  level: "mid",
  cost: 18,
  box: { x: 28, y: -132, w: 150, h: 130 },
  cancels: [],
  hitstop: 9,
};
export function canManifestStrike(f: Fighter) {
  const s = f.yuta;
  return (
    !!s &&
    s.manifest.remaining > 0 &&
    s.relay.resource >= 35 &&
    !s.manifest.exclusiveCooldown &&
    !s.manifest.duoCooldown &&
    !s.manifest.duo &&
    !s.rika.holding &&
    !s.rika.cooldown &&
    ["following", "hidden"].includes(s.rika.phase) &&
    !f.airborne &&
    f.meter >= 18 &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (["idle", "walk", "crouch", "dash", "landing"].includes(f.state) ||
      f.canSpecialCancel())
  );
}
export function clearYutaDuo(f: Fighter) {
  if (!f.yuta) return;
  f.yuta.manifest.duo = null;
  f.yuta.manifest.pending = null;
  if (f.yuta.rika.phase === "duo") {
    f.yuta.rika.phase = "returning";
    f.yuta.rika.tick = 0;
  }
}
/** One command creates one finite partner action. Each strike still requires its own collision. */
export function beginYutaDuo(f: Fighter, id: string, queued = false) {
  const s = f.yuta;
  if (
    !s?.manifest.remaining ||
    s.rika.holding ||
    !["following", "hidden", "returning", "duo"].includes(s.rika.phase)
  )
    return;
  if (
    [
      "yutaCursedSpeech",
      "yutaRikaGrab",
      "yutaRikaPunch",
      "yutaManifest",
      "yutaDomain",
      "throw",
    ].includes(id)
  )
    return;
  const normal = /^(stand|crouch|air)_/.test(id);
  if (
    !normal &&
    ![
      "yutaCursedRush",
      "yutaRushReturn",
      "yutaRushFinish",
      "yutaRisingCut",
      "yutaExecution",
      "yutaThinIce",
      "yutaDhruv",
      manifestStrikeId,
    ].includes(id)
  )
    return;
  if (s.manifest.duo || s.manifest.duoCooldown) {
    if (!queued)
      s.manifest.pending = { source: id, age: 0, cast: s.relay.cast };
    return;
  }
  const kind: DuoKind =
    id === manifestStrikeId
      ? "twin"
      : id === "yutaRushReturn"
        ? "cross"
        : id === "yutaRushFinish"
          ? "heavy"
          : id === "yutaCursedRush"
            ? "rush"
            : id === "yutaRisingCut"
              ? "launch"
              : id === "yutaExecution"
                ? "heavy"
                : id === "yutaThinIce"
                  ? "fold"
                  : id === "yutaDhruv"
                    ? "sweep"
                    : id.startsWith("crouch")
                      ? "overhead"
                      : id.startsWith("air")
                        ? "aerial"
                        : id.endsWith("heavy")
                          ? "heavy"
                          : id.endsWith("medium")
                            ? "cross"
                            : "jab";
  const at =
      kind === "twin"
        ? [14, 27]
        : id === "crouch_medium"
          ? [Math.max(6, (f.move?.startup ?? 11) - 4)]
          : [
              Math.max(
                10,
                (f.move?.startup ?? 12) + (kind === "heavy" ? -3 : 5),
              ),
            ],
    r = s.rika;
  s.manifest.duo = {
    id: ++s.manifest.serial,
    source: id,
    kind,
    age: 0,
    duration: at.at(-1)! + 10,
    at: queued ? at.map((t) => Math.max(6, t - f.stateFrame)) : at,
    hits: [],
    confirmed: false,
    fromX: r.x,
    fromY: r.y,
    x: f.x + f.facing * (kind === "rush" ? 80 : kind === "cross" ? 165 : 55),
    y: f.y - (kind === "overhead" ? 45 : kind === "aerial" ? 25 : 10),
    facing: kind === "cross" ? -f.facing : f.facing,
  };
  if (queued) s.manifest.duo.duration = s.manifest.duo.at.at(-1)! + 10;
  s.manifest.duoCooldown =
    kind === "twin" ? 54 : kind === "heavy" ? 28 : kind === "jab" ? 20 : 24;
  r.phase = "duo";
  r.tick = 0;
  r.struck = true;
  if (id === manifestStrikeId) {
    s.relay.resource -= 35;
    s.manifest.exclusiveCooldown = 180;
  }
}
export function confirmYutaDuo(f: Fighter, id: string) {
  const d = f.yuta?.manifest.duo,
    t = f.opponent;
  if (!d || !t || d.source !== id) return;
  d.confirmed = true;
  if (d.kind === "launch") {
    d.x = t.x - d.facing * 72;
    d.y = t.y - 45;
  }
}
export function stepYutaManifest(m: Match, f: Fighter) {
  const s = f.yuta;
  if (!s) return;
  const state = s.manifest,
    r = s.rika;
  r.full = state.remaining > 0;
  if (state.exhaustion > 0) state.exhaustion--;
  if (state.duoCooldown > 0) state.duoCooldown--;
  if (state.exclusiveCooldown > 0) state.exclusiveCooldown--;
  if (state.pending) {
    state.pending.age++;
    if (
      !state.remaining ||
      state.pending.age > 26 ||
      f.state !== "attack" ||
      f.moveId !== state.pending.source ||
      state.pending.cast !== s.relay.cast
    )
      state.pending = null;
    else if (!state.duo && !state.duoCooldown) {
      const next = state.pending;
      state.pending = null;
      beginYutaDuo(f, next.source, true);
    }
  }
  const d = state.duo;
  if (!d) return;
  if (
    !state.remaining ||
    f.health <= 0 ||
    m.phase !== "fight" ||
    m.cinematicActive ||
    m.capture ||
    ["hitstun", "grabbed", "ko", "blockstun"].includes(f.state)
  ) {
    clearYutaDuo(f);
    return;
  }
  d.age++;
  r.tick = d.age;
  r.facing = d.facing;
  if (d.kind === "rush" && f.moveId === d.source) {
    d.x = f.x + d.facing * 80;
    d.y = f.y - 15;
  }
  d.x = Math.max(95, Math.min(1185, d.x));
  d.y = Math.max(100, Math.min(f.groundY, d.y));
  const p = Math.min(1, d.age / Math.max(5, d.at[0] - 4)),
    ease = p * p * (3 - 2 * p);
  r.x = Math.round((d.fromX + (d.x - d.fromX) * ease) * 256) / 256;
  r.y = Math.round((d.fromY + (d.y - d.fromY) * ease) * 256) / 256;
  if (d.at.includes(d.age) && !d.hits.includes(d.age)) {
    d.hits.push(d.age);
    if (d.kind !== "launch" || d.confirmed) {
      const up = d.kind === "launch" || d.kind === "aerial";
      const width = d.kind === "heavy" || d.kind === "twin" ? 105 : 78;
      const box = {
        x: r.x + (d.facing > 0 ? 28 : -28 - width),
        y: r.y - (up ? 155 : 120),
        w: width,
        h: up ? 145 : 95,
      };
      const move: Move = {
        startup: 0,
        active: 1,
        recovery: 0,
        damage:
          d.kind === "jab"
            ? 12
            : d.kind === "twin"
              ? 25
              : d.kind === "heavy"
                ? 29
                : 20,
        stun: up ? 18 : 14,
        blockstun: 6,
        push: 3,
        launch: up ? -6 : 0,
        rank: 2,
        level: "mid",
        kind: "yutaRika",
        special: "yuta",
        box: { x: 0, y: 0, w: 0, h: 0 },
        cancels: [],
        hitstop: 4,
        meterGain: 1,
      };
      m.applyYutaContact(f, move, `yutaDuo:${d.id}:${d.age}`, box, d.facing);
    }
  }
  if (d.age >= d.duration) {
    const pending = state.pending;
    clearYutaDuo(f);
    state.pending = pending;
  }
}
