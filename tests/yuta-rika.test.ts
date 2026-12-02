import { describe, it, expect } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { rikaVolume } from "../src/engine/yuta-rika";
import { Bot } from "../src/engine/bot";
function setup(side: 1 | -1 = 1, gap = 150) {
  const m = new Match(characters.yuta, { training: true }, characters.samurai);
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 640 - (side * gap) / 2;
  b.x = 640 + (side * gap) / 2;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const hits: typeof m.hits = [];
  const step = (i: Partial<InputFrame> = {}, j: Partial<InputFrame> = {}) => {
    const pair: [InputFrame, InputFrame] = [
      { ...neutral(), ...i },
      { ...neutral(), ...j },
    ];
    m.step(pair);
    hits.push(...m.hits);
    return pair;
  };
  return { m, a, b, step, hits, r: a.yuta!.rika };
}
describe("Rika command-driven independent companion", () => {
  it("uses ordinary inputs for the Yuta bot rather than an independent Rika AI", () => {
    const p = setup(1, 150),
      bot = new Bot("hard", 3417, 0);
    p.m.rules.infiniteHealth = [true, true];
    for (let t = 0; t < 1600; t++) {
      p.a.meter = 50;
      p.step(bot.sample(p.m));
    }
    expect(p.r.serial).toBeGreaterThan(0);
    expect(
      p.hits.some(
        (h) => h.move === "yutaRikaImpact" || h.move === "yutaRikaThrow",
      ),
    ).toBe(true);
  });
  it.each([1, -1] as const)(
    "punch prepares, hits once, recovers and leaves no entity, side %s",
    (side) => {
      const p = setup(side);
      expect(p.a.attack("yutaRikaPunch")).toBe(true);
      expect(p.a.meter).toBe(92);
      const phases = new Set<string>();
      for (let t = 0; t < 180; t++) {
        phases.add(p.r.phase);
        p.step();
      }
      expect(p.hits.map((h) => h.move)).toEqual(["yutaRikaImpact"]);
      expect(p.b.health).toBe(930);
      expect([...phases]).toEqual(
        expect.arrayContaining([
          "emerging",
          "preparing",
          "attacking",
          "recovering",
          "returning",
          "following",
          "hidden",
        ]),
      );
      expect(p.r.cooldown).toBe(0);
      expect(rikaVolume(p.r)).toBeUndefined();
      expect(p.a.stand).toBeUndefined();
    },
  );
  it.each([1, -1] as const)(
    "grab reaches a guarding grounded opponent, holds and throws once, side %s",
    (side) => {
      const p = setup(side, 130);
      expect(p.a.attack("yutaRikaGrab")).toBe(true);
      let held = false;
      for (let t = 0; t < 200; t++) {
        p.step({}, { direction: -p.b.facing as 1, down: true });
        held ||= p.r.holding;
      }
      expect(held).toBe(true);
      expect(p.hits.map((h) => h.move)).toEqual(["yutaRikaThrow"]);
      expect(p.b.health).toBe(918);
      expect(p.b.state).not.toBe("grabbed");
      expect(p.b.y).toBe(FLOOR);
      expect(p.m.capture).toBeUndefined();
      expect(p.r.holding).toBe(false);
    },
  );
  it("can be guarded, jumped or spaced out; failure still spends cooldown", () => {
    const p = setup();
    p.a.attack("yutaRikaPunch");
    for (let t = 0; t < 130; t++) p.step({}, { down: true, direction: 1 });
    expect(p.hits[0]?.blocked).toBe(true);
    expect(p.b.health).toBe(1000);
    const miss = setup(1, 450);
    miss.a.attack("yutaRikaGrab");
    for (let t = 0; t < 90; t++) miss.step();
    expect(miss.hits).toHaveLength(0);
    expect(miss.r.cooldown).toBeGreaterThan(0);
    expect(miss.a.attack("yutaRikaGrab")).toBe(false);
    const jump = setup(1, 130);
    jump.a.attack("yutaRikaGrab");
    for (let t = 0; t < 80; t++)
      jump.step({}, t === 10 ? { pressed: ["jump"] } : {});
    expect(jump.hits).toHaveLength(0);
    expect(jump.b.health).toBe(1000);
  });
  it("uses actual down-neutral-down command edges on both facings", () => {
    for (const side of [1, -1] as const)
      for (const button of ["light", "medium"] as const) {
        const p = setup(side);
        p.step({ down: true });
        p.step();
        p.step({ down: true, pressed: [button] });
        expect(p.a.moveId).toBe(
          button === "light" ? "yutaRikaPunch" : "yutaRikaGrab",
        );
        expect(p.r.serial).toBe(1);
      }
  });
  it("cannot repeat, attack automatically, start with too little energy or cancel a whiff", () => {
    const p = setup();
    for (let t = 0; t < 200; t++) p.step();
    expect(p.hits).toHaveLength(0);
    expect(p.r.serial).toBe(0);
    p.a.meter = 7;
    expect(p.a.attack("yutaRikaPunch")).toBe(false);
    p.a.meter = 100;
    p.a.attack("stand_light");
    expect(p.a.attack("yutaRikaPunch")).toBe(false);
    p.a.setState("idle");
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.attack("yutaRikaGrab")).toBe(false);
  });
  it("interrupts preparation and safely releases captures on KO", () => {
    const p = setup();
    p.a.attack("yutaRikaPunch");
    p.step();
    p.a.setState("hitstun");
    p.a.stun = 25;
    for (let t = 0; t < 90; t++) p.step();
    expect(p.hits).toHaveLength(0);
    expect(p.r.phase).toBe("hidden");
    const hold = setup(1, 130);
    hold.a.attack("yutaRikaGrab");
    for (let t = 0; t < 35 && !hold.r.holding; t++) hold.step();
    expect(hold.r.holding).toBe(true);
    hold.a.health = 0;
    hold.step();
    expect(hold.r.phase).toBe("hidden");
    expect(hold.b.state).not.toBe("grabbed");
  });
  it("manually intercepts a confirmed launch and returns the opponent toward Yuta", () => {
    const p = setup(1, 65);
    p.a.attack("crouch_heavy");
    for (let t = 0; t < 30 && !p.a.canSpecialCancel(); t++) p.step();
    expect(p.a.hitConfirmed).toBe(true);
    p.a.yuta!.relay.resource=100;
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.yuta!.relay.resource).toBe(75);
    expect(p.r.intercept).toBe(true);
    for (let t = 0; t < 150; t++) p.step();
    expect(p.hits.map((h) => h.move)).toEqual([
      "crouch_heavy",
      "yutaRikaImpact",
    ]);
    expect(p.b.state).toBe("idle");
    expect(p.a.y).toBe(FLOOR);
  });
  it("freezes the entity and cooldown under the existing Time Stop and resumes identically", () => {
    const m = new Match(characters.yuta, { training: true }, characters.dio);
    m.phase = "fight";
    const [a, b] = m.fighters;
    a.meter = 100;
    b.meter = 200;
    a.attack("yutaRikaPunch");
    for (let t = 0; t < 4; t++) m.step([neutral(), neutral()]);
    m.temporal.activate(1);
    const before = JSON.stringify(a.yuta);
    for (let t = 0; t < 25; t++) m.step([neutral(), neutral()]);
    expect(JSON.stringify(a.yuta)).toBe(before);
    for (let t = 0; t < 250; t++) m.step([neutral(), neutral()]);
    expect(a.yuta!.rika.phase).toBe("hidden");
  });
  it.each(["yutaRikaPunch", "yutaRikaGrab"])(
    "replays every phase and restore point of %s deterministically",
    (id) => {
      const p = setup(1, 130);
      p.a.attack(id);
      let mirror = restore(snapshot(p.m));
      for (let t = 0; t < 240; t++) {
        const pair = p.step();
        mirror.step(pair);
        expect(hashState(snapshot(mirror)), `tick ${t}`).toBe(
          hashState(snapshot(p.m)),
        );
        if (t % 13 === 0) mirror = restore(snapshot(mirror));
      }
    },
  );
});
