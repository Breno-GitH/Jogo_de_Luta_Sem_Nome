import { describe, it, expect } from "vitest";
import { Match, Fighter } from "../src/engine/combat";
import { johnny } from "../src/engine/johnny";
import { characters } from "../src/engine/characters";
import { neutral, type Move, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  canJohnnyMount,
  cleanupJohnnyHorse,
  johnnyMounted,
} from "../src/engine/johnny-horse";
import { beginDojoTravel } from "../src/engine/arena-rooms";
import { FighterPresentation } from "../src/render/presentation";
import { johnnyAnimations } from "../src/render/johnny-animations";
function setup(side = 1, opponent = characters.samurai) {
  const m = new Match(
    johnny,
    { training: true, arenaId: "dojo", arenaMode: "classico" },
    opponent,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 400 : 880;
  b.x = a.x + 380 * side;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const step = (
    input: Partial<InputFrame> = {},
    other: Partial<InputFrame> = {},
  ) =>
    m.step([
      { ...neutral(), ...input },
      { ...neutral(), ...other },
    ]);
  const mount = () => {
    expect(a.attack("johnnySlowDancer")).toBe(true);
    for (let t = 0; t < 125 && !johnnyMounted(a); t++) step();
    expect(johnnyMounted(a)).toBe(true);
  };
  return { m, a, b, h: a.johnny!.horse, step, mount };
}
const strike: Move = {
  startup: 0,
  active: 1,
  recovery: 0,
  damage: 35,
  stun: 32,
  blockstun: 12,
  push: 3,
  launch: 0,
  rank: 2,
  level: "mid",
  box: { x: 0, y: 0, w: 80, h: 90 },
  cancels: [],
  hitstop: 3,
};
function hit(s: ReturnType<typeof setup>, n = 0) {
  const { m, a, b } = s;
  b.x = a.x + 100 * a.facing;
  b.facing = -a.facing;
  const volume = { x: a.x - 20, y: a.y - 110, w: 60, h: 75 };
  return m.applyCompanionContact(
    b,
    strike,
    `horse-test:${n}`,
    volume,
    b.facing,
  );
}
describe("Slow Dancer: a temporary mounted combat form", () => {
  it("rejects a mount outside a match, including noninteractive character previews", () => {
    const f = new Fighter(johnny, 0, 400);
    f.meter = 100;
    expect(f.canStartSpecial("johnnySlowDancer")).toBe(false);
  });
  it("releases a mounted owner through a real throw without panic or a capture softlock", () => {
    const s = setup();
    s.mount();
    s.b.x = s.a.x + 100;
    s.b.facing = -1;
    expect(s.b.attack("throw")).toBe(true);
    let captured = false,
      panic = false;
    for (let i = 0; i < 180; i++) {
      s.step();
      captured ||= !!s.m.capture;
      panic ||= s.h.phase === "panic";
    }
    expect(captured).toBe(true);
    expect(panic).toBe(false);
    expect(s.h.phase).toBe("absent");
    expect(["grabbed", "grabbing"]).not.toContain(s.a.state);
    expect(s.m.capture).toBeUndefined();
  });
  it("does not break a confirmed Yuta domain when Johnny was mounted", () => {
    const s = setup(1, characters.yuta);
    s.mount();
    s.b.x = s.a.x + 170;
    s.b.facing = -1;
    s.b.meter = 100;
    expect(s.b.attack("yutaDomain")).toBe(true);
    let cinematic = false,
      panic = false;
    const presentation = new FighterPresentation(johnnyAnimations);
    for (let i = 0; i < 1200; i++) {
      s.step();
      cinematic ||= s.m.cinematicActive;
      panic ||= s.h.phase === "panic";
      if (s.m.yutaScene) {
        presentation.tick(s.a);
        expect(["hitAir", "hitHeavy", "grabbed"]).toContain(
          presentation.animator.clipName,
        );
      }
      if (cinematic && !s.m.cinematicActive) break;
    }
    expect(cinematic).toBe(true);
    expect(panic).toBe(false);
    expect(s.h.phase).toBe("absent");
    expect(s.m.cinematicActive).toBe(false);
    expect(["grabbed", "grabbing"]).not.toContain(s.a.state);
  });
  it.each([1, -1])(
    "enters from a real edge, mounts once and spends its cost, facing %s",
    (side) => {
      const s = setup(side),
        { a, h, step } = s;
      expect(a.attack("johnnySlowDancer")).toBe(true);
      expect(a.meter).toBe(80);
      const edge = h.x;
      for (let n = 0; n < 8; n++) step();
      expect(h.phase).toBe("approach");
      expect(Math.abs(h.x - edge)).toBeGreaterThan(100);
      expect(johnnyMounted(a)).toBe(false);
      for (let n = 0; n < 110 && !johnnyMounted(a); n++) step();
      expect(h.phase).toBe("mounted");
      expect(h.remaining).toBe(300);
      expect(h.x).toBeCloseTo(a.x);
      expect(a.state).toBe("idle");
    },
  );
  it("rejects unsafe cramped entries, missing floor, insufficient meter and obstacles", () => {
    for (const kind of ["edge", "opponent", "obstacle", "meter", "floor"]) {
      const { a, b, m } = setup();
      if (kind === "edge") a.x = 50;
      if (kind === "opponent") b.x = a.x + 90;
      if (kind === "obstacle")
        m.arena.terrain.push({
          kind: "lamp",
          x: 220,
          y: 580,
          w: 40,
          h: 170,
        } as never);
      if (kind === "meter") a.meter = 19;
      if (kind === "floor") m.arena.id = "clover";
      expect(a.attack("johnnySlowDancer")).toBe(false);
      expect(a.johnny!.horse.phase).toBe("absent");
    }
  });
  it("makes movement and hurtboxes match the larger physical mounted body", () => {
    const s = setup(),
      { a, step, b } = s;
    const base = a.hurtbox().h;
    s.mount();
    expect(a.hurtbox().h).toBeGreaterThan(base * 2);
    expect(a.pushbox().w).toBe(138);
    b.x = 1200;
    const x = a.x;
    for (let i = 0; i < 20; i++) step({ direction: 1 });
    expect(a.x - x).toBeGreaterThan(90);
  });
  it("keeps the voluntary hop short on horseback too", () => {
    const s = setup();
    s.mount();
    s.step({ pressed: ["jump"], up: true });
    let y = 580;
    for (let t = 0; t < 60; t++) {
      s.step();
      y = Math.min(y, s.a.y);
    }
    expect(580 - y).toBeLessThan(55);
    expect(s.h.phase).toBe("mounted");
  });
  it.each([
    "stand_light",
    "crouch_light",
    "air_light",
    "stand_medium",
    "crouch_medium",
    "air_medium",
    "stand_heavy",
    "crouch_heavy",
    "air_heavy",
  ])(
    "has a physical mounted variant for %s with the correct nail cost",
    (id) => {
      const s = setup(),
        { a, h, step } = s;
      s.mount();
      const before = a.johnny!.nails;
      expect(a.attack(id)).toBe(true);
      expect(a.johnny!.nails).toBe(
        before - (id.endsWith("light") ? 1 : id.endsWith("medium") ? 2 : 0),
      );
      const ids = new Set<number>();
      for (let n = 0; n < 60; n++) {
        step();
        for (const p of a.johnny!.shots) {
          ids.add(p.id);
          expect(p.variant).toBe("mounted");
          expect(p.vy).toBeGreaterThan(0);
        }
      }
      expect(ids.size).toBe(
        id.endsWith("light") ? 1 : id.endsWith("medium") ? 2 : 0,
      );
      expect(h.phase).toBe("mounted");
    },
  );
  it("aims from the raised fingertip and can physically hit a standing target", () => {
    const s = setup(),
      { a, b, m, step } = s;
    s.mount();
    b.x = a.x + 250;
    const hp = b.health;
    a.attack("stand_medium");
    const contacts: typeof m.hits = [];
    for (let t = 0; t < 90; t++) {
      step();
      contacts.push(...m.hits);
    }
    expect(b.health).toBeLessThan(hp);
    expect(
      contacts.filter((h) => !h.blocked && h.attacker === 0).length,
    ).toBeGreaterThan(0);
    expect(
      contacts.filter((h) => !h.blocked && h.attacker === 0).length,
    ).toBeLessThanOrEqual(2);
  });
  it("requires a second confirmed hit in the same combo before panic", () => {
    const s = setup();
    s.mount();
    expect(hit(s, 0)).toBeTruthy();
    expect(s.h.comboHits).toBe(1);
    expect(s.h.phase).toBe("mounted");
    for (let i = 0; i < 8; i++) s.step();
    expect(hit(s, 1)).toBeTruthy();
    expect(s.h.phase).toBe("panic");
    expect(s.h.comboHits).toBe(2);
  });
  it("preserves received health, combo, hitstun and velocity when the second hit dismounts", () => {
    const s = setup();
    s.mount();
    hit(s, 0);
    for (let i = 0; i < 8; i++) s.step();
    hit(s, 1);
    expect(s.h.phase).toBe("panic");
    expect(s.a.state).toBe("hitstun");
    expect(s.a.stun).toBe(32);
    expect(s.a.combo).toBe(2);
    expect(s.a.health).toBeLessThan(980);
    const before = {
      health: s.a.health,
      combo: s.a.combo,
      stun: s.a.stun,
      vx: s.a.vx,
      vy: s.a.vy,
    };
    cleanupJohnnyHorse(s.a);
    cleanupJohnnyHorse(s.a);
    expect({
      health: s.a.health,
      combo: s.a.combo,
      stun: s.a.stun,
      vx: s.a.vx,
      vy: s.a.vy,
    }).toEqual(before);
  });
  it("does not count a blocked hit toward panic", () => {
    const s = setup();
    s.mount();
    s.a.input = { ...neutral(), direction: -s.a.facing as 1 | -1 };
    expect(hit(s, 0)?.blocked).toBe(true);
    expect(s.h.comboHits).toBe(0);
    expect(s.h.phase).toBe("mounted");
  });
  it("resets the panic counter after real recovery instead of summing separate combos", () => {
    const s = setup();
    s.mount();
    hit(s, 0);
    for (let t = 0; t < 80; t++) s.step();
    expect(s.h.comboHits).toBe(0);
    expect(hit(s, 1)).toBeTruthy();
    expect(s.h.phase).toBe("mounted");
    expect(s.h.comboHits).toBe(1);
  });
  it("warns before a fleeing horse can hit, can be avoided and disappears at the edge", () => {
    const s = setup();
    s.mount();
    hit(s, 0);
    for (let i = 0; i < 8; i++) s.step();
    hit(s, 1);
    s.b.x = 1100;
    const hp = s.b.health;
    for (let i = 0; i < 10; i++) s.step();
    expect(s.b.health).toBe(hp);
    for (let t = 0; t < 180; t++) s.step();
    expect(s.h.phase).toBe("absent");
    expect(s.h.cooldown).toBeGreaterThan(0);
    expect(s.a.canStartSpecial("johnnySlowDancer")).toBe(false);
  });
  it("allows one real fleeing contact, with ordinary guard and no duplicate damage", () => {
    const s = setup();
    s.mount();
    hit(s, 0);
    for (let i = 0; i < 8; i++) s.step();
    hit(s, 1);
    const contacts: typeof s.m.hits = [];
    s.b.x = s.a.x + 240;
    s.b.setState("idle");
    const hp = s.b.health;
    for (let n = 0; n < 140; n++) {
      s.step({}, { direction: s.h.facing as 1 | -1 });
      contacts.push(
        ...s.m.hits.filter((h) => h.move.startsWith("johnnyHorse:")),
      );
    }
    expect(contacts.length).toBe(1);
    expect(s.b.health).toBe(hp);
  });
  it("ends at five active seconds and cannot refresh the timer", () => {
    const s = setup();
    s.mount();
    expect(s.h.remaining).toBe(300);
    for (let i = 0; i < 299; i++) s.step();
    expect(s.h.remaining).toBe(1);
    s.step();
    expect(s.h.phase).toBe("leaving");
    expect(s.h.remaining).toBe(0);
    expect(s.h.fall).toBe(24);
    expect(s.a.canStartSpecial("johnnySlowDancer")).toBe(false);
  });
  it("can dismount voluntarily with the same command without paying a second mount cost", () => {
    const s = setup();
    s.mount();
    s.a.meter = 0;
    expect(s.a.attack("johnnySlowDancer")).toBe(true);
    expect(s.h.phase).toBe("leaving");
    expect(s.a.meter).toBe(0);
    for (let t = 0; t < 30; t++) s.step();
    expect(s.a.state).toBe("idle");
    expect(s.h.fall).toBe(0);
  });
  it("pauses duration during hitstop, and cancels safely on KO/round end/arena travel", () => {
    const s = setup();
    s.mount();
    s.m.hitstop = 8;
    const time = s.h.remaining;
    for (let i = 0; i < 8; i++) s.step();
    expect(s.h.remaining).toBe(time);
    s.a.health = 0;
    s.step();
    expect(s.h.phase).toBe("absent");
    const next = setup();
    next.mount();
    next.m.phase = "roundEnd";
    next.step();
    expect(next.h.phase).toBe("absent");
    const travel = setup();
    travel.mount();
    travel.m.arena.mode = "interativo";
    expect(beginDojoTravel(travel.m, "west", -1, false)).toBe(true);
    travel.step();
    expect(travel.h.phase).toBe("absent");
  });
  it("can interrupt the entry without leaving the owner locked in a mounting state", () => {
    const s = setup();
    s.a.attack("johnnySlowDancer");
    for (let i = 0; i < 15; i++) s.step();
    s.a.setState("hitstun");
    s.a.stun = 20;
    for (let i = 0; i < 150; i++) s.step();
    expect(s.h.phase).toBe("absent");
    expect(s.a.state).toBe("idle");
    expect(s.a.health).toBe(980);
  });
  it("restores approach, mounted combat and panic with identical deterministic outcomes", () => {
    for (const phase of ["approach", "mounted", "panic"]) {
      const s = setup();
      if (phase === "approach") {
        s.a.attack("johnnySlowDancer");
        s.step();
      } else {
        s.mount();
        if (phase === "panic") {
          hit(s, 0);
          for (let i = 0; i < 8; i++) s.step();
          hit(s, 1);
        }
      }
      const copy = restore(snapshot(s.m));
      for (let i = 0; i < 360; i++) {
        const inputs: [InputFrame, InputFrame] = [neutral(), neutral()];
        s.m.step(inputs);
        copy.step(inputs);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(s.m)));
      }
    }
  });
});
