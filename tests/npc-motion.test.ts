import { expect, it } from "vitest";
import { createArena } from "../src/engine/arenas";
import { forceArenaEvent, isArenaEvent, eventTiming } from "../src/engine/arena-events";
import { npcMotion } from "../src/render/npc-motion";

it("walks along a bounded route with four gait phases, stops, and returns", () => {
  const a = createArena("dojo", "interativo"), frames = new Set<number>();
  for (let tick = 0; tick < 780; tick++) {
    a.tick = tick; const pose = npcMotion(a, 0, 44);
    expect(Math.abs(pose.dx)).toBeLessThanOrEqual(44);
    if (pose.action === "walk") frames.add(pose.frame); else expect(pose.frame).toBe(0);
  }
  expect([...frames].sort()).toEqual([1, 2, 3, 4]); a.tick = 700; expect(npcMotion(a, 0, 44).dx).toBe(0);
});
it("reacts once, holds cover through danger, then recovers rather than toggling poses", () => {
  const a = createArena("enies", "interativo"); forceArenaEvent(a);
  if (!isArenaEvent(a.hazard)) throw Error("event"); const h = a.hazard;
  const end = Object.values(eventTiming(a, h)).reduce((n,v)=>n+v,0) - eventTiming(a,h).cooldown;
  for (const age of [40, 70, 110, end - 1]) { h.age = age; expect(npcMotion(a, 0).frame).toBe(7); }
  h.age = end + 5; expect(npcMotion(a, 0).action).toBe("recover");
  h.age = end + 47; expect(npcMotion(a, 0).frame).toBe(0);
});
it("is read-only and freezes when the shared arena clock is frozen", () => {
  const a = createArena("cairo", "classico"); a.tick = 180; const before = JSON.stringify(a), pose = npcMotion(a, 0);
  for (let n=0;n<90;n++) expect(npcMotion(a,0)).toEqual(pose);
  expect(JSON.stringify(a)).toBe(before);
});
