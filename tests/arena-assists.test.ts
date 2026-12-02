import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type Button } from "../src/engine/types";
import {
  assistSpecs,
  assistBeat,
  assistAttackAt,
  assistDuration,
  assistProjectiles,
  assistHitsBody,
  assistPosition,
  assistStaging,
  iggyShieldX,
  forceArenaAssist,
  stepArenaAssists,
  applyAssistBindings,
  type AssistId,
} from "../src/engine/arena-assists";
import {
  beginCairoTravel,
  cairoTravelTicks,
  damageCairoObjects,
  type CairoArea,
} from "../src/engine/cairo-areas";
import { canScheduleArenaEvent } from "../src/engine/arena-events";
import { snapshot, restore, hashState } from "../src/engine/state";

function fight(id: AssistId = "tien-kikoho", classic = false) {
  const spec = assistSpecs[id],
    m = new Match(
      characters.goku,
      { arenaId: spec.arena, arenaMode: classic ? "classico" : "caotico" },
      characters.samurai,
    );
  m.phase = "fight";
  m.message = "";
  for (const f of m.fighters) f.setState("idle");
  if (m.arena.cairo) m.arena.cairo.area = spec.regions[0] as CairoArea;
  m.arena.nextEventAt = 100000;
  return m;
}
const advance = (m: Match, n = 1) => {
  for (let i = 0; i < n; i++) m.step([neutral(), neutral()]);
};
describe("environmental character interventions", () => {
  for (const id of Object.keys(assistSpecs) as AssistId[])
    it(`${id}: entrance, advance warning, physical hit once, neutral nonlethal damage and exit`, () => {
      const m = fight(id);
      expect(forceArenaAssist(m, id)).toBe(true);
      const h = m.arena.assists!.active!,
        spec = assistSpecs[id],
        f = m.fighters[0];
      expect(assistBeat(h).phase).toBe("entry");
      advance(m, assistAttackAt(id) - 1);
      expect(m.fighters.map((x) => x.health)).toEqual([1000, 1000]);
      // Follow a visible moving contact volume; contact is never a screen-wide timer hit.
      const before = f.health;
      for (let age = 0; age < spec.phases[3]; age++) {
        const volume = assistProjectiles(h)[0];
        if (volume) {
          f.x = volume.x;
          f.y = Math.max(480, Math.min(580, volume.y + 45));
          f.vx = f.vy = 0;
        }
        if (id === "emerald-net") {
          f.x = h.lane - 75;
          f.y = 580;
        }
        advance(m);
      }
      expect(f.health).toBeLessThan(before);
      expect(before - f.health).toBeLessThanOrEqual(spec.damage);
      expect(f.health).toBeGreaterThan(0);
      advance(m, spec.phases[4] + spec.phases[5] + 5);
      expect(m.arena.assists!.active).toBeUndefined();
      expect(m.arena.assists!.nextAt).toBeGreaterThan(m.arena.assists!.clock);
      expect(m.arena.collapsed).toEqual([]);
    });
  it("allows retreat/dodge and guard, without attacking a stunned combo victim", () => {
    for (const kind of ["dodge", "guard", "combo"] as const) {
      const m = fight("jackie-thunder");
      forceArenaAssist(m, "jackie-thunder");
      const h = m.arena.assists!.active!,
        f = m.fighters[0];
      h.age = assistAttackAt(h.id) + 25;
      f.x = kind === "dodge" ? 1100 : h.lane;
      f.facing = -1;
      if (kind === "combo") f.combo = 3;
      stepArenaAssists(
        m,
        [],
        [{ ...neutral(), direction: kind === "guard" ? 1 : 0 }, neutral()],
      );
      expect(f.health).toBe(1000);
      if (kind === "guard") expect(f.state).toBe("blockstun");
    }
  });
  it("telekinesis has a short duration, alternating button escape, immunity and no speed-stat edits", () => {
    const m = fight("chiaotzu-psi"),
      s = m.arena.assists!;
    s.bindings = [{ seat: 0, kind: "psychic", remaining: 35, escape: 0 }];
    const f = m.fighters[0],
      data = f.data;
    f.x = 410;
    applyAssistBindings(m, [400, 880]);
    expect(f.x).toBeCloseTo(405.5);
    for (const key of ["light", "medium", "heavy", "jump"] as Button[])
      stepArenaAssists(m, [], [{ ...neutral(), pressed: [key] }, neutral()]);
    expect(s.bindings).toEqual([]);
    expect(s.immuneUntil[0]).toBeGreaterThan(s.clock);
    expect(f.data).toBe(data);
  });
  it("Classic cameos show every stage without damage, binds, demolition or holes", () => {
    const m = fight("cream-void", true);
    forceArenaAssist(m, "cream-void");
    const s = m.arena.assists!,
      h = s.active!,
      f = m.fighters[0];
    h.age = assistAttackAt(h.id) + 35;
    const p = assistProjectiles(h)[0];
    f.x = p.x;
    f.y = 580;
    advance(m, 5);
    expect(f.health).toBe(1000);
    expect(s.bindings).toEqual([]);
    expect(m.arena.cairo!.objects.every((o) => !o.broken)).toBe(true);
  });
  it("does not schedule old generic Ki events on the tournament floor", () => {
    const m = fight();
    expect(canScheduleArenaEvent(m.arena)).toBe(false);
    m.arena.budokai!.area = "snake";
    expect(canScheduleArenaEvent(m.arena)).toBe(true);
  });
  it("uses themed casts and alternates NPCs, not the losing player", () => {
    const m = fight("petshop-ice"),
      s = m.arena.assists!;
    s.nextAt = 0;
    m.fighters[0].health = 2;
    advance(m);
    const first = s.active!;
    expect(assistSpecs[first.id].regions).toContain("mansion");
    expect(first.lane).toBe(400);
    advance(m, assistDuration(first.id));
    s.nextAt = s.clock;
    advance(m);
    expect(s.active!.id).not.toBe(first.id);
    expect(s.active!.lane).toBe(880);
  });
  it("freezes NPC animations, projectiles, bindings and dust clocks with the existing DIO Time Stop", () => {
    const m = fight("petshop-ice");
    forceArenaAssist(m, "petshop-ice");
    m.arena.assists!.active!.age = assistAttackAt("petshop-ice") + 25;
    const before = structuredClone(m.arena);
    m.temporal.activate(0);
    advance(m, 60);
    expect(m.arena).toEqual(before);
    expect(m.temporal.active).toBe(true);
  });
  it("serializes the moving hitboxes and destruction deterministically in all interventions", () => {
    for (const id of Object.keys(assistSpecs) as AssistId[]) {
      const m = fight(id);
      forceArenaAssist(m, id);
      advance(m, 100);
      const mirrored = restore(snapshot(m));
      for (let n = 0; n < assistDuration(id); n++) {
        advance(m);
        advance(mirrored);
        if (n % 35 === 0)
          expect(hashState(snapshot(mirrored)), id).toBe(
            hashState(snapshot(m)),
          );
      }
    }
  });
  it("keeps rare characters rare and changes cooldown with frequency", () => {
    const m = fight("piccolo-blast"),
      s = m.arena.assists!;
    forceArenaAssist(m, "piccolo-blast");
    expect(s.cooldowns["piccolo-blast"]).toBeGreaterThan(6000);
    s.frequency = "low";
    s.active!.age = assistDuration("piccolo-blast") - 1;
    advance(m);
    expect(s.nextAt - s.clock).toBeGreaterThanOrEqual(1800);
  });
  it("Cream eats itself, follows a bounded route and either retreats or leaves upward", () => {
    const m = fight("cream-void");
    forceArenaAssist(m, "cream-void");
    const h = m.arena.assists!.active!;
    h.age =
      assistAttackAt(h.id) + Math.round(assistSpecs[h.id].phases[3] * 0.67);
    const turn = assistProjectiles(h)[0];
    h.age = assistAttackAt(h.id) + assistSpecs[h.id].phases[3] - 1;
    const exit = assistProjectiles(h)[0];
    expect(Math.abs(turn.x - h.source.x)).toBeLessThan(550);
    expect(exit.y).toBeLessThan(100);
    h.variant = 0;
    expect(assistProjectiles(h)[0].x).toBeLessThan(-50);
  });
});
describe("connected Cairo districts", () => {
  it("either fighter can trigger either Hierophant filament and Cream has a circular contact boundary", () => {
    const m = fight("emerald-net");
    forceArenaAssist(m, "emerald-net");
    const h = m.arena.assists!.active!;
    h.age = assistAttackAt(h.id) + 10;
    m.fighters[1].x = h.lane - 75;
    stepArenaAssists(m, [], [neutral(), neutral()]);
    expect(h.triggered).toContainEqual({ seat: 1, age: h.age, x: h.lane - 75 });
    const c = fight("cream-void");
    forceArenaAssist(c, "cream-void");
    const v = c.arena.assists!.active!;
    v.age = assistAttackAt(v.id) + 20;
    const p = assistProjectiles(v)[0];
    expect(assistHitsBody(v, { x: p.x + 55, y: p.y + 55, w: 4, h: 4 })).toBe(
      false,
    );
    expect(assistHitsBody(v, { x: p.x - 10, y: p.y - 10, w: 20, h: 20 })).toBe(
      true,
    );
  });
  it("walks street→mansion→street→viaduct through a visible route while preserving HP, bars, score and clock", () => {
    const m = fight("emerald-splash");
    m.fighters[0].health = 527;
    m.fighters[0].meter = 64;
    for (const to of ["mansion", "street", "viaduct"] as CairoArea[]) {
      const before = {
        hp: m.fighters.map((f) => f.health),
        bars: m.fighters.map((f) => f.meter),
        score: [...m.wins],
        timer: m.timer,
        round: m.round,
      };
      m.arena.cairo!.cooldown = 0;
      expect(beginCairoTravel(m, to)).toBe(true);
      const mirrored = restore(snapshot(m));
      for (let n = 0; n < cairoTravelTicks; n++) {
        advance(m);
        advance(mirrored);
        expect(hashState(snapshot(mirrored))).toBe(hashState(snapshot(m)));
      }
      expect(m.arena.cairo!.area).toBe(to);
      expect({
        hp: m.fighters.map((f) => f.health),
        bars: m.fighters.map((f) => f.meter),
        score: m.wins,
        timer: m.timer,
        round: m.round,
      }).toEqual(before);
      expect(m.fighters.every((f) => f.state === "idle" && f.y === 580)).toBe(
        true,
      );
    }
  });
  it("ignores down+interaction, follows a combat recoil at the entrance and rejects unsafe states", () => {
    const m = fight("emerald-splash");
    m.fighters[0].x = 70;
    m.step([{ ...neutral(), down: true, pressed: ["taunt"] }, neutral()]);
    expect(m.arena.cairo!.travel).toBeUndefined();
    m.fighters[0].x = 170;
    m.fighters[1].x = 70;
    m.fighters[1].vx = -8;
    m.fighters[1].stun = 20;
    m.fighters[1].setState("hitstun");
    m.hits = [
      {
        serial: 1,
        frame: m.frame,
        attacker: 0,
        victim: 1,
        move: "heavy",
        damage: 40,
        blocked: false,
        combo: 1,
      },
    ];
    advance(m);
    expect(m.arena.cairo!.travel?.to).toBe("mansion");
    advance(m, 100);
    expect(m.fighters[0].buffer.snapshot()).toBeDefined();
    m.arena.cairo!.cooldown = 0;
    m.temporal.activate(0);
    expect(beginCairoTravel(m, "street")).toBe(false);
  });
  it("only damages visible objects once per strike and schedules their own collapse, never random falling props", () => {
    const m = fight("emerald-splash"),
      o = m.arena.cairo!.objects.find(
        (o) => o.kind === "lamp" && o.area === "street",
      )!,
      box = { x: o.x - 50, y: o.y - o.h, w: 100, h: o.h };
    damageCairoObjects(m, [box], 100, "strike-a");
    damageCairoObjects(m, [box], 100, "strike-a");
    expect(o.health).toBe(o.maximum - 100);
    damageCairoObjects(m, [box], 100, "strike-b");
    expect(m.arena.assists!.pending).toBe("street-lamp");
    advance(m);
    expect(m.arena.assists!.active?.objectId).toBe(o.id);
  });
  it("keeps themed hazards out of other districts and protects essential routes from Cream", () => {
    const m = fight("cream-void");
    expect(forceArenaAssist(m, "emerald-splash")).toBe(false);
    forceArenaAssist(m, "cream-void");
    const h = m.arena.assists!.active!,
      gate = m.arena.cairo!.objects[0];
    h.lane = gate.x;
    for (let i = 0; i < assistDuration(h.id); i++) advance(m);
    expect(gate.erased).toBe(false);
    expect(gate.broken).toBe(false);
    expect(gate.health).toBe(gate.maximum);
    expect(beginCairoTravel(m, "street")).toBe(true);
  });
});

describe("Cairo NPC placement and temporary effects", () => {
  const ids = Object.values(assistSpecs)
    .filter((s) => s.arena === "cairo" && s.actor !== "urban")
    .map((s) => s.id);
  for (const id of ids)
    for (const region of assistSpecs[id].regions)
      for (const serial of [0, 1, 2])
        it(`${id} in ${region}, entry ${serial}: no objects, marks, holes or bindings remain after departure`, () => {
          const m = fight(id),
            s = m.arena.assists!;
          m.arena.cairo!.area = region as CairoArea;
          s.serial = serial;
          const before = structuredClone({
            objects: m.arena.cairo!.objects,
            terrain: m.arena.terrain,
            saved: m.arena.cairo!.saved,
          });
          forceArenaAssist(m, id);
          const h = s.active!;
          for (let n = 0; n < assistDuration(id) + 1; n++) {
            // Exercise contact and both players, while preserving the authored map.
            const volume = assistProjectiles(h)[0];
            if (volume) {
              const f = m.fighters[n % 2];
              f.x = volume.x;
              f.y = Math.max(480, Math.min(580, volume.y + 45));
              f.vx = f.vy = 0;
            }
            if (id === "emerald-net") m.fighters[n % 2].x = h.lane - 75;
            stepArenaAssists(m, [], [neutral(), neutral()]);
          }
          expect(s.active).toBeUndefined();
          expect(s.bindings).toEqual([]);
          expect({
            objects: m.arena.cairo!.objects,
            terrain: m.arena.terrain,
            saved: m.arena.cairo!.saved,
          }).toEqual(before);
          expect(m.arena.collapsed).toEqual([]);
        });
  it("uses actual parapets/bridge walkway for Kakyoin, never the opposite building facade", () => {
    for (const region of ["street", "viaduct"] as const)
      for (const serial of [0, 1]) {
        const m = fight("emerald-splash");
        m.arena.cairo!.area = region;
        m.arena.assists!.serial = serial;
        forceArenaAssist(m, "emerald-splash");
        const h = m.arena.assists!.active!;
        expect(h.side).toBe(-1);
        h.age = assistSpecs[h.id].phases[0];
        expect(assistPosition(h)).toEqual(
          region === "street" ? { x: 220, y: 315 } : { x: 545, y: 326 },
        );
        expect(assistStaging(h).height).toBe(region === "street" ? 104 : 88);
        h.age = 0;
        expect(assistPosition(h)).toEqual(
          region === "street" ? { x: -120, y: 253.8 } : { x: 190, y: 382 },
        );
      }
  });
  it("Pet Shop's visible dive and damage use the same flight; recovery never teleports back to its perch", () => {
    for (const serial of [0, 1]) {
      const m = fight("petshop-dive");
      m.arena.assists!.serial = serial;
      forceArenaAssist(m, "petshop-dive");
      const h = m.arena.assists!.active!;
      expect(assistPosition(h).y).toBeLessThan(h.source.y);
      h.age = assistAttackAt(h.id) + 51;
      const pos = assistPosition(h),
        hit = assistProjectiles(h)[0];
      expect(hit.x).toBe(pos.x);
      expect(hit.y).toBe(pos.y - 28);
      expect(pos.y).toBeCloseTo(555);
      h.age = assistAttackAt(h.id) + assistSpecs[h.id].phases[3];
      expect(assistPosition(h).y).toBeLessThan(-62);
      expect(assistPosition(h).x < 0 || assistPosition(h).x > 1280).toBe(true);
    }
  });
  it("Jotaro's warning matches Star Platinum's actual short-range strike", () => {
    const m = fight("star-strike");
    forceArenaAssist(m, "star-strike");
    const h = m.arena.assists!.active!;
    h.age = assistAttackAt(h.id) + 15;
    expect(assistProjectiles(h)[0].x).toBe(h.lane);
    expect(assistStaging(h).height).toBe(142);
  });
  it("Iggy protects the region occupied by The Fool, without a hidden centre-lane shield", () => {
    const m = fight("petshop-ice");
    m.arena.assists!.serial = 2;
    forceArenaAssist(m, "petshop-ice");
    const h = m.arena.assists!.active!;
    h.lane = iggyShieldX(h);
    h.age = assistAttackAt(h.id) + 47;
    m.fighters[0].x = iggyShieldX(h);
    stepArenaAssists(m, [], [neutral(), neutral()]);
    expect(m.fighters[0].health).toBe(1000);
    h.lane = 640;
    h.age = assistAttackAt(h.id) + 47;
    m.fighters[0].x = 640;
    stepArenaAssists(m, [], [neutral(), neutral()]);
    expect(m.fighters[0].health).toBeLessThan(1000);
  });
  it("cancels every character intervention cleanly on round end or recoil travel, retaining player-caused damage", () => {
    for (const id of ids)
      for (const reason of ["round", "travel"]) {
        const m = fight(id),
          s = m.arena.assists!;
        m.arena.cairo!.objects[0].health = 120;
        const before = structuredClone(m.arena.cairo!.objects);
        forceArenaAssist(m, id);
        s.active!.age = assistAttackAt(id) + 30;
        s.bindings = [{ seat: 0, kind: "frost", remaining: 45, escape: 0 }];
        if (reason === "round") {
          m.phase = "roundEnd";
          stepArenaAssists(m, [], [neutral(), neutral()]);
        } else {
          const to = m.arena.cairo!.area === "street" ? "mansion" : "street";
          expect(
            beginCairoTravel(m, to, {
              victim: 1,
              attacker: 0,
              direction: m.arena.cairo!.area === "mansion" ? 1 : -1,
              serial: 1,
              origin: 1185,
              ticks: 60,
            }),
          ).toBe(true);
        }
        expect(s.active).toBeUndefined();
        expect(s.bindings).toEqual([]);
        expect(m.arena.cairo!.objects).toEqual(before);
      }
  });
});

it("Horus ice contact follows the inclined spear and ignores empty corners of its bounds", () => {
  const m = fight("petshop-ice");
  forceArenaAssist(m, "petshop-ice");
  const h = m.arena.assists!.active!;
  h.age = assistAttackAt(h.id) + 5;
  const p = assistProjectiles(h)[0];
  expect(assistHitsBody(h, { x: p.x - 3, y: p.y - 3, w: 6, h: 6 })).toBe(true);
  expect(
    assistHitsBody(h, {
      x: p.x + Math.sign(Math.sin(p.angle ?? 0)) * p.w * 0.46,
      y: p.y + Math.sign(Math.cos(p.angle ?? 0)) * p.h * 0.46,
      w: 2,
      h: 2,
    }),
  ).toBe(false);
});
