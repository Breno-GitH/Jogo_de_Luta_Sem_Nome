import type { Fighter, Match } from "./combat";
import type { Rect } from "./types";
import { pokemonTechniques } from "./pokemon-specials";
import { pokemonForms } from "./pokemon-data";
export function pokemonBeamBox(f: Fighter): Rect | undefined {
  const cast = f.pokemon?.cast,
    t = cast && pokemonTechniques[cast.move];
  if (
    !t ||
    t.kind !== "beam" ||
    f.state !== "attack" ||
    f.moveId !== cast!.move
  )
    return;
  const age = f.stateFrame;
  if (age < t.move.startup || age >= t.move.startup + t.move.active) return;
  const form = pokemonForms[t.form],
    mouthX = f.x + f.facing * form.width * 0.36,
    mouthY = f.y - form.height * (t.form === "snorlax" ? 0.69 : 0.73);
  return {
    x: f.facing > 0 ? mouthX : mouthX - t.range,
    y: mouthY - t.radius,
    w: t.range,
    h: t.radius * 2,
  };
}
export function stepPokemonPowers(m: Match, f: Fighter) {
  const s = f.pokemon;
  if (!s) return;
  const cast = s.cast,
    t = cast && pokemonTechniques[cast.move];
  if (cast && t) {
    if (f.state !== "attack" || f.moveId !== cast.move) {
      delete s.cast;
    } else if (
      t.kind === "shot" &&
      f.stateFrame >= t.release &&
      !cast.contacts.includes(0)
    ) {
      cast.contacts.push(0);
      const body = pokemonForms[t.form];
      if (s.shots.filter((p) => !p.hit).length < 2)
        s.shots.push({
          id: ++s.serial,
          move: cast.move,
          x: f.x + f.facing * (body.width * 0.5 + 8),
          y: f.y - body.height * 0.65,
          oldX: f.x,
          oldY: f.y - body.height * 0.65,
          vx: f.facing * (8 + t.strength * 2),
          vy: t.form === "gengar" ? -1.3 : 0,
          age: 0,
          life: 60,
          facing: f.facing,
          hit: false,
        });
    } else if (t.kind === "beam") {
      const age = f.stateFrame - t.move.startup,
        box = pokemonBeamBox(f),
        pulses = t.strength ? 3 : 2;
      for (let p = 0; p < pulses; p++)
        if (age === p * 7 && !cast.contacts.includes(p)) {
          cast.contacts.push(p);
          if (box)
            m.applyScriptedContact(
              f,
              {
                ...t.move,
                damage: t.move.damage,
                push: p === pulses - 1 ? 7 : 1.2,
                launch: p === pulses - 1 ? -4 : 0,
              },
              cast.move + ":" + cast.serial + ":" + p,
              box,
              f.facing,
            );
        }
    }
  }
  s.shots = s.shots.filter((p) => {
    const t = pokemonTechniques[p.move];
    if (!t || --p.life <= 0) return false;
    p.age++;
    if (p.hit) return p.life > 0;
    p.oldX = p.x;
    p.oldY = p.y;
    if (t.form === "gengar") p.vy += 0.045;
    p.x += p.vx;
    p.y += p.vy + (t.form === "greninja" ? Math.sin(p.age * 0.24) * 0.8 : 0);
    const box = {
      x: Math.min(p.oldX, p.x) - t.radius,
      y: Math.min(p.oldY, p.y) - t.radius,
      w: Math.abs(p.x - p.oldX) + t.radius * 2,
      h: Math.abs(p.y - p.oldY) + t.radius * 2,
    };
    if (
      m.applyScriptedContact(f, t.move, p.move + ":shot:" + p.id, box, p.facing)
    ) {
      p.hit = true;
      p.life = 8;
    }
    return p.x > -60 && p.x < 1340;
  });
}
