import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/powers";
mkdirSync(out, { recursive: true });
test("approved Tusk models execute the real special attacks, portals and two physical Steel Balls", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const records = [];
  for (const [id, tick] of [
    ["johnnyNailBarrage", 24],
    ["johnnyGoldenDrill", 27],
    ["johnnyTrackingHole", 36],
    ["johnnyWormhole", 18],
    ["johnnyCrossfire", 28],
    ["johnnyGoldenTandem", 25],
  ]) {
    const result = await page.evaluate(
      ({ id, tick }) => {
        const l = window.arenaLab;
        l.pause();
        l.reset("dojo", "johnny", "samurai");
        l.pause();
        const m = l.match,
          a = m.fighters[0],
          b = m.fighters[1];
        m.arena.mode = "classico";
        m.rules.arenaMode = "classico";
        a.x = 400;
        b.x = id === "johnnyGoldenTandem" ? 600 : 900;
        a.meter = 100;
        const started = a.attack(id);
        l.advance(tick);
        return {
          started,
          move: a.moveId,
          clip: l.renderer.presentations[0].animator.clipName,
          nails: a.johnny.nails,
          act: a.johnny.powers.tusk?.act,
          balls: a.johnny.powers.balls.map((b) => ({
            phase: b.phase,
            x: b.x,
            y: b.y,
          })),
          holes: a.johnny.powers.holes.length,
          distance: Math.abs(a.x - b.x),
          assist: a.johnny.assist.phase,
          png: document.querySelector("canvas").toDataURL(),
        };
      },
      { id, tick },
    );
    writeFileSync(
      `${out}/${id}.png`,
      Buffer.from(result.png.split(",")[1], "base64"),
    );
    delete result.png;
    records.push(result);
    expect(result.started).toBe(true);
    expect(result.clip).toBe(id === "johnnyWormhole" ? "johnnyCrossfire" : id);
    expect(result.balls).toHaveLength(2);
    if (result.act !== undefined) expect(result.act).toBeLessThan(4);
    if (id === "johnnyGoldenTandem") {
      expect(result.distance).toBeLessThanOrEqual(440);
      expect(result.assist).not.toBe("absent");
    }
    if (id === "johnnyNailBarrage") expect(result.assist).toBe("absent");
  }
  const distantTandem = await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const [a, b] = l.match.fighters;
    a.x = 400;
    b.x = 900;
    a.meter = 100;
    const started = a.attack("johnnyGoldenTandem");
    l.advance(25);
    return {
      started,
      nails: a.johnny.nails,
      meter: a.meter,
      assist: a.johnny.assist.phase,
      targetHealth: b.health,
    };
  });
  expect(distantTandem).toEqual({
    started: true,
    nails: 10,
    meter: 65,
    assist: "action",
    targetHealth: 1000,
  });
  const timing = await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    l.match.arena.mode = "classico";
    l.match.fighters[0].attack("johnnyNailBarrage");
    const samples = [];
    for (let i = 0; i < 180; i++) {
      const start = performance.now();
      l.advance(1);
      samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    return {
      median: samples[90],
      p95: samples[171],
      max: samples[179],
      frames: samples.length,
    };
  });
  writeFileSync(
    `${out}/special-execution.json`,
    JSON.stringify({ records, distantTandem, timing, errors }, null, 2),
  );
  expect(errors).toEqual([]);
  // This measures CPU render/simulation time; it does not claim monitor refresh or LAN latency.
  expect(timing.p95).toBeLessThan(100);
});
