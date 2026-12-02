import { describe, it, expect } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { yutaFollowUp } from "../src/engine/yuta-specials";
import { snapshot, restore, hashState } from "../src/engine/state";
function setup(side: 1 | -1 = 1, gap = 90) {
  const m = new Match(characters.yuta, { training: true }, characters.samurai);
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 640 - (side * gap) / 2;
  b.x = 640 + (side * gap) / 2;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const hits: typeof m.hits = [];
  const step = (
    input: Partial<InputFrame> = {},
    other: Partial<InputFrame> = {},
  ) => {
    const pair: [InputFrame, InputFrame] = [
      { ...neutral(), ...input },
      { ...neutral(), ...other },
    ];
    m.step(pair);
    hits.push(...m.hits);
    return pair;
  };
  return { m, a, b, hits, step };
}
describe("Yuta katana functions beyond normal attacks", () => {
  it.each([1, -1] as const)(
    "rush closes a real 300px gap but a normal cannot, side %s",
    (side) => {
      const p = setup(side, 300),
        start = p.a.x;
      expect(p.a.attack("yutaCursedRush")).toBe(true);
      for (let t = 0; t < 110; t++) p.step();
      expect(p.hits.map((h) => h.move)).toEqual(["yutaCursedRush"]);
      expect((p.a.x - start) * side).toBeGreaterThan(120);
      expect(p.a.state).toBe("idle");
      const normal = setup(side, 300);
      normal.a.attack("stand_heavy");
      for (let t = 0; t < 110; t++) normal.step();
      expect(normal.b.health).toBe(1000);
    },
  );
  it.each([1, -1] as const)(
    "rush has exactly two optional button continuations, side %s",
    (side) => {
      const p = setup(side, 110);
      p.a.attack("yutaCursedRush");
      let count = 0,
        peak = 0;
      for (let t = 0; t < 220; t++) {
        const follow = !p.m.hitstop && yutaFollowUp(p.a);
        p.step(follow ? { pressed: [follow.button] } : {});
        if (follow) count++;
        peak = Math.max(peak, p.b.combo);
      }
      expect(count).toBe(2);
      expect(p.hits.map((h) => h.move)).toEqual([
        "yutaCursedRush",
        "yutaRushReturn",
        "yutaRushFinish",
      ]);
      expect(peak).toBe(3);
      expect(p.a.attack("yutaRushReturn")).toBe(false);
      expect(p.a.attack("yutaRushFinish")).toBe(false);
      expect(p.a.state).toBe("idle");
      const automatic = setup(side);
      automatic.a.attack("yutaCursedRush");
      for (let t = 0; t < 140; t++) automatic.step();
      expect(automatic.hits).toHaveLength(1);
    },
  );
  it("whiff and block cannot unlock the manual rush sequence", () => {
    for (const blocked of [false, true]) {
      const p = setup(1, blocked ? 110 : 550);
      p.a.attack("yutaCursedRush");
      for (let t = 0; t < 65; t++) {
        p.step(
          { pressed: t % 8 === 0 ? ["light", "medium"] : [] },
          blocked ? { direction: 1 } : {},
        );
        expect(yutaFollowUp(p.a)).toBeUndefined();
      }
      expect(p.hits.filter((h) => h.move.startsWith("yutaRush"))).toHaveLength(
        0,
      );
      expect(p.b.health).toBe(1000);
    }
  });
  it("execution hits three separate times and only its final cut knocks down", () => {
    const p = setup();
    p.a.attack("yutaExecution");
    const downs: boolean[] = [];
    for (let t = 0; t < 160; t++) {
      p.step();
      if (p.m.hits.length) downs.push(p.b.knockedDown);
    }
    expect(p.hits.map((h) => h.move)).toEqual(Array(3).fill("yutaExecution"));
    expect(downs).toEqual([false, false, true]);
    expect(p.b.health).toBeLessThan(880);
    expect(p.a.state).toBe("idle");
  });
  it.each([1, -1] as const)(
    "rising spiral can be pursued into real aerial cuts, side %s",
    (side) => {
      const p = setup(side, 95);
      p.a.attack("yutaRisingCut");
      let phase = 0;
      for (let t = 0; t < 250; t++) {
        const i: Partial<InputFrame> = {};
        if (!p.m.hitstop && phase === 0 && p.a.canCancel("jump")) {
          i.pressed = ["jump"];
          i.direction = side;
          phase++;
        } else if (phase === 1 && p.a.state === "air") {
          i.pressed = ["light"];
          phase++;
        } else if (!p.m.hitstop && phase === 2 && p.a.canCancel("medium")) {
          i.pressed = ["medium"];
          phase++;
        } else if (!p.m.hitstop && phase === 3 && p.a.canCancel("heavy")) {
          i.pressed = ["heavy"];
          phase++;
        }
        p.step(i);
      }
      expect(p.hits[0].move).toBe("yutaRisingCut");
      expect(
        p.hits.filter((h) => h.move.startsWith("air_")).length,
      ).toBeGreaterThanOrEqual(2);
      expect(p.a.y).toBe(FLOOR);
      expect(p.b.y).toBe(FLOOR);
      expect(p.a.state).toBe("idle");
    },
  );
  it("manual followups restore on every contact without state divergence", () => {
    const p = setup();
    p.a.attack("yutaCursedRush");
    let mirror = restore(snapshot(p.m));
    for (let t = 0; t < 180; t++) {
      const follow = !p.m.hitstop && yutaFollowUp(p.a),
        pair = p.step(follow ? { pressed: [follow.button] } : {});
      mirror.step(pair);
      expect(hashState(snapshot(mirror))).toBe(hashState(snapshot(p.m)));
      if (p.m.hits.length) mirror = restore(snapshot(mirror));
    }
  });
});
