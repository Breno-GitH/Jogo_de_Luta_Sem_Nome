import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { yutaTechniques, yutaSpecialHolds } from "../src/engine/yuta-specials";
import { memoryReady, dhruvPoint } from "../src/engine/yuta-copy";
import { snapshot, restore, hashState } from "../src/engine/state";
import { yutaAnimations } from "../src/render/yuta-animations";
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
  return { m, a, b, step, hits, s: a.yuta!.copy };
}
describe("Yuta katana, copied techniques and contextual memory", () => {
  it.each([1, -1] as const)(
    "all eight available commands select distinct actions relative to facing %s",
    (side) => {
      const ids = [
        "yutaCursedRush",
        "yutaRisingCut",
        "yutaExecution",
        "yutaCursedSpeech",
        "yutaPureLoveBeam",
        "yutaDhruv",
        "yutaRikaPunch",
        "yutaRikaGrab",
      ];
      for (let n = 0; n < ids.length; n++) {
        const p = setup(side),
          family = Math.floor(n / 3),
          button = (["light", "medium", "heavy"] as const)[n % 3];
        p.step({ down: true });
        p.step();
        p.step(
          family === 2
            ? { down: true, pressed: [button] }
            : {
                direction: family === 0 ? side : (-side as 1 | -1),
                pressed: [button],
              },
        );
        expect(p.a.moveId, ids[n]).toBe(ids[n]);
      }
    },
  );
  it.each(Object.keys(yutaTechniques))(
    "%s has body timing aligned to the real contact pose",
    (id) => {
      const t = yutaTechniques[id],
        m = characters.yuta.specialMoves![id],
        clip = yutaAnimations.clips[id];
      expect(yutaSpecialHolds(id).reduce((a, b) => a + b, 0)).toBe(
        t.startup + t.active + t.recovery,
      );
      expect(clip.durations).toEqual(yutaSpecialHolds(id));
      expect(m.poses![t.contact].phase).toBe("active");
      expect(
        m.poses!.slice(0, t.contact).reduce((sum, p) => sum + p.ticks, 0),
      ).toBe(t.startup);
    },
  );
  it.each(["yutaCursedRush", "yutaRisingCut", "yutaExecution", "yutaPureLoveBeam"])(
    "%s is finite and does real damage on both facings",
    (id) => {
      for (const side of [1, -1] as const) {
        const p = setup(side, id === "yutaPureLoveBeam" ? 170 : 75);
        expect(p.a.attack(id)).toBe(true);
        for (let t = 0; t < 150; t++) p.step();
        expect(p.hits.filter((h) => h.move === id || h.move.startsWith(id+':'))).toHaveLength(
          id === "yutaExecution" || id==='yutaPureLoveBeam' ? 3 : 1,
        );
        expect(p.b.health).toBeLessThan(1000);
        expect(p.a.state).toBe("idle");
        expect(p.a.attackShapes()).toHaveLength(0);
      }
    },
  );
  it("Cursed Speech immobilizes briefly, costs energy and life, and cannot be looped", () => {
    const p = setup();
    expect(p.a.attack("yutaCursedSpeech")).toBe(true);
    expect(p.a.meter).toBe(72);
    for (let t = 0; t < 50 && !p.hits.length; t++) p.step();
    expect(p.hits[0]?.move).toBe("yutaCursedSpeech");
    expect(p.b.health).toBe(1000);
    expect(p.b.state).toBe("hitstun");
    expect(p.a.health).toBe(994);
    expect(memoryReady(p.a)).toBe(true);
    for (let t = 0; t < 90; t++) p.step();
    expect(p.b.state).toBe("idle");
    expect(p.a.attack("yutaCursedSpeech")).toBe(false);
    expect(p.s.cooldowns.speech).toBeGreaterThan(0);
  });
  it("Speech can miss, be blocked or be interrupted before the order", () => {
    const miss = setup(1, 400);
    miss.a.attack("yutaCursedSpeech");
    for (let t = 0; t < 90; t++) miss.step();
    expect(miss.hits).toHaveLength(0);
    expect(memoryReady(miss.a)).toBe(false);
    const guard = setup();
    guard.a.attack("yutaCursedSpeech");
    for (let t = 0; t < 90; t++) guard.step({}, { direction: 1, down: true });
    expect(guard.hits[0]?.blocked).toBe(true);
    expect(memoryReady(guard.a)).toBe(false);
    const interrupted = setup();
    interrupted.a.attack("yutaCursedSpeech");
    for (let t = 0; t < 12; t++) interrupted.step();
    interrupted.a.setState("hitstun");
    interrupted.a.stun = 20;
    for (let t = 0; t < 90; t++) interrupted.step();
    expect(interrupted.a.health).toBe(1000);
    expect(interrupted.hits).toHaveLength(0);
    expect(interrupted.s.last).toBeNull();
  });
  it("successful speech allows exactly one manually commanded cooperation at additional cost", () => {
    const p = setup();
    p.a.attack("yutaCursedSpeech");
    for (let t = 0; t < 50 && !p.a.hitConfirmed; t++) p.step();
    const before = p.a.meter;
    p.a.yuta!.relay.resource=100;
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.meter).toBe(before - 14);
    expect(p.a.yuta!.rika.context).toBe("speech");
    expect(p.s.spent).toBe(true);
    for (let t = 0; t < 200; t++) p.step();
    expect(p.hits.map((h) => h.move)).toEqual([
      "yutaCursedSpeech",
      "yutaRikaImpact",
    ]);
    expect(memoryReady(p.a)).toBe(false);
    p.a.meter = 100;
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.yuta!.rika.context).toBeNull();
  });
  it("the katana launcher admits a manually timed Rika interception", () => {
    const p = setup(1, 85);
    p.a.attack("yutaRisingCut");
    for (let t = 0; t < 45 && !p.a.hitConfirmed; t++) p.step();
    p.a.yuta!.relay.resource=100;
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.yuta!.rika.intercept).toBe(true);
    for (let t = 0; t < 160; t++) p.step();
    expect(p.hits.map((h) => h.move)).toEqual([
      "yutaRisingCut",
      "yutaRikaImpact",
    ]);
  });
  it("Dhruv creates two visible curved routes from the hand, bounds hits and expires", () => {
    const p = setup(1, 160);
    p.a.attack("yutaDhruv");
    for (let t = 0; t < 29; t++) p.step();
    expect(p.s.routes).toHaveLength(2);
    expect(p.s.routes[0].x).toBe(p.a.x + 62);
    expect(memoryReady(p.a)).toBe(true);
    const point = dhruvPoint(p.s.routes[0], 35);
    expect(point.y).toBeLessThan(p.s.routes[0].y - 40);
    for (let t = 0; t < 150; t++) p.step();
    expect(
      p.hits.filter((h) => h.move === "yutaDhruvPath").length,
    ).toBeGreaterThan(0);
    expect(p.hits.length).toBeLessThanOrEqual(2);
    expect(p.s.routes).toHaveLength(0);
  });
  it("Dhruv's memory changes Rika's committed position and is consumed once", () => {
    const p = setup(1, 300);
    p.a.attack("yutaDhruv");
    for (let t = 0; t < 60; t++) p.step();
    expect(p.a.attack("yutaRikaPunch")).toBe(true);
    expect(p.a.yuta!.rika.context).toBe("dhruv");
    expect(p.a.yuta!.rika.targetX).not.toBe(p.a.x + 65);
    expect(p.s.spent).toBe(true);
    for (let t = 0; t < 150; t++) p.step();
    expect(p.s.spent).toBe(true);
    expect(memoryReady(p.a)).toBe(false);
  });
  it("freezes routes and copy cooldowns with the shared Time Stop", () => {
    const p = setup(1, 300);
    p.a.attack("yutaDhruv");
    for (let t = 0; t < 40; t++) p.step();
    p.m.temporal.activate(1);
    const before = JSON.stringify(p.s);
    for (let t = 0; t < 30; t++) p.step();
    expect(JSON.stringify(p.s)).toBe(before);
  });
  it.each(Object.keys(yutaTechniques))(
    "%s restores and replays all gameplay fields without divergence",
    (id) => {
      const p = setup(1, 160);
      p.a.attack(id);
      let other = restore(snapshot(p.m));
      for (let t = 0; t < 200; t++) {
        const input = p.step();
        other.step(input);
        expect(hashState(snapshot(other))).toBe(hashState(snapshot(p.m)));
        if (t % 17 === 0) other = restore(snapshot(other));
      }
    },
  );
});
