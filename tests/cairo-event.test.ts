import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { createArena, stepArena } from "../src/engine/arenas";
import { applyEventContacts, canScheduleArenaEvent, createArenaEvent, eventTiming, eventVolumes, impactAt } from "../src/engine/arena-events";
import { applyEventConsequence, resolveArenaObstacles, stepArenaTerrain } from "../src/engine/arena-terrain";
import { cairoAwningContact, cairoAwningLanded, cairoFallingAwning, cairoTaxi } from "../src/engine/cairo-event";
import { hashState, restore, snapshot } from "../src/engine/state";

function setup(fighter: "dio" | "samurai" = "dio") {
  const m = new Match(characters[fighter], { training: true, arenaId: "cairo", arenaMode: "interativo" }, characters.goku);
  m.phase = "fight";
  const h = createArenaEvent(m.arena); m.arena.hazard = h;
  return { m, h, t: eventTiming(m.arena, h), impact: impactAt(m.arena, h) };
}
describe("Cairo's street accident", () => {
  it("uses a fixed depth approach and a full-size taxi, independent of fighter health or position", () => {
    const { m, h, t, impact } = setup(), original = structuredClone(h);
    expect(cairoTaxi(h, t)).toMatchObject({ x: 640, y: 388, width: 58 });
    h.age = impact; expect(cairoTaxi(h, t)).toMatchObject({ x: 1050, y: 545, width: 330 });
    m.fighters[0].health = 1; m.fighters[0].x = 40;
    original.age = impact; expect(cairoTaxi(h, t)).toEqual(cairoTaxi(original, t));
  });
  it("warns before the crash and again before the awning, with one nonlethal hit per contact", () => {
    const { m, h, t, impact } = setup(), actor = m.fighters[0]; actor.x = h.x;
    for (let age = 0; age < impact; age++) { h.age = age; applyEventContacts(m, h); }
    expect(actor.health).toBe(1000);
    h.age = impact; h.stage = "impact"; applyEventContacts(m, h); applyEventContacts(m, h);
    expect(actor.health).toBe(990);
    for (let age = 18; age < 48; age++) {
      h.age = impact + age; expect(cairoAwningContact(h, t)).toBeUndefined(); applyEventContacts(m, h);
    }
    expect(actor.health).toBe(990);
    h.stage = "aftermath";
    // The canopy hits only along its actual falling path, not an electrical floor patch.
    h.age = impact + 48; expect(cairoFallingAwning(h, t).visible).toBe(true);
    actor.y = 690; applyEventContacts(m, h); expect(actor.health).toBe(990);
    actor.y = 580;
    for (let age = 48; age < 130; age++) { h.age = impact + age; applyEventContacts(m, h); }
    expect(actor.health).toBe(987); expect(h.affected[0]).toBe(true); expect(h.residueAffected[0]).toBe(true);
    expect(eventVolumes(m.arena, h)).toEqual([]); expect(cairoAwningContact(h, t)).toBeUndefined();
  });
  it("creates an obstacle only after landing, allows breaking it, and leaves the wrecked frontage", () => {
    const { m, h } = setup("samurai"); applyEventConsequence(m.arena, h); applyEventConsequence(m.arena, h);
    expect(m.arena.terrain.map(t => t.kind)).toEqual(["cairo-frame", "cairo-wreck", "awning-wreck"]);
    const cloth = m.arena.terrain[2], actor = m.fighters[0]; actor.x = h.x;
    resolveArenaObstacles(m.arena, actor, h.x - 100); expect(actor.x).toBe(h.x);
    cloth.age = cairoAwningLanded; resolveArenaObstacles(m.arena, actor, h.x - 100); expect(actor.x).toBeLessThan(cloth.x);
    actor.x = cloth.x - 20; actor.y = 580; actor.facing = 1; cloth.health = 1;
    actor.attack("crouch_medium"); actor.stateFrame = actor.move!.startup + 1;
    stepArenaTerrain(m); expect(m.arena.terrain.some(t => t.kind === "awning-wreck")).toBe(false);
    expect(canScheduleArenaEvent(m.arena)).toBe(false);
    m.arena.hazard = undefined;
    for (let n = 0; n < 2200; n++) stepArena(m, []);
    expect(m.arena.hazard).toBeUndefined(); expect(m.arena.terrain).toHaveLength(2);
    expect(canScheduleArenaEvent(createArena("cairo", "interativo"))).toBe(true);
  });
  it("freezes the complete sequence with DIO and replays every crash, fall and persistence tick", () => {
    const { m } = setup(), mirror = restore(snapshot(m));
    for (let n = 0; n < 520; n++) {
      if (n === 230) { m.temporal.activate(0); mirror.temporal.activate(0); }
      const before = JSON.stringify(m.arena);
      stepArena(m, []); stepArena(mirror, []);
      if (n >= 230 && n < 260) expect(JSON.stringify(m.arena)).toBe(before);
      if (n === 259) { m.temporal.finish(); mirror.temporal.finish(); }
      expect(hashState(snapshot(m))).toBe(hashState(snapshot(mirror)));
    }
    expect(m.arena.terrain.map(t => t.kind)).toContain("cairo-wreck");
  });
});
