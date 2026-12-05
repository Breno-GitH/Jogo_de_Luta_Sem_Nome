import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
test("mounted combat runs on actual animation frames with bounded presentation cost", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const result = await page.evaluate(async () => {
    const l = window.arenaLab;
    l.pause();
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const m = l.match,
      a = m.fighters[0];
    m.arena.mode = "classico";
    m.rules.arenaMode = "classico";
    a.x = 400;
    m.fighters[1].x = 900;
    a.meter = 100;
    a.attack("johnnySlowDancer");
    for (let i = 0; i < 125 && a.johnny.horse.phase !== "mounted"; i++)
      l.advance();
    l.advance(30);
    const intervals = [],
      cpu = [];
    let previous = performance.now(),
      start = previous,
      frames = 0;
    await new Promise((resolve) => {
      function frame(now) {
        intervals.push(now - previous);
        previous = now;
        const begin = performance.now();
        if (frames === 10 || frames === 96) a.attack("stand_medium");
        l.advance();
        cpu.push(performance.now() - begin);
        if (++frames === 180) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const elapsed = performance.now() - start;
    const stats = (xs) => {
      const s = [...xs].sort((a, b) => a - b);
      return {
        median: s[Math.floor(s.length * 0.5)],
        p95: s[Math.floor(s.length * 0.95)],
        max: s.at(-1),
      };
    };
    return {
      frames,
      elapsedMs: elapsed,
      averageFps: (frames * 1000) / elapsed,
      frameIntervalsMs: stats(intervals),
      simulationAndDrawMs: stats(cpu),
      heapMiB: performance.memory
        ? performance.memory.usedJSHeapSize / 1048576
        : null,
      horsePhase: a.johnny.horse.phase,
      remaining: a.johnny.horse.remaining,
      notes:
        "Local headless Chrome, production preview. Includes actual requestAnimationFrame intervals; not a guarantee for other hardware or network latency.",
    };
  });
  const out =
    process.env.MSFD_JOHNNY_EVIDENCE_DIR ??
    "docs/characters/johnny/evidence/horse";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/performance.json`, JSON.stringify(result, null, 2));
  expect(result.frames).toBe(180);
  expect(result.horsePhase).toBe("mounted");
  expect(result.averageFps).toBeGreaterThan(40);
  expect(result.simulationAndDrawMs.p95).toBeLessThan(25);
});
