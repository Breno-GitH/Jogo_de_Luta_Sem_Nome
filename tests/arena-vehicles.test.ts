import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { applyEventContacts, eventTiming, forceArenaEvent, isArenaEvent } from "../src/engine/arena-events";
import { vehicleCargo, vehicleCargoAt, vehicleCrosses, vehicleMotion } from "../src/engine/arena-vehicles";
import { neutral } from "../src/engine/types";
import { hashState, restore, snapshot } from "../src/engine/state";

function setup(cross = false, right = false) {
  const m = new Match(characters.ben, { arenaId: "undertown", arenaMode: "interativo" }); m.phase = "fight";
  forceArenaEvent(m.arena, "primary", "cargo-cart"); const h = m.arena.hazard!;
  if (!isArenaEvent(h)) throw Error("event"); h.vehicleCross = cross;
  if (right) { h.source.x = 1205; h.x = 840; }
  return { m, h, t: eventTiming(m.arena, h) };
}
describe("arena vehicles", () => {
  for (const right of [false, true]) it(`advances, releases cargo and reverses out without teleporting (${right})`, () => {
    const { h, t } = setup(false, right), start = t.preparation + t.warning;
    expect(vehicleMotion(h, t).visible).toBe(false);
    h.age = start + t.action; expect(vehicleMotion(h, t).x).toBe(h.x);
    expect(vehicleCargoAt(h, t)).toBe(h.age); h.age += 8; expect(vehicleCargo(h, t)).toHaveLength(2);
    h.age = start + t.action + t.impact + 30; const reverse = vehicleMotion(h, t);
    expect(reverse.reversing).toBe(true); expect(right ? reverse.x > h.x : reverse.x < h.x).toBe(true);
    h.age += 80; expect(vehicleMotion(h, t).visible).toBe(false);
  });
  it("makes the full traversal rare and deterministic", () => {
    const samples = Array.from({ length: 1000 }, (_, i) => vehicleCrosses(i + 1));
    const count = samples.filter(Boolean).length; expect(count).toBeGreaterThan(60); expect(count).toBeLessThan(140);
    expect(samples).toEqual(Array.from({ length: 1000 }, (_, i) => vehicleCrosses(i + 1)));
  });
  it("crosses the entire lane and can hit both fighters once without targeting either", () => {
    const { m, h, t } = setup(true); m.fighters[0].x = 300; m.fighters[1].x = 1000;
    for (let n = 0; n < t.preparation + t.warning + t.action + 45; n++) { h.age = n; applyEventContacts(m, h); }
    expect(h.affected).toEqual([true, true]); expect(m.fighters.map(f => f.health)).toEqual([991, 991]);
    expect(vehicleMotion(h, t).visible).toBe(false); expect(vehicleMotion(h, t).reversing).toBe(false);
  });
  it("keeps forward, cargo and reverse clocks identical after a LAN snapshot", () => {
    const { m } = setup(false), mirror = restore(snapshot(m));
    for (let n = 0; n < 400; n++) {
      m.step([neutral(), neutral()]); mirror.step([neutral(), neutral()]);
      expect(hashState(snapshot(m))).toBe(hashState(snapshot(mirror)));
    }
  });
});
