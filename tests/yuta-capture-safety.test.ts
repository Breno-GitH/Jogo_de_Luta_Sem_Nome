import { describe, it, expect, vi } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { cleanupYutaCapture } from "../src/engine/yuta-capture";
function setup(x = 500, other = 630) {
  const m = new Match(characters.yuta, { training: true }, characters.samurai);
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = x;
  b.x = other;
  a.facing = other > x ? 1 : -1;
  b.facing = -a.facing;
  a.meter = 100;
  const hits: typeof m.hits = [];
  const step = () => {
    m.step([neutral(), neutral()]);
    hits.push(...m.hits);
  };
  return { m, a, b, hits, step };
}
describe("confirmed Yuta captures always release", () => {
  it("finishes the throw even if ordinary collision checks would reject its second contact", () => {
    const p = setup();
    p.a.attack("yutaRikaGrab");
    for (let i = 0; i < 80 && !p.a.yuta!.rika.holding; i++) p.step();
    expect(p.b.state).toBe("grabbed");
    expect(p.a.yuta!.rika.capture?.victim).toBe(1);
    vi.spyOn(p.m, "yutaContactAllowed").mockReturnValue(false);
    for (let i = 0; i < 100; i++) p.step();
    expect(p.hits.filter((h) => h.move === "yutaRikaThrow")).toHaveLength(1);
    expect(p.b.state).not.toBe("grabbed");
    expect(p.a.yuta!.rika.capture).toBeNull();
  });
  it.each(["ko", "round", "unexpected", "timeout"])(
    "%s releases a confirmed victim and cleanup is idempotent",
    (reason) => {
      const p = setup();
      p.a.attack("yutaRikaGrab");
      for (let i = 0; i < 80 && !p.a.yuta!.rika.holding; i++) p.step();
      if (reason === "ko") p.a.health = 0;
      if (reason === "round") p.m.phase = "roundEnd";
      if (reason === "unexpected") p.a.yuta!.rika.phase = "recovering";
      if (reason === "timeout") p.a.yuta!.rika.capture!.age = 61;
      p.step();
      cleanupYutaCapture(p.m, p.a, reason);
      cleanupYutaCapture(p.m, p.a, reason);
      expect(p.b.state).not.toBe("grabbed");
      expect(p.a.yuta!.rika.holding).toBe(false);
      expect(p.a.yuta!.rika.capture).toBeNull();
    },
  );
  it.each([
    [60, 150],
    [1220, 1130],
    [500, 620],
    [500, 1050],
  ])("normal Yuta and Rika grabs recover at %s/%s", (x, other) => {
    for (const id of ["throw", "yutaRikaGrab"]) {
      const p = setup(x, other);
      p.a.attack(id);
      for (let i = 0; i < 240; i++) p.step();
      expect(p.m.capture).toBeUndefined();
      expect(p.b.state).not.toBe("grabbed");
      expect(p.a.state).not.toBe("grabbing");
    }
  });
});

it("Time Stop pauses capture ownership age and resumes to a safe throw", () => {
  const p = setup();
  p.a.attack("yutaRikaGrab");
  for (let t = 0; t < 80 && !p.a.yuta!.rika.capture; t++) p.step();
  const age = p.a.yuta!.rika.capture!.age;
  p.m.temporal.activate(1);
  for (let t = 0; t < 45; t++) p.step();
  expect(p.a.yuta!.rika.capture!.age).toBe(age);
  expect(p.b.state).toBe("grabbed");
  p.m.temporal.s.owner = -1;
  p.m.temporal.s.remaining = 0;
  for (let t = 0; t < 130; t++) p.step();
  expect(p.b.state).not.toBe("grabbed");
});
it("normal grab watchdog releases even if its animation clock never advances", () => {
  const p = setup(500, 540);
  p.a.attack("throw");
  for (let t = 0; t < 30 && !p.m.capture; t++) p.step();
  expect(p.m.capture).toBeDefined();
  for (let t = 0; t < 150 && p.m.capture; t++) {
    p.m.capture.tick = 0;
    p.step();
  }
  expect(p.m.capture).toBeUndefined();
  expect(p.b.state).not.toBe("grabbed");
  expect(p.a.state).not.toBe("grabbing");
});
it("lost capture ownership cannot strand either participant", () => {
  const p = setup(500, 540);
  p.a.attack("throw");
  for (let t = 0; t < 30 && !p.m.capture; t++) p.step();
  p.step();
  expect(p.a.yuta!.grabWatch).not.toBeNull();
  p.m.capture = undefined;
  p.step();
  expect(p.a.state).not.toBe("grabbing");
  expect(p.b.state).not.toBe("grabbed");
});
