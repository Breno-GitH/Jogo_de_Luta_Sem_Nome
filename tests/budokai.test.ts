import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  forceArenaEvent,
  isArenaEvent,
  eventTiming,
  impactAt,
  applyEventContacts,
} from "../src/engine/arena-events";
import { applyEventConsequence, ringBounds } from "../src/engine/arena-terrain";

const step = (m: Match, n = 1) => {
  for (let i = 0; i < n; i++) m.step([neutral(), neutral()]);
};
function fight(classic = false) {
  const m = new Match(
    characters.goku,
    { arenaId: "budokai", arenaMode: classic ? "classico" : "caotico" },
    characters.samurai,
  );
  m.phase = "fight";
  return m;
}
function lose(m: Match, seat: number) {
  m.fighters[seat].health = 0;
  step(m);
  expect(m.phase).toBe("roundEnd");
  for (let i = 0; i < 240 && m.phase === "roundEnd"; i++) step(m);
}
function nextFight(m: Match) {
  for (let i = 0; i < 1200 && m.phase !== "fight"; i++) step(m);
  expect(m.phase).toBe("fight");
}

describe("Budokai round-linked Other World and resurrection", () => {
  for (const loser of [0, 1])
    it(`seat ${loser}: first defeat travels, equalizer summons Shenlong, deciding round returns`, () => {
      const m = fight();
      m.fighters[0].meter = 57;
      m.fighters[1].meter = 32;
      lose(m, loser);
      expect(m.round).toBe(2);
      expect(m.budokaiSeries?.firstLoser).toBe(loser);
      expect(m.budokaiSeries?.pending).toBe("departure");
      const hp = m.fighters.map((f) => f.health),
        bars = m.fighters.map((f) => f.meter);
      step(m);
      expect(m.arena.budokai?.sequence?.kind).toBe("departure");
      const copy = restore(snapshot(m));
      for (let n = 0; n < 215; n++) {
        step(m);
        step(copy);
        expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
      }
      expect(m.fighters.map((f) => f.health)).toEqual(hp);
      expect(m.fighters.map((f) => f.meter)).toEqual(bars);
      nextFight(m);
      expect(m.arena.budokai?.area).toBe("snake");
      expect(m.budokaiSeries?.used).toBe(true);
      expect(m.arena.ringOutSeat).toBeUndefined();
      const clock = m.timer;
      step(m, 300);
      expect(m.timer).toBe(clock - 300);
      expect(m.arena.budokai?.area).toBe("snake");
      lose(m, 1 - loser);
      expect(m.wins).toEqual([1, 1]);
      expect(m.round).toBe(3);
      step(m);
      expect(m.arena.budokai?.sequence?.kind).toBe("wish");
      const hp2 = m.fighters.map((f) => f.health),
        bars2 = m.fighters.map((f) => f.meter);
      step(m, 420);
      expect(m.arena.budokai?.sequence?.kind).toBe("return");
      step(m, 150);
      expect(m.fighters.map((f) => f.health)).toEqual(hp2);
      expect(m.fighters.map((f) => f.meter)).toEqual(bars2);
      nextFight(m);
      expect(m.arena.budokai?.area).toBe("tournament");
      expect(m.budokaiSeries).toMatchObject({
        used: true,
        returned: true,
        otherworld: false,
      });
      lose(m, loser);
      expect(m.phase).toBe("finished");
      expect(m.budokaiSeries?.pending).toBeUndefined();
    });
  it("a two-to-zero victory ends in the Other World without an automatic wish", () => {
    const m = fight();
    lose(m, 1);
    nextFight(m);
    expect(m.arena.budokai?.area).toBe("snake");
    lose(m, 1);
    expect(m.phase).toBe("finished");
    expect(m.wins).toEqual([2, 0]);
    expect(m.budokaiSeries?.returned).toBe(false);
    expect(m.arena.budokai?.sequence).toBeUndefined();
  });
  it("a real finishing attack cannot strand departure behind leftover hitstop", () => {
    const m = fight();
    m.fighters[0].x = 570;
    m.fighters[1].x = 620;
    m.fighters[1].health = 1;
    m.step([{ ...neutral(), pressed: ["light"] }, neutral()]);
    for (let n = 0; n < 180 && m.phase === "fight"; n++) step(m);
    expect(m.phase).toBe("roundEnd");
    expect(m.hitstop).toBeGreaterThan(0);
    while (m.phase === "roundEnd") step(m);
    step(m);
    expect(m.arena.budokai?.sequence?.kind).toBe("departure");
    nextFight(m);
    expect(m.arena.budokai?.area).toBe("snake");
    expect(m.wins).toEqual([1, 0]);
  });
  it("Classic and training never start the journey, and common hits or low HP do not trigger it", () => {
    const classic = fight(true);
    lose(classic, 1);
    nextFight(classic);
    expect(classic.arena.budokai?.area).toBe("tournament");
    expect(classic.budokaiSeries?.used).toBe(false);
    const m = fight();
    m.fighters.forEach((f) => (f.health = 100));
    step(m, 180);
    expect(m.budokaiSeries?.used).toBe(false);
    expect(m.arena.budokai?.sequence).toBeUndefined();
    const training = fight();
    training.rules.training = true;
    lose(training, 1);
    step(training, 2);
    expect(training.budokaiSeries?.used).toBe(false);
  });
  it("a drawn round does not identify a loser or award a journey", () => {
    const m = fight();
    m.fighters.forEach((f) => (f.health = 0));
    step(m);
    expect(m.wins).toEqual([0, 0]);
    expect(m.budokaiSeries?.pending).toBeUndefined();
  });
  it("ring-out keeps the expelled fighter below the platform until the next round", () => {
    const m = fight(),
      f = m.fighters[0];
    f.x = 60;
    f.stun = 20;
    f.setState("hitstun");
    m.hits = [
      {
        serial: 1,
        frame: m.frame,
        attacker: 1,
        victim: 0,
        move: "ringout-proof",
        damage: 50,
        blocked: false,
        combo: 1,
      },
    ];
    step(m, 35);
    expect(m.phase).toBe("roundEnd");
    expect(m.message).toBe("FORA DO RINGUE");
    expect(f.y).toBeGreaterThan(580);
    expect(m.wins).toEqual([0, 1]);
  });
  it("DIO freezes a cutscene and old floor holes are discarded without moving ring-out limits", () => {
    const m = fight();
    lose(m, 1);
    step(m);
    m.temporal.activate(0);
    const before = snapshot(m).arena;
    step(m, 30);
    expect(snapshot(m).arena).toEqual(before);
    m.temporal.finish();
    step(m, 211);
    const old = snapshot(fight());
    old.arena.terrain.push({
      id: "old-hole",
      kind: "ring-edge",
      x: 68,
      y: 580,
      w: 82,
      h: 30,
      age: 0,
      life: 0,
      health: 0,
      hitBy: [],
    });
    old.arena.collapsed = [96];
    const copy = restore(old);
    expect(copy.arena.terrain).toEqual([]);
    expect(copy.arena.collapsed).toEqual([]);
    expect(ringBounds(copy.arena)).toEqual([68, 1212]);
  });
  it("energy hazards disappear without scenery objects, debris, marks or leftover collision", () => {
    const m = fight();
    expect(m.arena.budokai).not.toHaveProperty("objects");
    for (const kind of [
      "ki-flare",
      "ki-crossfire",
      "ring-shockwave",
      "snake-pulse",
    ] as const) {
      forceArenaEvent(m.arena, "primary", kind);
      const h = m.arena.hazard!;
      if (!isArenaEvent(h)) throw Error("Missing event");
      applyEventConsequence(m.arena, h);
      expect(m.arena.terrain).toEqual([]);
      h.age = impactAt(m.arena, h) + 100;
      const hp = m.fighters[0].health;
      applyEventContacts(m, h);
      expect(m.fighters[0].health).toBe(hp);
    }
    expect(m.arena.collapsed).toEqual([]);
    expect(ringBounds(m.arena)).toEqual([68, 1212]);
  });
  for (const kind of [
    "ki-flare",
    "ki-crossfire",
    "ring-shockwave",
    "snake-pulse",
    "spirit-gust",
  ] as const)
    it(`${kind} has warning, real contact and at most one nonlethal contact per fighter`, () => {
      const m = fight();
      if (kind.startsWith("snake") || kind === "spirit-gust")
        m.arena.budokai!.area = "snake";
      forceArenaEvent(m.arena, "primary", kind);
      const h = m.arena.hazard;
      if (!isArenaEvent(h)) throw Error("Missing event");
      const t = eventTiming(m.arena, h),
        f = m.fighters[0];
      f.x =
        kind === "ring-shockwave" ? 400 : kind === "spirit-gust" ? 640 : h.x;
      f.health = 100;
      expect(t.preparation + t.warning).toBeGreaterThanOrEqual(90);
      h.age = 0;
      applyEventContacts(m, h);
      expect(f.health).toBe(100);
      for (
        let n = t.preparation + t.warning;
        n < impactAt(m.arena, h) + t.impact;
        n++
      ) {
        h.age = n;
        applyEventContacts(m, h);
      }
      expect(h.affected[0]).toBe(true);
      expect(f.health).toBe(
        kind === "spirit-gust"
          ? 100
          : kind === "ring-shockwave"
            ? 92
            : kind === "ki-flare"
              ? 88
              : kind === "ki-crossfire"
                ? 91
                : 94,
      );
      const hp = f.health;
      applyEventContacts(m, h);
      expect(f.health).toBe(hp);
      applyEventConsequence(m.arena, h);
      expect(m.arena.terrain.some((t) => t.kind === "ring-edge")).toBe(false);
    });
});
