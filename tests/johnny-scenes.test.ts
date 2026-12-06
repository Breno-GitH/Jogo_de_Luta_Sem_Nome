import type { ArenaId } from "../src/engine/arenas";
import { GamepadInput } from "../src/engine/gamepad";
import { describe, it, expect, vi } from "vitest";
import { Match } from "../src/engine/combat";
import { johnny } from "../src/engine/johnny";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame, type Move } from "../src/engine/types";
import {
  johnnyRoutes,
  johnnySuperId,
  spinActions,
  type JohnnyRoute,
} from "../src/engine/johnny-scene-data";
import {
  johnnyScene,
  johnnyExpected,
  beginJohnnyScene,
  cleanupJohnnyScene,
} from "../src/engine/johnny-scenes";
import { snapshot, restore, hashState } from "../src/engine/state";
import { Bot } from "../src/engine/bot";
import { FighterPresentation } from "../src/render/presentation";
import { johnnyAnimations } from "../src/render/johnny-animations";
const strike: Move = {
  startup: 0,
  active: 1,
  recovery: 0,
  damage: 30,
  stun: 30,
  blockstun: 12,
  push: 2,
  launch: 0,
  rank: 2,
  level: "mid",
  box: { x: 0, y: 0, w: 40, h: 80 },
  cancels: [],
  hitstop: 3,
};
function setup(
  side = 1,
  arena: ArenaId = "dojo",
  opponent = characters.samurai,
) {
  const m = new Match(
    johnny,
    { training: true, arenaId: arena, arenaMode: "classico" },
    opponent,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 400 : 880;
  b.x = a.x + 110 * side;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const step = (i: Partial<InputFrame> = {}, other: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...other },
    ]);
  return { m, a, b, step };
}
function confirmed(s: ReturnType<typeof setup>, route: JohnnyRoute) {
  const { m, a, b } = s;
  if (route === "horseback") {
    a.johnny!.horse.phase = "mounted";
    a.johnny!.horse.remaining = 230;
  }
  a.input = {
    ...neutral(),
    up: route === "launcher",
    down: route === "predator",
    direction: route === "spiral" ? (-a.facing as 1 | -1) : 0,
  };
  m.applyCompanionContact(
    a,
    strike,
    route === "ambush" ? "johnnyCrossfire" : "stand_medium",
    { x: b.x - 20, y: b.y - 100, w: 40, h: 90 },
    a.facing,
  );
  expect(a.johnny!.relay.offer?.route).toBe(route);
  return s;
}
function answer(m: Match, good = false): InputFrame {
  const s = johnnyScene(m);
  if (!s || s.phase !== "prompt" || s.age < (good ? 5 : 17)) return neutral();
  const q = johnnyExpected(s)!,
    i: InputFrame = { ...neutral(), pressed: [q.button] };
  if (q.direction === "up") i.up = true;
  if (q.direction === "down") i.down = true;
  if (q.direction === "forward") i.direction = s.facing as 1 | -1;
  if (q.direction === "back") i.direction = -s.facing as 1 | -1;
  return i;
}
describe("Johnny cooperative choreography and ACT4", () => {
  it.each([
    "samurai",
    "goku",
    "dio",
    "yuta",
    "kaneki",
    "asta",
    "xebec",
    "ben",
  ] as const)(
    "releases %s in Classic and Chaotic without disturbing their own fighter state",
    (id) => {
      for (const arenaMode of ["classico", "interativo"] as const) {
        const s = setup(1, "dojo", characters[id]);
        s.m.rules.arenaMode = arenaMode;
        s.m.arena.mode = arenaMode;
        confirmed(s, "ricochet");
        s.step({ pressed: ["light", "medium"] });
        for (let t = 0; t < 650 && johnnyScene(s.m); t++) s.step(answer(s.m));
        expect(s.a.johnny!.relay.last?.reason).toBe("finished");
        expect(s.b.state).not.toBe("grabbed");
        for (let t = 0; t < 80; t++) s.step();
        expect(s.b.state).toBe("idle");
      }
    },
  );
  it("accepts J then K within six ticks without needing both keyboard edges in one frame", () => {
    const s = confirmed(setup(), "ricochet");
    s.step({ pressed: ["light"] });
    s.step();
    s.step({ pressed: ["medium"] });
    expect(johnnyScene(s.m)?.route).toBe("ricochet");
  });
  it("cannot activate ACT4 by calling a relay without a confirmed Super contact", () => {
    const s = setup();
    expect(beginJohnnyScene(s.m, s.a, "super")).toBe(false);
  });
  it("cannot escape damage recovery by accepting a stale offer or an interrupted Super projectile", () => {
    const s = confirmed(setup(), "ricochet");
    s.a.setState("hitstun");
    s.a.stun = 30;
    s.step({ pressed: ["light", "medium"] });
    expect(johnnyScene(s.m)).toBeFalsy();
    const c = setup();
    c.b.x = 650;
    c.a.attack(johnnySuperId);
    for (let t = 0; t < 31; t++) c.step();
    expect(c.a.johnny!.shots.length).toBeGreaterThan(0);
    c.a.setState("hitstun");
    c.a.stun = 30;
    for (let t = 0; t < 30; t++) c.step();
    expect(johnnyScene(c.m)).toBeFalsy();
    expect(c.b.health).toBe(c.b.data.health);
  });
  it("executes the mirrored ACT4 Super with identical damage and safe release", () => {
    const s = setup(-1);
    s.step({ pressed: ["ultimate"] });
    let began = false;
    for (let t = 0; t < 650; t++) {
      s.step();
      if (johnnyScene(s.m)) began = true;
      if (began && !johnnyScene(s.m)) break;
    }
    expect(began).toBe(true);
    expect(s.a.johnny!.relay.last?.damage).toBe(335);
    expect(s.b.state).not.toBe("grabbed");
  });
  it("USB controller semantic inputs resolve directional prompts without keyboard-only keys", () => {
    const s = confirmed(setup(), "launcher"),
      buttons = Array.from({ length: 16 }, () => ({
        pressed: false,
        value: 0,
        touched: false,
      })),
      pad = {
        index: 0,
        id: "Standard USB Controller",
        mapping: "standard",
        connected: true,
        axes: [0, 0],
        buttons,
      },
      controller = new GamepadInput();
    vi.stubGlobal("navigator", { getGamepads: () => [pad] });
    try {
      controller.sample();
      s.step({ pressed: ["light", "medium"] });
      for (let t = 0; t < 650 && johnnyScene(s.m); t++) {
        const scene = johnnyScene(s.m)!;
        buttons.forEach((x) => {
          x.pressed = false;
        });
        pad.axes = [0, 0];
        if (scene.phase === "prompt" && scene.age === 17) {
          const q = johnnyExpected(scene)!;
          buttons[{ light: 0, medium: 2, heavy: 3 }[q.button]].pressed = true;
          if (q.direction === "up") pad.axes[1] = -1;
          if (q.direction === "down") pad.axes[1] = 1;
        }
        s.step(controller.sample());
      }
      expect(s.a.johnny!.relay.last?.results).toEqual([
        "PERFECT",
        "PERFECT",
        "PERFECT",
      ]);
      expect(controller.keys).toEqual(["A", "X", "Y"]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("requires a confirmed starter, resources and free combo budget", () => {
    const s = setup();
    expect(beginJohnnyScene(s.m, s.a, "ricochet")).toBe(false);
    confirmed(s, "ricochet");
    s.a.meter = 0;
    expect(beginJohnnyScene(s.m, s.a, "ricochet")).toBe(false);
    s.a.meter = 100;
    s.b.combo = 10;
    expect(beginJohnnyScene(s.m, s.a, "ricochet")).toBe(false);
  });
  it.each(Object.keys(johnnyRoutes) as JohnnyRoute[])(
    "%s: only successful manual QTEs authorize the distinct impacts",
    (route) => {
      const s = confirmed(setup(), route),
        { m, a, b, step } = s,
        initial = b.health;
      a.johnny!.gyro.x = 20;
      step({ pressed: ["light", "medium"] });
      expect(johnnyScene(m)?.route).toBe(route);
      const hits: typeof m.hits = [],
        clips = new Set<string>();
      const view = new FighterPresentation(johnnyAnimations);
      for (let t = 0; t < 700 && johnnyScene(m); t++) {
        step(answer(m));
        hits.push(...m.hits);
        view.tick(a);
        clips.add(view.animator.clipName);
      }
      expect(johnnyScene(m)).toBeFalsy();
      expect(a.johnny!.relay.last?.reason).toBe("finished");
      expect(a.johnny!.relay.last?.results.every((x) => x === "PERFECT")).toBe(
        true,
      );
      const expected = johnnyRoutes[route].steps.flatMap(
        (x) => spinActions[x.action].beats,
      ).length;
      expect(hits).toHaveLength(expected);
      expect(new Set(hits.map((x) => x.move)).size).toBe(expected);
      expect(initial - b.health).toBe(a.johnny!.relay.last!.damage);
      expect(clips.size).toBeGreaterThanOrEqual(3);
      expect(b.state).not.toBe("grabbed");
      expect(a.state).not.toBe("cinematic");
      expect(b.combo).toBeLessThanOrEqual(11);
      expect(b.comboAirHits).toBeLessThanOrEqual(6);
      expect(a.johnny!.powers.balls).toHaveLength(2);
      if (route === "horseback") expect(a.johnny!.horse.remaining).toBe(230);
    },
  );
  it.each([1, -1])(
    "GOOD cannot become MISS with a distant Gyro, airborne victim and reversed side %s",
    (side) => {
      const s = confirmed(setup(side), "launcher");
      s.a.johnny!.gyro.x = side === 1 ? 20 : 1260;
      s.b.y -= 90;
      s.b.vy = 12;
      s.step({ pressed: ["light", "medium"] });
      for (let t = 0; t < 650 && johnnyScene(s.m); t++)
        s.step(answer(s.m, true));
      expect(s.a.johnny!.relay.last?.results).toEqual(["GOOD", "GOOD", "GOOD"]);
      expect(s.a.johnny!.relay.last?.damage).toBeGreaterThan(0);
    },
  );
  it.each(["dojo", "cairo", "budokai"])(
    "%s: a corner starter stages within the arena and releases after an input timeout",
    (arena) => {
      const s = setup(1, arena as ArenaId);
      s.a.x = 1080;
      s.b.x = 1220;
      confirmed(s, "predator");
      s.step({ pressed: ["light", "medium"] });
      const hp = s.b.health;
      for (let t = 0; t < 200 && johnnyScene(s.m); t++) {
        s.step();
        expect(s.a.x).toBeGreaterThan(0);
        expect(s.b.x).toBeLessThan(1280);
      }
      expect(s.b.health).toBe(hp);
      expect(s.a.johnny!.relay.last?.reason).toBe("miss");
      expect(s.b.state).not.toBe("grabbed");
    },
  );
  it("wrong buttons do no damage; previous approved damage remains after a later MISS", () => {
    const s = confirmed(setup(), "ricochet");
    s.step({ pressed: ["light", "medium"] });
    for (let t = 0; t < 250; t++) {
      const q = johnnyScene(s.m);
      if (!q) break;
      if (q.step === 1 && q.phase === "prompt") {
        s.step({ pressed: ["light"] });
        break;
      }
      s.step(answer(s.m));
    }
    const damage = s.a.johnny!.relay.scene!.damage;
    expect(damage).toBeGreaterThan(0);
    const hp = s.b.health;
    for (let t = 0; t < 60; t++) s.step();
    expect(s.b.health).toBe(hp);
    expect(s.a.johnny!.relay.last?.results).toEqual(["PERFECT", "MISS"]);
  });
  it("forbids a second continuation in the same combo and cleans captures idempotently", () => {
    const s = confirmed(setup(), "ricochet");
    s.step({ pressed: ["light", "medium"] });
    const scene = johnnyScene(s.m)!;
    cleanupJohnnyScene(s.m, scene, "test");
    cleanupJohnnyScene(s.m, scene, "test");
    expect(s.b.state).not.toBe("grabbed");
    expect(s.a.state).not.toBe("cinematic");
    expect(s.a.johnny!.relay.used).toBe(true);
    expect(beginJohnnyScene(s.m, s.a, "ricochet")).toBe(false);
  });
  it.each(["ko", "round", "arena", "timeout"])(
    "%s interruption restores states without repeating damage",
    (reason) => {
      const s = confirmed(setup(), "ricochet");
      s.step({ pressed: ["light", "medium"] });
      if (reason === "ko") s.a.health = 0;
      if (reason === "round") s.m.phase = "roundEnd";
      if (reason === "arena") s.m.arena.id = "cairo";
      if (reason === "timeout") johnnyScene(s.m)!.clock = 900;
      const hp = s.b.health;
      s.step();
      expect(johnnyScene(s.m)).toBeFalsy();
      expect(s.b.health).toBe(hp);
      expect(s.b.state).not.toBe("grabbed");
    },
  );
  it.each([true, false])(
    "Super opener is physical: blocked=%s, no unavoidable cinematic",
    (blocked) => {
      const { m, a, b, step } = setup();
      a.attack(johnnySuperId);
      const hp = b.health;
      if (!blocked) b.x = 1000;
      for (let t = 0; t < 100; t++) step({}, blocked ? { direction: 1 } : {});
      expect(johnnyScene(m)).toBeFalsy();
      expect(b.health).toBe(hp);
      expect(a.meter).toBe(0);
      expect(a.johnny!.nails).toBe(9);
    },
  );
  it.each([false, true])(
    "valid Super runs all six phases and releases mounted=%s",
    (mounted) => {
      const { m, a, b, step } = setup();
      if (mounted) {
        a.johnny!.horse.phase = "mounted";
        a.johnny!.horse.remaining = 200;
      }
      step({ pressed: ["ultimate"] });
      let began = false;
      const hits: typeof m.hits = [];
      const view = new FighterPresentation(johnnyAnimations),
        clips = new Set<string>();
      for (let t = 0; t < 650; t++) {
        step();
        if (johnnyScene(m)) began = true;
        hits.push(...m.hits);
        view.tick(a);
        clips.add(view.animator.clipName);
        if (began && !johnnyScene(m)) break;
      }
      expect(began).toBe(true);
      expect(a.johnny!.relay.last?.route).toBe("super");
      expect(hits).toHaveLength(10);
      expect(b.data.health - b.health).toBe(335);
      expect(clips.has("horseDash")).toBe(true);
      expect(b.state).not.toBe("grabbed");
      expect(a.johnny!.horse.phase).toBe(mounted ? "mounted" : "absent");
    },
  );
  it("snapshot restore retains input grade, unique impacts, two balls, positions and camera phase", () => {
    const { m, step } = confirmed(setup(), "spiral");
    step({ pressed: ["light", "medium"] });
    let copy: Match | undefined;
    for (let t = 0; t < 650 && johnnyScene(m); t++) {
      const i = answer(m);
      m.step([i, neutral()]);
      if (copy) {
        copy.step([i, neutral()]);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
      }
      if (t === 65) copy = restore(snapshot(m));
    }
    expect(copy).toBeTruthy();
    expect(johnnyScene(copy!)).toBeFalsy();
  });
  it("BOT uses the same semantic J/K/L and directional QTE inputs", () => {
    const { m, a, step } = confirmed(setup(), "launcher");
    const bot = new Bot("hard", 22, 0);
    step({ pressed: ["light", "medium"] });
    for (let t = 0; t < 650 && johnnyScene(m); t++) step(bot.sample(m));
    expect(a.johnny!.relay.last?.reason).toBe("finished");
  });
});
