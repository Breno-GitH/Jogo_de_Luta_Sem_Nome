import { describe, it, expect } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  acceptRelay,
  newComboRelay,
  offerRelay,
  tickRelay,
} from "../src/engine/combo-relay";
import { yutaRelayValid } from "../src/engine/yuta-relay";
import { yutaDomainPhase, domainBeats } from "../src/engine/yuta-super";
function setup(side = 1, gap = 110) {
  const m = new Match(
    characters.yuta,
    { training: true, arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 640 - (side * gap) / 2;
  b.x = 640 + (side * gap) / 2;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  a.yuta!.relay.resource = 100;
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
  const wait = (
    predicate: () => boolean,
    limit = 180,
    i: Partial<InputFrame> = {},
  ) => {
    for (let t = 0; t < limit && !predicate(); t++) step(i);
    expect(predicate()).toBe(true);
  };
  return { m, a, b, hits, step, wait };
}
describe("manifestation and confirmed Authentic Mutual Love", () => {
  it("R opens the domain gesture, checks current range after startup, and can be interrupted", () => {
    const p = setup(1, 220);
    p.step({ pressed: ["ultimate"] });
    expect(p.a.moveId).toBe("yutaDomain");
    expect(p.m.yutaScene).toBeUndefined();
    for (let t = 0; t < 55; t++) p.step({}, { direction: 1 });
    expect(p.m.yutaScene).toBeUndefined();
    expect(p.b.health).toBe(1000);
    const q = setup(1, 65);
    q.step({ pressed: ["ultimate"] });
    q.b.attack("stand_light");
    for (let t = 0; t < 70; t++) q.step();
    expect(q.a.health).toBeLessThan(1000);
    expect(q.m.yutaScene).toBeUndefined();
  });
  it("manifestation resumes the opponent's interrupted move at the exact paused frame", () => {
    const p = setup(1, 400);
    p.b.attack("stand_heavy");
    p.step();
    const before = {
      state: p.b.state,
      stateFrame: p.b.stateFrame,
      moveId: p.b.moveId,
    };
    p.a.attack("yutaManifest");
    for (let t = 0; t < 60; t++) p.step();
    expect({
      state: p.b.state,
      stateFrame: p.b.stateFrame,
      moveId: p.b.moveId,
    }).toEqual(before);
  });
  it("finishing damage is awarded once, the cinema returns before round end, and new round clears the duo", () => {
    const p = setup(1, 100);
    p.m.rules.training = false;
    p.b.health = 100;
    p.step({ pressed: ["ultimate"] });
    p.wait(() => !!p.m.yutaScene);
    for (let t = 0; t < 420; t++) {
      p.step();
      expect(p.m.round).toBe(1);
      expect(p.m.phase).toBe("fight");
    }
    for (let t = 0; t < 700 && p.m.yutaScene; t++) p.step();
    expect(p.m.phase).toBe("roundEnd");
    expect(p.m.wins).toEqual([1, 0]);
    for (let t = 0; t < 240; t++) p.step();
    expect(p.m.yutaScene).toBeUndefined();
    expect(p.m.fighters[0].yuta!.relay.resource).toBe(0);
  });
  it("manifestation spends collaboration, preserves Super/cooldowns, expires only on active ticks", () => {
    const p = setup();
    p.a.yuta!.copy.cooldowns.dhruv = 90;
    expect(p.a.attack("yutaManifest")).toBe(true);
    expect(p.a.yuta!.relay.resource).toBe(0);
    expect(p.a.meter).toBe(100);
    for (let t = 0; t < 60; t++) p.step();
    expect(p.m.yutaScene).toBeUndefined();
    expect(p.a.yuta!.manifest.remaining).toBe(720);
    expect(p.a.yuta!.copy.cooldowns.dhruv).toBe(90);
    p.m.hitstop = 10;
    for (let t = 0; t < 10; t++) p.step();
    expect(p.a.yuta!.manifest.remaining).toBe(720);
    for (let t = 0; t < 720; t++) p.step();
    expect(p.a.yuta!.manifest.remaining).toBe(0);
    expect(p.a.yuta!.manifest.cooldown).toBe(240);
    expect(p.a.canStartSpecial("yutaManifest")).toBe(false);
  });
  it.each([1, -1])(
    "R starts only on contact and delivers all scenes once, side %s",
    (side) => {
      const p = setup(side, 100);
      p.a.yuta!.manifest.remaining = 400;
      p.step({ pressed: ["ultimate"] });
      p.wait(() => !!p.m.yutaScene);
      const phases = new Set<string>();
      const timer = p.m.timer,
        remaining = p.a.yuta!.manifest.remaining;
      let mirror = restore(snapshot(p.m));
      for (let t = 0; t < 1000 && p.m.yutaScene; t++) {
        if (p.m.yutaScene) phases.add(yutaDomainPhase(p.m.yutaScene.tick));
        const pair = p.step();
        mirror.step(pair);
        expect(hashState(snapshot(p.m))).toBe(hashState(snapshot(mirror)));
        if (t === 200) mirror = restore(snapshot(mirror));
      }
      expect([...phases]).toContain("jacob");
      expect(phases.size).toBe(8);
      expect(p.hits.filter((h) => h.move === "yutaDomain")).toHaveLength(
        domainBeats.length,
      );
      expect(p.a.yuta!.manifest.remaining).toBe(remaining);
      expect(p.m.timer).toBe(timer);
      expect(p.a.meter).toBe(0);
      expect(p.b.health).toBeLessThan(700);
      expect(p.m.cinematicActive).toBe(false);
      expect(p.m.round).toBe(1);
      p.step({ pressed: ["light"] });
      expect(p.a.moveId).toBe("stand_light");
    },
  );
  it.each(["whiff", "block"])("%s cannot enter domain cinema", (kind) => {
    const p = setup(1, kind === "whiff" ? 600 : 100);
    p.step({ pressed: ["ultimate"] }, kind === "block" ? { direction: 1 } : {});
    for (let t = 0; t < 90; t++) {
      p.step({}, kind === "block" ? { direction: 1 } : {});
      expect(p.m.yutaScene).toBeUndefined();
    }
    expect(p.b.health).toBe(1000);
    expect(p.a.meter).toBe(0);
    expect(p.a.state).toBe("idle");
  });
});
