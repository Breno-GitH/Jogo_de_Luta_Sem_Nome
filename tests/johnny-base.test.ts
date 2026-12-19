import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { johnny, johnnyMovement } from "../src/engine/johnny";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { FighterPresentation } from "../src/render/presentation";
import { johnnyAnimations } from "../src/render/johnny-animations";
function setup(side = 1, gap = 220) {
  const m = new Match(
    johnny,
    { training: true, arenaId: "dojo", arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  m.fighters[0].x = side === 1 ? 400 : 880;
  m.fighters[1].x = m.fighters[0].x + gap * side;
  m.fighters[0].facing = side;
  m.fighters[1].facing = -side;
  const step = (a: Partial<InputFrame> = {}, b: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...a },
      { ...neutral(), ...b },
    ]);
  return { m, a: m.fighters[0], b: m.fighters[1], step };
}
describe("Johnny: crawling reference without a superjump", () => {
  it.each([1, -1])(
    "moves forward/back with low push and hurtboxes, facing %s",
    (side) => {
      const { a, step } = setup(side, 400),
        x = a.x;
      for (let n = 0; n < 20; n++) step({ direction: side as 1 | -1 });
      expect((a.x - x) * side).toBeGreaterThan(35);
      expect(a.y).toBe(580);
      expect(a.hurtbox().h).toBeLessThan(80);
      expect(a.pushbox().h).toBeLessThan(60);
      const front = a.x;
      for (let n = 0; n < 20; n++) step({ direction: -side as 1 | -1 });
      expect((front - a.x) * side).toBeGreaterThan(25);
      expect(a.johnny!.assist.phase).toBe("absent");
    },
  );
  it("keeps the ordinary hop below 55px even with repeated down/up and dash inputs", () => {
    const { a, step } = setup(1, 500);
    let minimum = 580,
      landed = false;
    step({ down: true });
    step({ pressed: ["jump"], up: true });
    for (let n = 0; n < 80; n++) {
      step({
        direction: 1,
        up: true,
        down: n % 7 === 0,
        pressed: n % 6 === 0 ? ["jump", "dash"] : [],
      });
      minimum = Math.min(minimum, a.y);
      if (n > 25 && a.y === 580) landed = true;
    }
    expect(580 - minimum).toBeGreaterThan(20);
    expect(580 - minimum).toBeLessThan(55);
    expect(landed).toBe(true);
    expect(a.airChaseTicks).toBe(0);
    expect(johnnyMovement.jump).toBeGreaterThan(-9);
  });
  it.each([1, -1])(
    "grounded burst never launches Johnny, direction %s",
    (direction) => {
      const { a, step } = setup(1, 500);
      step({ direction: direction as 1 | -1, pressed: ["dash"] });
      const ys = [];
      for (let n = 0; n < 24; n++) {
        step({ direction: direction as 1 | -1 });
        ys.push(a.y);
      }
      expect(new Set(ys)).toEqual(new Set([580]));
    },
  );
  it("selects authored crawl, retreat and short-hop clips with stable pivots", () => {
    const { a } = setup(),
      p = new FighterPresentation(johnnyAnimations);
    a.state = "walk";
    a.vx = 2;
    p.tick(a);
    expect(p.animator.clipName).toBe("walkForward");
    a.vx = -2;
    p.tick(a);
    expect(p.animator.clipName).toBe("walkBack");
    a.state = "air";
    a.y = 550;
    a.vy = -3;
    p.tick(a);
    expect(p.animator.clipName).toBe("jumpRise");
    a.vy = 3;
    p.tick(a);
    expect(p.animator.clipName).toBe("jumpFall");
    expect(p.animator.sprite().pivot).toEqual({ x: 128, y: 224 });
  });
});
describe("Johnny base combat and deterministic resources", () => {
  it("never exposes an invisible body hitbox for a nail shot", () => {
    const { a } = setup();
    for (const id of [
      "air_medium",
      "johnnyNailBullet",
    ]) {
      a.setState("idle");
      expect(a.attack(id)).toBe(true);
      a.stateFrame = a.move!.startup;
      expect(a.attackShapes()).toEqual([]);
    }
    expect(a.canStartSpecial("notAJohnnyTechnique")).toBe(false);
  });
  it("clears outgoing shots when the round stops or the owner is KOed", () => {
    for (const ending of ["intro", "ko"]) {
      const { a, m, step } = setup(1,650);
      a.attack("johnnyNailBullet");
      for (let i = 0; i < 13; i++) step();
      expect(a.johnny!.shots.length).toBeGreaterThan(0);
      if (ending === "intro") m.phase = "intro";
      else a.health = 0;
      step();
      expect(a.johnny!.shots).toEqual([]);
    }
  });
  it.each([1, -1])(
    "Nail Bullet requires physical contact and hits once, side %s",
    (side) => {
      const { a, b, m, step } = setup(side);
      const hp = b.health;
      expect(a.attack("johnnyNailBullet")).toBe(true);
      expect(a.johnny!.nails).toBe(10);
      for (let n = 0; n < 5; n++) step();
      expect(b.health).toBe(hp);
      const hits = [];
      for (let n = 0; n < 90; n++) {
        step();
        hits.push(...m.hits.filter((h) => h.attacker === 0));
      }
      expect(b.health).toBe(hp - 46);
      expect(hits).toHaveLength(1);
      expect(a.johnny!.shots).toHaveLength(0);
      expect(a.johnny!.nails).toBe(9);
    },
  );
  it("respects guard and misses targets above the real projectile", () => {
    const defended = setup();
    defended.a.attack("johnnyNailBullet");
    const hp = defended.b.health;
    for (let n = 0; n < 70; n++) defended.step({}, { direction: 1 });
    expect(defended.b.health).toBe(hp);
    const airborne = setup();
    airborne.a.attack("johnnyNailBullet");
    airborne.b.y = 300;
    airborne.b.vy = -8;
    airborne.b.state = "air";
    for (let n = 0; n < 22; n++) airborne.step();
    expect(airborne.b.health).toBe(hp);
  });
  it("uses the actual down-forward input and never substitutes an empty-ammo special for a normal", () => {
    const { a, step } = setup();
    step({ down: true });
    step({ down: true, direction: 1 });
    step({ direction: 1, pressed: ["light"] });
    expect(a.moveId).toBe("johnnyNailBullet");
    expect(a.johnny!.nails).toBe(10);
    a.setState("idle");
    a.buffer.clear();
    a.johnny!.nails = 0;
    step({ down: true });
    step({ down: true, direction: 1 });
    step({ direction: 1, pressed: ["light"] });
    expect(a.state).not.toBe("attack");
    expect(a.johnny!.nails).toBe(0);
    expect(a.attack("crouch_light")).toBe(true);
  });
  it("does not passively regenerate nails", () => {
    const { a, step } = setup();
    a.johnny!.nails = 0;
    for (let n = 0; n < 600; n++) step();
    expect(a.johnny!.nails).toBe(0);
  });
  it.each([false, true])(
    "accepts the tea double tap, release second down = %s",
    (release) => {
      const { a, step } = setup();
      step({ down: true });
      step();
      step();
      step({ down: true });
      if (release) step();
      step({ down: !release, pressed: ["light"] });
      expect(a.moveId).toBe("johnnyTea");
    },
  );
  it("tea benefits happen only at ingestion, interruptions cannot heal, and healing is capped", () => {
    const { a, step } = setup();
    a.health = 600;
    a.johnny!.nails = 2;
    a.attack("johnnyTea");
    for (let n = 0; n < 13; n++) step();
    expect(a.health).toBe(600);
    expect(a.johnny!.nails).toBe(2);
    a.setState("hitstun");
    a.stun = 12;
    for (let n = 0; n < 96; n++) step({nailHeld:true});
    expect(a.health).toBe(600);
    expect(a.johnny!.nails).toBe(2);
    expect(a.canStartSpecial("johnnyTea")).toBe(true);
    a.johnny!.teaCooldown = 0;
    a.attack("johnnyTea");
    for (let n = 0; n < 96; n++) step({nailHeld:true});
    expect(a.johnny!.nails).toBe(8);
    expect(a.health).toBe(639);
    for (let i = 0; i < 5; i++) {
      a.johnny!.teaCooldown = 0;
      a.attack("johnnyTea");
      for (let n = 0; n < 96; n++) step({nailHeld:true});
    }
    expect(a.johnny!.healedThisRound).toBeLessThanOrEqual(
      Math.round(a.data.health * 0.12),
    );
  });
  it.each([
    "stand_light",
    "stand_medium",
    "stand_heavy",
    "crouch_light",
    "crouch_medium",
    "crouch_heavy",
    "air_light",
    "air_medium",
    "air_heavy",
  ])("%s has a timed original clip and finite combat data", (id) => {
    const m = johnny.moves[id],
      clip = johnnyAnimations.clips[id];
    expect(clip.frames).toHaveLength(6);
    expect(clip.sheet).toMatch(/^johnny\//);
    expect(clip.durations!.reduce((s, x) => s + x, 0)).toBe(
      m.startup + m.active + m.recovery,
    );
    expect(m.damage).toBeGreaterThan(0);
  });
  it("releases a real confirmed throw near either wall without leaving grabbed states", () => {
    for (const side of [1, -1]) {
      const { a, b, m, step } = setup(side, 45);
      a.x = side === 1 ? 1100 : 180;
      b.x = a.x + 45 * side;
      a.attack("throw");
      let captured = false;
      for (let n = 0; n < 150; n++) {
        step();
        captured ||= !!m.capture;
      }
      expect(captured).toBe(true);
      expect(m.capture).toBeUndefined();
      expect(["grabbed", "grabbing"]).not.toContain(a.state);
      expect(["grabbed", "grabbing"]).not.toContain(b.state);
      expect(b.health).toBeLessThan(b.data.health);
    }
  });
  it("restores every projectile, resource and partner tick deterministically", () => {
    const { m, a, step } = setup();
    a.attack("johnnyNailBullet");
    for (let n = 0; n < 14; n++) step();
    const copy = restore(snapshot(m));
    expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
    for (let n = 0; n < 220; n++) {
      const input: InputFrame = {
        ...neutral(),
        direction: n < 65 ? 1 : -1,
        pressed: n === 75 ? ["jump"] : [],
      };
      m.step([input, neutral()]);
      copy.step([input, neutral()]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
    }
  });
});
