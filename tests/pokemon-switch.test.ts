import { describe, it, expect, afterEach, vi } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { pokemon } from "../src/engine/pokemon";
import {
  pokemonIds,
  pokemonForms,
  type PokemonId,
} from "../src/engine/pokemon-data";
import {
  pokemonHoldTicks,
  pokemonSwapTicks,
  pokemonSwapCommit,
  pokemonSwapCooldown,
  pokemonStarter,
} from "../src/engine/pokemon-team";
import { pokemonTechniques } from "../src/engine/pokemon-specials";
import {
  omnitrixHoldTicks,
  omnitrixSwapTicks,
} from "../src/engine/ben-omnitrix";
import {
  neutral,
  type InputFrame,
  type Button,
  type State,
} from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { KeyboardInput } from "../src/engine/input";
import { validInput } from "../src/net/protocol";
import { defaultBindings } from "../src/game/preferences";
import {
  controlsContent,
  movesContent,
  completeRoster,
} from "../src/ui/catalog";
import { arcadeRoute } from "../src/game/tower";

const held = (value: boolean, pressed: Button[] = []): InputFrame => ({
  ...neutral(),
  pressed,
  omnitrix: { held: value },
});
const tap = () => held(false, ["heavy"]);
function arena(active: PokemonId = "pikachu", seat: 0 | 1 = 0) {
  const m = new Match(
    seat === 0 ? pokemon : characters.samurai,
    {
      training: true,
      arenaId: "budokai",
      arenaMode: "classico",
      seed: 86425,
      pokemonStarter: active,
    },
    seat === 0 ? characters.samurai : pokemon,
  );
  m.phase = "fight";
  const f = m.fighters[seat],
    b = m.fighters[1 - seat];
  const step = (i = neutral(), enemy = neutral()) =>
    m.step(seat === 0 ? [i, enemy] : [enemy, i]);
  const run = (n: number, i = neutral()) => {
    for (let t = 0; t < n; t++) step(i);
  };
  const hold = (n = pokemonHoldTicks) => {
    step(held(true, ["heavy"]));
    run(n - 1, held(true));
  };
  return { m, f, b, step, run, hold };
}

describe("Pokémon uses L for switching and J/K for combat", () => {
  it("uses the Ben hold threshold and navigates the six species on short release only", () => {
    const { f, step, run } = arena();
    expect(pokemonHoldTicks).toBe(omnitrixHoldTicks);
    step(held(true, ["heavy"]));
    run(pokemonHoldTicks - 2, held(true));
    expect(f.pokemon!.selected).toBe("pikachu");
    step(held(false));
    expect(f.pokemon!.selected).toBe("charizard");
    expect(f.pokemon!.active).toBe("pikachu");
    for (const id of [...pokemonIds.slice(2), pokemonIds[0]]) {
      step(tap());
      expect(f.pokemon!.selected).toBe(id);
      expect(f.moveId).toBe("");
    }
  });
  it("resolves presses released entirely between samples and a fresh edge following an earlier hold", () => {
    const { f, step } = arena();
    step(tap());
    expect(f.pokemon!.selected).toBe("charizard");
    step(held(true, ["heavy"]));
    step(held(true, ["heavy"]));
    expect(f.pokemon!.selected).toBe("greninja");
    step(held(false));
    expect(f.pokemon!.selected).toBe("lucario");
  });
  it.each(pokemonIds)(
    "changes to %s with finite recovery and shared health/meter",
    (to) => {
      const { f, step, run, hold } = arena(
        to === "pikachu" ? "charizard" : "pikachu",
      );
      f.health = 487;
      f.meter = 61;
      f.pokemon!.selected = to;
      hold(pokemonHoldTicks - 1);
      expect(f.pokemon!.transition).toBeUndefined();
      step(held(true));
      expect(f.pokemon!.transition?.to).toBe(to);
      expect(f.state).toBe("taunt");
      run(pokemonSwapCommit, held(true));
      expect(f.pokemon!.active).toBe(to);
      run(pokemonSwapTicks - pokemonSwapCommit, held(true));
      expect(f.pokemon!.transition).toBeUndefined();
      expect(f.state).toBe("idle");
      expect([f.health, f.meter]).toEqual([487, 61]);
      expect(f.pokemon!.cooldown).toBe(pokemonSwapCooldown - pokemonSwapTicks);
      run(80, held(true));
      expect(f.pokemon!.active).toBe(to);
      expect(f.pokemon!.transition).toBeUndefined();
      expect(f.hurtbox().h).toBeCloseTo(pokemonForms[to].height);
    },
  );
  it.each(pokemonIds)(
    "has no heavy normal or special for %s, including crouch/air",
    (id) => {
      for (const stance of ["stand", "crouch", "air"]) {
        const { f, step } = arena(id);
        if (stance === "air") {
          f.y = FLOOR - 95;
          f.vy = -1;
          f.setState("air");
        }
        step({ ...tap(), down: stance === "crouch" });
        expect(f.state).not.toBe("attack");
        expect(f.moveId).toBe("");
        expect(f.attack(stance + "_heavy")).toBe(false);
        expect(f.buffer.actions.some((a) => a.button === "heavy")).toBe(false);
      }
      expect(
        Object.keys(pokemonForms[id].moves).filter((k) => k.endsWith("_heavy")),
      ).toEqual([]);
      expect(
        Object.values(pokemonTechniques).filter((t) => t.form === id),
      ).toHaveLength(6);
    },
  );
  it.each(pokemonIds)("keeps all six J/K normals for %s", (id) => {
    for (const stance of ["stand", "crouch", "air"])
      for (const button of ["light", "medium"] as const) {
        const { f, step } = arena(id);
        if (stance === "air") {
          f.y = FLOOR - 95;
          f.vy = -1;
          f.setState("air");
        }
        step({ ...neutral(), down: stance === "crouch", pressed: [button] });
        expect(f.moveId).toBe(stance + "_" + button);
      }
  });
  it("never lets switch inputs become a strong motion special or queued attack", () => {
    const { f, step, run, hold } = arena();
    f.meter = 100;
    step({ ...neutral(), down: true });
    step({ ...held(true, ["heavy"]), direction: 1 });
    step(held(false));
    expect(f.moveId).toBe("");
    f.setState("idle");
    f.pokemon!.selected = "gengar";
    hold();
    run(8, {
      ...held(true, ["light", "medium", "throw", "ultimate"]),
      direction: 1,
      down: true,
    });
    expect(f.moveId).toBe("");
    run(pokemonSwapTicks, held(true));
    run(10);
    expect(f.moveId).toBe("");
  });
  it("T remains encouragement and never browses or starts a switch", () => {
    const { f, step, run } = arena();
    step({ ...neutral(), pressed: ["taunt"] });
    expect(f.state).toBe("taunt");
    expect(f.pokemon).toMatchObject({
      active: "pikachu",
      selected: "pikachu",
      holdTicks: 0,
    });
    run(60);
    expect(f.state).toBe("idle");
  });
  it("cancels an incomplete gesture on absent input and requires a new edge", () => {
    const { f, step, run } = arena();
    step(held(true, ["heavy"]));
    run(5, held(true));
    step();
    expect(f.pokemon).toMatchObject({ held: false, holdTicks: 0 });
    run(25, held(true));
    step(held(false));
    expect(f.pokemon!.selected).toBe("pikachu");
    expect(f.pokemon!.transition).toBeUndefined();
  });
  it("does not switch the active selection again or bypass cooldown", () => {
    const { f, step, run, hold } = arena();
    hold();
    run(40, held(true));
    step(held(false));
    expect(f.pokemon!.cooldown).toBe(0);
    expect(f.pokemon!.serial).toBe(0);
    step(tap());
    hold();
    run(pokemonSwapTicks, held(true));
    step(held(false));
    step(tap());
    hold();
    expect(f.pokemon!.active).toBe("charizard");
    expect(f.pokemon!.transition).toBeUndefined();
    expect(f.pokemon!.denied).toBeGreaterThan(0);
  });
  it.each([
    "hitstun",
    "blockstun",
    "grabbed",
    "grabbing",
    "getup",
    "cinematic",
    "ko",
  ] as State[])("blocks gestures during %s", (state) => {
    const { f, hold } = arena();
    f.pokemon!.selected = "snorlax";
    f.setState(state);
    f.stun = 100;
    if (state === "ko") f.health = 0;
    hold();
    expect(f.pokemon!.transition).toBeUndefined();
    expect(f.pokemon!.active).toBe("pikachu");
  });
  it("interrupts the vulnerable switch without leaving taunt or capture locked", () => {
    const { f, run, hold } = arena();
    f.pokemon!.selected = "snorlax";
    hold();
    expect(f.pokemon!.transition).toBeDefined();
    f.setState("hitstun");
    f.stun = 12;
    run(90);
    expect(f.pokemon!.active).toBe("pikachu");
    expect(f.pokemon!.transition).toBeUndefined();
    expect(f.state).toBe("idle");
  });
  it("rejects an occupied larger body and clamps a valid corner switch", () => {
    const blocked = arena();
    blocked.b.x = blocked.f.x + 53;
    blocked.f.pokemon!.selected = "snorlax";
    blocked.hold();
    expect(blocked.f.pokemon!.transition).toBeUndefined();
    expect(blocked.f.pokemon!.denied).toBeGreaterThan(0);
    const corner = arena();
    corner.f.x = 40;
    corner.f.pokemon!.selected = "snorlax";
    corner.hold();
    corner.run(pokemonSwapTicks);
    expect(corner.f.pokemon!.active).toBe("snorlax");
    expect(corner.f.pushbox().x).toBeGreaterThanOrEqual(8);
  });
  it.each([0, 7, 15, 20, 29, 46, 75])(
    "restores the exact team and held gesture at frame %i",
    (age) => {
      const a = arena();
      a.f.pokemon!.selected = "snorlax";
      for (let t = 0; t < age; t++)
        a.step(held(true, t === 0 ? ["heavy"] : []));
      const b = restore(snapshot(a.m));
      expect(hashState(snapshot(b))).toBe(hashState(snapshot(a.m)));
      for (let t = 0; t < 110; t++) {
        const input = held(t < 65);
        a.m.step([input, neutral()]);
        b.step([input, neutral()]);
        expect(hashState(snapshot(b))).toBe(hashState(snapshot(a.m)));
      }
    },
  );
  it("has deterministic seeded starters covering all six, without changing the other fighter", () => {
    expect(
      new Set(Array.from({ length: 120 }, (_, seed) => pokemonStarter(seed)))
        .size,
    ).toBe(6);
    const a = new Match(pokemon, { seed: 100 }, pokemon),
      b = new Match(pokemon, { seed: 100 }, pokemon);
    expect(a.fighters.map((f) => f.pokemon!.active)).toEqual(
      b.fighters.map((f) => f.pokemon!.active),
    );
    expect(validInput(held(true, ["heavy"]))).toBe(true);
    expect(
      validInput({ ...held(true), omnitrix: { held: true, active: "gengar" } }),
    ).toBe(false);
  });
  it("preserves Ben transformations and strong attacks of unrelated characters", () => {
    const m = new Match(
      characters.ben,
      { training: true, arenaId: "budokai" },
      characters.samurai,
    );
    m.phase = "fight";
    for (let i = 0; i < omnitrixHoldTicks + omnitrixSwapTicks; i++)
      m.step([held(true, i === 0 ? ["heavy"] : []), neutral()]);
    expect(m.fighters[0].omnitrix!.active).toBe("xlr8");
    expect(m.fighters[0].pokemon).toBeUndefined();
    m.step([neutral(), { ...neutral(), pressed: ["heavy"] }]);
    expect(m.fighters[1].moveId).toBe("stand_heavy");
  });
  it("documents L as swap, T as encouragement, and keeps the unfinished sprite roster out of normal play", () => {
    expect(controlsContent(defaultBindings, "pokemon")).toContain(
      "L</kbd> Trocar Pokémon",
    );
    expect(controlsContent(defaultBindings, "pokemon")).toContain(
      "T</kbd> Incentivar",
    );
    expect(movesContent("pokemon", defaultBindings)).toContain(
      "L para destacar",
    );
    expect(completeRoster.some((f) => String(f.id) === "pokemon")).toBe(false);
    expect(arcadeRoute("yuta", () => 0.41)).not.toContain("pokemon");
  });
});

describe("real keyboard/gamepad adapter feeding the Pokémon switch simulation", () => {
  afterEach(() => vi.unstubAllGlobals());
  function harness() {
    const win = new EventTarget();
    vi.stubGlobal("window", win);
    vi.stubGlobal("HTMLElement", class {});
    const pad = {
      connected: true,
      mapping: "standard",
      index: 0,
      id: "Xbox",
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    vi.stubGlobal("navigator", {
      getGamepads: () => (pad.connected ? [pad] : []),
    });
    const keys = new KeyboardInput({ omnitrix: () => true, gamepad: true });
    keys.sample();
    const game = arena();
    const key = (type: string, code: string, repeat = false) => {
      const e = new Event(type, { cancelable: true });
      Object.assign(e, { code, repeat });
      win.dispatchEvent(e);
    };
    const sample = () => {
      const input = keys.sample();
      game.step(input);
      return input;
    };
    return { win, pad, keys, key, sample, ...game };
  }
  it("ignores OS repeats, preserves J/K and T, and cancels a hold on blur", () => {
    const h = harness();
    h.key("keydown", "KeyL");
    h.sample();
    for (let i = 0; i < 5; i++) {
      h.key("keydown", "KeyL", true);
      h.sample();
    }
    h.key("keyup", "KeyL");
    h.sample();
    expect(h.f.pokemon!.selected).toBe("charizard");
    h.key("keydown", "KeyL");
    h.sample();
    h.win.dispatchEvent(new Event("blur"));
    h.sample();
    h.key("keyup", "KeyL");
    h.sample();
    expect(h.f.pokemon!.transition).toBeUndefined();
    expect(h.f.pokemon!.selected).toBe("charizard");
    h.key("keydown", "KeyJ");
    expect(h.sample().pressed).toContain("light");
    h.key("keyup", "KeyJ");
    h.key("keydown", "KeyK");
    expect(h.sample().pressed).toContain("medium");
    h.key("keyup", "KeyK");
    h.key("keydown", "KeyT");
    expect(h.sample().pressed).toContain("taunt");
  });
  it("uses Y for taps and holds, cancels on controller loss, and coexists with keyboard movement", () => {
    const h = harness();
    h.pad.buttons[3].pressed = true;
    h.sample();
    h.pad.buttons[3].pressed = false;
    h.sample();
    expect(h.f.pokemon!.selected).toBe("charizard");
    h.pad.buttons[3].pressed = true;
    h.sample();
    h.pad.connected = false;
    h.sample();
    expect(h.f.pokemon!.held).toBe(false);
    h.pad.connected = true;
    h.pad.buttons[3].pressed = false;
    h.sample();
    h.pad.buttons[3].pressed = true;
    h.key("keydown", "KeyA");
    for (let i = 0; i < pokemonHoldTicks + pokemonSwapTicks; i++) h.sample();
    h.key("keyup", "KeyA");
    expect(h.f.pokemon!.active).toBe("charizard");
    expect(h.f.moveId).toBe("");
  });
});
