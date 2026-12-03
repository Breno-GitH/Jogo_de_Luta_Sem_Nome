import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  beamProfile,
  beamMouth,
  beamVolume,
  pureLoveBeamId,
  stepYutaBeam,
} from "../src/engine/yuta-beam";
import { yutaSpecialIds } from "../src/engine/yuta-specials";
function setup(side = 1, full = false, gap = 170) {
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
  if (full) {
    a.yuta!.manifest.remaining = 720;
    Object.assign(a.yuta!.rika, {
      phase: "following",
      full: true,
      x: a.x - side * 76,
      y: a.y - 55,
    });
  }
  const hits: typeof m.hits = [];
  const step = (
    input: Partial<InputFrame> = {},
    def: Partial<InputFrame> = {},
  ) => {
    m.step([
      { ...neutral(), ...input },
      { ...neutral(), ...def },
    ]);
    hits.push(...m.hits);
  };
  return { m, a, b, hits, step };
}
describe("Pure Love Beam as a bounded ordinary special", () => {
  it.each([1, -1])(
    "down-back K selects the beam, never the removed technique, facing %s",
    (side) => {
      const p = setup(side);
      p.step({ down: true });
      p.step();
      p.step({ direction: -side as 1 | -1, pressed: ["medium"] });
      expect(p.a.moveId).toBe(pureLoveBeamId);
      expect(yutaSpecialIds).toHaveLength(9);
      expect(yutaSpecialIds).not.toContain("yutaThinIce");
      expect(p.a.attack("yutaThinIce")).toBe(false);
    },
  );
  it.each([
    [false, 1],
    [false, -1],
    [true, 1],
    [true, -1],
  ] as const)(
    "one Rika, finite independent pulses and coherent mouth, full=%s side=%s",
    (full, side) => {
      const p = setup(side, full),
        s = p.a.yuta!,
        r = s.rika,
        profile = beamProfile(full),
        before = s.manifest.remaining;
      expect(p.a.attack(pureLoveBeamId)).toBe(true);
      expect(p.a.meter).toBe(100 - profile.cost);
      const cast = s.beam.active!;
      expect(p.a.move!.startup).toBe(profile.startup);
      expect(p.a.move!.recovery).toBe(profile.recovery);
      for (let t = 0; t < 160; t++) {
        p.step();
        expect(s.rika).toBe(r);
        expect(s.manifest.duo).toBeNull();
        if (s.beam.active) {
          const o = beamMouth(p.a)!,
            box = beamVolume(p.a);
          if (
            cast.age < profile.startup ||
            cast.age >= profile.startup + profile.active
          )
            expect(box).toBeUndefined();
          else {
            expect(box!.y + box!.h / 2).toBe(o.y);
            expect(side > 0 ? box!.x : box!.x + box!.w).toBeCloseTo(o.x, 4);
          }
        }
      }
      expect(cast.pulses).toHaveLength(profile.pulses.length);
      expect(cast.contacts).toHaveLength(profile.pulses.length);
      const hits = p.hits.filter((h) => h.move.startsWith(pureLoveBeamId));
      expect(hits).toHaveLength(profile.pulses.length);
      expect(new Set(hits.map((h) => h.move)).size).toBe(hits.length);
      expect(p.b.health).toBeLessThan(1000);
      expect(p.b.health).toBeGreaterThan(full ? 870 : 895);
      expect(s.beam.active).toBeNull();
      expect(p.a.state).toBe("idle");
      expect(s.manifest.remaining).toBeLessThanOrEqual(before);
      expect(r.phase).toBe(full ? "following" : "hidden");
      expect(s.copy.last).toBeNull();
    },
  );
  it.each([false, true])(
    "blocks every pulse and keeps a punishable recovery, full=%s",
    (full) => {
      const p = setup(1, full);
      p.a.attack(pureLoveBeamId);
      for (let t = 0; t < 130; t++) p.step({}, { direction: 1 });
      expect(p.hits).toHaveLength(beamProfile(full).pulses.length);
      expect(p.hits.every((h) => h.blocked)).toBe(true);
      expect(p.a.yuta!.relay.offer).toBeNull();
      const punish = setup(1, full);
      punish.a.attack(pureLoveBeamId);
      while (
        punish.a.stateFrame <
        beamProfile(full).startup + beamProfile(full).active + 3
      )
        punish.step();
      expect(punish.a.state).toBe("attack");
      expect(punish.a.canSpecialCancel()).toBe(false);
      punish.b.x = punish.a.x + 65;
      punish.b.setState("idle");
      punish.b.stun = 0;
      punish.b.attack("stand_heavy");
      for (let t = 0; t < 35; t++) punish.step();
      expect(punish.a.health).toBeLessThan(1000);
    },
  );
  it.each([1, -1])(
    "does not hit beyond its finite reach or behind its origin, side=%s",
    (side) => {
      const p = setup(side, false, 640);
      p.a.attack(pureLoveBeamId);
      for (let t = 0; t < 130; t++) p.step();
      expect(p.hits).toHaveLength(0);
      const back = setup(side, false, -160);
      back.a.facing = side;
      back.a.attack(pureLoveBeamId);
      for (let t = 0; t < 130; t++) {
        back.a.facing = side;
        back.step();
      }
      expect(back.hits).toHaveLength(0);
    },
  );
  it("spends each pulse once even if the phase is visited twice and cannot cancel into another beam", () => {
    const p = setup();
    p.a.attack(pureLoveBeamId);
    while (!p.hits.length) p.step();
    const n = p.hits.length,
      cast = p.a.yuta!.beam.active!;
    stepYutaBeam(p.m, p.a);
    stepYutaBeam(p.m, p.a);
    expect(cast.pulses).toHaveLength(1);
    expect(p.m.hits).toHaveLength(1);
    expect(p.a.attack(pureLoveBeamId)).toBe(false);
    while (p.a.state === "attack") p.step();
    expect(p.a.yuta!.beam.cooldown).toBeGreaterThan(0);
    expect(p.a.attack(pureLoveBeamId)).toBe(false);
    expect(n).toBe(1);
  });
  it.each([10, 39])(
    "interruption at %s releases the beam without a late invisible hit",
    (at) => {
      const p = setup();
      p.a.attack(pureLoveBeamId);
      while (p.a.stateFrame < at) p.step();
      const before = p.hits.length;
      p.a.setState("hitstun");
      p.a.stun = 20;
      for (let t = 0; t < 100; t++) p.step();
      expect(p.a.yuta!.beam.active).toBeNull();
      expect(p.hits.length).toBe(before);
      expect(p.a.yuta!.rika.holding).toBe(false);
      expect(p.a.state).toBe("idle");
    },
  );
  it("replays charge, every hitstop and recovery from snapshots; Time Stop suspends the same cast", () => {
    const p = setup(1, true);
    p.a.attack(pureLoveBeamId);
    let mirror = restore(snapshot(p.m));
    for (let t = 0; t < 140; t++) {
      if (t === 12) {
        p.m.temporal.activate(1);
        mirror.temporal.activate(1);
      }
      if (t === 25) {
        p.m.temporal.finish();
        mirror.temporal.finish();
      }
      const before = p.a.yuta!.beam.active?.age;
      p.step();
      mirror.step([neutral(), neutral()]);
      expect(hashState(snapshot(p.m))).toBe(hashState(snapshot(mirror)));
      if (t > 12 && t < 25) expect(p.a.yuta!.beam.active?.age).toBe(before);
      if (t % 17 === 0) mirror = restore(snapshot(mirror));
    }
    expect(p.a.yuta!.beam.active).toBeNull();
  });
  it("reads a legacy sky snapshot safely without exposing the removed move or QTE", () => {
    const p = setup();
    const state = snapshot(p.m) as any;
    state.fighters[0].yuta.copy.last = "sky";
    state.fighters[0].yuta.copy.ready = 180;
    state.fighters[0].yuta.copy.cooldowns.sky = 30;
    delete state.fighters[0].yuta.beam;
    state.fighters[0].state = "attack";
    state.fighters[0].moveId = "yutaThinIce";
    const m = restore(state),
      a = m.fighters[0];
    expect(a.yuta!.beam.active).toBeNull();
    expect(a.yuta!.copy.last).toBeNull();
    expect(a.yuta!.copy.cooldowns).not.toHaveProperty("sky");
    expect(a.state).toBe("idle");
    expect(a.attack("yutaThinIce")).toBe(false);
  });
  it.each(["expiry", "ko", "round"])(
    "%s during a manifested beam leaves no active cast or duplicate companion",
    (reason) => {
      const p = setup(1, true);
      if (reason === "expiry") p.a.yuta!.manifest.remaining = 12;
      p.a.attack(pureLoveBeamId);
      for (let t = 0; t < 160; t++) {
        if (t === 16 && reason === "ko") p.a.health = 0;
        if (t === 16 && reason === "round") p.m.phase = "roundEnd";
        p.step();
      }
      expect(p.a.yuta!.beam.active).toBeNull();
      expect(p.a.yuta!.rika.phase).not.toBe("beam");
      expect(p.a.yuta!.rika.holding).toBe(false);
      expect(p.b.state).not.toBe("grabbed");
      if (reason === "expiry") expect(p.a.yuta!.manifest.remaining).toBe(0);
    },
  );
});
