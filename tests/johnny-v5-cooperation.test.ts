import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { continueJohnnyAssist } from "../src/engine/johnny-assist";
import { johnnyMountedPose } from "../src/render/johnny-horse-animations";

function setup(
  mounted = false,
  side = 1,
  gap = 160,
  mode: "classico" | "interativo" = "classico",
) {
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: mode },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 360 : 920;
  b.x = a.x + gap * side;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const s = a.johnny!;
  if (mounted) {
    s.horse.phase = "mounted";
    s.horse.remaining = 300;
    s.horse.facing = side;
  }
  const step = (i: Partial<InputFrame> = {}, other: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...other },
    ]);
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
describe("Johnny 5.0: physical combat and bounded cooperative visits", () => {
  it("expiry cancels an unfinished physical mount strike and cannot leave a phantom hitbox or spend nails", () => {
    for (const id of [
      "stand_medium",
      "stand_heavy",
      "crouch_heavy",
      "johnnyGoldenTandem",
    ]) {
      const q = setup(true, 1, 100);
      q.s.horse.remaining = 2;
      q.a.attack(id);
      q.ticks(160);
      expect(q.b.health, id).toBe(1000);
      expect(q.s.ammo.spent, id).toBe(0);
      expect(q.a.attackShapes(), id).toEqual([]);
      expect(q.a.state, id).toBe("idle");
      expect(q.s.horse.phase, id).toBe("absent");
    }
  });
  it("a confirmed heavy physically cancels into Nail Shot, but a whiff cannot skip recovery", () => {
    for (const hit of [false, true]) {
      const q = setup(false, 1, hit ? 65 : 500);
      q.a.attack("stand_heavy");
      for (let t = 0; t < 30 && !q.a.connected; t++) q.step();
      expect(q.a.hitConfirmed).toBe(hit);
      expect(q.a.attack("johnnyNailBullet")).toBe(hit);
      if (hit) {
        expect(q.s.ammo.spent).toBe(0);
        q.ticks(30);
        expect(q.s.ammo.spent).toBe(1);
      }
    }
  });
  it.each([1, -1])(
    "zero-ammo ground and mounted physical strikes really damage at contact, side %s",
    (side) => {
      for (const mounted of [false, true])
        for (const id of [
          "stand_light",
          "stand_medium",
          "stand_heavy",
          "crouch_medium",
          "crouch_heavy",
        ]) {
          const q = setup(mounted, side, 65);
          q.s.nails = 0;
          q.a.attack(id);
          let hits = 0;
          for (let t = 0; t < 90; t++) {
            q.step();
            hits += q.m.hits.filter(
              (h) => h.attacker === 0 && !h.blocked,
            ).length;
          }
          expect(hits, `${mounted}/${id}`).toBeGreaterThan(0);
          expect(q.b.health).toBeLessThan(1000);
          expect(q.s.ammo.spent).toBe(0);
        }
    },
  );
  it.each([1, -1])(
    "all nine mounted commands are functional and finite, side %s",
    (side) => {
      for (const id of [
        "johnnyNailBullet",
        "johnnyNailBarrage",
        "johnnyGoldenDrill",
        "johnnyTrackingHole",
        "johnnyWormhole",
        "johnnyCrossfire",
        "johnnyTea",
        "johnnySlowDancer",
        "johnnyGoldenTandem",
      ]) {
        const q = setup(true, side, 260);
        q.a.input = { ...neutral(), direction: side as 1 | -1 };
        expect(q.a.attack(id), id).toBe(true);
        let participating = false,
          projectile = false,
          clip = false;
        for (let t = 0; t < 145; t++) {
          q.step({ direction: t < 35 ? (side as 1 | -1) : 0 });
          participating ||= q.s.assist.riding && q.s.assist.phase === "action";
          projectile ||= q.s.shots.length > 0;
          clip ||= !!johnnyMountedPose(q.a);
        }
        expect(q.a.state, id).not.toBe("attack");
        expect(q.a.state, id).not.toBe("grabbed");
        expect(q.m.capture, id).toBeUndefined();
        expect(clip, id).toBe(true);
        if (
          [
            "johnnyNailBullet",
            "johnnyNailBarrage",
            "johnnyGoldenDrill",
            "johnnyTrackingHole",
            "johnnyCrossfire",
          ].includes(id)
        )
          expect(projectile, id).toBe(true);
        else expect(q.s.ammo.spent, id).toBe(0);
        if (["johnnyCrossfire", "johnnyGoldenTandem"].includes(id))
          expect(participating, id).toBe(true);
        if (["johnnyTea", "johnnySlowDancer"].includes(id))
          expect(q.s.horse.phase).toBe("absent");
      }
    },
  );
  it("a visit performs only two explicitly requested actions without replacing launched balls", () => {
    const q = setup(false, 1, 300);
    q.a.attack("johnnyGoldenTandem");
    q.ticks(4);q.step({pressed:["medium"]});
    q.ticks(35);
    const launched = q.s.powers.balls.find(
        (b) => b.phase !== "available" && b.phase !== "windup",
      )!,
      identity = launched.cast,
      phase = launched.phase;
    expect(q.s.assist.actions).toBe(1);
    expect(continueJohnnyAssist(q.a, "transfer")).toBe(true);
    expect(launched.cast).toBe(identity);
    expect(launched.phase).toBe(phase);
    for (
      let t = 0;
      t < 45 && q.s.assist.phase === "action" && q.s.assist.tick < 22;
      t++
    )
      q.step();
    expect(continueJohnnyAssist(q.a, "recoil")).toBe(false);
    expect(q.s.assist.actions).toBe(2);
    q.ticks(22);
    expect(continueJohnnyAssist(q.a, "transfer")).toBe(false);
    q.ticks(100);
    expect(q.s.assist.phase).toBe("absent");
    expect(q.s.powers.balls).toHaveLength(2);
    expect(q.s.powers.balls.every((b) => b.phase === "available")).toBe(true);
  });
  it("Muscle Control requires an actual unblocked Steel Ball hit and ends with ordinary hitstun", () => {
    for (const blocked of [false, true]) {
      const q = setup(false, 1, 190);
      q.a.attack("johnnyGoldenTandem");
      let seen = false;
      for (let t = 0; t < 100; t++) {
        q.step(
          t === 5 ? { down: true, pressed: ["light"] } : {},
          blocked ? { direction: 1 } : {},
        );
        seen ||= !!q.s.tactics.muscle;
        expect(q.b.state).not.toBe("grabbed");
      }
      expect(seen).toBe(!blocked);
      expect(q.s.tactics.muscle).toBeNull();
      expect(q.b.state).not.toBe("hitstun");
      expect(q.s.nails).toBe(10);
    }
  });
  it("Glide fires a paid nail during its planned cancel and keeps a finite recovery", () => {
    const q = setup(false, 1, 450),
      start = q.a.x;
    q.step({ down: true, direction: -1, pressed: ["dash"] });
    q.ticks(8);
    q.step({ pressed: ["light"] });
    expect(q.a.moveId).toBe("johnnyNailBullet");
    expect(q.s.nails).toBe(10);
    q.ticks(14);
    expect(q.s.nails).toBe(9);
    expect(q.s.ammo.spent).toBe(1);
    expect(q.a.x).toBeLessThan(start);
    q.ticks(60);
    expect(q.s.tactics.glide.active).toBe(false);
    expect(q.a.state).toBe("idle");
  });
  it("mounted Tea does not freeze a damage reaction during the dismount", () => {
    const q = setup(true);
    q.a.attack("johnnyTea");
    q.ticks(4);
    q.a.setState("hitstun");
    q.a.stun = 30;
    q.ticks(8);
    expect(q.a.stun).toBeLessThan(30);
    expect(q.s.reload.phase).toBe("off");
    q.ticks(90);
    expect(q.a.state).not.toBe("hitstun");
    expect(q.s.ammo.spent).toBe(0);
  });
  it.each(["classico", "interativo"] as const)(
    "snapshot restores the same multi-action visit and recovery in %s",
    (mode) => {
      const q = setup(false, 1, 160, mode);
      q.a.attack("johnnyGoldenTandem");
      q.ticks(33);
      let copy = restore(snapshot(q.m));
      for (let t = 0; t < 180; t++) {
        const frame = {
          ...neutral(),
          pressed:
            t === 0 ? ["light" as const] : t === 25 ? ["medium" as const] : [],
          down: t === 25,
        };
        q.m.step([frame, neutral()]);
        copy.step([frame, neutral()]);
        expect(hashState(snapshot(q.m))).toBe(hashState(snapshot(copy)));
        if (t === 55) copy = restore(snapshot(copy));
      }
      expect(q.s.assist.phase).toBe("absent");
      expect(q.m.cinematicActive).toBe(false);
    },
  );
});
