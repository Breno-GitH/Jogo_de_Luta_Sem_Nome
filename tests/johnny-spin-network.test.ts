import * as R from './helpers/johnny9-regression';
import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { spawnTrackingHole } from "../src/engine/johnny-powers";
import { deflectJohnnyNetworkNail } from "../src/engine/johnny-network";
import { emitJohnnyNail } from "../src/engine/johnny-ammo";

function setup(side = 1, mode: "classico" | "interativo" = "classico") {
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: mode },
    characters.dio,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = side === 1 ? 220 : 1060;
  b.x = a.x + side * 600;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const s = a.johnny!,
    n = s.field.network;
  const step = (i: Partial<InputFrame> = {}, j: Partial<InputFrame> = {}) =>
    m.step([
      { ...neutral(), ...i },
      { ...neutral(), ...j },
    ]);
  const ticks = (count: number, i: Partial<InputFrame> = {}) => {
    for (let k = 0; k < count; k++) step(i);
  };
  return { m, a, b, s, n, step, ticks };
}
describe("Masters of Spin — spatial decisions are authoritative, physical and bounded", () => {
  it.each([1, -1])(
    "cold Self-Shot pays only for entry; each manual remote attack pays separately, side %s",
    (side) => {
R.shellContract(side);
},
  );
  it("a prepared opening uses its location without creating free offensive ammo", () => {
R.shellContract(1,true);
});
  it.each([1, -1])(
    "prepared Shell keeps Johnny grounded without automatic body transfer, side %s",
    (side) => {
R.shellContract(side,true);
},
  );
  it("Phantom Hand can feint without displacement, contact or refunded ammo", () => {
R.phantomFeint();
});
  it("a real knife punishes the exposed hand and cancels unfinished remote work", () => {
R.shellInterruption();
});
  it.each(["light", "medium", "heavy"] as const)(
    "Omni %s selects a real exit; physical routing preserves the entering nail ID",
    (button) => {
R.routeContract(button);
},
  );
  it("a fresh remote choice produces a distinct final warning before emission", () => {
R.omniContract(1,"heavy");
});
  it("a second remote route needs fresh input, another nail and a defensible gap", () => {
R.omniContract();
});
  it("zero ammo may prepare a Maze but never produces invisible or free contacts", () => {
    const q = setup();
    q.s.nails = 0;
    q.a.attack("johnnyCrossfire");
    q.ticks(115);
    expect(q.s.ammo.spent).toBe(0);
    expect(q.n.transports).toBe(0);
    expect(q.b.health).toBe(1000);
    expect(q.a.state).toBe("idle");
  });
  it.each([1, 2, 3])(
    "Mortar choices pay one, two or one delayed seed, option %s",
    (count) => {
R.mortarPattern(count===2?"cross":count===3?"delayed":"ground");
},
  );
  it("moving Spin Ricochet changes an existing nail only after a swept contact", () => {
    const q = setup(),
      ball = q.s.powers.balls[0];
    emitJohnnyNail(q.a, {
      move: "johnnyNailBullet",
      cast: 1,
      kind: "nail",
      x: 410,
      y: 500,
      previousX: 390,
      previousY: 500,
      vx: 13,
      vy: 0,
      direction: 1,
      life: 40,
    });
    Object.assign(ball, {
      phase: "flight",
      style: "spinRicochet",
      x: 400,
      y: 500,
      previousX: 400,
      previousY: 500,
      vx: 10,
      vy: 0,
    });
    const id = q.s.shots[0].id;
    deflectJohnnyNetworkNail(q.a, ball);
    expect(q.s.shots[0].id).toBe(id);
    expect(q.s.shots[0].vy).toBeLessThan(0);
    expect(q.s.ammo.spent).toBe(1);
    deflectJohnnyNetworkNail(q.a, ball);
    expect(q.s.tactics.redirects).toBe(1);
  });
  it("Tea requests independent physical cover that persists after voluntary cancellation", () => {
R.safeHaven();
});
  it.each(["classico", "interativo"] as const)(
    "captured physical nail, exit decisions and warnings restore identically in %s",
    (mode) => {
R.routeContract("medium",mode);
},
  );
  it.each(["ko", "roundEnd", "interruption"])(
    "%s never strands a body or a stored nail",
    (reason) => {
      const q = setup();
      q.a.attack("johnnyCrossfire");
      q.ticks(24);
      if (reason === "ko") q.a.health = 0;
      else if (reason === "roundEnd") q.m.phase = "roundEnd";
      else q.a.setState("hitstun");
      q.step();
      expect(q.n.maze).toBeNull();
      expect(q.s.field.remote).toBeNull();
      expect(q.b.state).not.toBe("grabbed");
    },
  );
});
