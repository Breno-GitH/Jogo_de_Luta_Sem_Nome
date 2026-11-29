import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { stepArena } from "../src/engine/arenas";
import { forceArenaEvent, eventTiming, impactAt, isArenaEvent, eventVolumes, applyEventContacts } from "../src/engine/arena-events";
import { eniesBreachDelay, eniesEventSpec, eniesShotCount, eniesShotX, type EniesEventKind } from "../src/engine/enies-bombardment";
import { hasMainFloor, supportHeight } from "../src/engine/arena-layouts";
import { restore, snapshot, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";

function setup(kind: EniesEventKind) {
  const m = new Match(characters.samurai, { arenaId: "enies", arenaMode: "interativo", training: true }, characters.goku);
  m.phase = "fight"; m.fighters[0].x = 80; m.fighters[1].x = 1200;
  forceArenaEvent(m.arena, "primary", kind); const h = m.arena.hazard;
  if (!isArenaEvent(h)) throw Error("bombardment");
  return { m, h, impact: impactAt(m.arena, h) };
}
describe("Enies Lobby physical bombardments", () => {
  for (const kind of ["buster-call", "concentrated-salvo"] as const) it(`${kind}: every direct shell removes support and leaves a persistent opening`, () => {
    const { m, h, impact } = setup(kind);
    for (let shot = 0; shot < eniesShotCount(h); shot++) {
      const target = eniesShotX(h, shot); h.age = impact + eniesBreachDelay(h, shot) - 1;
      expect(hasMainFloor(m.arena, target)).toBe(true);
      stepArena(m, []); expect(hasMainFloor(m.arena, target)).toBe(false);
      expect(m.arena.terrain.filter(t => t.kind === "bridge-breach")).toHaveLength(shot + 1);
      m.fighters[0].x = target; expect(supportHeight(m.arena, m.fighters[0])).toBe(Infinity); m.fighters[0].x = 80;
    }
    m.arena.hazard = undefined; m.arena.nextEventAt = 1e6;
    for (let n = 0; n < 900; n++) stepArena(m, []);
    expect(m.arena.terrain).toHaveLength(eniesShotCount(h)); expect(hasMainFloor(m.arena, 80)).toBe(true);
  });
  it("only direct bombardments are scheduled; no pillar event returns in either level", () => {
    const { m } = setup("buster-call");
    for (const level of [0, 1] as const) {
      m.arena.level = level;
      const kinds = Array.from({ length: 18 }, (_, serial) => eniesEventSpec(m.arena, undefined, serial + 1).kind);
      expect(new Set(kinds)).toEqual(new Set(["buster-call", "concentrated-salvo"]));
    }
  });
  it("a real unsupported descent completes the already-fired salvo, preserves HP and replays identically", () => {
    const { m, h, impact } = setup("buster-call"); m.fighters[0].x = eniesShotX(h, 0);
    h.age = impact - 1; m.step([neutral(), neutral()]); expect(m.arena.transition).toBeDefined();
    const hp = m.fighters.map(f => f.health), timer = m.timer, mirror = restore(snapshot(m));
    for (let n = 0; n < 26; n++) { m.step([neutral(), neutral()]); mirror.step([neutral(), neutral()]); }
    expect(h.structuralShots).toEqual([0, 1, 2]); expect(m.arena.terrain).toHaveLength(3);
    for (let n = 0; n < 58; n++) {
      m.step([neutral(), neutral()]); mirror.step([neutral(), neutral()]); expect(hashState(snapshot(m))).toBe(hashState(snapshot(mirror)));
    }
    expect(m.arena.level).toBe(1); expect(m.fighters.map(f => f.health)).toEqual(hp); expect(m.timer).toBe(timer);
  });
  it("a breach still catches a late entrant near its edge after the event has ended", () => {
    const { m, h, impact } = setup("buster-call"); h.age = impact - 1; stepArena(m, []);
    m.arena.hazard = undefined; m.arena.nextEventAt = 1e6;
    m.fighters[0].x = eniesShotX(h, 0) - 40; m.step([neutral(), neutral()]); expect(m.arena.transition).toBeDefined();
  });
  it("the lower arena keeps ships at water level and floor support, without a third-level fall", () => {
    const { m } = setup("concentrated-salvo"); m.arena.level = 1;
    forceArenaEvent(m.arena, "primary", "concentrated-salvo"); const h = m.arena.hazard; if (!isArenaEvent(h)) throw Error("salvo");
    expect(h.source).toEqual({ x: 190, y: 345 }); const t = eventTiming(m.arena, h);
    h.age = impactAt(m.arena, h) + t.impact - 1; stepArena(m, []);
    expect(m.arena.terrain.every(t => t.kind === "bridge-chip")).toBe(true);
    expect(hasMainFloor(m.arena, h.x)).toBe(true); expect(m.arena.transition).toBeUndefined();
    h.age = t.preparation; expect(eventVolumes(m.arena, h)).toEqual([]);
  });
});
