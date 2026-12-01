import type { ArenaId, ArenaState } from "./arenas";
import type { CombatHit, Match } from "./combat";
import { overlaps, type InputFrame, type Rect } from "./types";
import { shapeHitsRect } from "./geometry";

export type AssistId =
  | "tien-kikoho"
  | "chiaotzu-psi"
  | "jackie-thunder"
  | "nam-dive"
  | "yamcha-fang"
  | "piccolo-blast"
  | "petshop-ice"
  | "petshop-dive"
  | "cream-void"
  | "cream-spiral"
  | "emerald-splash"
  | "emerald-net"
  | "star-strike"
  | "street-lamp"
  | "street-manhole"
  | "water-tower";
export type AssistActor =
  | "tien"
  | "chiaotzu"
  | "jackie"
  | "nam"
  | "yamcha"
  | "piccolo"
  | "petshop"
  | "vanilla"
  | "kakyoin"
  | "jotaro"
  | "urban";
export type AssistRegion =
  "tournament" | "snake" | "street" | "mansion" | "viaduct";
export type AssistPhase =
  "entry" | "idle" | "prepare" | "attack" | "recover" | "exit";
export interface AssistSpec {
  id: AssistId;
  arena: ArenaId;
  regions: readonly AssistRegion[];
  actor: AssistActor;
  label: string;
  phases: readonly [number, number, number, number, number, number];
  damage: number;
  knockback: number;
  stun: number;
  rare?: boolean;
  bind?: "psychic" | "frost";
  cooldown: number;
  cue: "energy" | "electric" | "wind" | "ice" | "void" | "emerald" | "impact";
}
const phases = (
  entry = 50,
  idle = 35,
  prepare = 120,
  attack = 75,
  recover = 40,
  exit = 55,
): AssistSpec["phases"] => [entry, idle, prepare, attack, recover, exit];
const bud = (
  id: AssistId,
  actor: AssistActor,
  label: string,
  damage: number,
  extra: Partial<AssistSpec> = {},
): AssistSpec => ({
  id,
  arena: "budokai",
  regions: ["tournament"],
  actor,
  label,
  phases: phases(),
  damage,
  knockback: 5,
  stun: 12,
  cooldown: 2400,
  cue: "impact",
  ...extra,
});
const cairo = (
  id: AssistId,
  actor: AssistActor,
  label: string,
  regions: AssistRegion[],
  damage: number,
  extra: Partial<AssistSpec> = {},
): AssistSpec => ({
  id,
  arena: "cairo",
  regions,
  actor,
  label,
  phases: phases(),
  damage,
  knockback: 5,
  stun: 12,
  cooldown: 2200,
  cue: "impact",
  ...extra,
});
export const assistSpecs: Record<AssistId, AssistSpec> = {
  "tien-kikoho": bud("tien-kikoho", "tien", "TENSHINHAN · KIKŌHŌ", 22, {
    phases: phases(65, 35, 160, 45, 55, 65),
    rare: true,
    cooldown: 5400,
    cue: "energy",
    knockback: 8,
  }),
  "chiaotzu-psi": bud("chiaotzu-psi", "chiaotzu", "CHIAOTZU · TELECINESE", 4, {
    bind: "psychic",
    stun: 15,
    cue: "energy",
  }),
  "jackie-thunder": bud(
    "jackie-thunder",
    "jackie",
    "JACKIE CHUN · THUNDER SHOCK SURPRISE",
    12,
    { stun: 24, cue: "electric" },
  ),
  "nam-dive": bud("nam-dive", "nam", "NAM · MERGULHO EM CRUZ", 16, {
    phases: phases(70, 28, 135, 55, 40, 60),
    knockback: 7,
    cue: "wind",
  }),
  "yamcha-fang": bud("yamcha-fang", "yamcha", "YAMCHA · WOLF FANG FIST", 14, {
    phases: phases(45, 30, 100, 75, 45, 55),
    knockback: 7,
  }),
  "piccolo-blast": bud(
    "piccolo-blast",
    "piccolo",
    "PICCOLO JR. · EXPLOSÃO DO TORNEIO",
    24,
    {
      rare: true,
      phases: phases(65, 40, 180, 70, 55, 65),
      cooldown: 6600,
      cue: "energy",
      knockback: 9,
    },
  ),
  "petshop-ice": cairo(
    "petshop-ice",
    "petshop",
    "PET SHOP / HORUS · ESTACAS DE GELO",
    ["mansion"],
    16,
    { bind: "frost", cue: "ice" },
  ),
  "petshop-dive": cairo(
    "petshop-dive",
    "petshop",
    "PET SHOP · VOO RASANTE",
    ["mansion"],
    12,
    { bind: "frost", cue: "ice", phases: phases(65, 35, 130, 85, 45, 60) },
  ),
  "cream-void": cairo(
    "cream-void",
    "vanilla",
    "CREAM · VAZIO",
    ["mansion"],
    26,
    {
      phases: phases(65, 40, 170, 95, 65, 65),
      cue: "void",
      knockback: 9,
      cooldown: 4200,
    },
  ),
  "cream-spiral": cairo(
    "cream-spiral",
    "vanilla",
    "CREAM · ESPIRAL DO VAZIO",
    ["mansion"],
    22,
    {
      phases: phases(65, 40, 170, 125, 65, 65),
      cue: "void",
      knockback: 8,
      cooldown: 4200,
    },
  ),
  "emerald-splash": cairo(
    "emerald-splash",
    "kakyoin",
    "KAKYOIN / HIEROPHANT GREEN · EMERALD SPLASH",
    ["street", "viaduct"],
    14,
    { cue: "emerald", phases: phases(50, 35, 120, 110, 40, 55) },
  ),
  "emerald-net": cairo(
    "emerald-net",
    "kakyoin",
    "HIEROPHANT GREEN · REDE DE 20 METROS",
    ["street", "viaduct"],
    12,
    {
      phases: phases(60, 40, 150, 210, 45, 55),
      cue: "emerald",
      cooldown: 3000,
    },
  ),
  "star-strike": cairo(
    "star-strike",
    "jotaro",
    "JOTARO / STAR PLATINUM · INTERVENÇÃO",
    ["viaduct"],
    18,
    {
      rare: true,
      cue: "impact",
      cooldown: 6600,
      phases: phases(50, 30, 130, 35, 45, 55),
      knockback: 8,
    },
  ),
  "street-lamp": cairo(
    "street-lamp",
    "urban",
    "POSTE ATINGIDO · SAIA DA SOMBRA",
    ["street", "viaduct"],
    9,
    { phases: phases(20, 20, 100, 60, 40, 30), cue: "impact" },
  ),
  "street-manhole": cairo(
    "street-manhole",
    "urban",
    "BUEIRO SOB PRESSÃO · AFASTE-SE",
    ["street"],
    7,
    { phases: phases(20, 20, 100, 60, 35, 30), cue: "wind" },
  ),
  "water-tower": cairo(
    "water-tower",
    "urban",
    "TORRE DE ÁGUA · SUPORTE CEDENDO",
    ["viaduct"],
    10,
    { phases: phases(20, 25, 120, 80, 55, 30), cue: "impact" },
  ),
};
export interface ActiveAssist {
  id: AssistId;
  serial: number;
  age: number;
  side: -1 | 1;
  lane: number;
  source: { x: number; y: number };
  region?: AssistRegion;
  affected: boolean[];
  triggered?: { seat: number; age: number; x: number }[];
  decorative: boolean;
  variant: number;
  objectId?: string;
}
export interface AssistBinding {
  seat: number;
  kind: "psychic" | "frost";
  remaining: number;
  escape: number;
  last?: string;
}
export interface ArenaAssists {
  clock: number;
  serial: number;
  nextAt: number;
  frequency: "low" | "normal" | "high";
  active?: ActiveAssist;
  history: AssistId[];
  cooldowns: Partial<Record<AssistId, number>>;
  bindings: AssistBinding[];
  immuneUntil: number[];
  seenHits: number[];
  intensity: number;
  pending?: AssistId;
  lastMajor?: AssistActor;
}
export const createArenaAssists = (): ArenaAssists => ({
  clock: 0,
  serial: 0,
  nextAt: 720,
  frequency: "normal",
  history: [],
  cooldowns: {},
  bindings: [],
  immuneUntil: [0, 0],
  seenHits: [],
  intensity: 0,
});
export const assistRegion = (a: ArenaState): AssistRegion =>
  a.cairo?.area ?? a.budokai?.area ?? "street";
export function assistAnchor(
  actor: AssistActor,
  region: AssistRegion,
  side: -1 | 1,
) {
  if (actor === "petshop") return { x: side < 0 ? 225 : 1070, y: 265 };
  if (actor === "kakyoin")
    // Authored surfaces: the street's sloped parapet and the upper bridge walkway.
    return region === "viaduct" ? { x: 545, y: 326 } : { x: 220, y: 315 };
  if (actor === "vanilla") return { x: side < 0 ? 95 : 1185, y: 580 };
  if (actor === "jotaro") return { x: side < 0 ? 155 : 1125, y: 580 };
  if (actor === "tien") return { x: side < 0 ? 260 : 1020, y: 315 };
  return { x: side < 0 ? 175 : 1105, y: 580 };
}
export function assistBeat(h: ActiveAssist) {
  let age = h.age;
  const spec = assistSpecs[h.id],
    names: AssistPhase[] = [
      "entry",
      "idle",
      "prepare",
      "attack",
      "recover",
      "exit",
    ];
  for (let n = 0; n < 6; n++) {
    if (age < spec.phases[n])
      return { phase: names[n], tick: age, p: age / spec.phases[n] };
    age -= spec.phases[n];
  }
  return { phase: "exit" as AssistPhase, tick: age, p: 1 };
}
export const assistAttackAt = (id: AssistId) =>
  assistSpecs[id].phases.slice(0, 3).reduce((a, b) => a + b, 0);
export const assistDuration = (id: AssistId) =>
  assistSpecs[id].phases.reduce((a, b) => a + b, 0);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** Visual scale follows depth; origins and collisions share these same placements. */
export function assistStaging(h: ActiveAssist) {
  const actor = assistSpecs[h.id].actor;
  if (actor === "petshop")
    return { height: 62, standHeight: 136, standOffset: 75 };
  if (actor === "kakyoin")
    return h.region === "viaduct"
      ? { height: 88, standHeight: 106, standOffset: 47 }
      : { height: 104, standHeight: 126, standOffset: 56 };
  if (actor === "jotaro")
    return { height: 142, standHeight: 0, standOffset: 0 };
  return { height: 142, standHeight: 0, standOffset: 0 };
}
export const iggyShieldX = (h: ActiveAssist) => (h.side < 0 ? 810 : 470);
export function assistPresence(h: ActiveAssist) {
  const b = assistBeat(h);
  // The staircase enters from behind the foreground parapet, not through a facade.
  return assistSpecs[h.id].actor === "kakyoin" && h.region === "viaduct"
    ? b.phase === "entry"
      ? Math.min(1, b.p * 5)
      : b.phase === "exit"
        ? Math.min(1, (1 - b.p) * 5)
        : 1
    : 1;
}
export function creamRoute(h: ActiveAssist) {
  const start = h.source.x,
    dir = -h.side;
  return {
    start,
    end: start + dir * Math.min(520, Math.max(260, Math.abs(h.lane - start))),
    dir,
  };
}
export function assistPosition(h: ActiveAssist) {
  const beat = assistBeat(h),
    p = Math.max(0, Math.min(1, beat.p)),
    start = h.side < 0 ? -120 : 1400,
    stop = h.source.x;
  let x =
      beat.phase === "entry"
        ? lerp(start, stop, p)
        : beat.phase === "exit"
          ? lerp(stop, start, p)
          : stop,
    y = h.source.y;
  const actor = assistSpecs[h.id].actor;
  if (actor === "kakyoin") {
    const approach =
      beat.phase === "entry" ? p : beat.phase === "exit" ? 1 - p : 1;
    if (h.region === "viaduct") {
      x =
        approach < 0.4
          ? lerp(190, 320, approach / 0.4)
          : lerp(320, stop, (approach - 0.4) / 0.6);
      y = approach < 0.4 ? lerp(382, h.source.y, approach / 0.4) : h.source.y;
    } else {
      x = lerp(-120, stop, approach);
      y = h.source.y + (x - stop) * 0.18;
    }
  } else if (actor === "petshop") {
    if (beat.phase === "entry" || beat.phase === "exit") {
      const approach = beat.phase === "entry" ? p : 1 - p;
      y = lerp(h.source.y - 95, h.source.y, approach);
    }
    if (h.id === "petshop-dive") {
      if (beat.phase === "attack") {
        const dive = Math.min(1, p / 0.6),
          climb = Math.max(0, (p - 0.6) / 0.4);
        x =
          p < 0.6
            ? lerp(stop, h.lane, dive)
            : lerp(h.lane, -start + 1280, climb);
        y =
          p < 0.6 ? lerp(h.source.y, 555, dive * dive) : lerp(555, -100, climb);
      } else if (beat.phase === "recover" || beat.phase === "exit") {
        x = -start + 1280;
        y = -100;
      }
    }
  } else if (actor === "tien" && beat.phase === "entry") {
    y = lerp(470, y, p);
  }
  if (h.id === "nam-dive") {
    if (beat.phase === "prepare") {
      x = lerp(stop, h.lane, p);
      y = 580 - 640 * Math.sin((p * Math.PI) / 2);
    }
    if (beat.phase === "attack") {
      x = h.lane;
      y = lerp(-60, 580, Math.min(1, p / 0.62));
    }
    if (beat.phase === "recover") {
      x = h.lane;
      y = 580;
    }
  }
  if (h.id === "yamcha-fang" && beat.phase === "attack")
    x = lerp(stop, h.lane, p);
  if (
    ["nam-dive", "yamcha-fang"].includes(h.id) &&
    ["recover", "exit"].includes(beat.phase)
  ) {
    x = beat.phase === "recover" ? h.lane : lerp(h.lane, start, p);
    y = 580;
  }
  return { x, y };
}
export function assistShotOrigin(h: ActiveAssist, shot: number) {
  const pos = assistPosition(h),
    ice = h.id === "petshop-ice",
    stage = assistStaging(h);
  return {
    x:
      pos.x -
      h.side *
        (ice
          ? 90 + (shot % 2) * 15
          : stage.standOffset + stage.standHeight * 0.32),
    y: pos.y - (ice ? 84 - (shot % 3) * 22 : stage.standHeight * 0.55),
  };
}
export function assistProjectiles(h: ActiveAssist): {
  x: number;
  y: number;
  w: number;
  h: number;
  shot: number;
  angle?: number;
}[] {
  const beat = assistBeat(h);
  if (beat.phase !== "attack") return [];
  const p = beat.p,
    s = assistSpecs[h.id],
    pos = assistPosition(h),
    a = assistAttackAt(h.id),
    ticks = h.age - a;
  if (h.id === "tien-kikoho")
    return p > 0.22 ? [{ x: h.lane, y: 535, w: 160, h: 90, shot: 0 }] : [];
  if (h.id === "chiaotzu-psi")
    return [{ x: h.lane, y: 525, w: 115, h: 110, shot: 0 }];
  if (h.id === "nam-dive")
    return p > 0.4 && p < 0.9
      ? [{ x: h.lane, y: pos.y - 48, w: 95, h: 105, shot: 0 }]
      : [];
  if (h.id === "yamcha-fang" || h.id === "star-strike")
    return p > 0.15 && p < 0.85
      ? [{ x: pos.x - h.side * 55, y: 520, w: 115, h: 95, shot: 0 }]
      : [];
  if (h.id === "jackie-thunder")
    return p > 0.15
      ? [
          {
            x: (pos.x - h.side * 42 + h.lane) / 2,
            y: 515,
            w: Math.abs(h.lane - (pos.x - h.side * 42)) + 70,
            h: 105,
            shot: 0,
          },
        ]
      : [];
  if (h.id === "piccolo-blast")
    return p > 0.28 ? [{ x: h.lane, y: 520, w: 240, h: 110, shot: 0 }] : [];
  if (h.id.startsWith("cream")) {
    const route = creamRoute(h),
      forward = Math.min(1, p / 0.68),
      out = Math.max(0, (p - 0.68) / 0.32),
      returning = h.variant % 2 === 0;
    return [
      {
        x:
          lerp(route.start, route.end, forward) +
          (h.id === "cream-spiral" ? Math.sin(forward * Math.PI * 3) * 65 : 0) +
          (returning ? ((h.side < 0 ? -120 : 1400) - route.end) * out : 0),
        y: 520 - (returning ? 0 : out * 660),
        w: 120,
        h: 120,
        shot: 0,
      },
    ];
  }
  if (h.id === "petshop-dive")
    return [
      {
        x: pos.x,
        y: pos.y - 28,
        w: 74,
        h: 62,
        shot: 0,
      },
    ];
  if (h.id === "petshop-ice" || h.id === "emerald-splash")
    return Array.from(
      { length: h.id === "petshop-ice" ? 3 : 12 },
      (_, shot) => {
        const ice = h.id === "petshop-ice",
          origin = assistShotOrigin(h, shot),
          q =
            (ticks -
              (ice ? shot * 13 : Math.floor(shot / 6) * 24 + (shot % 6) * 2)) /
            48,
          target =
            h.lane + (ice ? shot - 1 : (shot % 6) - 2.5) * (ice ? 40 : 44),
          angle = Math.atan2(555 - origin.y, target - origin.x) + Math.PI / 2;
        return q >= 0 && q <= 1
          ? [
              {
                x: lerp(origin.x, target, q),
                y: lerp(origin.y, 555, q),
                w: ice ? Math.abs(Math.sin(angle)) * 90 + 30 : 26,
                h: ice ? Math.abs(Math.cos(angle)) * 90 + 30 : 34,
                shot,
                angle,
              },
            ]
          : [];
      },
    ).flat();
  if (h.id === "emerald-net")
    return (h.triggered ?? [])
      .filter((t) => h.age - t.age >= 8 && h.age - t.age < 34)
      .map((t) => ({
        x: t.x,
        y: 520,
        w: 90,
        h: 100,
        shot: t.seat,
      }));
  if (s.actor === "urban") {
    if (h.id === "street-lamp") {
      const angle = p * Math.PI * 0.48,
        height = h.source.y === 580 ? 190 : 220;
      return p > 0.25
        ? [
            {
              x: h.source.x + Math.sin(angle) * height * 0.5,
              y: h.source.y - Math.cos(angle) * height * 0.5,
              w: Math.sin(angle) * height + 30,
              h: Math.cos(angle) * height + 28,
              shot: 0,
            },
          ]
        : [];
    }
    if (h.id === "street-manhole")
      return p > 0.15
        ? [
            {
              x: h.source.x,
              y: h.source.y - 3 - Math.sin(p * Math.PI) * 120,
              w: 90,
              h: 25,
              shot: 0,
            },
          ]
        : [];
    return p > 0.42
      ? [{ x: h.source.x + 65, y: 540, w: 180, h: 80, shot: 0 }]
      : [];
  }
  return [];
}
export const assistRects = (h: ActiveAssist): Rect[] =>
  assistProjectiles(h).map((p) => ({
    x: p.x - p.w / 2,
    y: p.y - p.h / 2,
    w: p.w,
    h: p.h,
  }));
export function assistHitsBody(h: ActiveAssist, body: Rect) {
  return assistProjectiles(h).some((p) => {
    if (h.id === "petshop-ice") {
      const dx = Math.sin(p.angle ?? 0) * 45,
        dy = -Math.cos(p.angle ?? 0) * 45;
      return shapeHitsRect(
        {
          a: { x: p.x - dx, y: p.y - dy },
          b: { x: p.x + dx, y: p.y + dy },
          r: 15,
        },
        body,
      );
    }
    if (!overlaps({ x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }, body))
      return false;
    if (!h.id.startsWith("cream")) return true;
    const nx = Math.max(body.x, Math.min(body.x + body.w, p.x)),
      ny = Math.max(body.y, Math.min(body.y + body.h, p.y));
    return (nx - p.x) ** 2 + (ny - p.y) ** 2 <= (p.w * 0.46) ** 2;
  });
}
export function forceArenaAssist(
  m: Match,
  id: AssistId,
  decorative = m.arena.mode === "classico",
) {
  const a = m.arena,
    system = a.assists,
    s = assistSpecs[id];
  if (
    !system ||
    a.id !== s.arena ||
    !s.regions.includes(assistRegion(a)) ||
    system.active ||
    m.phase !== "fight" ||
    m.cinematicActive ||
    m.capture ||
    m.temporal.active ||
    m.hitstop ||
    a.budokai?.sequence ||
    a.cairo?.travel
  )
    return false;
  const serial = ++system.serial,
    region = assistRegion(a),
    side = s.actor === "kakyoin" ? -1 : serial % 2 ? -1 : 1,
    source = assistAnchor(s.actor, region, side),
    lane =
      id === "star-strike"
        ? source.x - side * 55
        : [400, 880, 640][(serial - 1) % 3];
  system.active = {
    id,
    serial,
    side,
    lane,
    source,
    region,
    age: 0,
    affected: [],
    decorative,
    variant: serial % 3,
  };
  system.cooldowns[id] = system.clock + s.cooldown;
  system.history = [...system.history.slice(-2), id];
  if (s.rare) system.lastMajor = s.actor;
  if (s.actor === "urban") {
    const object = a.cairo?.objects.find(
      (o) => o.id === a.cairo?.pendingObject,
    );
    if (object) {
      system.active.objectId = object.id;
      system.active.lane = object.x;
      system.active.source = { x: object.x, y: object.y };
    }
  }
  return true;
}
function selectAssist(m: Match): AssistId | undefined {
  const a = m.arena,
    s = a.assists!,
    region = assistRegion(a),
    available = Object.values(assistSpecs).filter(
      (x) =>
        x.arena === a.id &&
        x.regions.includes(region) &&
        x.actor !== "urban" &&
        (!x.rare || s.intensity >= 3 || s.serial >= 7) &&
        (!s.cooldowns[x.id] || s.cooldowns[x.id]! <= s.clock) &&
        !s.history.slice(-2).includes(x.id),
    );
  const pool = available.length
    ? available
    : Object.values(assistSpecs).filter(
        (x) =>
          x.arena === a.id &&
          x.regions.includes(region) &&
          x.actor !== "urban" &&
          !x.rare &&
          (!s.cooldowns[x.id] || s.cooldowns[x.id]! <= s.clock),
      );
  return pool[(s.serial + a.id.length) % Math.max(1, pool.length)]?.id;
}
export function stepArenaAssists(
  m: Match,
  hits: readonly CombatHit[],
  inputs: readonly InputFrame[],
) {
  const a = m.arena,
    s = a.assists;
  if (!s || m.temporal.active) return;
  if (m.phase !== "fight" || a.budokai?.sequence) {
    s.active = undefined;
    s.bindings = [];
    return;
  }
  if (m.cinematicActive || m.capture || m.hitstop || a.cairo?.travel) return;
  s.clock++;
  for (const hit of hits)
    if (!hit.blocked && !s.seenHits.includes(hit.serial)) {
      s.seenHits = [...s.seenHits.slice(-47), hit.serial];
      if (hit.damage >= 90 || hit.combo >= 4)
        s.intensity = Math.min(10, s.intensity + 1);
    }
  for (const b of s.bindings) {
    b.remaining--;
    const input = inputs[b.seat],
      edge = input?.pressed.find((x) =>
        ["light", "medium", "heavy", "jump", "dash"].includes(x),
      );
    if (edge && edge !== b.last) {
      b.escape++;
      b.last = edge;
      if (b.escape >= 4) b.remaining = 0;
    }
  }
  for (const b of s.bindings)
    if (b.remaining <= 0) s.immuneUntil[b.seat] = s.clock + 240;
  s.bindings = s.bindings.filter((b) => b.remaining > 0);
  const h = s.active;
  if (h) {
    h.age++;
    const beat = assistBeat(h),
      spec = assistSpecs[h.id];
    if (beat.phase === "prepare" && a.budokai) {
      a.budokai.reaction = spec.rare
        ? "panic"
        : h.id === "nam-dive"
          ? "edge"
          : "super";
      a.budokai.reactionAt = a.tick - beat.tick;
      a.budokai.reactionUntil = a.tick + 45;
    }
    if (beat.phase === "attack" && !h.decorative) {
      if (h.id === "emerald-net") {
        h.triggered ??= [];
        for (const f of m.fighters) {
          const line = [h.lane - 75, h.lane + 75].find(
            (x) => Math.abs(f.x - x) < 20,
          );
          if (
            line !== undefined &&
            f.y > 505 &&
            !h.triggered.some((t) => t.seat === f.id)
          )
            h.triggered.push({ seat: f.id, age: h.age, x: line });
        }
      }
      for (const f of m.fighters) {
        if (
          h.affected[f.id] ||
          f.health <= 0 ||
          f.invulnerable ||
          f.stun > 0 ||
          f.combo > 0 ||
          !assistHitsBody(h, f.pushbox())
        )
          continue;
        // The visible sand shield and its protected region must agree.
        if (
          h.id.startsWith("petshop") &&
          h.variant === 0 &&
          Math.abs(f.x - iggyShieldX(h)) < 65
        )
          continue;
        h.affected[f.id] = true;
        const facingSource = f.facing === Math.sign(assistPosition(h).x - f.x),
          guard =
            inputs[f.id]?.direction === -f.facing &&
            facingSource &&
            f.y === 580;
        f.health = Math.max(1, f.health - (guard ? 0 : spec.damage));
        f.setState(guard ? "blockstun" : "hitstun");
        f.stun = guard ? 8 : spec.stun;
        f.vx =
          (f.x < assistPosition(h).x ? -1 : 1) * (guard ? 2 : spec.knockback);
        f.buffer.clear();
        if (
          !guard &&
          spec.bind &&
          s.immuneUntil[f.id] <= s.clock &&
          !s.bindings.some((b) => b.seat === f.id)
        )
          s.bindings.push({
            seat: f.id,
            kind: spec.bind,
            remaining: spec.bind === "frost" ? 45 : 35,
            escape: 0,
          });
        m.events.push({
          kind: guard ? "guard" : "hit",
          x: f.x,
          y: f.y - 65,
          life: 12,
          total: 12,
          blocked: guard,
        });
      }
      // Character interventions never write terrain, erased props or permanent debris.
      // Urban objects damaged by the players keep their separate destruction rules.
      if (a.cairo && spec.actor === "urban" && beat.p > 0.65) {
        const o = a.cairo.objects.find((o) => o.id === h.objectId);
        if (o) o.broken = true;
      }
    }
    if (h.age >= assistDuration(h.id)) {
      s.active = undefined;
      if (a.cairo) s.bindings = [];
      const gap =
        s.frequency === "high" ? 720 : s.frequency === "low" ? 1800 : 1100;
      s.nextAt = s.clock + gap + (s.serial % 3) * 150;
      s.intensity = Math.max(0, s.intensity - 2);
      if (a.cairo) a.cairo.pendingObject = undefined;
    }
  } else if (
    s.clock >= s.nextAt &&
    !a.cairo?.travel &&
    (!a.hazard ||
      a.hazard.phase === "cooldown" ||
      (s.pending === "street-lamp" &&
        a.hazard.kind === "car-crash" &&
        "stage" in a.hazard &&
        ["impact", "aftermath"].includes(a.hazard.stage)))
  ) {
    const id = s.pending ?? selectAssist(m);
    if (id && forceArenaAssist(m, id)) {
      // The taxi already warned and physically reached this lamp. React to the hit now.
      if (id === "street-lamp" && a.hazard?.kind === "car-crash" && s.active)
        s.active.age = assistAttackAt(id);
      s.pending = undefined;
    } else s.nextAt = s.clock + 120;
  }
}
/** Stage conditions adjust displacement, never character speed stats or move data. */
export function applyAssistBindings(m: Match, before: readonly number[]) {
  const s = m.arena.assists;
  if (!s || m.temporal.active || m.cinematicActive || m.capture) return;
  for (const b of s.bindings) {
    const f = m.fighters[b.seat];
    if (["idle", "walk", "dash", "crouch", "air"].includes(f.state)) {
      f.x =
        before[b.seat] +
        (f.x - before[b.seat]) * (b.kind === "frost" ? 0.65 : 0.55);
      f.vx *= 0.65;
    }
  }
}
