import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { damageUchihaStructures, uchihaObjectBox } from "../src/engine/uchiha-structure";
import { applyEventContacts, createArenaEvent, eventTiming, eventVolumes, forceArenaEvent, impactAt, isArenaEvent } from "../src/engine/arena-events";
import { applyEventConsequence } from "../src/engine/arena-terrain";
import { stepArena } from "../src/engine/arenas";
import { hashState, restore, snapshot } from "../src/engine/state";

function fight(character: keyof typeof characters = "samurai", classic = false) {
  const m = new Match(characters[character], { arenaId: "uchiha", arenaMode: classic ? "classico" : "interativo", training: true }, characters.goku);
  m.phase = "fight"; m.arena.nextEventAt = 1e6; return m;
}
const run = (m: Match, n: number) => { for (let tick = 0; tick < n; tick++) m.step([neutral(), neutral()]); };
const object = (m: Match, id: string) => m.arena.uchiha!.objects.find(o => o.id === id)!;
const event = (m: Match) => { const h = m.arena.hazard; if (!isArenaEvent(h)) throw Error("Uchiha event missing"); return h; };

describe("individually destructible Uchiha architecture", () => {
  it("damages only intersected architecture, once per cast, and preserves the untouched objects", () => {
    const m = fight(), pillar = object(m, "pillar-left"), box = uchihaObjectBox(pillar);
    damageUchihaStructures(m, [{ x: 600, y: 500, w: 20, h: 50 }], 60, "miss", 0);
    expect(m.arena.uchiha!.objects.every(o => o.health === o.maximum)).toBe(true);
    damageUchihaStructures(m, [box], 60, "first", 0); damageUchihaStructures(m, [box], 60, "first", 0);
    expect(pillar.health).toBe(120); expect(pillar.direction).toBe(-1);
    expect(m.arena.uchiha!.objects.filter(o => o.id !== pillar.id).every(o => o.health === o.maximum)).toBe(true);
    m.fighters[0].x = 40; damageUchihaStructures(m, [box], 60, "second", 0);
    expect(pillar.health).toBe(60); expect(pillar.direction).toBe(1);
  });
  it("a real normal sword attack reaches the pillar without needing to hit the opponent", () => {
    const m = fight(), f = m.fighters[0], p = object(m, "pillar-left"); f.x = 170; f.facing = -1; m.fighters[1].x = 1200;
    expect(f.attack("stand_heavy")).toBe(true); run(m, 70);
    expect(p.health).toBeLessThan(p.maximum); expect(m.hits).toEqual([]); expect(m.fighters[1].health).toBe(1000);
  });
  for (const move of ["ki_light", "kamehameha_medium"] as const) it(`${move}: existing projectile geometry damages the architecture`, () => {
    const m = fight("goku"), f = m.fighters[0], p = object(m, "pillar-right"); f.x = 500; f.facing = 1; m.fighters[1].x = 60;
    expect(f.attack(move)).toBe(true); run(m, 130);
    expect(p.health).toBeLessThan(p.maximum); expect(m.fighters[1].health).toBe(1000);
  });
  for (const id of ["wall-left", "stairs-left", "throne-left", "ceiling"]) it(`${id}: its own health schedules a physical collapse`, () => {
    const m = fight(), o = object(m, id);
    damageUchihaStructures(m, [uchihaObjectBox(o)], o.maximum, `break:${id}`, 0); stepArena(m, []);
    const h = event(m); expect(h.objectId).toBe(id); expect(h.source.x).toBe(o.x);
    expect(h.kind).toBe(id === "ceiling" ? "roof-collapse" : "masonry-fall");
    expect(o.broken).toBe(false); expect(h.stage).toBe("preparation");
    h.age = impactAt(m.arena, h) - 1; stepArena(m, []);
    expect(o.broken).toBe(true); expect(m.arena.terrain.some(t => t.kind === "rubble")).toBe(false);
  });
  it("falling stone has moving contact geometry after the warning, with only one nonlethal hit", () => {
    const m = fight(); forceArenaEvent(m.arena, "primary", "column-collapse"); const h = event(m), t = eventTiming(m.arena, h);
    h.age = t.preparation + t.warning - 1; expect(eventVolumes(m.arena, h)).toEqual([]);
    h.age = impactAt(m.arena, h) - 1; const boxes = eventVolumes(m.arena, h); expect(boxes.length).toBeGreaterThan(4);
    const f = m.fighters[1]; f.x = h.x; f.health = 100;
    applyEventContacts(m, h); applyEventContacts(m, h); expect(f.health).toBe(88);
    f.health = 1; h.affected[1] = false; applyEventContacts(m, h); expect(f.health).toBe(1);
  });
  it("two broken columns schedule the roof; final ruins persist without a pasted floor obstacle", () => {
    const m = fight();
    for (const id of ["pillar-left", "pillar-right"]) {
      m.arena.hazard = undefined; const o = object(m, id);
      damageUchihaStructures(m, [uchihaObjectBox(o)], o.maximum, id, 0); stepArena(m, []);
      const h = event(m); expect(h.objectId).toBe(id); applyEventConsequence(m.arena, h);
    }
    m.arena.hazard = undefined; stepArena(m, []); const h = event(m); expect(h.kind).toBe("roof-collapse");
    applyEventConsequence(m.arena, h); expect(m.arena.uchiha!.roofBroken).toBe(true);
    m.arena.hazard = undefined; run(m, 1200);
    expect(m.arena.hazard).toBeUndefined(); expect(m.arena.phase).toBe(4);
    expect(m.arena.terrain.some(t => t.kind === "roof" && t.life === 0)).toBe(true);
    expect(m.arena.terrain.filter(t => t.kind === "rubble")).toEqual([]);
  });
  it("Kirin queues the final collapse at its actual impact and releases it after the Super", () => {
    const m = fight("sasuke"), f = m.fighters[0]; f.x = 530; m.fighters[1].x = 587; f.meter = f.meterMaximum;
    m.step([{ ...neutral(), pressed: ["ultimate"] }, neutral()]);
    for (let n = 0; n < 60 && !m.kirin; n++) run(m, 1);
    expect(m.kirin).toBeDefined();
    for (let n = 0; n < 260 && m.kirin; n++) {
      run(m, 1); expect(m.arena.hazard).toBeUndefined(); expect(m.arena.uchiha!.roofBroken).toBe(false);
    }
    expect(m.kirin).toBeUndefined(); expect(m.arena.uchiha!.pendingKirin).toBe(true);
    run(m, 1); expect(event(m).kind).toBe("roof-collapse"); run(m, 220);
    expect(m.arena.uchiha!.roofBroken).toBe(true); expect(m.cinematicActive).toBe(false);
  });
  it("Classic, time stop and cinematic capture cannot damage the architecture", () => {
    for (const scenario of ["classic", "frozen", "captured"] as const) {
      const m = fight("samurai", scenario === "classic"), p = object(m, "pillar-left");
      if (scenario === "frozen") m.temporal.activate(0);
      if (scenario === "captured") m.capture = {} as Match["capture"];
      damageUchihaStructures(m, [uchihaObjectBox(p)], 999, "blocked", 0); expect(p.health).toBe(p.maximum);
    }
    const m = fight(); forceArenaEvent(m.arena); m.temporal.activate(0); const before = JSON.stringify(m.arena);
    for (let n = 0; n < 40; n++) stepArena(m, []); expect(JSON.stringify(m.arena)).toBe(before);
  });
  it("snapshot replay preserves per-object health, falling state and debris, then a new round resets them", () => {
    const m = fight(), p = object(m, "pillar-left"); damageUchihaStructures(m, [uchihaObjectBox(p)], 999, "break", 0); stepArena(m, []);
    const copy = restore(snapshot(m));
    for (let n = 0; n < 260; n++) { run(m, 1); run(copy, 1); expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m))); }
    expect(p.broken).toBe(true); m.phase = "roundEnd"; m.phaseFrames = 1; run(m, 1);
    expect(m.arena.terrain).toEqual([]); expect(m.arena.uchiha!.objects.every(o => o.health === o.maximum && !o.broken)).toBe(true);
    expect(fight().arena.uchiha).toEqual(m.arena.uchiha);
  });
  it("a periodic third event never destroys the entire hall without a roof collapse", () => {
    const m = fight(); m.arena.eventSerial = 2; const h = createArenaEvent(m.arena); expect(h.kind).toBe("column-collapse");
    applyEventConsequence(m.arena, h); expect(m.arena.uchiha!.roofBroken).toBe(false);
  });
  it("loading an older ruined hall preserves its open roof instead of resurrecting columns", () => {
    const m = fight(); forceArenaEvent(m.arena, "primary", "roof-collapse"); applyEventConsequence(m.arena, event(m));
    const old = snapshot(m); delete old.arena.uchiha; const loaded = restore(old);
    expect(loaded.arena.uchiha!.roofBroken).toBe(true);
    expect(loaded.arena.uchiha!.objects.every(o => o.broken && o.health === 0)).toBe(true);
  });
  it("an old checkpoint cannot restore the rejected rubble prop or its collision", () => {
    const m = fight(); m.arena.terrain.push({ id: "uchiha-rubble:1", kind: "rubble", x: 580, y: 580, w: 120, h: 35, age: 0, life: 0, health: 65, hitBy: [] });
    const loaded = restore(snapshot(m)); run(loaded, 1); expect(loaded.arena.terrain).toEqual([]);
  });
});
