import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { johnny } from "../src/engine/johnny";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { requestJohnnyAssist } from "../src/engine/johnny-assist";
import { canJohnnyFollow } from "../src/engine/johnny-combos";
import {
  johnnySuperActions,
  johnnySuperBeats,
} from "../src/engine/johnny-scene-data";
import { johnnyScene } from "../src/engine/johnny-scenes";
import { snapshot, restore, hashState } from "../src/engine/state";
import { Bot } from "../src/engine/bot";

function setup(side = 1, gap = 200) {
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
  a.meter = 100;
  const step = (i: Partial<InputFrame> = {}, rival: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...rival },
    ]);
  const ticks = (n: number, i: Partial<InputFrame> = {}) => {
    for (let k = 0; k < n; k++) step(i);
  };
  return { m, a, b, step, ticks, s: a.johnny!, p: a.johnny!.powers };
}
describe("Johnny 3.0: directional nails and manual strategic assistance", () => {
  it.each([1, -1])(
    "a missed whirling setup can be punished by a low attack during recovery, side %s",
    (side) => {
      const q = setup(side, 90);
      q.a.attack("johnnyGoldenTandem");
      let punished = false;
      for (let t = 0; t < 90; t++) {
        const recovering =
          q.a.state === "attack" &&
          q.a.moveId === "johnnyGoldenTandem" &&
          q.a.stateFrame > 32;
        q.step({}, { down: true, pressed: t === 40 ? ["medium"] : [] });
        if (q.a.health < 980 && recovering) punished = true;
      }
      expect(punished).toBe(true);
      expect(q.s.assist.phase).toBe("absent");
    },
  );
  it.each([-1, 0, 1])(
    "Nail Shot direction %s is chosen by input, costs one nail and does not call Gyro",
    (aim) => {
      const q = setup(1, 650);
      q.a.input = { ...neutral(), up: aim < 0, down: aim > 0 };
      expect(q.a.attack("johnnyNailBullet")).toBe(true);
      let velocity: number | undefined;
      for (let i = 0; i < 20; i++) {
        q.step({ up: aim < 0, down: aim > 0 });
        if (q.s.shots[0]) {
          velocity = q.s.shots[0].vy;
          break;
        }
      }
      expect(velocity).toBeDefined();
      expect(Math.sign(velocity!)).toBe(aim);
      expect(q.s.nails).toBe(9);
      expect(q.s.assist.phase).toBe("absent");
    },
  );
  it.each([-1, 0, 1])(
    "Barrage variation %s changes only the third actual nail",
    (aim) => {
      const q = setup(1, 650),
        shots = new Map<number, number>();
      q.a.input = { ...neutral(), up: aim < 0, down: aim > 0 };
      q.a.attack("johnnyNailBarrage");
      for (let i = 0; i < 50; i++) {
        q.step({ up: aim < 0, down: aim > 0 });
        for (const n of q.s.shots) if (!shots.has(n.id)) shots.set(n.id, n.vy);
      }
      const values = [...shots.values()];
      expect(values).toHaveLength(3);
      expect(values.slice(0, 2)).toEqual([0, 0]);
      expect(Math.sign(values[2])).toBe(aim);
      expect(q.s.nails).toBe(7);
      expect(q.s.assist.phase).toBe("absent");
    },
  );
  it.each([1, -1])(
    "manual Ricochet bends one existing nail without creating an extra hit or projectile, side %s",
    (side) => {
      const q = setup(side, 400),
        ids = new Set<number>(),
        redirected = new Set<number>(),
        hits: string[] = [];
      q.a.attack("johnnyNailBarrage");
      for (let t = 0; t < 110; t++) {
        q.step(t === 5 ? { pressed: ["medium"] } : {});
        for (const n of q.s.shots) {
          ids.add(n.id);
          if (n.redirected) {
            redirected.add(n.id);
            expect(n.vy).not.toBe(0);
          }
        }
        hits.push(...q.m.hits.map((h) => h.move));
      }
      expect(ids.size).toBe(3);
      expect(redirected.size).toBe(1);
      expect(q.s.tactics.redirects).toBe(1);
      expect(hits.some((h) => h.startsWith("johnnySteelBall:"))).toBe(false);
      expect(q.p.balls).toHaveLength(2);
      expect(q.s.nails).toBe(7);
      expect(q.m.cinematicActive).toBe(false);
    },
  );
  it("Barrage has a deliberate partial-cancel window and does not refund spent ammunition", () => {
    const q = setup(1, 650),
      seen = new Set<number>();
    q.a.attack("johnnyNailBarrage");
    for (let t = 0; t < 60; t++) {
      q.step(t === 21 ? { pressed: ["dash"] } : {});
      for (const n of q.s.shots) seen.add(n.id);
    }
    expect(seen.size).toBe(1);
    expect(q.s.nails).toBe(9);
    expect(q.a.state).not.toBe("attack");
  });
  it.each(["guard", "angle", "pierce", "confirm"] as const)(
    "Spin Transfer supplies only the selected %s property to the next precision nail",
    (property) => {
      const q = setup(1, 400);
      q.a.attack("johnnyGoldenDrill");
      let found: string | undefined;
      for (let t = 0; t < 45; t++) {
        q.step(
          t === 5
            ? {
                pressed: ["light"],
                up: property === "angle",
                down: property === "confirm",
                direction: property === "pierce" ? -1 : 0,
              }
            : property === "pierce" && t > 5 && t < 10
              ? { direction: -1 }
              : {},
        );
        const shot = q.s.shots.find((n) => n.kind === "drill");
        if (shot) {
          found = shot.property;
          if (property === "angle") expect(shot.vy).toBeLessThan(0);
          else expect(shot.vy).toBe(0);
          break;
        }
      }
      expect(found).toBe(property);
      expect(q.s.tactics.transfer).toBeNull();
      expect(q.s.nails).toBe(9);
      expect(q.a.meter).toBe(92);
    },
  );
  it("the confirm property opens one manual continuation on physical contact", () => {
    const q = setup(1, 200);
    q.a.attack("johnnyGoldenDrill");
    let hit = false;
    for (let t = 0; t < 75; t++) {
      q.step(t === 5 ? { pressed: ["light"], down: true } : {});
      if (q.m.hits.some((h) => h.move === "johnnyGoldenDrill")) {
        hit = true;
        expect(canJohnnyFollow(q.a, "light")).toBe(true);
        expect(q.a.attack("stand_light")).toBe(true);
        break;
      }
    }
    expect(hit).toBe(true);
    expect(q.s.combo.used).toBe(true);
    expect(q.b.state).not.toBe("grabbed");
  });
  it("Wormhole Nails reuses a recent missed nail even at zero ammo, once, with a visible delay", () => {
    const q = setup(1, 650);
    q.a.input = { ...neutral(), up: true };
    q.a.attack("johnnyNailBullet");
    let id = 0;
    for (let t = 0; t < 80 && !q.s.tactics.recent.length; t++) {
      q.step();
      if (q.s.shots[0]) id = q.s.shots[0].id;
    }
    expect(q.s.tactics.recent.length).toBeGreaterThan(0);
    q.s.nails = 0;
    expect(q.a.attack("johnnyTrackingHole")).toBe(true);
    expect(q.s.tactics.echoes[0].nail.id).toBe(id);
    expect(q.s.shots).toHaveLength(0);
    q.ticks(12);
    expect(q.s.shots).toHaveLength(0);
    q.ticks(2);
    expect(q.s.shots).toHaveLength(1);
    expect(q.s.shots[0].id).toBe(id);
    expect(q.s.shots[0].redirected).toBe(true);
    q.ticks(75);
    expect(q.s.nails).toBe(0);
    expect(q.s.tactics.redirects).toBe(1);
    expect(q.a.attack("johnnyTrackingHole")).toBe(false);
  });
  it("no original nail means no free Wormhole projectile at zero ammunition", () => {
    const q = setup();
    q.s.nails = 0;
    expect(q.a.attack("johnnyTrackingHole")).toBe(false);
    q.ticks(80);
    expect(q.s.shots).toHaveLength(0);
    expect(q.s.tactics.echoes).toHaveLength(0);
    expect(q.b.health).toBe(1000);
  });
  it("a fresh ACT2 seed is consumed once and its telegraphed hole ejects one real nail", () => {
    const q = setup(1, 600),
      ids = new Set<number>();
    q.a.attack("johnnyTrackingHole");
    let hole = false,
      echo = false;
    for (let t = 0; t < 90; t++) {
      q.step();
      hole ||= q.p.holes.length > 0;
      echo ||= q.s.tactics.echoes.length > 0;
      for (const n of q.s.shots) ids.add(n.id);
    }
    expect(hole && echo).toBe(true);
    expect(ids.size).toBe(1);
    expect(q.s.nails).toBe(9);
    expect(q.s.tactics.redirects).toBe(1);
  });
  it("a solid obstacle denies a redirected exit and never grants a zero-cost fallback nail", () => {
    const q = setup(1, 650);
    q.a.input = { ...neutral(), up: true };
    q.a.attack("johnnyNailBullet");
    q.ticks(45);
    q.s.nails = 0;
    q.m.arena.terrain.push({
      kind: "lamp",
      x: 470,
      y: 580,
      w: 40,
      h: 145,
    } as never);
    expect(q.a.attack("johnnyTrackingHole")).toBe(false);
    expect(q.s.tactics.echoes).toHaveLength(0);
    expect(q.s.nails).toBe(0);
  });
  it("Wormhole Mark is a physical thrown ball placing a finite valid surface marker", () => {
    const q = setup(1, 400);
    q.a.attack("johnnyTrackingHole");
    let flight = false;
    for (let t = 0; t < 70; t++) {
      q.step(t === 5 ? { pressed: ["medium"] } : {});
      flight ||= q.p.balls.some(
        (b) => b.style === "mark" && b.phase === "flight",
      );
    }
    expect(flight).toBe(true);
    expect(q.s.tactics.mark).not.toBeNull();
    expect(q.s.tactics.mark!.x).toBeGreaterThan(q.a.x);
    expect(q.s.tactics.mark!.life).toBeLessThan(160);
    q.ticks(170);
    expect(q.s.tactics.mark).toBeNull();
  });
  it.each([1, -1])(
    "neutral ACT3 uppercut confirms locally, while a distant opponent is safe, side %s",
    (side) => {
      for (const gap of [110, 500]) {
        const q = setup(side, gap);
        q.a.attack("johnnyWormhole");
        let hits = 0;
        for (let t = 0; t < 65; t++) {
          q.step();
          hits += q.m.hits.filter((h) =>
            h.move.startsWith("johnnyUppercut:"),
          ).length;
          expect(q.m.cinematicActive).toBe(false);
          expect(q.b.state).not.toBe("grabbed");
        }
        expect(hits).toBe(gap === 110 ? 1 : 0);
        expect(q.p.portal).toBeNull();
      }
    },
  );
  it("uppercut can manually call a faster launcher, without an automatic follow-up", () => {
    const q = setup(1, 110);
    q.a.attack("johnnyWormhole");
    for (let t = 0; t < 40 && !q.s.tactics.upper?.hit; t++) q.step();
    expect(q.s.tactics.upper?.hit).toBe(true);
    expect(q.s.assist.phase).toBe("absent");
    q.step({ pressed: ["medium"] });
    while (q.m.hitstop > 0) q.step();
    q.step();
    expect(q.s.assist.kind).toBe("launcher");
    expect(q.s.assist.coordinated).toBe(true);
    let ballHit = false;
    for (let t = 0; t < 55; t++) {
      q.step();
      if (q.m.hits.some((h) => h.move.startsWith("johnnySteelBall:"))) {
        ballHit = true;
        expect(q.b.combo).toBeGreaterThanOrEqual(2);
      }
    }
    expect(ballHit).toBe(true);
  });
  it.each([1, -1])(
    "Nail Glide moves a short distance, keeps the low body and cannot cross the opponent, side %s",
    (side) => {
      const q = setup(side, 100),
        x = q.a.x;
      q.step({ down: true, direction: side as 1 | -1, pressed: ["dash"] });
      expect(q.a.moveId).toBe("johnnyNailGlide");
      expect(q.a.meter).toBe(94);
      for (let t = 0; t < 40; t++) {
        q.step();
        expect(q.a.y).toBe(580);
        expect((q.b.x - q.a.x) * side).toBeGreaterThan(60);
      }
      expect(Math.abs(q.a.x - x)).toBeLessThan(90);
      expect(q.s.tactics.glide.active).toBe(false);
      expect(q.s.tactics.glide.cooldown).toBeGreaterThan(0);
    },
  );
  it("Glide is stopped by a solid obstacle, and cannot activate during hitstun", () => {
    const q = setup();
    q.m.arena.terrain.push({
      kind: "lamp",
      x: 460,
      y: 580,
      w: 40,
      h: 150,
    } as never);
    q.step({ down: true, direction: 1, pressed: ["dash"] });
    q.ticks(40);
    expect(q.a.x).toBeLessThan(440);
    const r = setup();
    r.a.setState("hitstun");
    r.a.stun = 40;
    r.step({ down: true, direction: -1, pressed: ["dash"] });
    expect(r.s.tactics.glide.active).toBe(false);
    expect(r.a.meter).toBe(100);
  });
  it("Whirling Steel Ball occupies a bounded region, has at most two physical pulses and then returns", () => {
    const q = setup(1, 180),
      contacts: string[] = [],
      centers = new Set<number>();
    q.a.attack("johnnyCrossfire");
    let orbit = false;
    for (let t = 0; t < 220; t++) {
      q.step(t > 85 ? { direction: -1 } : {});
      for (const ball of q.p.balls)
        if (ball.phase === "orbit") {
          orbit = true;
          centers.add(ball.zoneX);
          expect(Math.abs(ball.x - ball.zoneX)).toBeLessThanOrEqual(23);
        }
      contacts.push(
        ...q.m.hits
          .filter((h) => h.move.startsWith("johnnyWhirl:"))
          .map((h) => h.move),
      );
    }
    expect(orbit).toBe(true);
    expect(centers.size).toBe(1);
    expect(contacts.length).toBeGreaterThan(0);
    expect(contacts.length).toBeLessThanOrEqual(2);
    expect(new Set(contacts).size).toBe(contacts.length);
    expect(q.p.balls.every((b) => b.phase === "available")).toBe(true);
    expect(q.s.assist.phase).toBe("absent");
    expect(q.s.nails).toBe(8);
  });
  it("a distant victim never takes damage from a whirling zone", () => {
    const q = setup(1, 400);
    q.a.attack("johnnyCrossfire");
    q.s.nails=0;
    q.ticks(190);
    expect(q.b.health).toBe(1000);
  });
  it.each([false, true])(
    "Twisting Recoil moves the opponent only on a real contact, blocked=%s",
    (blocked) => {
      const q = setup(1, 90),
        start = q.b.x;
      q.step({ direction: -1, pressed: ["dash"] });
      let contact = false;
      for (let t = 0; t < 60; t++) {
        q.step({}, blocked ? { direction: 1, down: true } : {});
        contact ||= q.m.hits.some((h) =>
          h.move.startsWith("johnnySpinRecoil:"),
        );
      }
      expect(contact).toBe(true);
      expect(q.b.x).toBeGreaterThan(start);
      expect(q.b.health).toBe(blocked ? 1000 : 982);
      expect(q.s.nails).toBe(10);
    },
  );
  it("Double Steel Balls reserves the same two bodies and launches at separate times", () => {
    const q = setup(1, 400),
      released = new Map<number, number>();
    q.a.attack("johnnyCrossfire");
    for (let t = 0; t < 90; t++) {
      q.step(t === 5 ? { pressed: ["heavy"] } : {});
      for (const ball of q.p.balls)
        if (ball.phase === "flight" && !released.has(ball.slot))
          released.set(ball.slot, t);
      expect(q.p.balls).toHaveLength(2);
    }
    expect(released.size).toBe(2);
    expect(
      Math.abs(released.get(0)! - released.get(1)!),
    ).toBeGreaterThanOrEqual(15);
  });
  it("Golden Guard consumes one correctly timed eligible projectile and provides no passive immunity", () => {
    const q = setup();
    q.step({ direction: -1, pressed: ["dash"] });
    q.step({ direction: -1, pressed: ["medium"] });
    for (
      let t = 0;
      t < 35 && !(q.s.assist.phase === "action" && q.s.assist.tick >= 8);
      t++
    )
      q.step();
    expect(q.s.assist.kind).toBe("guard");
    const knife = (id: number) => ({
      id,
      owner: 1,
      move: "knife",
      x: q.s.gyro.x + 35,
      y: q.s.gyro.y - 80,
      previousX: q.s.gyro.x + 35,
      previousY: q.s.gyro.y - 80,
      vx: -10,
      vy: 0,
      facing: -1,
      age: 0,
      life: 40,
      sprite: 0,
      damage: 20,
      stun: 14,
      blockstun: 10,
    });
    q.m.projectiles.push(knife(1), knife(2));
    q.step();
    expect(q.s.tactics.guards).toBe(1);
    expect(q.m.projectiles.length).toBe(1);
    q.ticks(30);
    expect(q.s.tactics.guards).toBe(1);
    expect(q.s.assist.phase).not.toBe("action");
  });
  it("more than one assistance cannot start and interruptions cancel unpublished attacks", () => {
    const q = setup();
    expect(requestJohnnyAssist(q.a, "launcher")).toBe(true);
    expect(requestJohnnyAssist(q.a, "double")).toBe(false);
    q.a.setState("hitstun");
    q.a.stun = 50;
    q.ticks(70);
    expect(q.b.health).toBe(1000);
    expect(q.p.balls.every((b) => b.phase === "available")).toBe(true);
  });
  it.each([
    "johnnyNailBarrage",
    "johnnyGoldenDrill",
    "johnnyTrackingHole",
    "johnnyCrossfire",
  ])("BOT manually chooses the contextual assistance for %s", (id) => {
    const q = setup(1, 270),
      bot = new Bot("hard", 3417, 0);
    q.a.attack(id);
    q.ticks(5);
    const input = bot.sample(q.m);
    expect(input.pressed.length).toBe(1);
    q.step(input);
    expect(q.s.assist.phase).toBe("enter");
    expect(q.a.meter).toBe(100-(q.a.data.specialMoves?.[id]?.cost??0)-8);
  });
  it.each(["ko", "roundEnd"])(
    "all unfinished tactics are cleared safely on %s",
    (reason) => {
      const q = setup(1, 400);
      q.a.attack("johnnyTrackingHole");
      q.ticks(5, { pressed: ["medium"] });
      q.ticks(65);
      q.s.tactics.transfer = { property: "guard", life: 60 };
      q.s.tactics.glide.active = true;
      if (reason === "ko") q.a.health = 0;
      else q.m.phase = "roundEnd";
      q.step();
      expect(q.s.tactics.mark).toBeNull();
      expect(q.s.tactics.transfer).toBeNull();
      expect(q.s.tactics.echoes).toHaveLength(0);
      expect(q.s.tactics.upper).toBeNull();
      expect(q.s.tactics.glide.active).toBe(false);
      expect(q.b.state).not.toBe("grabbed");
    },
  );
});

describe("Johnny 3.0: authored beatdown and deterministic simulation", () => {
  it("has distinct full-body actions and a finite damage budget, rather than more damage per visual punch", () => {
    expect(
      new Set(johnnySuperActions.map((a) => a.clip)).size,
    ).toBeGreaterThanOrEqual(16);
    expect(johnnySuperActions.length).toBeGreaterThanOrEqual(24);
    expect(johnnySuperBeats.reduce((n, b) => n + b.damage, 0)).toBe(335);
    expect(johnnySuperBeats).toHaveLength(10);
    expect(new Set(johnnySuperBeats.map((b) => b.at)).size).toBe(10);
  });
  it.each([1, -1])(
    "full Super has escalating phases, finite unique impacts and safe release, side %s",
    (side) => {
      const q = setup(side, 110),
        phases = new Set<string>(),
        impacts: string[] = [];
      q.step({ pressed: ["ultimate"] });
      let frames = 0;
      for (; frames < 440; frames++) {
        q.step();
        const s = johnnyScene(q.m);
        if (s) phases.add(s.phase);
        impacts.push(
          ...q.m.hits
            .filter((h) => h.move.startsWith("johnnySuper:"))
            .map((h) => h.move),
        );
        if (q.s.lastSuper) break;
      }
      for (const p of [
        "spin",
        "nail",
        "reveal",
        "upper",
        "ora",
        "heavy",
        "ora2",
        "thanks",
        "rotation",
        "release",
      ])
        expect(phases.has(p)).toBe(true);
      expect(frames).toBeGreaterThanOrEqual(300);
      expect(frames).toBeLessThanOrEqual(420);
      expect(q.s.lastSuper?.damage).toBe(335);
      expect(impacts).toHaveLength(10);
      expect(new Set(impacts).size).toBe(10);
      expect(q.b.combo).toBeLessThanOrEqual(11);
      expect(q.b.state).not.toBe("grabbed");
    },
  );
  it("snapshots reproduce redirected nails, physical zone state and independent resources frame by frame", () => {
    const q = setup(1, 400);
    q.a.attack("johnnyNailBarrage");
    let copy = restore(snapshot(q.m));
    for (let t = 0; t < 300; t++) {
      const input =
        t === 5 ? { ...neutral(), pressed: ["medium"] as const } : neutral();
      const frame = { ...input, pressed: [...input.pressed] };
      q.m.step([frame, neutral()]);
      copy.step([frame, neutral()]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
      if (t === 35 || t === 80) copy = restore(snapshot(copy));
    }
    expect(copy.fighters[0].johnny!.tactics.redirects).toBe(1);
  });
});
