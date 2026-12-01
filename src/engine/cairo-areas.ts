import type { ArenaState } from "./arenas";
import type { ArenaTerrain } from "./arena-terrain";
import type { CombatHit, Match } from "./combat";
import { shapeHitsRect } from "./geometry";
import { neutral, type AttackShape, type InputFrame } from "./types";
import { accessImpact, clearArenaAccess, type AccessImpact } from "./arena-access";
export type CairoArea = "mansion" | "street" | "viaduct";
export interface CairoObject {
  id: string;
  area: CairoArea;
  kind: "gate" | "lamp" | "manhole" | "tower";
  x: number;
  y: number;
  w: number;
  h: number;
  health: number;
  maximum: number;
  broken: boolean;
  erased: boolean;
  hitBy: string[];
}
export interface CairoTravel {
  from: CairoArea;
  to: CairoArea;
  tick: number;
  direction: -1 | 1;
  origins: number[];
  targets: number[];
  impact?: { victim: number; heights: number[] };
}
export interface CairoState {
  area: CairoArea;
  travel?: CairoTravel;
  cooldown: number;
  saved: Partial<Record<CairoArea, ArenaTerrain[]>>;
  objects: CairoObject[];
  pendingObject?: string;
}
export const cairoAreas: readonly CairoArea[] = [
  "mansion",
  "street",
  "viaduct",
];
export const cairoLabels: Record<CairoArea, string> = {
  mansion: "MANSÃO DE DIO",
  street: "PERSEGUIÇÃO NOTURNA",
  viaduct: "TELHADOS E VIADUTO",
};
export const cairoTravelTicks = 100;
export function createCairo(): CairoState {
  const make = (
    id: string,
    area: CairoArea,
    kind: CairoObject["kind"],
    x: number,
    y: number,
    w: number,
    h: number,
    health: number,
  ): CairoObject => ({
    id,
    area,
    kind,
    x,
    y,
    w,
    h,
    health,
    maximum: health,
    broken: false,
    erased: false,
    hitBy: [],
  });
  return {
    area: "street",
    cooldown: 0,
    saved: {},
    objects: [
      make("mansion-gate", "mansion", "gate", 640, 540, 270, 210, 240),
      make("mansion-lamp", "mansion", "lamp", 355, 580, 55, 190, 140),
      make("street-lamp", "street", "lamp", 1130, 550, 55, 220, 140),
      make("street-manhole", "street", "manhole", 830, 580, 90, 20, 100),
      make("bridge-lamp", "viaduct", "lamp", 1000, 545, 55, 210, 140),
      make("water-tower", "viaduct", "tower", 360, 300, 180, 180, 260),
    ],
  };
}
export function damageCairoObjects(
  m: Match,
  shapes: readonly AttackShape[],
  damage: number,
  key: string,
) {
  const a = m.arena,
    c = a.cairo;
  if (
    !c ||
    a.mode === "classico" ||
    c.travel ||
    m.phase !== "fight" ||
    m.temporal.active ||
    m.cinematicActive ||
    m.capture
  )
    return;
  for (const o of c.objects) {
    if (
      o.area !== c.area ||
      o.broken ||
      // The warned vehicle collision owns this prop until its bumper reaches it.
      o.id === "street-lamp" && a.hazard?.kind === "car-crash" ||
      o.hitBy.includes(key) ||
      !shapes.some((s) =>
        shapeHitsRect(s, { x: o.x - o.w / 2, y: o.y - o.h, w: o.w, h: o.h }),
      )
    )
      continue;
    o.hitBy = [...o.hitBy.slice(-30), key];
    o.health = Math.max(0, o.health - damage);
    if (!o.health && a.assists && !c.pendingObject) {
      if (o.kind === "gate") {
        o.broken = true;
        continue;
      }
      c.pendingObject = o.id;
      a.assists.pending =
        o.kind === "tower"
          ? "water-tower"
          : o.kind === "lamp"
            ? "street-lamp"
            : "street-manhole";
      a.assists.nextAt = Math.min(a.assists.clock, a.assists.nextAt);
    }
  }
}
export function beginCairoTravel(m: Match, to: CairoArea, impact?: AccessImpact) {
  const a = m.arena,
    c = a.cairo;
  if (
    !c ||
    c.travel ||
    c.cooldown ||
    c.area === to ||
    m.phase !== "fight" ||
    m.cinematicActive ||
    m.capture ||
    m.temporal.active ||
    m.hitstop ||
    a.assists?.active && !impact ||
    m.fighters.some((f) => f.health <= 0 || !impact && f.y !== 580)
  )
    return false;
  const direction = Math.sign(
    cairoAreas.indexOf(to) - cairoAreas.indexOf(c.area),
  ) as -1 | 1;
  if (Math.abs(cairoAreas.indexOf(to) - cairoAreas.indexOf(c.area)) !== 1)
    return false;
  c.saved[c.area] = a.terrain;
  if (c.pendingObject) {
    const pending = c.objects.find((o) => o.id === c.pendingObject);
    if (pending) pending.broken = true;
    c.pendingObject = undefined;
  }
  c.travel = {
    from: c.area,
    to,
    direction,
    tick: 0,
    origins: m.fighters.map((f) => f.x),
    targets: direction > 0 ? [260, 600] : [680, 1020],
    impact: impact ? { victim: impact.victim, heights: m.fighters.map(f => f.y) } : undefined,
  };
  if (impact) {
    c.travel.targets[impact.attacker] = direction > 0 ? 300 : 980;
    c.travel.targets[impact.victim] = direction > 0 ? 740 : 540;
  }
  clearArenaAccess(m);
  a.hazard = undefined;
  a.falling = [null, null];
  a.supports = [null, null];
  m.projectiles = [];
  m.kiProjectiles = [];
  m.beams = [];
  if (a.assists) { a.assists.bindings = []; a.assists.active = undefined; a.assists.pending = undefined; }
  for (const f of m.fighters) {
    if (f.omnitrix) f.omnitrix.objects = [];
    f.vx = f.vy = f.stun = 0;
    f.buffer.clear();
    f.input = neutral();
    f.hitLaunch = f.id === impact?.victim;
    f.knockedDown = false;
    f.setState(f.id === impact?.victim ? "hitstun" : "walk");
  }
  return true;
}
export const cairoTravelProgress = (c: CairoState) => {
  const p = Math.min(1, (c.travel?.tick ?? 0) / cairoTravelTicks);
  return p * p * (3 - 2 * p);
};
export function stepCairo(
  m: Match,
  hits: readonly CombatHit[],
  inputs: readonly InputFrame[],
) {
  const a = m.arena,
    c = a.cairo;
  if (!c || m.temporal.active) return false;
  const t = c.travel;
  if (t) {
    t.tick++;
    const p = cairoTravelProgress(c);
    for (const f of m.fighters) {
      f.x = Math.round(
        t.origins[f.id] + (t.targets[f.id] - t.origins[f.id]) * p,
      );
      const flying = f.id === t.impact?.victim;
      f.y = flying ? Math.round(t.impact!.heights[f.id] + (580 - t.impact!.heights[f.id]) * p - Math.sin(Math.PI * p) * 115) : 580;
      f.vx = f.vy = 0;
      f.facing = flying ? -t.direction as -1 | 1 : t.direction;
      if (flying && t.tick === cairoTravelTicks - 12) { f.hitLaunch = false; f.setState("getup"); }
      f.stateFrame++;
    }
    if (t.tick >= cairoTravelTicks) {
      c.area = t.to;
      c.travel = undefined;
      c.cooldown = 120;
      a.terrain = c.saved[c.area] ?? [];
      a.hazard = undefined;
      a.nextEventAt = a.eventClock + 420;
      if (a.assists) {
        a.assists.active = undefined;
        a.assists.pending = undefined;
        a.assists.nextAt = a.assists.clock + 420;
      }
      for (const f of m.fighters) {
        f.x = t.targets[f.id];
        f.y = 580;
        f.hitLaunch = f.knockedDown = false;
        f.stun = 0;
        f.combo = f.comboAge = f.comboAirHits = f.airChaseTicks = 0;
        f.setState("idle");
        f.buffer.clear();
        f.input = neutral();
      }
    }
    return true;
  }
  if (m.phase !== "fight" || m.cinematicActive || m.capture || m.hitstop)
    return false;
  if (c.cooldown > 0) {
    c.cooldown--;
    return false;
  }
  const index = cairoAreas.indexOf(c.area);
  const routes = ([-1, 1] as const).flatMap(direction => {
    const to = cairoAreas[index + direction];
    return to ? [{ x: direction < 0 ? 95 : 1185, direction, to }] : [];
  });
  const contact = accessImpact(m, routes);
  if (contact && beginCairoTravel(m, contact.route.to, contact.impact)) return true;
  return false;
}
