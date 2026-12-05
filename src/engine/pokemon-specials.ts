import type { Fighter } from "./combat";
import type { Button, Move } from "./types";
import { pokemonIds, pokemonForms, type PokemonId } from "./pokemon-data";
export interface PokemonTechnique {
  form: PokemonId;
  family: number;
  strength: number;
  name: string;
  move: Move;
  kind: "shot" | "beam" | "melee";
  power: string;
  release: number;
  range: number;
  radius: number;
}
export const pokemonTechniques: Record<string, PokemonTechnique> = {};
for (const form of pokemonIds)
  for (let family = 0; family < 3; family++)
    for (let strength = 0; strength < 2; strength++) {
      const data = pokemonForms[form],
        name = data.techniques[family],
        kind =
          family === 0
            ? form === "charizard" || form === "snorlax"
              ? "beam"
              : "shot"
            : family === 2 && form === "pikachu"
              ? "shot"
              : "melee";
      const slow = form === "snorlax" ? 10 : form === "charizard" ? 4 : 0,
        startup =
          (kind === "beam" ? 27 : kind === "shot" ? 17 : 12) +
          slow +
          strength * 5,
        active = kind === "beam" ? 18 : kind === "shot" ? 1 : 6,
        recovery =
          (kind === "beam" ? 35 : kind === "shot" ? 23 : 24) + strength * 4;
      const id = "pk_" + form + "_" + family + "_" + strength,
        range =
          kind === "beam"
            ? (form === "snorlax" ? 510 : 255) + strength * 65
            : kind === "shot"
              ? 570
              : data.width * 0.7 + 75 + strength * 25;
      const move: Move = {
        special: "pokemon",
        kind: "pokemon",
        startup,
        active,
        recovery,
        damage:
          kind === "beam"
            ? 24 + strength * 6
            : kind === "shot"
              ? 46 + strength * 14
              : 52 + strength * 15,
        stun: kind === "beam" ? 12 : 23,
        blockstun: kind === "beam" ? 7 : 12,
        push: kind === "beam" ? 1.5 : 5 + strength,
        launch: family === 2 && kind === "melee" ? -12 : -2,
        level: "mid",
        rank: 3,
        cancels: [],
        cost: kind === "beam" ? 14 + strength * 4 : 4 + strength * 2,
        box:
          kind === "melee"
            ? { x: 8, y: -data.height * 0.82, w: range, h: data.height * 0.8 }
            : { x: 0, y: 0, w: 0, h: 0 },
        hitstop: kind === "beam" ? 3 : 7,
        commandClip: "special" + family,
        comboHitLimit: kind === "beam" ? 3 : 1,
      };
      if (kind === "melee")
        move.drive = {
          from: Math.max(1, startup - 6),
          to: startup + 3,
          speed: family === 2 ? 6 + strength * 2 : 8 + strength * 2,
        };
      if (family === 2 && kind === "melee") {
        move.hopAt = Math.max(2, startup - 5);
        move.hopVelocity = form === "snorlax" ? -8 : -10;
      }
      pokemonTechniques[id] = {
        form,
        family,
        strength,
        name,
        move,
        kind,
        power: data.power,
        release: startup,
        range,
        radius:
          kind === "beam" ? (form === "snorlax" ? 23 : 32) : 12 + strength * 5,
      };
    }
export const pokemonSpecialMoves = Object.fromEntries(
  Object.entries(pokemonTechniques).map(([id, t]) => [id, t.move]),
);
export function pokemonSpecialCommand(f: Fighter, button: Button) {
  if (!f.pokemon || !["light", "medium"].includes(button)) return;
  const motion = f.buffer.gokuSpecial(button, 24, 6, 24, 2),
    family =
      motion === "ki"
        ? 0
        : motion === "kamehameha"
          ? 1
          : motion === "teleport"
            ? 2
            : undefined;
  return family === undefined
    ? undefined
    : "pk_" +
        f.pokemon.active +
        "_" +
        family +
        "_" +
        (button === "medium" ? 1 : 0);
}
export function canStartPokemonSpecial(f: Fighter, id: string) {
  const t = pokemonTechniques[id],
    s = f.pokemon;
  return (
    !!t &&
    !!s &&
    t.form === s.active &&
    !s.transition &&
    !f.airborne &&
    f.health > 0 &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    !f.match?.temporal.isFrozen(f.id) &&
    f.meter >= (t.move.cost ?? 0) &&
    (["idle", "walk", "crouch", "landing", "dash"].includes(f.state) ||
      (f.hitConfirmed && f.canSpecialCancel())) &&
    (t.kind !== "shot" || s.shots.filter((p) => !p.hit).length < 2)
  );
}
export function beginPokemonCast(f: Fighter, id: string) {
  const s = f.pokemon,
    t = pokemonTechniques[id];
  if (s && t) s.cast = { move: id, serial: ++s.serial, contacts: [] };
}
