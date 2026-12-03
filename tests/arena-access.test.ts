import { describe, expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { hashState, restore, snapshot } from "../src/engine/state";
import type { ArenaId } from "../src/engine/arenas";
import { stepArena } from "../src/engine/arenas";
import { forceArenaAssist } from "../src/engine/arena-assists";
import { resolveArenaObstacles, type ArenaTerrainKind } from "../src/engine/arena-terrain";

const routes = [
  ["dojo", "west", "hall", 1200, 1, 66],
  ["dojo", "hall", "west", 80, -1, 66],
  ["dojo", "hall", "veranda", 1200, 1, 66],
  ["dojo", "veranda", "hall", 80, -1, 66],
  ["dojo", "veranda", "garden", 1200, 1, 66],
  ["dojo", "garden", "veranda", 80, -1, 66],
  ["cairo", "mansion", "street", 1185, 1, 100],
  ["cairo", "street", "mansion", 95, -1, 100],
  ["cairo", "street", "viaduct", 1185, 1, 100],
  ["cairo", "viaduct", "street", 95, -1, 100],
  ["godvalley", "island", "port", 1160, 1, 90],
  ["godvalley", "port", "island", 120, -1, 90],
  ["godvalley", "port", "deck", 1150, 1, 90],
  ["godvalley", "deck", "port", 120, -1, 90],
  ["godvalley", "deck", "hold", 1040, 1, 90],
  ["godvalley", "hold", "deck", 1110, 1, 90],
  ["anteiku", "street", "cafe", 425, 1, 84],
  ["anteiku", "cafe", "street", 1225, 1, 84],
  ["undertown", "market", "smoothy", 1160, 1, 156],
  ["undertown", "smoothy", "market", 1160, 1, 156],
] as const;
function setup(arena: ArenaId, from: string, x: number, direction: number) {
  const m = new Match(
    characters.samurai,
    { training: true, arenaId: arena, arenaMode: "caotico" },
    characters.goku,
  );
  m.phase = "fight";
  m.message = "";
  m.arena.nextEventAt = 1e9;
  if (m.arena.assists) m.arena.assists.nextAt = 1e9;
  if (m.arena.dojo) m.arena.dojo.room = from as never;
  if (m.arena.cairo) m.arena.cairo.area = from as never;
  if (m.arena.anteiku) m.arena.anteiku.area = from as never;
  if (m.arena.ben) { m.arena.ben.area = from as never; Object.assign(m.arena.ben,{areaAge:4000,accessCharges:1,chargeUntil:4900,lastChargeAt:3500}); }
  if (m.arena.god) {
    m.arena.god.area = from as never;
    m.arena.level = from === "island" ? 0 : 1;
  }
  m.fighters[0].x = x - direction * 85;
  m.fighters[1].x = x;
  m.fighters[0].facing = direction as -1 | 1;
  m.fighters[1].facing = -direction as -1 | 1;
  return m;
}
function travelling(m: Match) {
  return (
    m.arena.dojo?.transition ??
    m.arena.cairo?.travel ??
    m.arena.god?.transition ??
    m.arena.anteiku?.travel ??
    m.arena.ben?.lift
  );
}
function area(m: Match) {
  return (
    m.arena.dojo?.room ??
    m.arena.cairo?.area ??
    m.arena.god?.area ??
    m.arena.anteiku?.area ??
    m.arena.ben?.area
  );
}
const tick = (m: Match) => m.step([neutral(), neutral()]);
describe("combat-driven connections across every connected arena", () => {
  for (const [id, from, kind] of [["godvalley", "port", "naval-debris"], ["undertown", "market", "market-wreck"], ["cairo", "street", "lamp"]] as const) {
    it(`${id}: low broken props do not seal the route, while large structures retain collision`, () => {
      const m = setup(id, from, 960, 1), f = m.fighters[1];
      const prop = { id: "route-fragments", kind: kind as ArenaTerrainKind, x: 950, y: 580, w: 110, h: 30, age: 120, life: 0, health: 60, hitBy: [] };
      m.arena.terrain = [prop]; resolveArenaObstacles(m.arena, f, 920); expect(f.x).toBe(960);
      prop.h = 120; resolveArenaObstacles(m.arena, f, 920); expect(f.x).toBeLessThan(950);
    });
  }
  it("waits for a long cinematic without losing the recoil request", () => {
    const m = setup("cairo", "street", 1185, 1);
    m.fighters[1].stun = 20; m.fighters[1].vx = 8; m.fighters[1].setState("hitstun"); m.hitstop = 4;
    stepArena(m, [{ serial: 1, frame: 0, attacker: 0, victim: 1, move: "heavy", damage: 60, blocked: false, combo: 1 }]);
    m.hitstop = 0; m.pandemonium = {} as Match["pandemonium"];
    for (let n = 0; n < 200; n++) stepArena(m, []);
    expect(travelling(m)).toBeUndefined(); expect(m.arena.access?.impacts[0].ticks).toBe(90);
    m.pandemonium = undefined; stepArena(m, []);
    expect(m.arena.cairo?.travel?.to).toBe("viaduct");
  });
  it("a recoil route cleanly ends an environmental intervention instead of trapping players at the exit", () => {
    const m = setup("cairo", "street", 1185, 1);
    expect(forceArenaAssist(m, "emerald-splash")).toBe(true);
    m.step([{ ...neutral(), pressed: ["heavy"] }, neutral()]);
    for (let n = 0; n < 100 && !travelling(m); n++) tick(m);
    expect(m.arena.cairo?.travel?.to).toBe("viaduct");
    expect(m.arena.assists?.active).toBeUndefined();
  });
  for (const [id, from, to, x, direction, duration] of routes)
    for (const victim of [0, 1]) it(`${id}: P${victim + 1} recoil takes ${from} → ${to}, with synchronized resources and restored controls`, () => {
      const m = setup(id, from, x, direction);
      if (victim === 0) { [m.fighters[0].x, m.fighters[1].x] = [m.fighters[1].x, m.fighters[0].x]; m.fighters[0].facing = -direction as -1 | 1; m.fighters[1].facing = direction as -1 | 1; }
      const input = { ...neutral(), pressed: ["heavy" as const] };
      m.step(victim === 1 ? [input, neutral()] : [neutral(), input]);
      for (let n = 0; n < 120 && !travelling(m); n++) tick(m);
      expect(
        travelling(m),
        `${id}/${from} HP ${m.fighters[1].health}, x ${m.fighters[1].x}`,
      ).toBeDefined();
      expect(m.fighters[victim].health).toBeLessThan(1000);
      expect(m.fighters[victim].state).toBe("hitstun");
      const resources = m.fighters.map((f) => [f.health, f.meter]),
        timer = m.timer,
        score = [...m.wins],
        round = m.round;
      const mirror = restore(snapshot(m));
      for (let n = 0; n < duration; n++) {
        tick(m);
        tick(mirror);
        expect(hashState(snapshot(m))).toBe(hashState(snapshot(mirror)));
      }
      expect(area(m)).toBe(to);
      expect(travelling(m)).toBeUndefined();
      expect(m.fighters.map((f) => [f.health, f.meter])).toEqual(resources);
      expect([m.timer, m.wins, m.round]).toEqual([timer, score, round]);
      expect(
        m.fighters.every((f) => f.y === 580 && !f.hitLaunch && !f.stun),
      ).toBe(true);
      m.step([{ ...neutral(), direction: -1 }, neutral()]);
      expect(m.fighters[0].state).toBe("walk");
    });
  for (const [id, from, , x, direction] of routes.filter(
    (r, i, a) => a.findIndex((p) => p[0] === r[0]) === i,
  )) {
    it(`${id}: neither down+taunt nor recoil away from the route changes areas`, () => {
      const m = setup(id, from, x, direction);
      for (let n = 0; n < 50; n++)
        m.step([{ ...neutral(), down: true, pressed: ["taunt"] }, neutral()]);
      expect(travelling(m)).toBeUndefined();
      expect(area(m)).toBe(from);
      m.fighters[0].setState("idle");
      m.fighters[0].buffer.clear();
      if (id === "anteiku") {
        m.fighters[1].x = x + 100;
        m.fighters[0].x = x + 25;
        m.fighters[0].facing = 1;
      } else {
        m.fighters[0].x = x + direction * 75;
        m.fighters[0].facing = -direction as -1 | 1;
      }
      m.step([{ ...neutral(), pressed: ["heavy"] }, neutral()]);
      for (let n = 0; n < 90; n++) tick(m);
      expect(travelling(m)).toBeUndefined();
      expect(area(m)).toBe(from);
    });
  }
  it("retains a hit through hitstop and recognizes the doorway reached later by recoil", () => {
    const m = setup("cairo", "street", 1000, 1);
    m.fighters[1].x = 1040;
    m.fighters[1].vx = 16;
    m.fighters[1].stun = 36;
    m.fighters[1].setState("hitstun");
    m.hitstop = 4;
    m.hits = [
      {
        serial: 1,
        frame: 0,
        attacker: 0,
        victim: 1,
        move: "heavy",
        damage: 60,
        blocked: false,
        combo: 1,
      },
    ];
    tick(m);
    expect(travelling(m)).toBeUndefined();
    for (let n = 0; n < 25 && !travelling(m); n++) tick(m);
    expect(m.arena.cairo?.travel?.to).toBe("viaduct");
  });
});
