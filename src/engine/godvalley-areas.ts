import type { ArenaState } from "./arenas";
import type { ArenaTerrain } from "./arena-terrain";
import type { CombatHit, Match } from "./combat";
import { shapeHitsRect } from "./geometry";
import { neutral, type AttackShape, type InputFrame } from "./types";

export type GodArea = "island" | "port" | "deck" | "hold";
export type GodEventKind = "canyon-shock" | "cliff-rockfall" | "pier-collapse" | "cargo-roll" | "naval-cannon" | "deck-collapse" | "valley-collapse";
export interface GodObject { id: string; kind: "rock" | "pier" | "hatch" | "cargo"; x: number; y: number; w: number; h: number; health: number; maximum: number; broken: boolean; hitBy: string[] }
export interface GodTravel {
  from: GodArea; to: GodArea; fromLower: boolean; toLower: boolean;
  direction: -1 | 1; vertical: boolean; tick: number; duration: number;
  origins: number[]; targets: number[]; heights: number[]; victim?: number;
}
export interface GodValleyState {
  area: GodArea; lower: boolean; cooldown: number; transition?: GodTravel;
  pending?: { to: GodArea; lower: boolean; direction: -1 | 1; vertical: boolean; victim?: number };
  saved: Record<string, { terrain: ArenaTerrain[]; phase: number; integrity: number; collapsed: number[] }>;
  objects: Record<GodArea, GodObject[]>; pendingEvent?: GodEventKind; pierBroken: boolean; deckBroken: boolean;
  extraordinary: number; catastrophe: boolean; hitSerials: number[];
}
export const godAreas: readonly GodArea[] = ["island", "port", "deck", "hold"];
export const godAreaLabels: Record<GodArea, string> = { island: "FORMAÇÕES ROCHOSAS", port: "PORTO ROCHOSO", deck: "CONVÉS", hold: "COMPARTIMENTO INFERIOR" };
export const godAreaImage = (area: GodArea) => area === "island" ? "godvalley" : `godvalley-${area}`;
export function createGodValley(): GodValleyState {
  const object = (id: string, kind: GodObject["kind"], x: number, y: number, w: number, h: number, health: number): GodObject => ({ id, kind, x, y, w, h, health, maximum: health, broken: false, hitBy: [] });
  return { area: "island", lower: false, cooldown: 0, saved: {}, pendingEvent: undefined, pierBroken: false, deckBroken: false, extraordinary: 0, catastrophe: false, hitSerials: [], objects: {
    island: [object("cliff-left", "rock", 155, 580, 150, 250, 200), object("cliff-right", "rock", 1120, 580, 150, 250, 200)],
    port: [object("port-cliff", "rock", 180, 480, 140, 310, 190), object("pier-left", "pier", 400, 580, 160, 100, 230), object("pier-right", "pier", 880, 580, 160, 100, 230), object("port-cargo", "cargo", 180, 540, 90, 100, 100)],
    deck: [object("deck-hatch", "hatch", 930, 580, 210, 80, 250), object("deck-cargo", "cargo", 180, 540, 90, 100, 100)],
    hold: [object("hold-cargo", "cargo", 180, 540, 90, 100, 100)],
  } };
}
const saveKey = (area: GodArea, lower: boolean) => `${area}:${Number(lower)}`;
export function clearGodCannonResidue(a: ArenaState) {
  if (!a.god) return;
  const keep = (item: ArenaTerrain) => item.kind !== "naval-scar" && item.eventKind !== "naval-cannon";
  if (a.terrain.some(item => !keep(item))) a.terrain = a.terrain.filter(keep);
  for (const saved of Object.values(a.god.saved)) if (saved.terrain.some(item => !keep(item))) saved.terrain = saved.terrain.filter(keep);
}
function save(a: ArenaState) { const g = a.god!; g.saved[saveKey(g.area, g.lower)] = { terrain: a.terrain, phase: a.phase, integrity: a.integrity, collapsed: a.collapsed }; }
function enter(a: ArenaState, area: GodArea, lower: boolean) {
  const g = a.god!, saved = g.saved[saveKey(area, lower)]; g.area = area; g.lower = lower;
  a.level = area === "island" ? 0 : 1; a.terrain = saved?.terrain ?? []; a.phase = saved?.phase ?? 0; a.integrity = saved?.integrity ?? 0; a.collapsed = saved?.collapsed ?? [];
  a.phaseStart = a.tick; a.hazard = undefined; a.nextEventAt = a.eventClock + 300; a.falling = [null, null]; a.supports = [null, null];
}
export function godRoutes(a: ArenaState): { x: number; to: GodArea; lower: boolean; direction: -1 | 1; vertical: boolean; label: string }[] {
  const g = a.god; if (!g) return [];
  if (g.area === "island") return [{ x: 1160, to: "port", lower: false, direction: 1, vertical: true, label: "DESCER AO PORTO" }];
  if (g.area === "port") return [{ x: 120, to: "island", lower: false, direction: -1, vertical: true, label: "SUBIR ENTRE AS ROCHAS" }, { x: 1150, to: "deck", lower: false, direction: 1, vertical: true, label: "EMBARCAR PELA PRANCHA" }];
  if (g.area === "deck") return [{ x: 120, to: "port", lower: false, direction: -1, vertical: true, label: "DESEMBARCAR NO PORTO" }, { x: 1040, to: "hold", lower: false, direction: 1, vertical: true, label: "DESCER PELA ESCOTILHA" }];
  return [{ x: 1110, to: "deck", lower: false, direction: 1, vertical: true, label: "SUBIR AO CONVÉS" }];
}
export function godTravelProgress(t: GodTravel) { const p = Math.max(0, Math.min(1, (t.tick - 12) / (t.duration - 24))); return p * p * (3 - 2 * p); }
export function beginGodTravel(m: Match, to: GodArea, direction: -1 | 1, vertical = false, lower = false, victim?: number) {
  const a = m.arena, g = a.god;
  if (!g || a.mode === "classico" || m.phase !== "fight" || g.transition || a.transition || g.area === to && g.lower === lower || m.cinematicActive || m.capture || m.temporal.active || m.hitstop || m.fighters.some(f => f.health <= 0 || victim === undefined && (f.y !== 580 || !["idle", "walk", "crouch", "landing"].includes(f.state)))) return false;
  save(a);
  const targets = Array<number>(m.fighters.length).fill(0), ordered = [...m.fighters].sort((l, r) => l.x - r.x);
  ordered.forEach((f, i) => targets[f.id] = to === "island" ? 220 + i * 840 / Math.max(1, m.fighters.length - 1) : 320 + i * Math.min(380, 700 / Math.max(1, m.fighters.length - 1)));
  g.transition = { from: g.area, to, fromLower: g.lower, toLower: lower, direction, vertical, tick: 0, duration: 90, origins: m.fighters.map(f => f.x), targets, heights: m.fighters.map(f => f.y), victim };
  g.pending = undefined; a.hazard = undefined; a.supports = [null, null]; a.falling = [null, null];
  m.projectiles = []; m.kiProjectiles = []; m.beams = [];
  for (const f of m.fighters) { if (f.omnitrix) f.omnitrix.objects = []; f.buffer.clear(); f.input = neutral(); f.vx = f.vy = f.stun = 0; f.hitLaunch = f.id === victim; f.knockedDown = false; f.setState(f.id === victim ? "hitstun" : "walk"); }
  return true;
}
export function damageGodStructures(m: Match, shapes: readonly AttackShape[], damage: number, cast: string) {
  const a = m.arena, g = a.god;
  if (!g || a.mode === "classico" || m.phase !== "fight" || g.transition || a.transition || m.temporal.active || m.cinematicActive || m.capture || damage <= 0) return;
  for (const o of g.objects[g.area]) {
    if (o.broken || o.health <= 0 || o.hitBy.includes(cast) || !shapes.some(s => shapeHitsRect(s, { x: o.x - o.w / 2, y: o.y - o.h, w: o.w, h: o.h }))) continue;
    o.hitBy.push(cast); o.hitBy = o.hitBy.slice(-64); o.health = Math.max(0, o.health - damage);
    if (!o.health) { g.pendingEvent = o.kind === "pier" ? "pier-collapse" : o.kind === "hatch" ? "deck-collapse" : o.kind === "cargo" ? "cargo-roll" : "cliff-rockfall"; a.nextEventAt = Math.min(a.nextEventAt, a.eventClock); }
  }
}
export function stepGodValley(m: Match, hits: readonly CombatHit[], inputs?: readonly InputFrame[]): boolean {
  clearGodCannonResidue(m.arena);
  const a = m.arena, g = a.god; if (!g || a.mode === "classico" || m.phase !== "fight" || m.temporal.active) return false;
  // The existing shared ravine descent now reaches the actual lower coast.
  if (g.area === "island" && a.transition && !g.saved["island:0"]) save(a);
  if (g.area === "island" && a.level === 1 && !a.transition) { enter(a, "port", false); g.cooldown = 90; }
  if (g.area === "deck" && g.deckBroken && !g.transition) {
    const fallen = m.fighters.find(f => f.health > 0 && f.y >= 575 && f.x > 850 && f.x < 1010);
    if (fallen) g.pending = { to: "hold", lower: false, direction: 1, vertical: true, victim: fallen.id };
  }
  for (const hit of hits) {
    if (g.hitSerials.includes(hit.serial)) continue; g.hitSerials.push(hit.serial); g.hitSerials = g.hitSerials.slice(-64);
    if (hit.blocked) continue;
    if (hit.damage >= 120) g.extraordinary += hit.damage;
    if (!g.catastrophe && g.extraordinary >= 600 && g.area === "island") { g.pendingEvent = "valley-collapse"; a.nextEventAt = Math.min(a.nextEventAt, a.eventClock); }
    if (hit.damage < 55 || g.cooldown || g.transition) continue;
    const victim = m.fighters[hit.victim]; if (!victim || victim.health <= 0 || victim.y < 420) continue;
    const route = godRoutes(a).find(route => Math.abs(victim.x - route.x) < 125);
    if (route) g.pending = { ...route, victim: hit.victim };
  }
  if (m.cinematicActive || m.capture || m.hitstop) return false;
  if (g.transition) {
    const t = g.transition; t.tick++; const p = godTravelProgress(t);
    m.fighters.forEach((f, i) => {
      f.x = Math.round(t.origins[i] + (t.targets[i] - t.origins[i]) * p);
      f.y = Math.round(t.heights[i] + (580 - t.heights[i]) * p - Math.sin(Math.PI * p) * (f.id === t.victim ? 120 : t.vertical ? 45 : 0));
      f.vx = f.vy = 0; f.stateFrame++; f.facing = t.direction;
    });
    if (t.tick >= t.duration) {
      enter(a, t.to, t.toLower); g.transition = undefined; g.cooldown = 120;
      for (const f of m.fighters) { f.x = t.targets[f.id]; f.y = 580; f.hitLaunch = f.knockedDown = false; f.stun = 0; f.setState("idle"); f.input = neutral(); f.buffer.clear(); a.fallSafeUntil[f.id] = a.tick + 120; }
    }
    return true;
  }
  if (g.pending) { const p = g.pending; return beginGodTravel(m, p.to, p.direction, p.vertical, p.lower, p.victim); }
  if (g.cooldown > 0) { g.cooldown--; return false; }
  if (g.pendingEvent && a.hazard && "age" in a.hazard && a.hazard.stage === "cooldown") { a.hazard = undefined; a.nextEventAt = a.eventClock; }
  for (const f of m.fighters) {
    const input = inputs?.[f.id]; if (!input?.down || !input.pressed.includes("taunt")) continue;
    const route = godRoutes(a).find(route => Math.abs(f.x - route.x) <= 145);
    if (route && beginGodTravel(m, route.to, route.direction, route.vertical, route.lower)) return true;
  }
  return false;
}
