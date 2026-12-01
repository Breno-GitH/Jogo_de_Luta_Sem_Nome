import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA_RIKA_EVIDENCE_DIR ??
  "docs/characters/yuta/evidence/rika";
mkdirSync(out, { recursive: true });
const shot = async (page, name) => {
  const data = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(data.split(",")[1], "base64"),
  );
};
test("Rika obeys the actual down-down commands, strikes, recovers and does not auto-attack", async ({
  page,
}) => {
  test.setTimeout(140000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page
    .getByRole("radio", { name: "Selecionar Yuta Okkotsu", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page
    .getByRole("radio", { name: "Selecionar Samurai", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 90000,
  });
  await page.locator("#infinite-health").uncheck();
  await page.locator("#unlimited-meter").uncheck();
  await page.evaluate(() => {
    const chunks = [],
      rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      );
    window.rikaRecording = { rec, chunks };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await c.focus();
  await page.keyboard.down("d");
  await page.waitForFunction(() => {
    const d = document.querySelector("canvas").dataset;
    return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 150;
  });
  await page.keyboard.up("d");
  await page.keyboard.press("s", { delay: 35 });
  await page.waitForTimeout(40);
  await page.keyboard.down("s");
  await page.keyboard.press("j", { delay: 30 });
  await page.keyboard.up("s");
  await expect(c).toHaveAttribute("data-move", "yutaRikaPunch");
  await expect(c).toHaveAttribute("data-rika-state", "preparing");
  await shot(page, "punch-preparation");
  await expect(c).toHaveAttribute("data-target-health", /^(9\d\d|[1-8]\d\d)$/);
  await shot(page, "punch-contact");
  await expect(c).toHaveAttribute("data-rika-state", "hidden");
  await page.waitForTimeout(2800);
  await expect(c).toHaveAttribute("data-rika-state", "hidden");
  await shot(page, "punch-returned");
  await page.locator("#reset-positions").click();
  await page.locator("#fill-meter").click();
  await c.focus();
  await page.keyboard.down("d");
  await page.waitForFunction(() => {
    const d = document.querySelector("canvas").dataset;
    return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 130;
  });
  await page.keyboard.up("d");
  await page.keyboard.press("s", { delay: 35 });
  await page.waitForTimeout(40);
  await page.keyboard.down("s");
  await page.keyboard.press("k", { delay: 30 });
  await page.keyboard.up("s");
  await expect(c).toHaveAttribute("data-move", "yutaRikaGrab");
  await expect(c).toHaveAttribute("data-rika-state", "grabbing");
  await shot(page, "grab-command");
  await expect(c).toHaveAttribute("data-target-health", /^(9\d\d|[1-8]\d\d)$/);
  await expect(c).toHaveAttribute("data-rika-state", "hidden");
  await shot(page, "grab-command-finished");
  const video = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { rec, chunks } = window.rikaRecording;
        rec.onstop = () => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
        };
        rec.stop();
      }),
  );
  writeFileSync(
    `${out}/rika-commands.webm`,
    Buffer.from(video.split(",")[1], "base64"),
  );
  expect(errors).toEqual([]);
});
test("Real engine Rika interception, capture, whiff, return and Time Stop at authored sprite scale", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
  const proof = [];
  for (const scenario of ["punch", "intercept", "grab", "miss"]) {
    await page.evaluate((scenario) => {
      const l = window.arenaLab;
      l.reset("dojo", "yuta", "samurai");
      const [a, b] = l.match.fighters;
      l.match.arena.mode = "classico";
      l.match.arena.nextEventAt = 1e6;
      a.x = 500;
      b.x =
        500 +
        (scenario === "intercept"
          ? 65
          : scenario === "miss"
            ? 450
            : scenario === "grab"
              ? 130
              : 150);
      a.meter = 100;
      if (scenario === "intercept") {
        a.attack("crouch_heavy");
        for (let t = 0; t < 45 && !a.canSpecialCancel(); t++) l.advance();
      }
      if (
        !a.attack(
          scenario === "grab" || scenario === "miss"
            ? "yutaRikaGrab"
            : "yutaRikaPunch",
        )
      )
        throw Error("Rika unavailable");
      for (let t = 0; t < 40 && a.yuta.rika.phase !== "preparing"; t++)
        l.advance();
    }, scenario);
    await shot(page, scenario + "-prepare");
    const active = await page.evaluate((scenario) => {
      const l = window.arenaLab,
        [a, b] = l.match.fighters;
      for (let t = 0; t < 60 && !a.yuta.rika.struck; t++) {
        l.advance();
        if (a.yuta.rika.phase === "recovering") break;
      }
      return {
        scenario,
        rika: { ...a.yuta.rika },
        victim: { x: b.x, y: b.y, health: b.health, state: b.state },
        owner: { x: a.x, y: a.y },
      };
    }, scenario);
    await shot(page, scenario + "-contact");
    const after = await page.evaluate(() => {
      const l = window.arenaLab;
      for (let t = 0; t < 170; t++) l.advance();
      const [a, b] = l.match.fighters;
      return {
        phase: a.yuta.rika.phase,
        holding: a.yuta.rika.holding,
        victimState: b.state,
        health: b.health,
        effects: l.match.events.length,
      };
    });
    expect(after.phase).toBe("hidden");
    expect(after.holding).toBe(false);
    expect(after.victimState).not.toBe("grabbed");
    expect(after.effects).toBe(0);
    if (scenario === "miss") expect(after.health).toBe(1000);
    else expect(after.health).toBeLessThan(1000);
    await shot(page, scenario + "-finished");
    proof.push({ ...active, after });
  }
  const stopped = await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("cairo", "yuta", "dio");
    const [a] = l.match.fighters;
    a.meter = 100;
    a.attack("yutaRikaPunch");
    l.advance(6);
    l.match.temporal.activate(1);
    const before = JSON.stringify(a.yuta);
    l.advance(30);
    const frozen = JSON.stringify(a.yuta) === before;
    return { frozen, rika: { ...a.yuta.rika } };
  });
  expect(stopped.frozen).toBe(true);
  await shot(page, "time-stop");
  writeFileSync(
    `${out}/rika-behavior.json`,
    JSON.stringify({ proof, stopped, errors }, null, 2) + "\n",
  );
  expect(errors).toEqual([]);
});
