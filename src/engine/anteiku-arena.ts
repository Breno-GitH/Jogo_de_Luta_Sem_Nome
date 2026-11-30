import type { ArenaState } from "./arenas";
import type { CombatHit, Match } from "./combat";
import type { ArenaEventKind, ArenaEventSpec } from "./arena-events";
import type { ArenaTerrain } from "./arena-terrain";
import { neutral } from "./types";
import { accessImpact, clearArenaAccess } from "./arena-access";

export type AnteikuArea = "street" | "cafe";
export interface AnteikuState {
  area: AnteikuArea; cooldown: number; accessHold: number; pending: boolean;
  saved: Partial<Record<AnteikuArea, { terrain: ArenaTerrain[]; integrity: number; phase: number }>>;
  travel?: { from: AnteikuArea; to: AnteikuArea; tick: number; victim?: number; actors: { id: number; x: number; target: number }[] };
}
export const anteikuTravelTicks = 84;
// The cafe's right wall has no doorway. Its access is beyond the side framing;
// only the exterior stair entrance has an authored, visible door.
export const anteikuDoor = (a: ArenaState) => a.anteiku?.area === "cafe" ? 1225 : 425;
export const anteikuEventOrder = { street: ["storm", "ccg-raid"], cafe: ["cafe-rattle", "cafe-intervention"] } as const;
export function createAnteiku(): AnteikuState { return { area: "street", cooldown: 0, accessHold: 0, pending: false, saved: {} }; }
export const anteikuSpecs: Record<"ccg-raid" | "cafe-rattle" | "cafe-intervention", ArenaEventSpec> = {
  "ccg-raid": { kind: "ccg-raid", label: "OPERAÇÃO DA CCG", warningLabel: "INVESTIGADORES · RECUAR", timing: { preparation: 36, warning: 84, action: 32, impact: 12, aftermath: 80, cooldown: 960 }, radius: 85, damage: 8,
    sources: [{ x: 1115, y: 520 }, { x: 165, y: 520 }], lanes: [875, 405] },
  "cafe-rattle": { kind: "cafe-rattle", label: "LOUÇA INSTÁVEL", warningLabel: "AFASTE-SE DO BALCÃO", timing: { preparation: 36, warning: 78, action: 36, impact: 10, aftermath: 110, cooldown: 840 }, radius: 52, damage: 5,
    sources: [{ x: 390, y: 450 }, { x: 915, y: 485 }], lanes: [425, 875] },
  "cafe-intervention": { kind: "cafe-intervention", label: "TOUKA · PROTEÇÃO DO CAFÉ", warningLabel: "SAIAM DE PERTO DOS CLIENTES", timing: { preparation: 40, warning: 84, action: 26, impact: 10, aftermath: 80, cooldown: 1080 }, radius: 72, damage: 6,
    sources: [{ x: 1060, y: 470 }, { x: 215, y: 470 }], lanes: [900, 380] },
};
export function anteikuEventSpec(a: ArenaState, fallback: ArenaEventSpec, kind?: ArenaEventKind, serial = a.eventSerial): ArenaEventSpec {
  const area = a.anteiku?.area ?? "street", order = anteikuEventOrder[area];
  const selected = kind && (order as readonly string[]).includes(kind) ? kind : order[Math.max(0, serial - 1) % order.length];
  return selected === "storm" ? fallback : anteikuSpecs[selected as keyof typeof anteikuSpecs];
}
export function beginAnteikuTravel(match: Match, victim?: number): boolean {
  const a = match.arena, state = a.anteiku;
  if (!state || state.travel || state.cooldown || a.mode === "classico" || match.phase !== "fight" || match.cinematicActive || match.capture || match.temporal.active || match.hitstop || match.fighters.some(f => f.health <= 0)) return false;
  const from = state.area, to = from === "street" ? "cafe" : "street";
  const ordered = [...match.fighters].sort((f, g) => f.x - g.x);
  state.saved[from] = { terrain: a.terrain, phase: a.phase, integrity: a.integrity };
  state.travel = { from, to, tick: 0, victim, actors: ordered.map((f, i) => ({ id: f.id, x: f.x, target: ordered.length === 1 ? 640 : Math.round(430 + i * 420 / (ordered.length - 1)) })) };
  clearArenaAccess(match);
  state.pending = false; state.accessHold = 0;
  a.hazard = undefined; a.terrain = []; a.supports = [null, null];
  match.projectiles = []; match.kiProjectiles = []; match.beams = [];
  for (const f of match.fighters) { if (f.omnitrix) f.omnitrix.objects = []; f.buffer.clear(); f.input = neutral(); f.vx = f.vy = 0; f.stun = 0; f.hitLaunch = f.id === victim; f.knockedDown = false; f.setState(f.id === victim ? "hitstun" : "walk"); }
  return true;
}
export function stepAnteiku(match: Match, hits: readonly CombatHit[]): boolean {
  const a = match.arena, state = a.anteiku;
  if (!state || a.mode === "classico") return false;
  const paused = match.cinematicActive || !!match.capture || match.hitstop > 0;
  if (state.travel) {
    if (paused) return true;
    const trip = state.travel, t = ++trip.tick;
    for (const record of trip.actors) {
      const f = match.fighters.find(f => f.id === record.id)!;
      const boarding = Math.min(1, t / 30), leaving = Math.max(0, (t - 48) / 36);
      const fromDoor = trip.from === "street" ? 425 : 1360, toDoor = trip.to === "street" ? 425 : 1360;
      f.x = t < 48 ? record.x + (fromDoor + (record.target < 640 ? -38 : 38) - record.x) * boarding :
        toDoor + (record.target - toDoor) * leaving;
      // The upper cafe has no invented opening in its right wall. Actors leave
      // laterally in front of that wall, then use the exterior stair sequence.
      const fromRise = trip.from === "street" ? 150 : 0, toRise = trip.to === "street" ? 150 : 0;
      f.y = t < 48 ? 580 - Math.round(boarding * fromRise) : 580 - Math.round((1 - leaving) * toRise);
      if (record.id === trip.victim && t < 30) f.y -= Math.round(Math.sin(boarding * Math.PI) * 65);
      if (record.id === trip.victim && t === 30) { f.hitLaunch = false; f.setState("walk"); }
      f.vx = f.vy = 0; f.facing = f.x < (t < 48 ? fromDoor : toDoor) ? 1 : -1; f.stateFrame++;
    }
    if (t >= anteikuTravelTicks) {
      state.area = trip.to;
      const saved = state.saved[trip.to]; a.terrain = saved?.terrain ?? []; a.phase = saved?.phase ?? 0; a.integrity = saved?.integrity ?? 0;
      a.phaseStart = a.tick; a.nextEventAt = a.eventClock + 480; state.cooldown = 180; state.travel = undefined;
      for (const f of match.fighters) { f.y = 580; f.vx = f.vy = 0; f.stun = 0; f.hitLaunch = f.knockedDown = false; f.combo = f.comboAge = f.comboAirHits = f.airChaseTicks = 0; f.setState("idle"); f.input = neutral(); f.buffer.clear(); }
    }
    return true;
  }
  const door = anteikuDoor(a);
  if (paused) return false;
  if (state.cooldown) { state.cooldown--; state.accessHold = 0; state.pending = false; return false; }
  state.accessHold = 0;
  const contact = accessImpact(match, [{ x: door, direction: state.area === "cafe" ? 1 : 0, radius: 145 }]);
  if (contact) return beginAnteikuTravel(match, contact.impact.victim);
  return false;
}
