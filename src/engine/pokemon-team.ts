import type { Fighter, Match } from "./combat";
import { pokemonIds, pokemonForms, type PokemonId } from "./pokemon-data";
import type { InputFrame } from "./types";
import { omnitrixHoldTicks } from "./ben-omnitrix";
export const pokemonHoldTicks = omnitrixHoldTicks,
  pokemonSwapTicks = 30,
  pokemonSwapCooldown = 240,
  pokemonSwapCommit = 13;
export interface PokemonShot {
  id: number;
  move: string;
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  facing: number;
  hit: boolean;
}
export interface PokemonTeamState {
  active: PokemonId;
  selected: PokemonId;
  initial: PokemonId;
  seed: number;
  holdTicks: number;
  held: boolean;
  latched: boolean;
  cooldown: number;
  denied: number;
  serial: number;
  transition?: {
    to: PokemonId;
    from: PokemonId;
    tick: number;
    committed: boolean;
  };
  cast?: { move: string; serial: number; contacts: number[] };
  shots: PokemonShot[];
}
export const pokemonStarter = (
  seed: number,
  seat = 0,
  round = 1,
): PokemonId => {
  let x =
    (seed ^ Math.imul(seat + 1, 0x9e3779b1) ^ Math.imul(round, 0x85ebca6b)) >>>
    0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return pokemonIds[(x >>> 0) % 6];
};
export function newPokemonTeam(
  seed = 0x504f4b45,
  seat = 0,
  round = 1,
  forced?: PokemonId,
): PokemonTeamState {
  const active = forced ?? pokemonStarter(seed, seat, round);
  return {
    active,
    selected: active,
    initial: active,
    seed,
    holdTicks: 0,
    held: false,
    latched: false,
    cooldown: 0,
    denied: 0,
    serial: 0,
    shots: [],
  };
}
export function cancelPokemonInput(s: PokemonTeamState) {
  s.holdTicks = 0;
  s.held = false;
  s.latched = false;
}
export const pokemonCanBrowse = (f: Fighter) =>
  [
    "idle",
    "walk",
    "crouch",
    "air",
    "jumpStart",
    "landing",
    "dash",
    "attack",
  ].includes(f.state);
export const pokemonStageBusy = (m: Match) =>
  !!(
    m.arena.transition ||
    m.arena.dojo?.transition ||
    m.arena.ben?.lift ||
    m.arena.anteiku?.travel ||
    m.arena.god?.transition ||
    m.arena.budokai?.sequence ||
    m.arena.cairo?.travel
  );
function advanceSelection(s: PokemonTeamState) {
  s.selected =
    pokemonIds[(pokemonIds.indexOf(s.selected) + 1) % pokemonIds.length];
}
export function interruptPokemon(f: Fighter) {
  const s = f.pokemon;
  if (!s) return;
  if (
    ![
      "idle",
      "walk",
      "crouch",
      "dash",
      "landing",
      "attack",
      "air",
      "jumpStart",
      "taunt",
    ].includes(f.state) ||
    f.health <= 0
  ) {
    cancelPokemonInput(s);
    delete s.transition;
    delete s.cast;
    if (f.health <= 0) s.shots = [];
  }
}
export function canSwitchPokemon(f: Fighter) {
  const m = f.match,
    s = f.pokemon;
  return (
    !!s &&
    !s.cooldown &&
    !s.transition &&
    !f.airborne &&
    !f.knockedDown &&
    !f.opponent?.combo &&
    f.health > 0 &&
    !m?.capture &&
    !m?.cinematicActive &&
    !m?.temporal.isFrozen(f.id) &&
    (!m || !pokemonStageBusy(m)) &&
    ["idle", "walk", "crouch", "landing"].includes(f.state)
  );
}
function fitsPokemon(f: Fighter, to: PokemonId) {
  const form = pokemonForms[to],
    rival = f.opponent;
  const inset = Math.max(40, form.width / 2 + 8),
    x = Math.max(inset, Math.min(1280 - inset, f.x));
  if (rival && Math.abs(rival.x - x) < (form.width + rival.pushbox().w) / 2 + 3)
    return false;
  // Existing arena wall/platform solids are checked by Match before committing.
  return !f.match || f.match.placePokemonForm(f, to, x);
}
/** Same held-L transport as Ben, independent team state and no health/meter replacement. */
export function stepPokemonSwitch(m: Match, f: Fighter, input: InputFrame) {
  const s = f.pokemon;
  if (!s) return;
  if (s.denied) s.denied--;
  const locked =
    m.phase !== "fight" ||
    m.cinematicActive ||
    !!m.capture ||
    m.temporal.isFrozen(f.id) ||
    f.health <= 0 ||
    f.knockedDown ||
    pokemonStageBusy(m) ||
    (!s.transition && !pokemonCanBrowse(f));
  if (locked) {
    cancelPokemonInput(s);
    if (s.transition) {
      delete s.transition;
      if (f.state === "taunt") f.setState("idle");
    }
    return;
  }
  if (s.cooldown > 0 && !m.hitstop) s.cooldown--;
  if (s.transition) {
    if (!["taunt", "idle", "walk", "crouch", "landing"].includes(f.state)) {
      delete s.transition;
      cancelPokemonInput(s);
      return;
    }
    if (m.hitstop) return;
    const t = s.transition;
    ++t.tick;
    f.vx = 0;
    f.buffer.clear();
    if (!t.committed && t.tick >= pokemonSwapCommit) {
      if (!fitsPokemon(f, t.to)) {
        delete s.transition;
        s.denied = 45;
        f.setState("idle");
        return;
      }
      s.active = t.to;
      t.committed = true;
      const inset = Math.max(40, pokemonForms[t.to].width / 2 + 8);
      f.x = Math.max(inset, Math.min(1280 - inset, f.x));
    }
    if (t.tick >= pokemonSwapTicks) {
      delete s.transition;
      f.setState("idle");
      f.buffer.clear();
    }
    return;
  }
  const held = input.omnitrix?.held,
    edge = input.pressed.includes("heavy");
  if (held === undefined) {
    cancelPokemonInput(s);
    return;
  }
  // A second real press can follow a release between two simulation samples.
  // Resolve that earlier short tap once, then begin the fresh gesture.
  if (edge && s.held) {
    if (!s.latched && s.holdTicks > 0 && s.holdTicks < pokemonHoldTicks)
      advanceSelection(s);
    cancelPokemonInput(s);
  }
  if (!held) {
    if (
      edge ||
      (s.held &&
        !s.latched &&
        s.holdTicks > 0 &&
        s.holdTicks < pokemonHoldTicks)
    )
      advanceSelection(s);
    cancelPokemonInput(s);
    return;
  }
  if (!s.held && !edge) return;
  if (held) {
    if (!s.held) {
      s.held = true;
      s.holdTicks = 0;
      s.latched = false;
    }
    if (!m.hitstop) s.holdTicks++;
    if (s.holdTicks >= pokemonHoldTicks && !s.latched) {
      s.latched = true;
      if (s.selected !== s.active) {
        if (canSwitchPokemon(f) && fitsPokemon(f, s.selected)) {
          s.transition = {
            to: s.selected,
            from: s.active,
            tick: 0,
            committed: false,
          };
          s.cooldown = pokemonSwapCooldown;
          delete s.cast;
          s.serial++;
          f.buffer.clear();
          f.vx = 0;
          f.setState("taunt");
        } else s.denied = 35;
      }
    }
  }
}
