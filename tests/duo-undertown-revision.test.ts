import { describe, it, expect } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import {
  domainBeats,
  yutaDomainPhase,
  yutaDomainPose,
  yutaCinemaRika,
} from "../src/engine/yuta-super-acts";
import {
  benMarketDwell,
  benReturnDwell,
  benRevisitCooldown,
  benGateHitGap,
  beginBenLift,
  benLiftTicks,
  stepBenArena,
} from "../src/engine/ben-arena";
import { stepArena } from "../src/engine/arenas";
const setup = () => {
  const m = new Match(
    characters.yuta,
    { training: true, arenaId: "undertown", arenaMode: "caotico" },
    characters.samurai,
  );
  m.phase = "fight";
  m.arena.nextEventAt = 1e9;
  return m;
};
const tick = (m: Match, n = 1) => {
  for (let t = 0; t < n; t++) m.step([neutral(), neutral()]);
};
function impact(m: Match, id: number, damage = 70) {
  const [a, b] = m.fighters;
  a.x = 1060;
  b.x = 1200;
  b.stun = 30;
  b.vx = 8;
  b.setState("hitstun");
  stepArena(m, [
    {
      serial: id,
      frame: m.frame,
      attacker: 0,
      victim: 1,
      damage,
      blocked: false,
      move: "heavy",
      combo: 1,
    },
  ]);
}
describe("new duo mode and Undertown residency", () => {
  it("the Super contains no copied technique, has a monstrous Rika and retains one finite damage ledger", () => {
    const m = setup(),
      [a, b] = m.fighters;
    a.x = 500;
    b.x = 600;
    a.meter = 100;
    a.attack("yutaDomain");
    for (let t = 0; t < 100 && !m.yutaScene; t++) tick(m);
    expect(m.yutaScene).toBeDefined();
    const s = m.yutaScene!;
    const phases = new Set<string>();
    for (let t = 0; t < 600; t++) {
      s.tick = t;
      phases.add(yutaDomainPhase(t));
      expect(["yutaCursedSpeech", "yutaThinIce", "yutaDhruv"]).not.toContain(
        yutaDomainPose(s).clip,
      );
      const p = yutaCinemaRika(s, { x: 500, y: 580 }, { x: 760, y: 480 });
      expect(["awakening","lunge","claws","capture","throw","joint","hammer","climax"].map(action=>`rika-colossal-${action}-v5`)).toContain(p.sheet);
      if (t === 350) expect(p.height).toBeGreaterThan(300);
    }
    expect(phases.has("copies")).toBe(false);
    expect(phases.has("onslaught")).toBe(true);
    expect(domainBeats.reduce((n, b) => n + b.damage, 0)).toBe(386);
    expect(new Set(domainBeats.map((b) => b.tick)).size).toBe(
      domainBeats.length,
    );
  });
  it("stays underground for the required time even with many doorway hits", () => {
    const m = setup();
    for (let n = 0; n < 10; n++) {
      impact(m, n + 1);
      tick(m, 180);
    }
    expect(m.arena.ben!.area).toBe("market");
    expect(m.arena.ben!.lift).toBeUndefined();
    expect(m.arena.ben!.accessCharges).toBe(0);
    expect(m.arena.ben!.areaAge).toBeLessThan(benMarketDwell);
  });
  it("expires the first lock and requires another separated pair, with identical snapshots", () => {
    const m = setup(),
      s = m.arena.ben!;
    s.areaAge = benMarketDwell;
    impact(m, 1);
    expect(s.accessCharges).toBe(1);
    tick(m, 901);
    expect(s.accessCharges).toBe(0);
    impact(m, 2);
    tick(m, benGateHitGap);
    const mirror = restore(snapshot(m));
    impact(m, 3);
    impact(mirror, 3);
    expect(hashState(snapshot(mirror))).toBe(hashState(snapshot(m)));
    expect(s.lift?.to).toBe("smoothy");
  });
  it("allows controlled return after eight seconds and reserves at least a minute before another visit", () => {
    const m = setup();
    beginBenLift(m);
    tick(m, benLiftTicks);
    expect(m.arena.ben!.area).toBe("smoothy");
    impact(m, 1);
    expect(m.arena.ben!.lift).toBeUndefined();
    tick(m, benReturnDwell);
    impact(m, 2);
    expect(m.arena.ben!.lift?.to).toBe("market");
    tick(m, benLiftTicks);
    expect(m.arena.ben!.cooldown).toBe(benRevisitCooldown);
    tick(m, 600);
    impact(m, 3);
    expect(m.arena.ben!.lift).toBeUndefined();
  });
  it("freezes residency timers in the existing Time Stop and keeps the lift dormant with one fighter far away", () => {
    const m = setup(),
      s = m.arena.ben!;
    s.areaAge = benMarketDwell;
    m.temporal.activate(0);
    const before = s.areaAge;
    for (let t = 0; t < 30; t++) stepBenArena(m, []);
    expect(s.areaAge).toBe(before);
    m.temporal.finish();
    impact(m, 1);
    m.fighters[0].x = 400;
    m.fighters[1].x = 1200;
    m.arena.access!.impacts = [
      {
        serial: 2,
        attacker: 0,
        victim: 1,
        direction: 1,
        origin: 1200,
        ticks: 90,
        damage: 70,
      },
    ];
    s.areaAge += benGateHitGap;
    stepBenArena(m, []);
    expect(s.accessCharges).toBe(1);
    expect(s.lift).toBeUndefined();
  });
});
