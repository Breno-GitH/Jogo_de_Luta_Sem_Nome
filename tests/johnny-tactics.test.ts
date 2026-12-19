import * as R from './helpers/johnny9-regression';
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
          q.a.stateFrame > 6;
        q.step(t===5?{pressed:["medium"]}:{}, { down: true, pressed: t === 1 ? ["medium"] : [] });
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
    "Mortar direction %s selects a fixed prepared region without automatic Gyro",
    (aim) => {
R.mortarRegion(aim);
},
  );
  it.each([1, -1])(
    "manual physical Bank changes an existing nail without extra debit or hit, side %s",
    (side) => {
R.gyroBank(side);
},
  );
  it("Mortar recovers after its first paid seed and never refunds spent ammunition", () => {
R.mortarPattern("ground");
});
  it.each(["stabilize", "angle", "pierce", "confirm"] as const)(
    "Cannon preparation and physical infusion replace obsolete %s transfer credits",
    (property) => {

const q=R.arsenalCase();q.a.attack('johnnyGoldenDrill');const charged=property==='pierce'||property==='confirm';
q.ticks(6,charged?{down:true}:{});q.ticks(charged?28:12,charged?{down:true}:{});
expect(q.s.ammo.spent).toBe(1);expect(q.s.shots[0].kind).toBe('drill');expect(q.s.shots[0].arsenal?.power).toBe(charged?128:110);
expect(q.a.meter).toBe(charged?88:100);expect(q.s.tactics.transfer).toBeNull();
if(property==='angle'||property==='stabilize')R.gyroBank();
},
  );
  it("an unblocked physical cooperative contact opens one manual cancel without a captive scene", () => {
R.confirmedFollow();
});
  it("a prepared Relay changes an already paid nail with the same ID and decreasing life", () => {
R.routeContract();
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
  it("a fresh ACT2 seed travels before forming and needs a visible manual activation", () => {
R.mineContract();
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
  it("Puppeteer orders a finite physical Bank instead of an automatic mark", () => {
R.gyroBank();
});
  it.each([1, -1])(
    "ACT3 remote hand is announced without a physical uppercut, side %s",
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
        expect(hits).toBe(0);
        expect(q.p.portal).toBeNull();
      }
    },
  );
  it("prepared Shell at zero ammo has no offensive shot or automatic Gyro",()=>{

const q=R.arsenalCase();R.preparedMine(q,'relay');q.s.nails=0;q.a.input=neutral();expect(q.a.attack('johnnyWormhole')).toBe(true);q.ticks(10);q.step({pressed:['light']});q.ticks(70);
expect(q.s.shots).toHaveLength(0);expect(q.s.ammo.spent).toBe(1);expect(q.b.health).toBe(q.b.data.health);expect(q.s.assist.phase).toBe('absent');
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
  it("Puppeteer holds a bounded physical region, contacts once and returns", () => {

const q=R.arsenalCase();q.b.x=q.a.x+220;q.a.attack('johnnyGoldenTandem');q.ticks(2);q.step({pressed:['medium']});let held=false;const hits=new Set();
for(let t=0;t<220;t++){q.step();held ||=q.s.powers.balls.some(b=>b.arsenal?.mode==='hold');q.m.hits.filter(h=>h.move.startsWith('johnnyArsenalBall:')).forEach(h=>hits.add(h.serial));}
expect(held).toBe(true);expect(hits.size).toBe(1);expect(q.s.powers.balls.every(b=>b.phase==='available')).toBe(true);expect(q.s.assist.phase).toBe('absent');expect(q.s.ammo.spent).toBe(0);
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
      expect(q.b.health).toBe(blocked ? 1000 : 964);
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
  ])("BOT operates the actual independent arsenal for %s", (id) => {
R.botArsenal(id);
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
      expect(q.s.field.remote).toBeNull();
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
    expect(johnnySuperBeats.reduce((n, b) => n + b.damage, 0)).toBe(431);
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
      for (; frames < 1350; frames++) {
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
        "rupture",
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
      expect(frames).toBeGreaterThanOrEqual(1080);
      expect(frames).toBeLessThanOrEqual(1350);
      expect(q.s.lastSuper?.damage).toBe(431);
      expect(impacts).toHaveLength(10);
      expect(new Set(impacts).size).toBe(10);
      expect(q.b.combo).toBeLessThanOrEqual(11);
      expect(q.b.state).not.toBe("grabbed");
    },
  );
  it("snapshots reproduce prepared terrain, remote warnings and resources frame by frame", () => {
R.replayArsenal();
});
});
