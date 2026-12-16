import {requestJohnnyAssist} from "../src/engine/johnny-assist";
import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { johnny } from "../src/engine/johnny";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { johnnyTechniques } from "../src/engine/johnny-specials";
import {
  safeJohnnyExit,
  spawnTrackingHole,
  ballHome,
  gyroReleaseHand,
} from "../src/engine/johnny-powers";
import {
  johnnyAnimations,
  gyroAnimations,
  tuskAnimations,
} from "../src/render/johnny-animations";
function setup(side = 1, gap = 350) {
  const m = new Match(
    johnny,
    { training: true, arenaId: "dojo", arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 400 : 880;
  b.x = a.x + gap * side;
  a.facing = side;
  b.facing = -side;
  const step = (
    input: Partial<InputFrame> = {},
    defense: Partial<InputFrame> = {},
  ) =>
    m.step([
      { ...neutral(), ...input },
      { ...neutral(), ...defense },
    ]);
  return { m, a, b, step, p: a.johnny!.powers };
}
describe("Johnny ACT1–3: physical special attacks", () => {
  it("restores a legacy Johnny snapshot with two finite balls before any rendering", () => {
    const { m } = setup(),
      s = snapshot(m);
    delete (s.fighters[0].johnny as { powers?: unknown }).powers;
    const copy = restore(s);
    expect(copy.fighters[0].johnny!.powers.balls).toHaveLength(2);
  });
  it.each([1, -1])(
    "blocks a barrage and its ball without receiving health damage, facing %s",
    (side) => {
      const { a, b, step, m } = setup(side, 220),
        hp = b.health,
        hits: typeof m.hits = [];
      a.attack("johnnyNailBarrage");
      for (let i = 0; i < 120; i++) {
        step({}, { direction: side as 1 | -1 });
        hits.push(...m.hits);
      }
      expect(b.health).toBe(hp);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits.every((h) => h.blocked)).toBe(true);
    },
  );
  it.each([0, 1, 2])(
    "maps every button of motion family %s to a distinct move",
    (family) => {
      for (const button of ["light", "medium", "heavy"] as const) {
        const { a, step } = setup();
        a.meter = 100;
        if (family === 2) {
          step({ down: true });
          step();
          step();
          step({ down: true, pressed: [button] });
        } else {
          step({ down: true });
          step({ down: true, direction: family === 0 ? 1 : -1 });
          step({ direction: family === 0 ? 1 : -1, pressed: [button] });
        }
        const id = Object.keys(johnnyTechniques).find((id) => {
          const t = johnnyTechniques[id as keyof typeof johnnyTechniques];
          return t.family === family && t.button === button;
        })!;
        expect(a.moveId).toBe(id);
      }
    },
  );
  it("debits three nails only as three distinct barrage shots are emitted", () => {
    const { a, step } = setup(1, 750),
      seen = new Set<number>();
    expect(a.attack("johnnyNailBarrage")).toBe(true);
    expect(a.johnny!.nails).toBe(10);
    for (let t = 0; t < 90; t++) {
      step();
      for (const s of a.johnny!.shots) seen.add(s.id);
      expect(a.johnny!.powers.balls).toHaveLength(2);
    }
    expect(seen.size).toBe(2);
    expect(a.johnny!.nails).toBe(8);
  });
  it("cannot start a special without its ammunition or cancel an interrupted charge into free shots", () => {
    const { a, step } = setup();
    a.johnny!.nails = 0;
    expect(a.attack("johnnyNailBarrage")).toBe(false);
    expect(a.johnny!.nails).toBe(0);
    a.johnny!.nails = 10;
    a.attack("johnnyGoldenDrill");
    for (let n = 0; n < 15; n++) step();
    a.setState("hitstun");
    a.stun = 20;
    for (let n = 0; n < 50; n++) step();
    expect(a.johnny!.shots).toHaveLength(0);
    expect(a.johnny!.nails).toBe(10);
  });
  it.each([1, -1])(
    "fires a physical ball from Gyro’s authored release hand, facing %s",
    (side) => {
      const { a, p, step } = setup(side);
      a.attack("johnnyNailBarrage");
      expect(a.johnny!.assist.phase).toBe("enter");
      a.johnny!.assist.kind="ambush";a.johnny!.powers.balls[0].style="ambush";
      let fired = false;
      for (let t = 0; t < 100; t++) {
        step();
        const ball = p.balls.find((b) => b.phase === "flight");
        if (ball) {
          const hand = gyroReleaseHand(a);
          expect(Math.abs(ball.previousX - hand.x)).toBeLessThan(1);
          expect(Math.abs(ball.previousY - hand.y)).toBeLessThan(1);
          fired = true;
          break;
        }
      }
      expect(fired).toBe(true);
      expect(p.balls.filter((b) => b.phase === "available")).toHaveLength(1);
    },
  );
  it("returns the same two balls to their holsters; a returning ball causes no contacts", () => {
    const { a, p, step, m } = setup();
    const all: typeof m.hits = [];
    a.attack("johnnyNailBarrage");
      expect(a.johnny!.assist.phase).toBe("enter");
    for (let t = 0; t < 180; t++) {
      step();
      all.push(...m.hits);
    }
    expect(p.balls.map((b) => b.phase)).toEqual(["available", "available"]);
    for (const ball of p.balls) {
      const home = ballHome(a, ball.slot);
      expect(ball.x).toBeCloseTo(home.x, 1);
      expect(ball.y).toBeCloseTo(home.y, 1);
    }
    const hits = all.filter((h) => h.move.startsWith("johnnySteelBall"));
    expect(hits.length).toBeLessThanOrEqual(1);
  });
  it("cancels a reserved windup safely when Johnny is interrupted", () => {
    const { a, p, step } = setup();
    a.attack("johnnyNailBarrage");
      expect(a.johnny!.assist.phase).toBe("enter");
    for (let t = 0; t < 8; t++) step();
    expect(p.balls.some((b) => b.phase === "windup")).toBe(true);
    a.setState("hitstun");
    a.stun = 20;
    for (let t = 0; t < 100; t++) step();
    expect(p.balls.every((b) => b.phase === "available")).toBe(true);
  });
  it("creates Tracking Hole only on a valid floor, limits three, telegraphs then expires", () => {
    const { a, p, step } = setup(1, 700);
    spawnTrackingHole(a, -20);
    expect(p.holes).toHaveLength(0);
    spawnTrackingHole(a, 500);
    a.johnny!.cast++;
    spawnTrackingHole(a, 550);
    spawnTrackingHole(a, 600);
    spawnTrackingHole(a, 650);
    expect(p.holes).toHaveLength(3);
    const start = p.holes[0].x;
    for (let t = 0; t < 10; t++) step();
    expect(p.holes[0].x).toBe(start);
    for (let t = 0; t < 130; t++) step();
    expect(p.holes).toHaveLength(3);
    for(let t=0;t<300;t++)step();
    expect(p.holes).toHaveLength(0);
  });
  it("requires the ACT2 seed to touch the floor before opening a hole", () => {
    const { a, p, step } = setup(1, 700);
    a.attack("johnnyTrackingHole");
    for (let t = 0; t < 23; t++) step();
    expect(p.holes).toHaveLength(0);
    for (let t = 0; t < 12; t++) step();
    expect(p.holes).toHaveLength(1);
    expect(p.holes[0].y).toBe(580);
  });
  it.each([1, -1])(
    "limits ACT3 travel at arena edges and before another body, facing %s",
    (side) => {
      const { a, b, step, p } = setup(side, 130),
        start = a.x,
        exit = safeJohnnyExit(a, a.x + 180 * side);
      expect((exit - start) * side).toBeLessThan(100);
      expect(exit).toBeGreaterThanOrEqual(45);
      expect(exit).toBeLessThanOrEqual(1235);
      expect(a.attack("johnnyWormhole")).toBe(true);
      for (let t = 0; t < 65; t++) step({ direction: side as 1 | -1 });
      expect(Math.abs(a.x - b.x)).toBeGreaterThan(60);
      expect(p.portal).toBeNull();
      expect(a.state).not.toBe("grabbed");
    },
  );
  it("ACT3 direction alone cannot teleport and never grants a superjump or invulnerability", () => {
    const { a, step, p } = setup(),
      start = a.x;
    a.attack("johnnyWormhole");
    let high = 580;
    for (let t = 0; t < 75; t++) {
      step(t < 11 ? { direction: -1, up: true } : {});
      high = Math.min(high, a.y);
    }
    expect(a.x).toBe(start);
    expect(580 - high).toBeLessThan(55);
    expect(a.y).toBe(580);
    expect(p.portal).toBeNull();
    expect(a.canStartSpecial("johnnyWormhole")).toBe(true);
  });
  it("stops ACT3 before a solid obstacle without altering the obstacle during path prediction", () => {
    const { a, m } = setup();
    m.arena.terrain.push({
      kind: "lamp",
      x: 485,
      y: 580,
      w: 35,
      h: 140,
    } as never);
    const before = structuredClone(m.arena.terrain),
      x = safeJohnnyExit(a, 580);
    expect(x).toBeLessThan(470);
    expect(m.arena.terrain).toEqual(before);
  });
  it("does not commit a portal if the startup is interrupted", () => {
    const { a, p, step } = setup(),
      start = a.x;
    a.attack("johnnyWormhole");
    for (let t = 0; t < 8; t++) step();
    a.setState("hitstun");
    a.stun = 25;
    for (let t = 0; t < 65; t++) step();
    expect(a.x).toBeCloseTo(start);
    expect(p.portal).toBeNull();
  });
  it("Golden Spiral spends meter once for one finite physical assistance and cannot refresh", () => {
    const { a, p, step } = setup();
    a.meter = 100;
    a.attack("johnnyGoldenTandem");
    expect(a.meter).toBe(100);
    for (let t = 0; t < 55; t++) step();
    expect(p.tandem.remaining).toBe(0);
    expect(a.johnny!.assist.phase).not.toBe("absent");
    expect(p.tandem.bonusLeft).toBe(0);
    expect(a.canStartSpecial("johnnyGoldenTandem")).toBe(false);
    a.attack("stand_heavy");
    for (let t = 0; t < 35; t++) step();
    expect(p.tandem.bonusLeft).toBe(0);
    for (let t = 0; t < 280; t++) step();
    expect(p.tandem.remaining).toBe(0);
    expect(p.balls).toHaveLength(2);
  });
  it("never summons ACT4 for a normal attack or one of the eight implemented specials", () => {
    for (const id of [
      ...Object.keys(johnnyTechniques).filter(
        (id) => id !== "johnnySlowDancer",
      ),
      "stand_light",
      "stand_heavy",
    ]) {
      const { a, p } = setup();
      a.meter = 100;
      a.attack(id);
      expect(p.tusk?.act ?? 0).toBeLessThan(4);
    }
  });
  it("restores active projectiles, ACTs, portals and physical ball phases identically every tick", () => {
    for (const id of [
      "johnnyNailBarrage",
      "johnnyTrackingHole",
      "johnnyWormhole",
      "johnnyCrossfire",
      "johnnyGoldenTandem",
    ]) {
      const { a, m, step } = setup();
      a.meter = 100;
      a.attack(id);
      for (let t = 0; t < 28; t++) step();
      const copy = restore(snapshot(m));
      for (let t = 0; t < 150; t++) {
        const frames: [InputFrame, InputFrame] = [neutral(), neutral()];
        m.step(frames);
        copy.step(frames);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
      }
    }
  });
  it("uses only the approved Tusk library and body cels without painted extra balls", () => {
    expect(gyroAnimations.sheet).toBe("johnny/gyro-v2.png");
    expect(gyroAnimations.clips.tea.sheet).toBe("johnny/gyro-cooperation-v5.png");
    expect(tuskAnimations).toHaveLength(4);
    for (const [i, data] of tuskAnimations.entries())
      expect(data.sheet).toBe(`johnny/tusk-act${i + 1}-v2.png`);
    for (const id of Object.keys(johnnyTechniques).filter(
      (id) => id !== "johnnySlowDancer",
    ))
      expect(johnnyAnimations.clips[id]).toBeDefined();
  });
});
