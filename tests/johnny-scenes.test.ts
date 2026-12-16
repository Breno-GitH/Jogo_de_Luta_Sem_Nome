import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { johnny } from "../src/engine/johnny";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  johnnyScene,
  beginJohnnyScene,
  cleanupJohnnyScene,
} from "../src/engine/johnny-scenes";
import { johnnySuperId, johnnyMixups, johnnySuperTotalDamage } from "../src/engine/johnny-scene-data";
import { requestJohnnyAssist } from "../src/engine/johnny-assist";
import { reloadTiming } from "../src/engine/johnny-reload";
import { canJohnnyFollow } from "../src/engine/johnny-combos";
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
  const step = (i: Partial<InputFrame> = {}, other: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...other },
    ]);
  const ticks = (
    n: number,
    i: Partial<InputFrame> = {},
    other: Partial<InputFrame> = {},
  ) => {
    for (let j = 0; j < n; j++) step(i, other);
  };
  return { m, a, b, step, ticks };
}
describe("Johnny 2.0: manual zoner resources, physical assists, no relay captures", () => {
  it("neutral has no Gyro, no independent AI offense and no relay state", () => {
    const s = setup();
    s.ticks(300);
    expect(s.a.johnny!.assist.phase).toBe("absent");
    expect(s.b.health).toBe(1000);
    expect(s.a.johnny).not.toHaveProperty("relay");
    expect(johnnyScene(s.m)).toBeFalsy();
  });
  it.each([1, -1])(
    "enters with the short physical 155px approach and exits after a single called action, facing %s",
    (side) => {
      const s = setup(side);
      s.a.attack("johnnyNailBullet");
      expect(requestJohnnyAssist(s.a, "ambush")).toBe(true);
      const g = s.a.johnny!.gyro;
      let last = g.x,
        maxStep = 0;
      const phases = new Set<string>();
      for (let t = 0; t < 260; t++) {
        s.step();
        maxStep = Math.max(maxStep, Math.abs(g.x - last));
        last = g.x;
        phases.add(s.a.johnny!.assist.phase);
        expect(s.a.johnny!.powers.balls).toHaveLength(2);
      }
      expect(maxStep).toBeLessThanOrEqual(23.01);
      expect([...phases]).toEqual(
        expect.arrayContaining([
          "enter",
          "action",
          "recover",
          "exit",
          "absent",
        ]),
      );
    },
  );
  it("long-range nails work without calling Gyro for every shot", () => {
    const s = setup(1, 600);
    for (let i = 0; i < 3; i++) {
      s.a.attack("johnnyNailBullet");
      s.ticks(80);
    }
    expect(s.a.johnny!.assist.phase).toBe("absent");
    expect(s.a.johnny!.nails).toBe(7);
  });
  it("backdash calls a blockable short Spin punch but never breaks a confirmed hitstun", () => {
    const s = setup();
    s.step({ direction: -1, pressed: ["dash"] });
    expect(s.a.johnny!.assist.kind).toBe("retreat");
    expect(s.a.johnny!.assist.phase).toBe("enter");
    const q = setup();
    q.a.setState("hitstun");
    q.a.stun = 40;
    q.step({ direction: -1, pressed: ["dash"] });
    expect(q.a.johnny!.assist.phase).toBe("absent");
  });
  it("interrupts an unlaunched assistance without deleting legitimate projectiles already released", () => {
    const s = setup();
    s.a.attack("johnnyNailBullet");
    expect(requestJohnnyAssist(s.a, "ambush")).toBe(true);
    s.ticks(5);
    s.a.setState("hitstun");
    s.a.stun = 40;
    s.ticks(80);
    expect(s.a.johnny!.powers.balls.every((x) => x.phase === "available")).toBe(
      true,
    );
    expect(s.b.health).toBe(1000);
    const q = setup(1, 350);
    q.a.attack("johnnyNailBullet");
    expect(requestJohnnyAssist(q.a, "ambush")).toBe(true);
    for (let t = 0; t < 100 && !q.a.johnny!.assist.launched; t++) q.step();
    const ball = q.a.johnny!.powers.balls.find((x) => x.phase === "flight");
    expect(ball).toBeTruthy();
    q.a.setState("hitstun");
    q.a.stun = 40;
    q.step();
    expect(ball!.age).toBeGreaterThan(0);
  });
  it("two balls must physically return and cooldown prevents overlapping assists", () => {
    const s = setup();
    s.a.attack("johnnyNailBullet");
    expect(requestJohnnyAssist(s.a, "ambush")).toBe(true);
    expect(requestJohnnyAssist(s.a, "launcher")).toBe(false);
    let flight = false,
      returning = false;
    for (let t = 0; t < 260; t++) {
      s.step();
      flight ||= s.a.johnny!.powers.balls.some((x) => x.phase === "flight");
      returning ||= s.a.johnny!.powers.balls.some((x) => x.phase === "return");
    }
    expect(flight && returning).toBe(true);
    expect(s.a.johnny!.powers.balls.every((x) => x.phase === "available")).toBe(
      true,
    );
  });
  it.each([1, 2, 4])(
    "reload can recover %s nails and cancel without finishing ingestion",
    (n) => {
      const s = setup(1, 600);
      s.a.johnny!.nails = 0;
      s.a.health = 700;
      s.a.attack("johnnyTea");
      s.ticks(reloadTiming.prepare + reloadTiming.interval * n,{nailHeld:true});
      expect(s.a.johnny!.nails).toBe(n);
      expect(s.a.health).toBe(700);
      s.step({ direction: -1 });
      s.ticks(25);
      expect(s.a.johnny!.nails).toBe(n);
      expect(s.a.johnny!.reload.phase).toBe("off");
      expect(["action","recover","exit","absent"]).toContain(s.a.johnny!.assist.phase);
    },
  );
  it("incomplete sip and damage interruption grant no fractional ammo or heal", () => {
    const s = setup();
    s.a.johnny!.nails = 0;
    s.a.health = 700;
    s.a.attack("johnnyTea");
    s.ticks(reloadTiming.prepare+reloadTiming.interval-1);
    s.a.setState("hitstun");
    s.a.stun = 30;
    s.ticks(45);
    expect(s.a.johnny!.nails).toBe(0);
    expect(s.a.health).toBe(700);
    expect(s.a.johnny!.reload.phase).toBe("off");
  });
  it("ingestion heals 4% only after all four intervals; healing cooldown does not prohibit ammo reload", () => {
    const s = setup(1, 600);
    s.a.johnny!.nails = 0;
    s.a.health = 700;
    s.a.attack("johnnyTea");
    s.ticks(80,{nailHeld:true});
    expect(s.a.johnny!.nails).toBe(6);
    expect(s.a.health).toBe(739);
    expect(s.a.johnny!.teaCooldown).toBeGreaterThan(1000);
    s.ticks(14);
    s.a.johnny!.nails = 0;
    expect(s.a.canStartSpecial("johnnyTea")).toBe(true);
    s.a.attack("johnnyTea");
    s.ticks(80,{nailHeld:true});
    expect(s.a.johnny!.nails).toBe(6);
    expect(s.a.health).toBe(739);
  });
  it("ammo is capped at ten and round healing at twelve percent", () => {
    const s = setup();
    s.a.health = 400;
    for (let i = 0; i < 5; i++) {
      s.a.johnny!.teaCooldown = 0;
      s.a.attack("johnnyTea");
      s.ticks(95,{nailHeld:true});
    }
    expect(s.a.johnny!.nails).toBe(10);
    expect(s.a.johnny!.healedThisRound).toBe(118);
  });
  it("zero nails retains physical attacks, launcher call and defensive movement", () => {
    const s = setup();
    s.a.johnny!.nails = 0;
    expect(s.a.attack("stand_light")).toBe(true);
    s.a.setState("idle");
    expect(s.a.attack("crouch_heavy")).toBe(true);
    expect(s.a.johnny!.assist.kind).toBe("launcher");
    expect(s.a.johnny!.assist.phase).toBe("enter");
  });
  it.each(Object.keys(johnnyMixups) as (keyof typeof johnnyMixups)[])(
    "%s is physical gameplay with free movement and normal collisions, never a captive route",
    (name) => {
      const s = setup();
      if (name === "horseback") {
        s.a.johnny!.horse.phase = "mounted";
        s.a.johnny!.horse.remaining = 250;
      }
      expect(s.a.attack(johnnyMixups[name].starter)).toBe(true);
      let hits = 0;
      for (let t = 0; t < 150; t++) {
        s.step(t === 4 && name === "spiral" ? {pressed:["medium"]} : t > 90 ? { direction: -1 } : {});
        hits += s.m.hits.length;
        expect(johnnyScene(s.m)).toBeFalsy();
        expect(s.b.state).not.toBe("grabbed");
        expect(s.a.state).not.toBe("cinematic");
      }
      expect(s.a.x).toBeLessThan(400);
      if (name !== "launcher") expect(hits).toBeGreaterThan(0);
    },
  );
  it.each([1, -1])(
    "portal shot can be blocked from its true incoming side %s",
    (side) => {
      const s = setup(side, 190);
      s.a.attack("johnnyCrossfire");
      s.ticks(13);
      s.step({ pressed: ["heavy"] });
      const portal = s.a.johnny!.field.exits.find(e => e.role === "reverse")!;
      expect(portal.direction).toBe(-side);
      const hp = s.b.health;
      let blocked = 0;
      for (let t = 0; t < 55; t++) {
        s.step({}, { direction: -side as 1 | -1, down: true });
        blocked += s.m.hits.filter((x) => x.blocked).length;
      }
      expect(blocked).toBeGreaterThan(0);
      expect(s.b.health).toBe(hp);
    },
  );
  it("wrong-side guard can be hit by the visibly telegraphed crossfire", () => {
    const s = setup(1, 190);
    s.a.attack("johnnyCrossfire");
    s.ticks(13);
    s.step({ pressed: ["heavy"] });
    s.ticks(55, {}, { direction: 1, down: true });
    expect(s.b.health).toBeLessThan(1000);
  });
  it("ascending assist genuinely intercepts a jump and opens a manual cancel while the victim uses ordinary hitstun", () => {
    const s = setup(1, 200);
    s.a.attack("crouch_heavy");
    let hit = false;
    for (let t = 0; t < 110; t++) {
      s.step({}, t === 30 ? { pressed: ["jump"] } : {});
      if (s.m.hits.some((h) => h.move.startsWith("johnnySteelBall:"))) {
        hit = true;
        expect(s.b.state).toBe("hitstun");
        expect(s.b.vy).toBeLessThan(0);
        expect(canJohnnyFollow(s.a, "special")).toBe(true);
        expect(s.a.attack("johnnyGoldenDrill")).toBe(true);
        break;
      }
    }
    expect(hit).toBe(true);
    expect(johnnyScene(s.m)).toBeFalsy();
  });
  it("J plus K after a confirmed nail never accepts a relay or captures the target", () => {
    const s = setup(1, 120);
    s.a.attack("stand_medium");
    for (let t = 0; t < 45 && !s.m.hits.length; t++) s.step();
    s.step({ pressed: ["light", "medium"] });
    expect(s.a.johnny).not.toHaveProperty("relay");
    expect(s.b.state).not.toBe("grabbed");
    expect(s.m.cinematicActive).toBe(false);
  });
  it("repeated normal attack inputs cannot exceed the global combo budgets or create negative ammunition", () => {
    const s = setup(1, 100);
    for (let t = 0; t < 550; t++) {
      s.step({
        down: t % 60 < 20,
        pressed: t % 14 === 0 ? ["light"] : t % 19 === 0 ? ["heavy"] : [],
      });
      expect(s.b.combo).toBeLessThanOrEqual(11);
      expect(s.b.comboAirHits).toBeLessThanOrEqual(6);
      expect(s.a.johnny!.nails).toBeGreaterThanOrEqual(0);
      expect(s.b.state).not.toBe("grabbed");
    }
  });
  it("a manually selected diagonal anti-air angle extends a confirmed ascending Steel Ball combo", () => {
    const s = setup(1, 200);
    s.a.attack("crouch_heavy");
    let confirmed = false,
      continued = false;
    for (let t = 0; t < 120; t++) {
      s.step({}, t === 30 ? { pressed: ["jump"] } : {});
      if (
        !confirmed &&
        s.m.hits.some((x) => x.move.startsWith("johnnySteelBall:"))
      ) {
        confirmed = true;
        s.a.input.up = true;s.a.input.direction=0;
        expect(s.a.attack("johnnyNailBullet")).toBe(true);
      } else if (
        confirmed &&
        s.m.hits.some((x) => x.move === "johnnyNailBullet")
      ) {
        continued = true;
        expect(s.b.combo).toBeGreaterThan(1);
        break;
      }
    }
    expect(continued).toBe(true);
    expect(johnnyScene(s.m)).toBeFalsy();
  });
  it("manual jump after an assist remains a short impulse, without the generic launcher chase or a superjump", () => {
    const s = setup(1, 200);
    s.a.attack("crouch_heavy");
    for (let t = 0; t < 100; t++) {
      s.step({}, t === 30 ? { pressed: ["jump"] } : {});
      if (canJohnnyFollow(s.a, "jump")) break;
    }
    expect(canJohnnyFollow(s.a, "jump")).toBe(true);
    s.step({ up: true, pressed: ["jump"] });
    expect(s.a.airChaseTicks).toBe(0);
    let top = s.a.y;
    for (let i = 0; i < 35; i++) {
      s.step();
      top = Math.min(top, s.a.y);
    }
    expect(580 - top).toBeLessThan(55);
  });
  it("W plus a physical normal does not spend ammunition or queue a jump", () => {
    const s = setup();
    s.step({ up: true, pressed: ["jump", "light"] });
    expect(s.a.moveId).toBe("stand_light");
    s.ticks(10);
    expect(s.a.johnny!.shots).toHaveLength(0);
    expect(s.a.johnny!.nails).toBe(10);
    expect(s.a.y).toBe(580);
  });
  it("confirmed assistance can open one normal cancel, without refreshing stun by a scene", () => {
    const s = setup(1, 200);
    s.a.attack("johnnyGoldenTandem");
    s.ticks(4);s.step({pressed:["medium"]});
    let available = false;
    for (let t = 0; t < 130; t++) {
      s.step();
      if (canJohnnyFollow(s.a, "special")) {
        available = true;
        expect(s.a.attack("johnnyGoldenDrill")).toBe(true);
        break;
      }
    }
    expect(available).toBe(true);
    expect(s.a.johnny!.combo.used).toBe(true);
    expect(s.a.johnny!.combo.window).toBe(0);
  });
  it.each([1, -1])(
    "Super has a short blocked/whiffable starter and a finite, scaled ACT4 sequence, side %s",
    (side) => {
      const s = setup(side, 110);
      s.step({ pressed: ["ultimate"] });
      let began = false;
      for (let t = 0; t < 1350; t++) {
        s.step();
        if (johnnyScene(s.m)) began = true;
        if (s.a.johnny!.lastSuper) break;
      }
      expect(began).toBe(true);
      expect(s.a.johnny!.lastSuper?.damage).toBe(johnnySuperTotalDamage);
      expect(s.a.johnny!.lastSuper?.hits).toBe(10);
      expect(s.a.johnny!.lastSuper!.clock).toBeLessThanOrEqual(1200);
      expect(s.b.state).not.toBe("grabbed");
    },
  );
  it.each([true, false])(
    "no Super capture when the ranged nail is blocked=%s or evaded",
    (blocked) => {
      const s = setup(1, blocked ? 110 : 600);
      s.step({ pressed: ["ultimate"] });
      for (let t = 0; t < 130; t++) {
        if (!blocked) {
          s.b.y = 300;
          s.b.vy = 0;
        }
        s.step({}, blocked ? { direction: 1 } : {});
      }
      expect(johnnyScene(s.m)).toBeFalsy();
      expect(s.b.health).toBe(1000);
      expect(s.a.johnny!.lastSuper).toBeNull();
    },
  );
  it("cleanup is idempotent for KO, timeout and interruption", () => {
    for (const reason of ["ko", "timeout", "round"]) {
      const s = setup(1, 110);
      s.step({ pressed: ["ultimate"] });
      for (let i = 0; i < 60 && !johnnyScene(s.m); i++) s.step();
      const scene = johnnyScene(s.m)!;
      expect(scene).toBeTruthy();
      if (reason === "ko") s.a.health = 0;
      if (reason === "timeout") scene.clock = 1321;
      if (reason === "round") s.m.phase = "roundEnd";
      s.step();
      cleanupJohnnyScene(s.m, scene);
      expect(johnnyScene(s.m)).toBeFalsy();
      expect(s.b.state).not.toBe("grabbed");
    }
  });
  it("Super snapshot restore reproduces all poses, unique impacts and release in both simulations", () => {
    const s = setup(1, 110);
    s.step({ pressed: ["ultimate"] });
    let copy = restore(snapshot(s.m));
    for (let t = 0; t < 1350; t++) {
      const i = neutral();
      s.m.step([i, i]);
      copy.step([i, i]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(s.m)));
      if (t === 100) copy = restore(snapshot(copy));
      if (s.a.johnny!.lastSuper) break;
    }
    expect(copy.fighters[0].johnny!.lastSuper?.hits).toBe(10);
  });
  it("old relay captures are safely released when loading an older local snapshot", () => {
    const s = setup(),
      state = snapshot(s.m);
    state.fighters[0].state = "cinematic";
    state.fighters[1].state = "grabbed";
    (state.fighters[0].johnny as unknown as Record<string, unknown>).relay = {
      scene: { owner: 0, victim: 1 },
    };
    state.fighters[0].johnny!.powers.balls[0].phase = "cinematic";
    const copy = restore(state);
    expect(copy.fighters[0].johnny!.powers.balls[0].phase).toBe("return");
    expect(
      copy.fighters.every((x) => !["grabbed", "cinematic"].includes(x.state)),
    ).toBe(true);
    expect(copy.fighters[0].johnny).not.toHaveProperty("relay");
  });
  it("manual reload and physical assist restore deterministically without relay fields", () => {
    const s = setup();
    s.a.attack("johnnyNailBarrage");
    let c = restore(snapshot(s.m));
    for (let t = 0; t < 250; t++) {
      const input =
        t === 100 ? { ...neutral(), direction: -1 as const } : neutral();
      s.m.step([input, neutral()]);
      c.step([input, neutral()]);
      expect(hashState(snapshot(c))).toBe(hashState(snapshot(s.m)));
      if (t === 70) c = restore(snapshot(c));
    }
    expect(c.fighters[0].johnny).not.toHaveProperty("relay");
  });
});
