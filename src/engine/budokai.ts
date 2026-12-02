import type { ArenaState } from "./arenas";
import type { ArenaTerrain } from "./arena-terrain";
import type { CombatHit, Match } from "./combat";
import { neutral } from "./types";

export type BudokaiArea = "tournament" | "snake";
export type BudokaiEventKind =
  | "ki-flare"
  | "ring-shockwave"
  | "ki-crossfire"
  | "snake-pulse"
  | "spirit-gust";
export type TournamentReaction =
  | "watch"
  | "announce"
  | "combo"
  | "edge"
  | "super"
  | "transform"
  | "ringout"
  | "panic"
  | "return";
export interface BudokaiSequence {
  kind: "departure" | "wish" | "return";
  tick: number;
  duration: number;
  origins: number[];
  heights: number[];
  targets: number[];
}
export interface BudokaiSeries {
  used: boolean;
  otherworld: boolean;
  returned: boolean;
  firstLoser?: number;
  pending?: "departure" | "wish";
  departureActor?: "tien" | "piccolo";
}
export const createBudokaiSeries = (): BudokaiSeries => ({
  used: false,
  otherworld: false,
  returned: false,
});
export interface BudokaiState {
  area: BudokaiArea;
  sequence?: BudokaiSequence;
  returnX: number[];
  saved: Partial<Record<BudokaiArea, ArenaTerrain[]>>;
  pendingEvent?: BudokaiEventKind;
  waveX: number;
  hitSerials: number[];
  reaction: TournamentReaction;
  reactionAt: number;
  reactionUntil: number;
  formKey: string;
}
export const budokaiDuration = {
  departure: 210,
  wish: 420,
  return: 150,
} as const;
const clamp = (n: number, l: number, r: number) => Math.max(l, Math.min(r, n));
const ease = (n: number) => {
  const p = clamp(n, 0, 1);
  return p * p * (3 - 2 * p);
};
export function createBudokai(): BudokaiState {
  return {
    area: "tournament",
    returnX: [400, 880],
    saved: {},
    waveX: 640,
    hitSerials: [],
    reaction: "watch",
    reactionAt: 0,
    reactionUntil: 0,
    formKey: "",
  };
}
export function tournamentReaction(
  a: ArenaState,
  kind: TournamentReaction,
  duration = 90,
) {
  const b = a.budokai;
  if (!b) return;
  b.reaction = kind;
  b.reactionAt = a.tick;
  b.reactionUntil = a.tick + duration;
}
export function currentTournamentReaction(a: ArenaState): TournamentReaction {
  return a.budokai && a.tick < a.budokai.reactionUntil
    ? a.budokai.reaction
    : "watch";
}
export function clearOldTournamentHole(a: ArenaState) {
  if (a.id !== "budokai") return;
  const obsolete = (kind: string) =>
    ["ring-edge", "tournament-mark", "tournament-debris"].includes(kind);
  a.terrain = a.terrain.filter((t) => !obsolete(t.kind));
  for (const area of ["tournament", "snake"] as const)
    if (a.budokai?.saved[area])
      a.budokai.saved[area] = a.budokai.saved[area]!.filter(
        (t) => !obsolete(t.kind),
      );
  if (
    [
      "ring-fracture",
      "temple-fall",
      "rail-break",
      "snake-instability",
    ].includes(String(a.hazard?.kind))
  )
    a.hazard = undefined;
  a.collapsed = [];
  if(a.budokai?.area==="tournament"){if(["ki-flare","ki-crossfire","ring-shockwave"].includes(String(a.hazard?.kind)))a.hazard=undefined;a.budokai.pendingEvent=undefined;}
}
function resetActors(m: Match, state: "idle") {
  m.projectiles = [];
  m.kiProjectiles = [];
  m.beams = [];
  m.hitstop = 0;
  m.hits = [];
  for (const f of m.fighters) {
    if (f.omnitrix) f.omnitrix.objects = [];
    f.vx = f.vy = f.stun = 0;
    f.hitLaunch = f.knockedDown = false;
    f.combo = f.comboAge = f.comboAirHits = 0;
    f.buffer.clear();
    f.input = neutral();
    f.setState(state);
  }
}
function beginSequence(m: Match, kind: BudokaiSequence["kind"]) {
  const a = m.arena,
    b = a.budokai!;
  if (
    m.phase !== "intro" ||
    m.cinematicActive ||
    m.capture ||
    m.temporal.active ||
    m.hitstop ||
    m.fighters.some((f) => f.health <= 0) ||
    b.sequence
  )
    return false;
  const targets = m.fighters.map(
    (_, i) => 400 + (i * 480) / Math.max(1, m.fighters.length - 1),
  );
  b.sequence = {
    kind,
    tick: 0,
    duration: budokaiDuration[kind],
    origins: m.fighters.map((f) => f.x),
    heights: m.fighters.map((f) => f.y),
    targets: kind === "return" ? b.returnX : targets,
  };
  a.hazard = undefined;
  a.supports = [null, null];
  a.falling = [null, null];
  resetActors(m, "idle");
  tournamentReaction(
    a,
    kind === "return" ? "return" : "panic",
    budokaiDuration[kind] + 120,
  );
  return true;
}
/** The first decisive round schedules departure; a later equalizer schedules the wish. */
export function recordTournamentRound(m: Match, winner: number) {
  const series = m.budokaiSeries;
  if (!series || m.rules.training || m.arena.mode === "classico" || winner < 0)
    return;
  if (
    !series.used &&
    series.firstLoser === undefined &&
    m.wins.reduce((sum, n) => sum + n, 0) === 1
  ) {
    series.firstLoser = 1 - winner;
    series.departureActor=m.arena.assists?.lastMajor==='piccolo'?'piccolo':'tien';
    series.pending = "departure";
  } else if (
    series.otherworld &&
    !series.returned &&
    winner === series.firstLoser &&
    m.wins[0] === m.wins[1]
  )
    series.pending = "wish";
}
export function beginOtherworldJourney(m: Match) {
  const b = m.arena.budokai,
    series = m.budokaiSeries;
  if (
    !b ||
    !series ||
    m.arena.mode === "classico" ||
    b.area !== "tournament" ||
    series.used ||
    series.pending !== "departure"
  )
    return false;
  if (!beginSequence(m, "departure")) return false;
  series.used = true;
  series.pending = undefined;
  b.returnX = [400, 880];
  b.saved.tournament = m.arena.terrain;
  return true;
}
function finishSequence(m: Match) {
  const a = m.arena,
    b = a.budokai!,
    s = b.sequence!;
  if (s.kind === "wish") {
    b.sequence = undefined;
    beginSequence(m, "return");
    return;
  }
  b.area = s.kind === "departure" ? "snake" : "tournament";
  a.terrain = b.saved[b.area] ?? [];
  a.phase = 0;
  a.integrity = 0;
  a.hazard = undefined;
  a.nextEventAt = a.eventClock + 420;
  m.fighters.forEach((f, i) => {
    f.x = s.targets[i];
    f.y = 580;
    f.facing = f.x < 640 ? 1 : -1;
  });
  b.sequence = undefined;
  resetActors(m, "idle");
  if (m.budokaiSeries) {
    m.budokaiSeries.otherworld = b.area === "snake";
    if (s.kind === "return") m.budokaiSeries.returned = true;
  }
  if (s.kind === "return") tournamentReaction(a, "return", 180);
}
export function stepBudokai(m: Match, hits: readonly CombatHit[]): boolean {
  const a = m.arena,
    b = a.budokai;
  if (!b) return false;
  clearOldTournamentHole(a);
  if (m.temporal.active) return false;
  if (b.sequence) {
    // No local wall clock: snapshots, pause and DIO all own the same sequence ticks.
    const s = b.sequence;
    s.tick++;
    if (s.kind === "departure")
      m.fighters.forEach((f, i) => {
        const desired = s.tick < 52 ? "ko" : "idle";
        if (f.state !== desired) f.setState(desired);
        const p = ease((s.tick - 52) / 125);
        f.x = Math.round(s.origins[i] + (s.targets[i] - s.origins[i]) * p);
        f.y = Math.round(
          s.heights[i] + (580 - s.heights[i]) * p - Math.sin(p * Math.PI) * 160,
        );
        f.stateFrame++;
      });
    if (s.kind === "return")
      m.fighters.forEach((f, i) => {
        const p = ease((s.tick - 24) / 105);
        f.x = Math.round(s.origins[i] + (s.targets[i] - s.origins[i]) * p);
        f.y = Math.round(580 - Math.sin(p * Math.PI) * 70);
        f.stateFrame++;
      });
    if (s.tick >= s.duration) finishSequence(m);
    return true;
  }
  if (m.phase === "intro") {
    if (m.budokaiSeries?.pending === "departure" && beginOtherworldJourney(m))
      return true;
    if (
      m.budokaiSeries?.pending === "wish" &&
      b.area === "snake" &&
      beginSequence(m, "wish")
    ) {
      m.budokaiSeries.pending = undefined;
      return true;
    }
    if (m.intro.tick < 8 && currentTournamentReaction(a) !== "return")
      tournamentReaction(a, "announce", 170);
    return false;
  }
  if (m.phase !== "fight") {
    if (a.ringOutSeat !== undefined && b.reaction !== "ringout")
      tournamentReaction(a, "ringout", 180);
    return false;
  }
  const superActive =
    m.cinematicActive ||
    m.capture?.kind === "ultimate" ||
    m.fighters.some((f) => f.state === "attack" && f.move?.super);
  if (superActive && currentTournamentReaction(a) !== "super")
    tournamentReaction(a, "super", 90);
  const forms =
    m.fighters.map((f) => f.omnitrix?.active ?? f.data.id).join(":") +
    Boolean(m.fury) +
    Boolean(m.astaUnion);
  if (b.formKey && b.formKey !== forms) tournamentReaction(a, "transform", 100);
  b.formKey = forms;
  for (const hit of hits) {
    if (b.hitSerials.includes(hit.serial)) continue;
    b.hitSerials.push(hit.serial);
    b.hitSerials = b.hitSerials.slice(-64);
    if (hit.blocked) continue;
    tournamentReaction(
      a,
      hit.combo >= 4 ? "combo" : hit.damage >= 90 ? "super" : "watch",
      hit.combo >= 4 ? 100 : 60,
    );
    if (a.mode === "classico") continue;
    if (hit.damage >= 90 && b.area === "snake") {
      const victim = m.fighters[hit.victim];
      b.waveX = clamp(victim?.x ?? 640, 280, 1000);
      b.pendingEvent ??= "snake-pulse";
      a.nextEventAt = Math.min(a.nextEventAt, a.eventClock);
    }
  }
  if (a.ringOutSeat !== undefined || a.falling.some(Boolean)) {
    tournamentReaction(a, "ringout", 150);
    return false;
  }
  if (
    b.area === "tournament" &&
    !superActive &&
    currentTournamentReaction(a) === "watch" &&
    m.fighters.some((f) => f.x < 150 || f.x > 1130)
  )
    tournamentReaction(a, "edge", 45);
  if (a.mode === "classico") return false;
  if (m.cinematicActive || m.capture || m.hitstop) return false;
  if (
    b.pendingEvent &&
    a.hazard &&
    "age" in a.hazard &&
    a.hazard.stage === "cooldown"
  ) {
    a.hazard = undefined;
    a.nextEventAt = a.eventClock;
  }
  return false;
}
