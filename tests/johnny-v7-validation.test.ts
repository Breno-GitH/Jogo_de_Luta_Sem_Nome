import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { residualJohnnySpin } from "../src/engine/johnny-field";
import { johnnyNetworkHurtboxes } from "../src/engine/johnny-network";
import { spawnTrackingHole } from "../src/engine/johnny-powers";
import { act4ActionAt } from "../src/engine/johnny-scene-data";
function setup(side = 1) {
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side > 0 ? 240 : 1040;
  b.x = a.x + side * 420;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const step = (input = {}) => m.step([{ ...neutral(), ...input }, neutral()]);
  const ticks = (n: number, input = {}) => {
    for (let i = 0; i < n; i++) step(input);
  };
  return { m, a, b, s: a.johnny!, step, ticks };
}
describe("7.0 preservation and presentation/contact invariants", () => {
  it("keeps every byte of the 41 approved sprite PNGs", () => {
    const baseline = JSON.parse(
      readFileSync(
        "docs/characters/johnny/evidence/rework-v7/approved-art-baseline.json",
        "utf8",
      ),
    );
    expect(baseline.sprites).toHaveLength(41);
    for (const sprite of baseline.sprites)
      expect(
        createHash("sha256").update(readFileSync(sprite.file)).digest("hex"),
        sprite.file,
      ).toBe(sprite.sha256);
  });
  it.each([1, -1])(
    "the exposed torso follows horizontal mirroring, side %s",
    (side) => {
      const q = setup(side);
      q.a.attack("johnnyWormhole");
      q.ticks(27, { up: true });
      const r = q.s.field.remote!;
      expect(r.part).toBe("torso");
      const [box] = johnnyNetworkHurtboxes(q.a);
      expect(box.x).toBe(r.x - (r.direction > 0 ? 35 : 75));
      expect(q.a.invulnerable).toBe(false);
    },
  );
  it("reselecting the unlaunched Crossing Fire order never charges another visit", () => {
    const q = setup();
    q.a.attack("johnnyNailBarrage");
    expect(q.a.meter).toBe(100);
    q.ticks(5);
    q.step({ pressed: ["medium"] });
    expect(q.a.meter).toBe(100);
    expect(q.s.assist.actions).toBe(1);
    expect(q.s.assist.kind).toBe("ricochet");
  });
  it("stabilized Afterspin extends a real residual without increasing its damage or hit budget", () => {
    const q = setup();
    residualJohnnySpin(q.a, 500, 580, "stabilize");
    const h = q.s.powers.holes[0];
    expect(h.life).toBe(240);
    expect(h.armed).toBe(false);
    expect(h.ready).toBe(true);
    const hp = q.b.health;
    q.ticks(230);
    expect(q.b.health).toBe(hp);
    q.ticks(20);
    expect(q.s.powers.holes).toHaveLength(0);
  });
  it("a prepared transfer refuses a solid exit and leaves its owner vulnerable", () => {
    const q = setup();
    spawnTrackingHole(q.a, 500, undefined, true);
    q.a.attack("johnnyWormhole");
    q.ticks(18, { direction: 1 });
    q.m.arena.terrain.push({
      kind: "lamp",
      x: 500,
      y: 580,
      w: 60,
      h: 150,
    } as never);
    q.ticks(20);
    expect(q.a.x).toBe(240);
    expect(q.a.invulnerable).toBe(false);
    expect(q.b.state).not.toBe("grabbed");
  });
  it("ACT4's first damage waits for the visible reveal punch and its slam reaches the floor", () => {
    const q = setup();
    q.a.attack("johnnyInfiniteRotation");
    for (let n = 0; n < 110 && !q.s.cinema; n++) q.step();
    expect(q.s.cinema).toBeTruthy();
    const hp = q.b.health;
    while (q.s.cinema!.age < 699) q.step();
    expect(q.b.health).toBe(hp);
    q.step();
    expect(q.b.health).toBeLessThan(hp);
    while (q.s.cinema!.age < 1005) q.step();
    expect(act4ActionAt(1005)?.clip).toBe("slam");
    expect(act4ActionAt(1005)?.height).toBe(18);
    expect(q.b.y).toBe(q.s.cinema!.floor);
    q.ticks(16);
    expect(q.b.y).toBe(q.s.cinema!.floor);
    q.ticks(180);
    expect(q.b.state).not.toBe("grabbed");
    expect(q.s.lastSuper?.hits).toBe(10);
  });
});
