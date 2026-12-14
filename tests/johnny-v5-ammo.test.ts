import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { restore, snapshot, hashState } from "../src/engine/state";

function setup(
  mounted = false,
  side = 1,
  mode: "classico" | "interativo" = "classico",
) {
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: mode },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 380 : 900;
  b.x = a.x + 280 * side;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const s = a.johnny!;
  if (mounted) {
    s.horse.phase = "mounted";
    s.horse.remaining = 300;
    s.horse.facing = side;
  }
  const step = (frame: Partial<InputFrame> = {}) =>
    m.step([{ ...neutral(), ...frame }, neutral()]);
  return {
    m,
    a,
    b,
    s,
    step,
    ticks: (n: number) => {
      for (let t = 0; t < n; t++) step();
    },
  };
}
describe("Johnny 5.0: charge ammunition only at physical launch", () => {
  it.each([
    "johnnyNailBullet",
    "johnnyNailBarrage",
    "johnnyGoldenDrill",
    "johnnyCrossfire",
  ])("%s interrupted before the first nail spends zero", (id) => {
    const q = setup();
    expect(q.a.attack(id)).toBe(true);
    expect(q.s.nails).toBe(10);
    q.ticks(5);
    q.a.setState("hitstun");
    q.a.stun = 40;
    q.ticks(50);
    expect(q.s.nails).toBe(10);
    expect(q.s.ammo.spent).toBe(0);
    expect(q.s.shots).toHaveLength(0);
  });
  it.each([1, 2, 3])(
    "Barrage with %s nails launches only the actual available amount",
    (ammo) => {
      const q = setup(),
        ids = new Set<number>();
      q.s.nails = ammo;
      expect(q.a.attack("johnnyNailBarrage")).toBe(true);
      for (let t = 0; t < 85; t++) {
        q.step();
        q.s.shots.forEach((p) => ids.add(p.id));
      }
      expect(ids.size).toBe(ammo);
      expect(q.s.nails).toBe(0);
      expect(q.s.ammo.spent).toBe(ammo);
      expect(q.a.state).not.toBe("attack");
    },
  );
  it("a voluntary Barrage cancel after the first shot spends exactly one", () => {
    const q = setup();
    q.a.attack("johnnyNailBarrage");
    for (let t = 0; t < 60; t++) q.step(t === 16 ? { pressed: ["dash"] } : {});
    expect(q.s.nails).toBe(9);
    expect(q.s.ammo.spent).toBe(1);
  });
  it("Golden Rectangle costs one nail at the release frame", () => {
    const q = setup();
    q.a.attack("johnnyGoldenDrill");
    q.ticks(20);
    expect(q.s.nails).toBe(10);
    q.step();
    expect(q.s.nails).toBe(9);
    expect(q.s.ammo.spent).toBe(1);
  });
  it.each([false, true])(
    "physical normals remain playable at zero nails, mounted=%s",
    (mounted) => {
      for (const id of [
        "stand_light",
        "stand_medium",
        "stand_heavy",
        "crouch_light",
        "crouch_medium",
        "crouch_heavy",
        "air_light",
        "air_heavy",
      ]) {
        if (mounted && id === "crouch_light") continue;
        const q = setup(mounted);
        q.s.nails = 0;
        expect(q.a.attack(id), id).toBe(true);
        q.ticks(80);
        expect(q.s.ammo.spent, id).toBe(0);
        expect(q.s.nails, id).toBe(0);
        expect(q.s.shots, id).toHaveLength(0);
      }
    },
  );
  it.each([1, -1])(
    "front kick, charge, low hoof, stomp and evasion require no nails, side %s",
    (side) => {
      for (const id of [
        "stand_medium",
        "stand_heavy",
        "crouch_medium",
        "crouch_heavy",
        "johnnyWormhole",
      ]) {
        const q = setup(true, side);
        q.s.nails = 0;
        expect(q.a.attack(id), id).toBe(true);
        q.ticks(80);
        expect(q.s.nails).toBe(0);
        expect(q.s.ammo.spent).toBe(0);
      }
    },
  );
  it("mounted downward shot emits from the elevated hand and spends one unit", () => {
    const q = setup(true);
    q.a.attack("crouch_light");
    q.ticks(9);
    expect(q.s.nails).toBe(10);
    q.step();
    expect(q.s.nails).toBe(9);
    expect(q.s.shots[0].variant).toBe("mounted");
    expect(q.s.shots[0].vy).toBeGreaterThan(0);
    expect(q.s.shots[0].y).toBeLessThan(470);
  });
  it("redirecting a charged nail preserves its ID and does not debit twice", () => {
    const q = setup();
    q.b.x = 1150;
    q.a.input = { ...neutral(), up: true };
    q.a.attack("johnnyNailBullet");
    for (let t = 0; t < 80 && !q.s.tactics.recent.length; t++)
      q.step({ up: t < 10 });
    const id = q.s.tactics.recent[0].nail.id;
    q.s.nails = 0;
    expect(q.a.attack("johnnyTrackingHole")).toBe(true);
    q.ticks(22);
    expect(q.s.shots[0].id).toBe(id);
    expect(q.s.nails).toBe(0);
    expect(q.s.ammo.spent).toBe(1);
    q.ticks(80);
    expect(q.a.attack("johnnyTrackingHole")).toBe(true);
    for(let t=0;t<35;t++)q.step({down:true});expect(q.s.ammo.spent).toBe(1);
  });
  it.each(["classico", "interativo"] as const)(
    "snapshot restore includes emitted ammo and mounted states in %s",
    (mode) => {
      const q = setup(true, 1, mode);
      q.a.attack("johnnyNailBarrage");
      let copy = restore(snapshot(q.m));
      for (let t = 0; t < 150; t++) {
        const input = {
          ...neutral(),
          direction: t < 40 ? (1 as const) : (0 as const),
        };
        q.m.step([input, neutral()]);
        copy.step([input, neutral()]);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
        if (t === 35) copy = restore(snapshot(copy));
      }
      expect(q.s.ammo.spent).toBe(3);
      expect(q.s.nails).toBe(7);
    },
  );
});
