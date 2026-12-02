import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { stepArena } from "../src/engine/arenas";
import { beginAnteikuTravel, anteikuDoor, anteikuTravelTicks } from "../src/engine/anteiku-arena";
import { forceArenaEvent, isArenaEvent, eventTiming, eventVolumes, applyEventContacts, impactAt } from "../src/engine/arena-events";
import { snapshot, restore, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";
const fight = (classic = false) => { const m = new Match(characters.ben, { training: true, arenaId: "anteiku", arenaMode: classic ? "classico" : "interativo" }, characters.asta); m.phase = "fight"; return m; };
const ticks = (m: Match, n: number) => { for (let i = 0; i < n; i++) m.step([neutral(), neutral()]); };
describe("Anteiku street and cafe", () => {
  it("uses the upper landing and exterior stair height in both directions", () => {
    const m = fight(), a = m.arena;
    beginAnteikuTravel(m); ticks(m, 30);
    expect(m.fighters.every(f => f.y === 430)).toBe(true);
    ticks(m, 20); expect(m.fighters.every(f => f.y === 580 && f.x > 850)).toBe(true);
    ticks(m, anteikuTravelTicks - 50); expect(a.anteiku!.area).toBe("cafe");
    a.anteiku!.cooldown = 0; beginAnteikuTravel(m); ticks(m, 30);
    expect(m.fighters.every(f => f.y === 580 && f.x > 1280)).toBe(true);
    ticks(m, 20); expect(m.fighters.every(f => f.y > 430 && f.y < 450)).toBe(true);
    ticks(m, anteikuTravelTicks - 50); expect(m.fighters.every(f => f.y === 580)).toBe(true);
    expect(a.anteiku!.area).toBe("street");
  });
  it("enters and returns in the same round, retaining resources, form and per-area destruction", () => {
    const m = fight(), a = m.arena, f = m.fighters[0];
    f.health = 714; f.meter = 51; f.omnitrix!.active = "xlr8";
    a.phase = 2; a.integrity = 4;
    a.terrain = [{ id: "proof", kind: "lamp", x: 200, y: 580, w: 80, h: 30, age: 50, life: 600, health: 12, hitBy: [] }];
    const clock = m.timer;
    expect(beginAnteikuTravel(m)).toBe(true); ticks(m, anteikuTravelTicks);
    expect(a.anteiku!.area).toBe("cafe"); expect(a.terrain).toEqual([]); expect(m.timer).toBe(clock);
    expect([f.health, f.meter, f.omnitrix!.active]).toEqual([714, 51, "xlr8"]);
    expect(f.state).toBe("idle"); expect(f.y).toBe(580);
    expect(beginAnteikuTravel(m)).toBe(false);
    a.anteiku!.cooldown = 0; expect(beginAnteikuTravel(m)).toBe(true); ticks(m, anteikuTravelTicks);
    expect(a.anteiku!.area).toBe("street"); expect(a.phase).toBe(2); expect(a.terrain[0].id).toBe("proof"); expect(a.terrain[0].age).toBe(50);
    expect([f.health, f.meter, f.omnitrix!.active]).toEqual([714, 51, "xlr8"]);
  });
  it("never carries projectiles or Ben objects into the other room or leaks transition inputs", () => {
    const m = fight(), f = m.fighters[0]; f.omnitrix!.objects = [{} as never];
    m.projectiles = [{} as never]; m.kiProjectiles = [{} as never]; m.beams = [{} as never];
    expect(beginAnteikuTravel(m)).toBe(true);
    for (let i = 0; i < anteikuTravelTicks; i++) m.step([{ ...neutral(), pressed: ["ultimate", "heavy"] }, neutral()]);
    expect(f.state).toBe("idle"); expect(f.buffer.actions).toEqual([]); expect(m.cinematicActive).toBe(false);
    expect([m.projectiles.length, m.kiProjectiles.length, m.beams.length, f.omnitrix!.objects.length]).toEqual([0, 0, 0, 0]);
  });
  it("respects classic, intro, KO, cinematic, capture and hitstop guards", () => {
    const classic = fight(true); expect(beginAnteikuTravel(classic)).toBe(false);
    const m = fight(); m.phase = "intro"; expect(beginAnteikuTravel(m)).toBe(false); m.phase = "fight";
    m.hitstop = 8; expect(beginAnteikuTravel(m)).toBe(false); m.hitstop = 0;
    m.pandemonium = {} as Match["pandemonium"]; expect(beginAnteikuTravel(m)).toBe(false); m.pandemonium = undefined;
    m.fighters[1].health = 0; expect(beginAnteikuTravel(m)).toBe(false);
  });
  it("only a strong unblocked impact near the actual entrance requests travel", () => {
    const m = fight(); const hit = { serial: 1, frame: 1, attacker: 0 as const, victim: 1 as const, move: "proof", damage: 60, blocked: false, combo: 1 };
    m.fighters[1].x = 1000; stepArena(m, [hit]); expect(m.arena.anteiku!.travel).toBeUndefined();
    m.fighters[1].x = anteikuDoor(m.arena); stepArena(m, [{ ...hit, serial: 2, blocked: true }]); expect(m.arena.anteiku!.travel).toBeUndefined();
    stepArena(m, [{ ...hit, serial: 3, damage: 20 }]); expect(m.arena.anteiku!.travel).toBeUndefined();
    m.fighters[1].stun = 20; m.fighters[1].vx = 8; m.fighters[1].setState("hitstun");
    m.hitstop = 7; stepArena(m, [{ ...hit, serial: 4 }]); expect(m.arena.access?.impacts[0]?.victim).toBe(1); expect(m.arena.anteiku!.travel).toBeUndefined();
    m.hitstop = 0; stepArena(m, []); expect(m.arena.anteiku!.travel?.to).toBe("cafe");
  });
  it("crouching near the stair never changes areas without a combat recoil", () => {
    const m = fight(), f = m.fighters[0]; f.x = anteikuDoor(m.arena); m.fighters[1].x = 1100;
    for (let i = 0; i < 45; i++) m.step([{ ...neutral(), down: true }, neutral()]); expect(m.arena.anteiku!.travel).toBeUndefined();
    m.fighters[1].x = 650; m.step([neutral(), neutral()]); m.step([{ ...neutral(), down: true }, neutral()]); m.step([neutral(), neutral()]);
    expect(m.arena.anteiku!.travel).toBeUndefined();
    for (let i = 0; i < 38; i++) m.step([{ ...neutral(), down: true }, neutral()]); expect(m.arena.anteiku!.travel).toBeUndefined();
  });
  it("freezes travel during DIO time stop and replays every travel tick identically", () => {
    const m = fight(); beginAnteikuTravel(m); const mirror = restore(snapshot(m));
    m.temporal.activate(0); const before = JSON.stringify(m.arena); for (let i = 0; i < 45; i++) stepArena(m, []);
    expect(JSON.stringify(m.arena)).toBe(before); m.temporal.finish();
    // Temporal state is intentionally different here; compare the connected arena choreography.
    for (let i = 0; i < anteikuTravelTicks; i++) { stepArena(m, []); stepArena(mirror, []); expect(m.arena).toEqual(mirror.arena); }
    const restored = restore(snapshot(m)); expect(hashState(snapshot(restored))).toBe(hashState(snapshot(m)));
  });
  it("selects area-specific events, with warnings, nonlethal deduplicated contacts and no indoor storm", () => {
    for (const [area, kinds] of [["street", ["storm", "ccg-raid"]], ["cafe", ["cafe-rattle", "cafe-intervention"]]] as const) for (const kind of kinds) {
      const m = fight(), a = m.arena; a.anteiku!.area = area; forceArenaEvent(a, "primary", kind);
      if (!isArenaEvent(a.hazard)) throw Error("event"); const h = a.hazard;
      expect(h.kind).toBe(kind); expect(eventTiming(a, h).preparation + eventTiming(a, h).warning).toBeGreaterThanOrEqual(96); expect(eventVolumes(a, h)).toEqual([]);
      h.age = impactAt(a, h); h.stage = "impact"; const target = m.fighters[1]; target.x = h.x; target.health = 9;
      for (let n = 0; n < 30; n++) applyEventContacts(m, h);
      expect(target.health).toBeGreaterThan(0); expect(target.health).toBeLessThan(9);
    }
    const m = fight(); m.arena.anteiku!.area = "cafe"; forceArenaEvent(m.arena, "primary", "storm"); expect(m.arena.hazard!.kind).not.toBe("storm");
  });
});
