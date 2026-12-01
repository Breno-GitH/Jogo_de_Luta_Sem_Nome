import type { ArenaId, ArenaState } from "./arenas";
import type { Match } from "./combat";
import { overlaps, type Point, type Rect } from "./types";
import { dojoRoom, dojoRoomProfiles } from "./arena-rooms";
import { benEventSpec, type BenArenaEventKind } from "./ben-arena";
import { isArenaVehicle, vehicleCrosses, vehicleContactVolumes, vehicleMotion } from "./arena-vehicles";
import { anteikuEventSpec } from "./anteiku-arena";
import { cairoAwningContact, cairoTaxiLamp } from "./cairo-event";
import { eniesEventSpec, eniesEventSpecs, eniesShotCount, eniesShotDelay, eniesShotX, eniesShotY, isEniesBombardment, type EniesEventKind } from "./enies-bombardment";
import { isUchihaEvent, uchihaEventObject, uchihaEventSpec, uchihaEventVolumes, type UchihaEventKind } from "./uchiha-structure";
import { godEventSpec, godEventVolumes, isGodEvent } from "./godvalley-events";
import type { GodEventKind } from "./godvalley-areas";
import type { BudokaiEventKind } from "./budokai";
import { budokaiEventSpec, canScheduleTournamentEvent, isBudokaiEvent, tournamentEventVolumes } from "./budokai-events";

export type ArenaEventKind = EniesEventKind | UchihaEventKind | GodEventKind | BudokaiEventKind | "storm" | "ccg-raid" | "cafe-rattle" | "cafe-intervention" | "car-crash" | "timber-break" | "mana-fracture" | BenArenaEventKind;
export type ArenaEventStage = "preparation" | "warning" | "action" | "impact" | "aftermath" | "cooldown";
export type ArenaEventVariant = "primary" | "transformation";
export interface EventTiming { preparation: number; warning: number; action: number; impact: number; aftermath: number; cooldown: number }
export interface ArenaEventSpec {
  kind: ArenaEventKind; label: string; warningLabel: string; timing: EventTiming;
  radius: number; damage: number; sources: readonly Point[]; lanes: readonly number[];
}
export interface ArenaEventState {
  kind: ArenaEventKind; variant: ArenaEventVariant;
  phase: "warning" | "active" | "cooldown";
  stage: ArenaEventStage; ticks: number; age: number; serial: number; seed: number;
  source: Point; x: number; y: number;
  affected: boolean[]; residueAffected: boolean[]; consequence: boolean;
  vehicleCross?: boolean;
  structuralShots?: number[];
  objectId?: string;
}
const timing = (preparation: number, warning: number, action: number, impact: number, aftermath: number, cooldown = 660): EventTiming =>
  ({ preparation, warning, action, impact, aftermath, cooldown });
export const arenaEventSpecs: Record<ArenaId, ArenaEventSpec> = {
  enies: eniesEventSpecs["buster-call"],
  anteiku: { kind: "storm", label: "TEMPESTADE", warningLabel: "CABO SOB TENSÃO", timing: timing(36, 78, 10, 8, 240, 780), radius: 69, damage: 8,
    sources: [{ x: 252, y: 355 }, { x: 1040, y: 355 }], lanes: [320, 975] },
  godvalley: { kind: "canyon-shock", label: "ABALO NA RAVINA", warningLabel: "PENHASCO CEDENDO", timing: timing(36, 84, 48, 14, 180, 780), radius: 75, damage: 14,
    sources: [{ x: 155, y: 390 }, { x: 1120, y: 390 }], lanes: [355, 925, 640] },
  cairo: { kind: "car-crash", label: "PÂNICO NA RUA DO CAIRO", warningLabel: "TÁXI SEM CONTROLE · SAIA DA RUA", timing: timing(36, 90, 156, 18, 240, 900), radius: 105, damage: 10,
    sources: [{ x: 515, y: 455 }], lanes: [cairoTaxiLamp.x] },
  uchiha: { kind: "column-collapse", label: "COLAPSO DO SALÃO", warningLabel: "COLUNA FRATURADA", timing: timing(32, 84, 46, 14, 200, 780), radius: 72, damage: 12,
    sources: [{ x: 245, y: 255 }, { x: 1040, y: 255 }], lanes: [375, 915, 640] },
  dojo: { kind: "timber-break", label: "ESTRUTURA DE MADEIRA", warningLabel: "VIGA ENFRAQUECIDA", timing: timing(32, 78, 44, 12, 190), radius: 62, damage: 8,
    sources: [{ x: 220, y: 280 }, { x: 1060, y: 280 }], lanes: [350, 940] },
  budokai: { kind: "ki-flare", label: "RESSONÂNCIA DE KI", warningLabel: "KI SE CONCENTRANDO", timing: timing(36, 90, 52, 16, 36, 780), radius: 65, damage: 12,
    sources: [{ x: 360, y: 510 }, { x: 920, y: 510 }], lanes: [360, 920] },
  undertown: { kind: "alien-overload", label: "PANE NA REDE DE SERVIÇO", warningLabel: "PRESSÃO NA TUBULAÇÃO", timing: timing(30, 78, 22, 14, 300, 780), radius: 72, damage: 10,
    sources: [{ x: 240, y: 355 }, { x: 1010, y: 355 }], lanes: [350, 930, 640] },
  clover: { kind: "mana-fracture", label: "CRISTAL INSTÁVEL", warningLabel: "MANA EM RUPTURA", timing: timing(30, 84, 32, 14, 250, 780), radius: 72, damage: 10,
    sources: [{ x: 430, y: 305 }, { x: 850, y: 305 }], lanes: [410, 870, 640] },
};
export const eventStages: readonly ArenaEventStage[] = ["preparation", "warning", "action", "impact", "aftermath", "cooldown"];
export function eventSpec(arena: ArenaState, event?: ArenaEventState): ArenaEventSpec {
  if (arena.budokai) return budokaiEventSpec(arena, event?.kind);
  if (arena.god) return godEventSpec(arena, event?.kind);
  if (arena.id === "enies") return eniesEventSpec(arena, event?.kind, event?.serial ?? arena.eventSerial);
  if (arena.id === "uchiha") return uchihaEventSpec(arena, event?.kind);
  if (arena.id === "anteiku") return anteikuEventSpec(arena, arenaEventSpecs.anteiku, event?.kind, event?.serial ?? arena.eventSerial);
  return arena.id === "undertown" ? benEventSpec(arena, event?.kind, Math.max(0, (event?.serial ?? arena.eventSerial) - 1)) : arenaEventSpecs[arena.id];
}
export function eventTiming(arena: ArenaState, event: ArenaEventState = arena.hazard as ArenaEventState): EventTiming {
  const t = eventSpec(arena, event).timing;
  if (isArenaVehicle(event.kind) && event.vehicleCross) return { ...t, action: 156 };
  return event.variant === "transformation" ? { ...t, warning: t.warning + 30, action: t.action + 18 } : t;
}
export function eventStage(arena: ArenaState, event: ArenaEventState): { stage: ArenaEventStage; tick: number; progress: number } {
  const t = eventTiming(arena, event);
  let tick = event.age;
  for (const stage of eventStages) {
    if (tick < t[stage]) return { stage, tick, progress: tick / t[stage] };
    tick -= t[stage];
  }
  return { stage: "cooldown", tick: t.cooldown, progress: 1 };
}
export function impactAt(arena: ArenaState, event: ArenaEventState): number {
  const t = eventTiming(arena, event); return t.preparation + t.warning + t.action;
}
export function isArenaEvent(value: ArenaState["hazard"]): value is ArenaEventState {
  return !!value && "age" in value;
}
/** Selection never reads fighter position, health, score, seat or input. */
export function createArenaEvent(arena: ArenaState, variant?: ArenaEventVariant): ArenaEventState {
  const serial = ++arena.eventSerial, spec = eventSpec(arena);
  const index = serial - 1, source = spec.sources[index % spec.sources.length];
  const transforms = ["enies", "godvalley", "dojo"].includes(arena.id) && !arena.level && serial % 3 === 0;
  const event: ArenaEventState = {
    kind: spec.kind, variant: variant ?? (transforms ? "transformation" : "primary"),
    source: { ...source }, x: spec.lanes[index % spec.lanes.length], y: 580,
    phase: "warning", stage: "preparation", ticks: 0, age: 0, serial,
    seed: (Math.imul(serial + arena.id.length, 1664525) + 1013904223) >>> 0,
    affected: [], residueAffected: [], consequence: false,
  };
  if (isArenaVehicle(event.kind)) event.vehicleCross = vehicleCrosses(event.seed);
  if (arena.id === "dojo") {
    const room = dojoRoom(arena); event.source.y = dojoRoomProfiles[room].sourceY;
    if (room === "garden") { event.source.x = 300; event.x = 420; }
    if (room === "west") { event.source.x = serial % 2 ? 780 : 1040; event.x = event.source.x - 50; }
  }
  if (arena.level && arena.id !== "enies" && !arena.god) event.source.y = 90;
  if (arena.uchiha) event.objectId = uchihaEventObject(arena, event)?.id;
  const t = eventTiming(arena, event);
  event.ticks = t.preparation + t.warning + t.action;
  return event;
}
export function forceArenaEvent(arena: ArenaState, variant: ArenaEventVariant = "primary", kind?: ArenaEventKind) {
  arena.hazard = createArenaEvent(arena, variant);
  if(kind && arena.budokai && isBudokaiEvent(kind)) {
    const h=arena.hazard,spec=budokaiEventSpec(arena,kind);h.kind=kind;h.source={...spec.sources[0]};h.x=spec.lanes[0];h.ticks=impactAt(arena,h);
  }
  if (kind && arena.god && isGodEvent(kind)) {
    const h = arena.hazard, spec = godEventSpec(arena, kind);
    h.kind = spec.kind; h.source = { ...spec.sources[0] }; h.x = spec.lanes[0]; h.ticks = impactAt(arena, h);
  }
  if (kind && arena.id === "uchiha" && isUchihaEvent(kind)) {
    const h = arena.hazard, spec = uchihaEventSpec(arena, kind);
    h.kind = spec.kind; h.source = { ...spec.sources[0] }; h.x = spec.lanes[0]; h.objectId = undefined;
    h.objectId = uchihaEventObject(arena, h)?.id; h.ticks = impactAt(arena, h);
  }
  if (kind && arena.id === "enies" && isEniesBombardment(kind)) {
    const h = arena.hazard, spec = eniesEventSpec(arena, kind);
    h.kind = spec.kind; h.source = { ...spec.sources[0] }; h.x = spec.lanes[0]; h.ticks = impactAt(arena, h);
  }
  if (kind && arena.id === "undertown") {
    const h = arena.hazard, spec = benEventSpec(arena, kind);
    h.kind = spec.kind; h.source = { ...spec.sources[0] }; h.x = spec.lanes[0]; h.ticks = impactAt(arena, h);
    h.vehicleCross = isArenaVehicle(h.kind) ? vehicleCrosses(h.seed) : undefined;
    h.ticks = impactAt(arena, h);
  }
  if (kind && arena.id === "anteiku") {
    const h = arena.hazard, spec = anteikuEventSpec(arena, arenaEventSpecs.anteiku, kind);
    h.kind = spec.kind; h.source = { ...spec.sources[0] }; h.x = spec.lanes[0]; h.ticks = impactAt(arena, h);
  }
}
export function eventProjectile(arena: ArenaState, event: ArenaEventState, shot = 0): { x: number; y: number; progress: number; visible: boolean } {
  const bombardment = isEniesBombardment(event.kind);
  const t = eventTiming(arena, event), delay = bombardment ? eniesShotDelay(event, shot) : 0;
  const flight = (event.age - t.preparation - t.warning - delay) / t.action;
  const p = Math.max(0, Math.min(1, flight)), targetX = bombardment ? eniesShotX(event, shot) : event.x;
  const arc = bombardment ? 235 : 35, targetY = bombardment ? eniesShotY(event) : event.y;
  return { x: event.source.x + (targetX - event.source.x) * p,
    y: event.source.y + (targetY - event.source.y) * p - Math.sin(p * Math.PI) * arc,
    progress: p, visible: flight >= 0 && flight <= 1 };
}
export function eventVolumes(arena: ArenaState, event: ArenaEventState): Rect[] {
  if(arena.budokai && isBudokaiEvent(event.kind))return tournamentEventVolumes(event,eventTiming(arena,event));
  const age = event.age - impactAt(arena, event), spec = eventSpec(arena, event);
  if (isArenaVehicle(event.kind)) return vehicleContactVolumes(event, eventTiming(arena, event), spec.radius);
  if (arena.uchiha && isUchihaEvent(event.kind)) return uchihaEventVolumes(arena, event, eventTiming(arena, event));
  if (arena.god && isGodEvent(event.kind)) return godEventVolumes(arena, event, eventTiming(arena, event));
  if (isEniesBombardment(event.kind)) return Array.from({ length: eniesShotCount(event) }, (_, shot) => shot).flatMap(shot => {
    const since = age - eniesShotDelay(event, shot);
    return since >= 0 && since < 9 ? [{ x: eniesShotX(event, shot) - 45, y: event.y - 85, w: 90, h: 95 }] : [];
  });
  return age >= 0 && age < eventTiming(arena, event).impact && spec.damage ?
    [{ x: event.x - spec.radius, y: event.y - 88, w: spec.radius * 2, h: 98 }] : [];
}
export function residueVolume(arena: ArenaState, event: ArenaEventState): Rect | undefined {
  if (event.kind === "car-crash") return arena.cairo?undefined:cairoAwningContact(event, eventTiming(arena, event));
  if (!["storm", "alien-overload"].includes(event.kind) || event.stage !== "aftermath") return;
  return { x: event.x - 66, y: event.y - 13, w: 132, h: 17 };
}
/** Cairo's major accident transforms the frontage once per round. Ambient
 * activity continues afterward, without resurrecting the wrecked awning. */
export function canScheduleArenaEvent(arena: ArenaState) {
  if(arena.budokai)return canScheduleTournamentEvent(arena);
  if (arena.uchiha?.roofBroken) return false;
  return arena.id !== "cairo" || ((!arena.cairo || arena.cairo.area === "street" && arena.cairo.objects.some(o=>o.id==='street-lamp'&&!o.broken&&!o.erased&&o.health>0)) && !arena.cairo?.travel && !arena.assists?.active && !arena.terrain.some(item => item.kind === "cairo-frame"));
}
/** One hit per actor and channel; iterable contact history can accommodate future FFA actors. */
export function applyEventContacts(match: Match, event: ArenaEventState) {
  const a = match.arena, spec = eventSpec(a, event), primary = eventVolumes(a, event), residue = residueVolume(a, event);
  for (const actor of match.fighters) {
    if (actor.health <= 0 || actor.invulnerable) continue;
    const body = actor.pushbox();
    const channel = !event.affected[actor.id] && primary.some(box => overlaps(box, body)) ? "primary" :
      residue && !event.residueAffected[actor.id] && overlaps(residue, body) ? "residue" : undefined;
    if (!channel) continue;
    const damage = channel === "primary" ? spec.damage : 3;
    (channel === "primary" ? event.affected : event.residueAffected)[actor.id] = true;
    actor.health = Math.max(1, actor.health - damage);
    actor.setState("hitstun"); actor.stun = Math.max(actor.stun, channel === "primary" ? 12 : 7);
    actor.vx = event.kind === "spirit-gust" ? 4 : (isArenaVehicle(event.kind) ? vehicleMotion(event, eventTiming(a, event)).direction : actor.x < event.x ? -1 : 1) * (channel === "primary" ? 3 : 1);
    a.reactionKind = "hit"; a.reactionX = event.x; a.reactionUntil = a.tick + 28;
  }
}
export function advanceEventClock(arena: ArenaState, event: ArenaEventState): boolean {
  const t = eventTiming(arena, event);
  if (++event.age >= Object.values(t).reduce((sum, duration) => sum + duration, 0)) return false;
  const beat = eventStage(arena, event); event.stage = beat.stage;
  event.phase = ["preparation", "warning", "action"].includes(beat.stage) ? "warning" :
    beat.stage === "cooldown" ? "cooldown" : "active";
  if (event.phase === "warning") event.ticks = impactAt(arena, event) - event.age;
  else if (event.phase === "active") event.ticks = impactAt(arena, event) + t.impact + t.aftermath - event.age;
  else event.ticks = t.cooldown - beat.tick;
  return true;
}
