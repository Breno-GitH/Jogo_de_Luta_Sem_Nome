import type { ArenaState } from "./arenas";
import type { ArenaEventSpec, ArenaEventState, EventTiming } from "./arena-events";
import type { Match } from "./combat";
import { shapeHitsRect } from "./geometry";
import type { AttackShape, Rect } from "./types";
import kirin from "../data/sasuke-kirin.json";

export type UchihaObjectKind = "pillar" | "wall" | "stairs" | "ornament" | "roof";
export type UchihaEventKind = "column-collapse" | "roof-collapse" | "masonry-fall";
export interface UchihaObject {
  id: string; kind: UchihaObjectKind; x: number; y: number; w: number; h: number;
  health: number; maximum: number; broken: boolean; direction: -1 | 1; hitBy: string[];
}
export interface UchihaStructure { objects: UchihaObject[]; pendingKirin: boolean; kirinSeen: boolean; roofBroken: boolean; damageTick: number }
export function createUchihaStructure(): UchihaStructure {
  const profiles: [string, UchihaObjectKind, number, number, number, number, number][] = [
    ["pillar-left", "pillar", 80, 560, 148, 560, 180], ["pillar-rear-left", "pillar", 338, 460, 95, 460, 130],
    ["pillar-rear-right", "pillar", 942, 460, 95, 460, 130], ["pillar-right", "pillar", 1200, 560, 148, 560, 180],
    ["wall-left", "wall", 185, 538, 115, 220, 150], ["wall-right", "wall", 1095, 538, 115, 220, 150],
    ["stairs-left", "stairs", 235, 538, 140, 55, 95], ["stairs-right", "stairs", 1045, 538, 140, 55, 95],
    ["throne-left", "ornament", 546, 451, 58, 75, 90], ["throne-right", "ornament", 734, 451, 58, 75, 90],
    ["ceiling", "roof", 640, 90, 640, 80, 260],
  ];
  return { objects: profiles.map(([id, kind, x, y, w, h, health]) => ({ id, kind, x, y, w, h, health, maximum: health, broken: false, direction: x < 640 ? 1 : -1, hitBy: [] })), pendingKirin: false, kirinSeen: false, roofBroken: false, damageTick: -1000 };
}
export const uchihaObjectBox = (o: UchihaObject): Rect => ({ x: o.x - o.w * (o.kind === "pillar" ? .19 : .28), y: o.y - o.h, w: o.w * (o.kind === "pillar" ? .38 : .56), h: o.h });
export const isUchihaEvent = (kind: string): kind is UchihaEventKind => ["column-collapse", "roof-collapse", "masonry-fall"].includes(kind);
const eventFor = (o: UchihaObject): UchihaEventKind => o.kind === "pillar" ? "column-collapse" : o.kind === "roof" ? "roof-collapse" : "masonry-fall";
export function uchihaEventSpec(a: ArenaState, requested?: string): ArenaEventSpec {
  const state = a.uchiha, available = state?.objects.filter(o => !o.broken) ?? createUchihaStructure().objects;
  const pending = available.find(o => !o.health);
  const roofDue = state && !state.roofBroken && (state.pendingKirin || state.objects.filter(o => o.kind === "pillar" && o.broken).length >= 2);
  const kind: UchihaEventKind = isUchihaEvent(requested ?? "") ? requested as UchihaEventKind : roofDue ? "roof-collapse" : pending ? eventFor(pending) : "column-collapse";
  let objects = available.filter(o => eventFor(o) === kind);
  if (pending && eventFor(pending) === kind) objects = [pending];
  if (!objects.length) objects = createUchihaStructure().objects.filter(o => eventFor(o) === kind);
  const roof = kind === "roof-collapse", column = kind === "column-collapse";
  return { kind, label: roof ? "TETO EM COLAPSO" : column ? "PILAR COMPROMETIDO" : "ALVENARIA CEDENDO",
    warningLabel: roof ? "LAJES SOLTANDO · DEIXE OS SETORES" : column ? "PILAR RACHANDO · SAIA DA QUEDA" : "PEDRA DESPRENDENDO",
    damage: roof ? 16 : column ? 12 : 8, radius: roof ? 85 : 72,
    timing: { preparation: 32, warning: roof ? 108 : 84, action: roof ? 58 : 46, impact: 18, aftermath: 180, cooldown: 720 },
    sources: objects.map(o => ({ x: o.x, y: roof ? 90 : o.y - o.h / 2 })),
    lanes: objects.map(o => roof ? 640 : Math.round(Math.max(100, Math.min(1180, o.x + (column ? o.direction * o.h * .55 : 0))))) };
}
export function uchihaEventObject(a: ArenaState, h: ArenaEventState): UchihaObject | undefined {
  return a.uchiha?.objects.find(o => o.id === h.objectId) ?? a.uchiha?.objects.find(o => o.x === h.source.x && eventFor(o) === h.kind);
}
/** This receives the actual existing attack/projectile geometry, including swept
 * contacts. It never changes character data, move frames or combat damage. */
export function damageUchihaStructures(match: Match, shapes: readonly AttackShape[], damage: number, cast: string, owner: number) {
  const a = match.arena, state = a.uchiha;
  if (!state || a.mode === "classico" || state.roofBroken || match.phase !== "fight" || match.temporal.active || match.cinematicActive || match.capture || damage <= 0) return;
  for (const o of state.objects) {
    if (o.broken || !o.health || o.hitBy.includes(cast) || !shapes.some(shape => shapeHitsRect(shape, uchihaObjectBox(o)))) continue;
    o.hitBy.push(cast); o.hitBy = o.hitBy.slice(-64); o.health = Math.max(0, o.health - damage);
    o.direction = (match.fighters[owner]?.x ?? 640) < o.x ? 1 : -1;
    state.damageTick = a.tick; a.reactionKind = "hit"; a.reactionX = o.x; a.reactionUntil = a.tick + 24;
    if (!o.health) a.nextEventAt = Math.min(a.nextEventAt, a.eventClock);
  }
}
export function stepUchihaStructure(match: Match) {
  const a = match.arena, state = a.uchiha;
  if (!state || a.mode === "classico" || match.temporal.active) return;
  if (!match.kirin) state.kirinSeen = false;
  if (match.kirin && match.kirin.tick >= kirin.phases.impact && !state.kirinSeen && !state.roofBroken) {
    state.kirinSeen = true; state.pendingKirin = true;
  }
  if (match.cinematicActive || match.capture || match.hitstop) return;
  if (state.pendingKirin || state.objects.some(o => !o.broken && !o.health) || !state.roofBroken && state.objects.filter(o => o.kind === "pillar" && o.broken).length >= 2)
    a.nextEventAt = Math.min(a.nextEventAt, a.eventClock);
}
export function uchihaFallPose(a: ArenaState, h: ArenaEventState, t: EventTiming) {
  const age = h.age - t.preparation - t.warning, p = Math.max(0, Math.min(1, age / t.action));
  const object = uchihaEventObject(a, h), direction = object?.direction ?? (h.source.x < 640 ? 1 : -1);
  return { p, object, direction, angle: direction * p * 1.35 };
}
export function uchihaEventVolumes(a: ArenaState, h: ArenaEventState, t: EventTiming): Rect[] {
  const impactAge = h.age - t.preparation - t.warning - t.action, pose = uchihaFallPose(a, h, t);
  if (pose.p < .12 || impactAge >= 12) return [];
  if (h.kind === "column-collapse" && pose.object) {
    const o = pose.object, samples = Math.ceil(o.h / 38), r = Math.max(15, o.w * .16);
    return Array.from({ length: samples + 1 }, (_, n) => {
      const distance = o.h * n / samples;
      return { x: o.x + Math.sin(pose.angle) * distance - r, y: o.y - Math.cos(pose.angle) * distance - r, w: r * 2, h: r * 2 };
    });
  }
  const y = 90 + 490 * pose.p * pose.p;
  return (h.kind === "roof-collapse" ? [320, 640, 960] : [h.x]).map(x => ({ x: x - (h.kind === "roof-collapse" ? 85 : 58), y: y - 115, w: h.kind === "roof-collapse" ? 170 : 116, h: 125 }));
}
export function applyUchihaConsequence(a: ArenaState, h: ArenaEventState) {
  const state = a.uchiha; if (!state) return;
  const roof = h.kind === "roof-collapse";
  const object = uchihaEventObject(a, h);
  if (object) { object.broken = true; object.health = 0; }
  if (roof) {
    state.roofBroken = true; state.pendingKirin = false;
    for (const o of state.objects) { o.broken = true; o.health = 0; }
    a.phase = 4; a.phaseStart = a.tick;
    if (!a.terrain.some(t => t.kind === "roof")) a.terrain.push({ id: `roof:${h.serial}`, kind: "roof", x: 0, y: 0, w: 1280, h: 0, age: 0, life: 0, health: 0, hitBy: [] });
  } else { a.phase = Math.max(a.phase, 2); a.phaseStart = a.tick; }
  const x = h.x, id = `uchiha-rubble:${h.serial}`;
  a.terrain.push({ id, kind: "rubble", x: x - 60, y: 580, w: 120, h: 35, age: 0, life: 0, health: 65, hitBy: [], eventKind: h.kind });
  const rubble = a.terrain.filter(t => t.kind === "rubble");
  if (rubble.length > 3) a.terrain = a.terrain.filter(t => t.kind !== "rubble" || rubble.slice(-3).includes(t));
}
