import * as R from './helpers/johnny9-regression';
import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { spawnTrackingHole } from "../src/engine/johnny-powers";
import { validInput } from "../src/net/protocol";

function setup(
  side = 1,
  mounted = false,
  mode: "classico" | "interativo" = "classico",
  other = characters.samurai,
) {
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: mode },
    other,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 220 : 1060;
  b.x = a.x + side * 650;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const s = a.johnny!;
  if (mounted) {
    s.horse.phase = "mounted";
    s.horse.remaining = 300;
    s.horse.facing = side;
  }
  const step = (i: Partial<InputFrame> = {}, j: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...j },
    ]);
  const ticks = (n: number, i: Partial<InputFrame> = {}) => {
    for (let t = 0; t < n; t++) step(i);
  };
  return { m, a, b, s, step, ticks };
}
describe("Johnny 6.0 — deterministic Spin Field and real ranged contact", () => {
  it.each([-1, 0, 1])(
    "precision aim %s changes the physical trajectory",
    (aim) => {
      const q = setup();
      q.a.attack("johnnyNailBullet");
      q.ticks(6, aim < 0 ? { up: true } : aim > 0 ? { down: true } : {});
      expect(q.s.shots).toHaveLength(1);
      expect(Math.sign(q.s.shots[0].vy)).toBe(aim);
      expect(q.s.ammo.spent).toBe(1);
    },
  );
  it("held J chooses the physical Spinning Claw and never emits a nail", () => {const q=setup();q.a.attack("johnnyNailBullet");q.ticks(5,{nailHeld:true});expect(q.s.ammo.spent).toBe(0);q.step({nailHeld:true});expect(q.s.arsenal.plan?.claw).toBe(true);q.ticks(40,{nailHeld:true});expect(q.s.ammo.spent).toBe(0);expect(q.s.shots).toHaveLength(0);});
  it("releasing J launches promptly and interruption before launch costs zero", () => {
    for (const interrupt of [false, true]) {
      const q = setup();
      q.a.attack("johnnyNailBullet");
      q.ticks(5, { nailHeld: true });
      if (interrupt) {
        q.a.setState("hitstun");
        q.a.stun = 30;
      }
      q.ticks(8);
      expect(q.s.ammo.spent).toBe(interrupt ? 0 : 1);
      if (interrupt) expect(q.s.shots).toHaveLength(0);
    }
  });
  it.each(["focus", "spread", "stagger"])(
    "Mortar %s selects immediate, sky or delayed artillery",
    (mode) => {
R.mortarPattern(mode==="focus"?"ground":mode==="spread"?"sky":"delayed");
},
  );
  it("a confirmed Golden Rectangle cannot create an additional residual damage credit", () => {const q=setup();q.b.x=q.a.x+340;q.a.attack("johnnyGoldenDrill");q.ticks(55);expect(q.b.health).toBeLessThan(q.b.data.health);expect(q.s.powers.holes).toHaveLength(0);expect(q.s.field.residual).toBeNull();});
  it.each([1, -1])(
    "Phantom pursuit travels only after an explicit activation, side %s",
    (side) => {
R.mineContract(side);
},
  );
  it("a prepared hole permits Shell without another self-shot; retaliation is separately paid", () => {
R.shellContract(1,true);
});
  it.each([1, -1])(
    "cold ACT3 direction does not request automatic body transfer, side %s",
    (side) => {
      for (const d of [-1, 1]) {
        const q = setup(side),
          x = q.a.x;
        q.a.attack("johnnyWormhole");
        q.ticks(35, { direction: (d * side) as -1 | 1 });
        expect(q.a.x).toBe(x);
        expect(q.s.ammo.spent).toBe(1);
        expect(q.b.health).toBe(q.b.data.health);
        expect(q.s.field.remote).toBeNull();
        expect(q.m.cinematicActive).toBe(false);
      }
    },
  );
  it("Dimensional Nightmare announces four exits and emits no second nail without a manual order", () => {
    const q = setup(),
      at: number[] = [];
    q.a.attack("johnnyCrossfire");
    let spent = 0;
    for (let t = 0; t < 70; t++) {
      q.step(t < 10 ? { direction: -1 } : {});
      expect(q.s.field.exits.length).toBeLessThanOrEqual(4);
      if (q.s.ammo.spent !== spent) {
        at.push(t + 1);
        spent = q.s.ammo.spent;
      }
    }
    expect(at).toEqual([27]);
    expect(q.s.ammo.spent).toBe(1);
    expect(q.m.cinematicActive).toBe(false);
  });
  it.each([
    ["light", "recoil"],
    ["medium", "spiral"],
    ["heavy", "double"],
  ] as const)(
    "Gambit order %s selects a distinct manual action (legacy %s)",
    (button, kind) => {
R.gyroOrder(button);
},
  );
  it("real quarter-circle inputs still fire Johnny while Gyro covers the field", () => {
    const q = setup();
    q.a.attack("johnnyGoldenTandem");
    q.ticks(4);
    q.step({ pressed: ["medium"] });
    q.ticks(68);
    q.step({ down: true });
    q.step({ down: true, direction: 1 });
    q.step({ direction: 1, pressed: ["light"] });
    expect(q.a.moveId).toBe("johnnyNailBullet");
    q.ticks(14);
    expect(q.s.ammo.spent).toBe(1);
  });
  it("real Tea motion is not consumed by a lingering Gyro order window", () => {
    const q = setup();
    q.s.nails = 2;
    q.a.attack("johnnyGoldenTandem");
    q.ticks(74);
    q.step({ down: true });
    q.step();
    q.step();
    q.step({ down: true, pressed: ["light"] });
    expect(q.a.moveId).toBe("johnnyTea");
    q.ticks(65);
    expect(q.s.nails).toBeGreaterThan(2);
  });
  it("Deception cancels an unlaunched ball without a resource refund", () => {
R.gyroFake();
});
  it("two selected Steel Balls really collide once without creating a third ball", () => {
R.gyroDoubleBank();
});
  it.each([1, -1])(
    "ranged Super confirms only its nail at long distance, side %s",
    (side) => {
      const q = setup(side);
      expect(q.a.attack("johnnyInfiniteRotation")).toBe(true);
      q.ticks(47);
      expect(q.s.ammo.spent).toBe(0);
      expect(q.s.cinema).toBeNull();
      q.ticks(1);
      expect(q.s.ammo.spent).toBe(1);
      expect(q.s.shots[0].kind).toBe("infinite");
      q.ticks(35);
      expect(q.s.cinema).not.toBeNull();
      q.ticks(1250);
      expect(q.s.lastSuper?.reason).toBe("finished");
      expect(q.s.lastSuper?.damage).toBe(431);
      expect(q.s.lastSuper?.hits).toBe(10);
      expect(q.b.state).not.toBe("grabbed");
    },
  );
  it.each(["block", "miss", "interrupt"] as const)(
    "Super %s cannot capture the opponent",
    (kind) => {
      const q = setup();
      if (kind === "miss") {
        q.b.y = 300;
        q.b.vy = -1;
      }
      q.a.attack("johnnyInfiniteRotation");
      if (kind === "interrupt") {
        q.ticks(10);
        q.a.setState("hitstun");
        q.a.stun = 90;
      }
      for (let t = 0; t < 130; t++) {
        if (kind === "miss") {
          q.b.y = 300;
          q.b.vy = 0;
        }
        q.step({}, kind === "block" ? { direction: 1 } : {});
        expect(q.s.cinema).toBeNull();
        expect(q.b.state).not.toBe("grabbed");
      }
      expect(q.s.ammo.spent).toBe(kind === "interrupt" ? 0 : 1);
      expect(q.s.field.lesson).toBeNull();
    },
  );
  it("Super accepts a legal active Gyro visit without replenishing launched balls", () => {
    const q = setup();
    q.a.attack("johnnyGoldenTandem");
    q.ticks(4);q.step({pressed:["medium"]});
    q.ticks(25);
    q.a.meter = 100;
    const balls = q.s.powers.balls.map((b) => b.phase);
    expect(balls.some((p) => p !== "available")).toBe(true);
    expect(q.a.attack("johnnyInfiniteRotation")).toBe(true);
    expect(q.s.powers.balls.map((b) => b.phase)).toEqual(balls);
    expect(q.s.powers.balls.map(b=>b.phase)).toEqual(balls);
    expect(q.s.powers.balls).toHaveLength(2);
  });
  it.each(["classico", "interativo"] as const)(
    "field/choices/holds restore and replay identically in %s",
    (mode) => {
      const q = setup(1, false, mode);
      q.a.attack("johnnyTrackingHole");
      q.ticks(60);
      q.a.attack("johnnyWormhole");
      q.ticks(10);
      const copy = restore(snapshot(q.m));
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
      for (let t = 0; t < 110; t++) {
        const input = { ...neutral(), nailHeld: t < 15, up: t < 5 };
        q.m.step([input, neutral()]);
        copy.step([input, neutral()]);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
      }
    },
  );
  it.each(["ko", "roundEnd"] as const)(
    "cleanup on %s clears the field and leaves no capture",
    (reason) => {
      const q = setup();
      q.a.attack("johnnyTrackingHole");
      q.ticks(60);
      q.a.attack("johnnyWormhole");
      q.ticks(15);
      if (reason === "ko") q.a.health = 0;
      else q.m.phase = "roundEnd";
      q.step();
      expect(q.s.field.remote).toBeNull();
      expect(q.s.field.exits).toHaveLength(0);
      expect(q.s.powers.holes).toHaveLength(0);
      expect(q.b.state).not.toBe("grabbed");
    },
  );
  it.each([false, true])(
    "return attacks require a fresh manual order and can be blocked, guard=%s",
    (blocked) => {
      const q = setup();
      // A legitimate returning ball is a fixture; the test concerns its manual arming,
      // visible delay, physical return trajectory and defensive contact, not the opener.
      q.b.x = q.a.x + 280;
      Object.assign(q.s.assist,{phase:"recover",kind:"double",context:"tandem",tick:4,age:60,target:q.a.x,facing:1});
      Object.assign(q.s.gyro,{x:q.a.x,y:q.a.y,facing:1});
      Object.assign(q.s.powers.balls[0],{phase:"return",age:12,x:q.a.x+340,y:q.a.y-165,cast:1,style:"double"});
      q.step({ direction: -1, pressed: ["light"] });
      expect(q.s.powers.balls.some((b) => b.returnArmed)).toBe(true);
      const hits = [];
      for (let t = 0; t < 130; t++) {
        q.step({}, blocked ? { direction: -1 } : {});
        hits.push(
          ...q.m.hits.filter((h) =>
            h.move.startsWith("johnnySteelBall:return:"),
          ),
        );
      }
      expect(hits).toHaveLength(1);
      expect(hits[0].blocked).toBe(blocked);
      expect(q.s.powers.balls).toHaveLength(2);
    },
  );
  it("Time Stop freezes every field clock and snapshot restore resumes the same motion", () => {
    const q = setup(1, false, "classico", characters.dio);
    q.a.attack("johnnyTrackingHole");
    q.ticks(60);
    expect(q.m.temporal.activate(1)).toBe(true);
    const old = JSON.stringify(q.s.powers.holes);
    q.ticks(30);
    expect(JSON.stringify(q.s.powers.holes)).toBe(old);
    const copy = restore(snapshot(q.m));
    for (let t = 0; t < 220; t++) {
      q.step();
      copy.step([neutral(), neutral()]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
    }
  });
  it("LAN validates the optional hold bit and refuses non-boolean values", () => {
    expect(validInput({ ...neutral(), nailHeld: true })).toBe(true);
    expect(validInput({ ...neutral(), nailHeld: false, up: true })).toBe(true);
    expect(validInput({ ...neutral(), nailHeld: 1 })).toBe(false);
  });
});
