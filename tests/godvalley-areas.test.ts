import { describe, expect, it } from "vitest";
import { Match, type CombatHit } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { beginGodTravel, damageGodStructures, godAreaImage, godRoutes, type GodArea, type GodEventKind } from "../src/engine/godvalley-areas";
import { applyEventConsequence } from "../src/engine/arena-terrain";
import { applyEventContacts, createArenaEvent, forceArenaEvent, impactAt, isArenaEvent, eventTiming, eventVolumes } from "../src/engine/arena-events";
import { createArena, stepArena } from "../src/engine/arenas";
import { godEventSpec } from "../src/engine/godvalley-events";
import { hasMainFloor } from "../src/engine/arena-layouts";
import { snapshot, restore, hashState } from "../src/engine/state";

function fight(area: GodArea = "island", classic = false) {
  const m = new Match(characters.samurai, { arenaId: "godvalley", arenaMode: classic ? "classico" : "interativo", training: true }, characters.goku);
  m.phase = "fight"; m.arena.god!.area = area; m.arena.level = area === "island" ? 0 : 1; m.arena.nextEventAt = 1e6; return m;
}
const run = (m: Match, n: number) => { for (let tick = 0; tick < n; tick++) m.step([neutral(), neutral()]); };
const event = (m: Match) => { const h = m.arena.hazard; if (!isArenaEvent(h)) throw Error("God Valley event missing"); return h; };
const hit = (serial: number, damage = 70): CombatHit => ({ serial, frame: serial, attacker: 0, victim: 1, move: "stand_heavy", damage, blocked: false, combo: 1 });

describe("God Valley connected rocky port and ship", () => {
  it("has four connected primary areas, without the rejected beach or broken-background variants", () => {
    const m = fight(); expect(godRoutes(m.arena)[0].to).toBe("port");
    expect(["island", "port", "deck", "hold"].map(area => godAreaImage(area as GodArea))).toEqual(["godvalley", "godvalley-port", "godvalley-deck", "godvalley-hold"]);
  });
  it("combat recoil traverses the full route both ways, preserving resources and the round", () => {
    const m = fight(); m.fighters[0].health = 670; m.fighters[1].health = 430; m.fighters[0].meter = 57; m.round = 2; m.wins = [1, 0];
    const expected = m.fighters.map(f => [f.health, f.meter]), timer = m.timer;
    for (const [area, x] of [["port",1160], ["deck",1150], ["hold",1040], ["deck",1110], ["port",120], ["island",120]] as const) {
      m.arena.god!.cooldown = 0; m.fighters[1].x = x;
      const direction = x < 640 ? -1 : 1;
      m.fighters[0].x = x - direction * 85;
      // Crouching or taunting independently cannot trigger a scene transition.
      m.step([{ ...neutral(), down: true }, neutral()]); expect(m.arena.god!.transition).toBeUndefined();
      m.step([{ ...neutral(), down: true, pressed: ["taunt"] }, neutral()]); expect(m.arena.god!.transition).toBeUndefined();
      m.fighters[1].vx = direction * 8; m.fighters[1].stun = 20; m.fighters[1].setState("hitstun");
      m.hits = [hit(++m.hitSerial)]; run(m, 1); expect(m.arena.god!.transition?.to).toBe(area);
      const beforeTimer = m.timer; run(m, 90); expect(m.timer).toBe(beforeTimer);
      expect(m.arena.god!.area).toBe(area); expect(m.arena.god!.transition).toBeUndefined();
      expect(m.fighters.map(f => [f.health, f.meter])).toEqual(expected); expect(m.wins).toEqual([1,0]); expect(m.round).toBe(2);
      m.arena.nextEventAt = 1e6;
    }
    expect(m.timer).toBe(timer); // Training keeps its ordinary round clock paused too.
  });
  it("an actual strong hit at the gangplank queues boarding through hitstop without duplication", () => {
    const m = fight("port"); m.fighters[1].x = 1160; m.hitstop = 8;
    m.fighters[1].stun = 20; m.fighters[1].vx = 8; m.fighters[1].setState("hitstun");
    stepArena(m, [hit(1)]); expect(m.arena.access?.impacts[0]?.victim).toBe(1); expect(m.arena.god!.transition).toBeUndefined();
    m.hitstop = 0; stepArena(m, [hit(1)]); expect(m.arena.god!.transition?.to).toBe("deck");
    const copy = restore(snapshot(m));
    for (let n = 0; n < 95; n++) { run(m,1); run(copy,1); expect(hashState(snapshot(m))).toBe(hashState(snapshot(copy))); }
    expect(m.arena.god!.area).toBe("deck"); expect(m.fighters.map(f => f.health)).toEqual([1000,1000]);
  });
  it("moves all actors, clears previous projectiles and preserves an active Ben form", () => {
    const m = new Match(characters.ben, { arenaId: "godvalley", arenaMode: "interativo", training: true }, characters.goku); m.phase = "fight";
    const f = m.fighters[0]; f.omnitrix!.active = f.omnitrix!.selected = "bigChill";
    m.kiProjectiles.push({} as Match["kiProjectiles"][number]); m.beams.push({} as Match["beams"][number]); m.projectiles.push({} as Match["projectiles"][number]);
    expect(beginGodTravel(m, "port", 1, true)).toBe(true); expect(m.kiProjectiles).toEqual([]); expect(m.projectiles).toEqual([]); expect(m.beams).toEqual([]);
    run(m,90); expect(f.omnitrix!.active).toBe("bigChill"); expect(m.fighters.every(f => f.y === 580 && f.state === "idle")).toBe(true);
  });
  it("per-area terrain is restored on return rather than leaking onto the ship", () => {
    const m = fight("port"); m.arena.terrain.push({ id: "pier-scar", kind: "naval-debris", x: 550, y: 580, w: 130, h: 12, age: 0, life: 0, health: 0, hitBy: [] });
    beginGodTravel(m,"deck",1,true); run(m,90); expect(m.arena.terrain).toEqual([]);
    m.arena.god!.cooldown = 0; beginGodTravel(m,"port",-1,true); run(m,90); expect(m.arena.terrain.map(t => t.id)).toEqual(["pier-scar"]);
  });
  it("the existing ravine fall reaches the connected port with no height damage", () => {
    const m = fight(); forceArenaEvent(m.arena,"transformation","canyon-shock"); const h=event(m); m.fighters[0].x=h.x; h.age=impactAt(m.arena,h)-1;
    m.step([neutral(),neutral()]); expect(m.arena.transition).toBeDefined(); const hp=m.fighters.map(f=>f.health);
    run(m,85); expect(m.arena.god!.area).toBe("port"); expect(m.arena.level).toBe(1); expect(m.fighters.map(f=>f.health)).toEqual(hp);
    m.arena.god!.cooldown=0; expect(beginGodTravel(m,"island",-1,true)).toBe(true); run(m,95);
    expect(m.arena.god!.area).toBe("island"); expect(m.arena.transition).toBeUndefined();
    expect(m.fighters.every(f=>m.arena.collapsed.every(x=>Math.abs(f.x-x)>44))).toBe(true);
  });
  for (const [area, kind] of [["port","cliff-rockfall"],["port","cargo-roll"],["port","pier-collapse"],["deck","naval-cannon"],["hold","naval-cannon"]] as const) it(`${area}/${kind}: visible moving hazard hits once and remains nonlethal`, () => {
    const m=fight(area); forceArenaEvent(m.arena,"primary",kind); const h=event(m), t=eventTiming(m.arena,h), f=m.fighters[1]; f.x=kind==="cargo-roll"?640:h.x; f.health=100;
    expect(eventVolumes(m.arena,h)).toEqual([]);
    for(let tick=0;tick<t.action+t.impact;tick++) { h.age=t.preparation+t.warning+tick; applyEventContacts(m,h); }
    expect(f.health).toBe(100-godEventSpec(m.arena,kind).damage);
    const after=f.health; applyEventContacts(m,h); expect(f.health).toBe(after);
    h.affected[1]=false; f.health=1; h.age=kind==="cargo-roll"?t.preparation+t.warning+55:impactAt(m.arena,h); applyEventContacts(m,h); expect(f.health).toBe(1);
  });
  it("real structure contacts damage timber once per attack and schedule the correct collapse", () => {
    const m=fight("port"), o=m.arena.god!.objects.port.find(o=>o.kind==="pier")!, box={x:o.x-o.w/2,y:o.y-o.h,w:o.w,h:o.h};
    damageGodStructures(m,[{x:1000,y:100,w:20,h:20}],999,"miss"); expect(o.health).toBe(o.maximum);
    damageGodStructures(m,[box],120,"hit"); damageGodStructures(m,[box],120,"hit"); expect(o.health).toBe(o.maximum-120);
    damageGodStructures(m,[box],120,"second"); stepArena(m,[]); expect(event(m).kind).toBe("pier-collapse");
  });
  it("naturally scheduled cannons vary targets without leaving debris, damage or holes in the floor", () => {
    const m=fight("deck"), targets:number[]=[];
    const objects=structuredClone(m.arena.god!.objects);
    for(let n=0;n<8;n++){const h=createArenaEvent(m.arena);if(h.kind==="naval-cannon"){targets.push(h.x);applyEventConsequence(m.arena,h);}}
    expect(targets).toContain(930);expect(new Set(targets).size).toBeGreaterThan(1);
    expect(m.arena.god!.objects).toEqual(objects); expect(m.arena.terrain).toEqual([]); expect(m.arena.god!.deckBroken).toBe(false); expect(hasMainFloor(m.arena,930)).toBe(true);
  });
  it("discards old cannon marks from snapshots and saved regions while keeping other destruction", () => {
    const m=fight("deck"), mark={id:"naval-scar:1",kind:"naval-scar" as const,x:500,y:580,w:130,h:12,age:0,life:0,health:0,hitBy:[]};
    m.arena.terrain=[mark,{...mark,id:"cargo",kind:"naval-debris",eventKind:"cargo-roll"}];
    m.arena.god!.saved["port:0"]={terrain:[mark],phase:0,integrity:0,collapsed:[]};
    const copy=restore(snapshot(m)); expect(copy.arena.terrain.map(t=>t.id)).toEqual(["cargo"]); expect(copy.arena.god!.saved["port:0"].terrain).toEqual([]);
    run(m,1); expect(m.arena.terrain.map(t=>t.id)).toEqual(["cargo"]);
  });
  it("pier damage preserves the approved port and a navigable floor; no rejected lower port is selected", () => {
    const m=fight("port"); forceArenaEvent(m.arena,"primary","pier-collapse"); applyEventConsequence(m.arena,event(m));
    run(m,110); expect(m.arena.god!.area).toBe("port"); expect(m.arena.god!.lower).toBe(false); expect(m.fighters.every(f=>f.health>0)).toBe(true);
    expect(godAreaImage(m.arena.god!.area)).toBe("godvalley-port");
  });
  it("a broken deck hatch leads safely to the hold and leaves a return route", () => {
    const m=fight("deck"); forceArenaEvent(m.arena,"primary","deck-collapse"); const h=event(m); h.age=impactAt(m.arena,h)-1;
    run(m,93); expect(m.arena.god!.deckBroken).toBe(true); expect(m.arena.god!.area).toBe("hold"); expect(godRoutes(m.arena)[0].to).toBe("deck");
    m.arena.god!.cooldown=0; beginGodTravel(m,"deck",1,true); run(m,90); expect(hasMainFloor(m.arena,930)).toBe(false); expect(hasMainFloor(m.arena,700)).toBe(true);
    m.fighters[0].x=930; run(m,92); expect(m.arena.god!.area).toBe("hold"); expect(m.fighters.every(f=>f.health>0)).toBe(true);
  });
  it("extraordinary impacts queue one major quake, retaining the intact pinacle artwork and exits", () => {
    const m=fight(); stepArena(m,[hit(1,210),hit(2,210),hit(3,210)]); expect(event(m).kind).toBe("valley-collapse");
    applyEventConsequence(m.arena,event(m)); expect(m.arena.god!.catastrophe).toBe(true); expect(godAreaImage("island")).toBe("godvalley"); expect(godRoutes(m.arena)[0].to).toBe("port");
    m.arena.hazard=undefined; m.arena.nextEventAt=1e6; stepArena(m,[hit(4,300)]); expect(m.arena.god!.pendingEvent).toBeUndefined();
  });
  it("time stop freezes the travel clock; Classic, KO and cinematic states cannot board", () => {
    const m=fight(); beginGodTravel(m,"port",1,true); m.temporal.activate(0); const before=JSON.stringify(m.arena); run(m,30); expect(JSON.stringify(m.arena)).toBe(before); m.temporal.finish(); run(m,90); expect(m.arena.god!.area).toBe("port");
    const classic=fight("island",true); expect(beginGodTravel(classic,"port",1,true)).toBe(false);
    const ko=fight(); ko.fighters[0].health=0; expect(beginGodTravel(ko,"port",1,true)).toBe(false);
    const cinema=fight(); cinema.capture={} as Match["capture"]; expect(beginGodTravel(cinema,"port",1,true)).toBe(false);
  });
  it("round reset and a new match restore objects and routes", () => {
    const m=fight("deck"); m.arena.god!.deckBroken=true; m.arena.god!.objects.deck[0].health=0; m.phase="roundEnd"; m.phaseFrames=1; run(m,1);
    expect(m.arena.god).toEqual(createArena("godvalley","interativo").god); expect(m.arena.terrain).toEqual([]); expect(m.arena.level).toBe(0);
  });
});
