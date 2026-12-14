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
    "cold Self-Shot consumes one real self-shot and a separate remote nail, side %s",
    (side) => {
      const q = setup(side);
      expect(q.a.attack("johnnyWormhole")).toBe(true);
      q.ticks(11);
      expect(q.s.ammo.spent).toBe(0);
      q.step();
      expect(q.s.shots.some((p) => p.kind === "self")).toBe(true);
      expect(q.s.ammo.spent).toBe(1);
      q.ticks(9);
      expect(q.s.powers.holes).toHaveLength(1);
      expect(q.s.field.remote).not.toBeNull();
      expect(q.a.hurtboxes().length).toBeGreaterThan(1);
      q.ticks(14);
      expect(q.s.ammo.spent).toBe(2);
      expect(q.s.shots.some((p) => p.kind === "wormhole")).toBe(true);
      expect(q.m.capture).toBeUndefined();
      expect(q.b.health).toBe(1000);
    },
  );
  it("a prepared opening costs zero until the remote shot physically leaves", () => {
    const q = setup();
    spawnTrackingHole(q.a, 520, undefined, true);
    q.a.attack("johnnyWormhole");
    q.ticks(21);
    expect(q.s.ammo.spent).toBe(0);
    expect(q.s.field.remote?.x).toBe(520);
    q.ticks(14);
    expect(q.s.ammo.spent).toBe(1);
  });
  it.each([1, -1])(
    "body transfer uses a prepared destination without an automatic contact, side %s",
    (side) => {
      const q = setup(side),
        dest = q.a.x + 230 * side;
      spawnTrackingHole(q.a, dest, undefined, true);
      const from = q.a.x;
      q.a.attack("johnnyWormhole");
      q.ticks(29, { direction: side as 1 | -1 });
      expect(q.a.x).toBe(dest);
      expect((q.a.x - from) * side).toBe(230);
      expect(q.s.ammo.spent).toBe(0);
      expect(q.n.bodyTransfers).toBe(1);
      expect(q.b.health).toBe(1000);
      expect(q.a.invulnerable).toBe(false);
    },
  );
  it("spatial feint keeps the position, spends no unlaunched nail, and recovers", () => {
    const q = setup(),
      x = q.a.x;
    q.a.attack("johnnyWormhole");
    q.ticks(10);
    q.step({ pressed: ["dash"] });
    expect(q.n.self?.mode).toBe("feint");
    q.ticks(70);
    expect(q.a.x).toBe(x);
    expect(q.s.ammo.spent).toBe(0);
    expect(q.s.field.remote).toBeNull();
    expect(q.a.state).toBe("idle");
  });
  it("a real knife can punish the exposed hand and cancels unfinished remote work", () => {
    const q = setup();
    q.a.attack("johnnyWormhole");
    q.ticks(22);
    const r = q.s.field.remote!;
    expect(r).toBeTruthy();
    q.m.projectiles.push({
      id: 999,
      owner: 1,
      move: Object.keys(q.b.data.specialMoves!).find(
        (id) => q.b.data.specialMoves![id].special === "knives",
      )!,
      x: r.x + 45,
      y: r.y,
      previousX: r.x + 45,
      previousY: r.y,
      vx: -9,
      vy: 0,
      facing: -1,
      age: 0,
      life: 30,
      sprite: 0,
      damage: 20,
      stun: 14,
      blockstun: 10,
    });
    q.ticks(5);
    expect(q.a.health).toBeLessThan(980);
    expect(q.s.field.remote).toBeNull();
    expect(q.s.ammo.spent).toBe(1);
  });
  it.each(["light", "medium", "heavy"] as const)(
    "Maze %s selects a real exit, preserving the entering nail ID",
    (button) => {
      const q = setup();
      q.a.attack("johnnyCrossfire");
      q.ticks(14);
      expect(q.s.field.exits).toHaveLength(4);
      q.step({ pressed: [button] });
      q.ticks(5);
      const id = q.s.shots[0]?.id;
      expect(id).toBeDefined();
      q.ticks(4);
      expect(q.n.maze?.stored?.id).toBe(id);
      expect(q.s.shots).toHaveLength(0);
      q.ticks(15);
      const shot = q.s.shots.find((p) => p.id === id);
      expect(shot).toBeTruthy();
      expect(shot?.networkPasses).toBe(1);
      expect(q.n.transports).toBe(1);
      expect(q.s.ammo.spent).toBe(1);
      const role = q.s.field.exits.find((e) => e.id === q.n.lastExit)?.role;
      expect(role).toBe(
        button === "light" ? "front" : button === "medium" ? "sky" : "reverse",
      );
    },
  );
  it("changing a portal choice gives the real route a fresh final warning", () => {
    const q = setup();
    q.a.attack("johnnyCrossfire");
    q.ticks(25);
    q.step({ pressed: ["heavy"] });
    expect(q.n.maze?.warningAt).toBe(25);
    q.ticks(8);
    expect(q.n.transports).toBe(0);
    q.ticks(6);
    expect(q.n.transports).toBe(1);
    expect(q.n.feints).toBe(1);
  });
  it("a second route needs a fresh command, another nail, Spin and a defensible gap", () => {
    const q = setup();
    q.a.attack("johnnyCrossfire");
    q.ticks(70);
    expect(q.n.maze?.releaseCount).toBe(1);
    const first = q.n.maze!.lastRelease;
    q.step({ up:true, pressed: ["medium"] });
    q.ticks(24);
    expect(q.n.maze?.releaseCount).toBe(2);
    expect(q.n.maze!.lastRelease - first).toBeGreaterThanOrEqual(20);
    expect(q.s.ammo.spent).toBe(2);
    expect(q.a.meter).toBe(92);
    q.step({ pressed: ["heavy"] });
    q.ticks(20);
    expect(q.s.ammo.spent).toBe(2);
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
    "Crossing Fire can choose an actual %s-nail budget",
    (count) => {
      const q = setup();
      q.a.attack("johnnyNailBarrage");
      q.ticks(6);
      q.step({
        pressed: [count === 1 ? "light" : count === 2 ? "heavy" : "medium"],
      });
      q.ticks(65);
      expect(q.s.ammo.spent).toBe(count);
      expect(q.s.powers.balls).toHaveLength(2);
      expect(q.s.assist.phase).not.toBe("absent");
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
  it("Tea can request paid coverage during preparation without granting invulnerability or a free ball", () => {
    const q = setup();
    q.s.nails = 1;
    q.a.attack("johnnyTea");
    q.ticks(5);
    q.step({ pressed: ["medium"] });
    expect(q.s.assist.kind).toBe("spiral");
    expect(q.a.meter).toBe(92);
    q.ticks(44);
    expect(q.s.nails).toBeGreaterThan(1);
    expect(q.a.invulnerable).toBe(false);
    expect(q.s.powers.balls).toHaveLength(2);
  });
  it.each(["classico", "interativo"] as const)(
    "captured physical nail, exit decision and warnings restore identically in %s",
    (mode) => {
      const q = setup(1, mode);
      q.a.attack("johnnyCrossfire");
      q.ticks(24);
      expect(q.n.maze?.stored).toBeTruthy();
      const copy = restore(snapshot(q.m));
      for (let t = 0; t < 110; t++) {
        const input = {
          ...neutral(),
          pressed:
            t === 2 ? ["medium" as const] : t === 40 ? ["heavy" as const] : [],
        };
        q.m.step([input, neutral()]);
        copy.step([input, neutral()]);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(q.m)));
      }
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
