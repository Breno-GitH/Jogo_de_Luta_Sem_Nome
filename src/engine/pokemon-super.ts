import type { Fighter, Match } from "./combat";
import type { Move } from "./types";
import { pokemonStageBusy } from "./pokemon-team";
export const pokemonArceusId = "pokemonArceus";
export const pokemonArceusMove: Move = {
  super: true,
  kind: pokemonArceusId,
  startup: 34,
  active: 3,
  recovery: 39,
  cost: 100,
  damage: 0,
  stun: 14,
  blockstun: 15,
  push: 4,
  launch: 0,
  level: "mid",
  rank: 4,
  cancels: [],
  box: { x: 12, y: -185, w: 210, h: 190 },
  hitstop: 7,
};
export interface PokemonSuperState {
  attacker: number;
  victim: number;
  tick: number;
  clock: number;
  facing: number;
  scale: number;
  contacts: number[];
  roots: { x: number; y: number }[];
}
export const pokemonArceusBeats = [
  { tick: 78, damage: 28 },
  { tick: 106, damage: 32 },
  { tick: 132, damage: 36 },
  { tick: 158, damage: 40 },
  { tick: 184, damage: 48 },
  { tick: 211, damage: 116, final: true },
];
export function canStartPokemonSuper(f: Fighter) {
  return (
    !!f.pokemon &&
    !f.pokemon.transition &&
    f.meter >= 100 &&
    !f.airborne &&
    f.health > 0 &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (!f.match || !pokemonStageBusy(f.match)) &&
    !f.match?.temporal.isFrozen(f.id) &&
    (["idle", "walk", "crouch", "dash", "landing"].includes(f.state) ||
      (f.hitConfirmed && f.canSuperCancel()))
  );
}
export function beginPokemonSuper(m: Match, a: Fighter) {
  if (!a.pokemon || m.pokemonSuper) return;
  const b = m.fighters[1 - a.id];
  a.pokemon.shots = [];
  delete a.pokemon.cast;
  m.pokemonSuper = {
    attacker: a.id,
    victim: b.id,
    tick: 0,
    clock: 0,
    facing: a.facing,
    scale: Math.max(0.55, 1 - b.combo * 0.075),
    contacts: [],
    roots: m.fighters.map((f) => ({ x: f.x, y: f.y })),
  };
  m.hitstop = 0;
  for (const f of m.fighters) {
    f.buffer.clear();
    f.vx = f.vy = 0;
    f.setState("cinematic");
  }
}
export function finishPokemonSuper(m: Match, completed = false) {
  const s = m.pokemonSuper;
  if (!s) return;
  delete m.pokemonSuper;
  m.hitstop = 0;
  for (const f of m.fighters) {
    const root = s.roots[f.id];
    if (root) {
      f.x = root.x;
      f.y = root.y;
    }
    f.vx = f.vy = 0;
    f.actionClip = "";
    f.moveId = "";
    f.buffer.clear();
    f.setState(f.health > 0 ? "idle" : "ko");
  }
  if (completed) {
    const b = m.fighters[s.victim];
    b.setState(b.health > 0 ? "hitstun" : "ko");
    b.stun = 32;
    b.vx = s.facing * 9;
    b.vy = -8;
    b.knockedDown = true;
  }
}
export function stepPokemonSuper(
  m: Match,
  deal: (a: Fighter, b: Fighter, damage: number, final: boolean) => void,
) {
  const s = m.pokemonSuper;
  if (!s) return;
  const a = m.fighters[s.attacker],
    b = m.fighters[s.victim];
  if (
    ++s.clock > 330 ||
    m.phase !== "fight" ||
    a.health <= 0 ||
    !a.pokemon ||
    a.state !== "cinematic" ||
    b.state !== "cinematic"
  ) {
    finishPokemonSuper(m);
    return;
  }
  ++s.tick;
  const t = s.tick;
  const entry = Math.min(1, t / 22),
    rise = t < 150 ? Math.sin((Math.max(0, t - 65) / 85) * Math.PI) * 85 : 0;
  a.x = s.roots[a.id].x + (640 - s.facing * 140 - s.roots[a.id].x) * entry;
  a.y = s.roots[a.id].y;
  b.x = s.roots[b.id].x + (640 + s.facing * 140 - s.roots[b.id].x) * entry;
  b.y = s.roots[b.id].y - rise;
  a.facing = s.facing;
  b.facing = -s.facing;
  for (const beat of pokemonArceusBeats)
    if (t === beat.tick && !s.contacts.includes(t)) {
      s.contacts.push(t);
      deal(a, b, Math.round(beat.damage * s.scale), !!beat.final);
    }
  if (t >= 245) finishPokemonSuper(m, true);
}
export function auditPokemonMatch(m: Match) {
  if (
    m.pokemonSuper &&
    (m.phase !== "fight" || m.fighters[m.pokemonSuper.attacker].health <= 0)
  )
    finishPokemonSuper(m);
  for (const f of m.fighters) {
    const s = f.pokemon;
    if (!s) continue;
    if (m.phase !== "fight" || f.health <= 0 || pokemonStageBusy(m)) {
      s.holdTicks = 0;
      s.held = s.latched = false;
      const swapping = !!s.transition;
      delete s.transition;
      delete s.cast;
      s.shots = [];
      if (swapping && f.state === "taunt")
        f.setState(f.health > 0 ? "idle" : "ko");
    }
    if (s.transition && s.transition.tick > 45) {
      delete s.transition;
      if (f.state === "taunt") f.setState("idle");
      f.buffer.clear();
    }
  }
}
