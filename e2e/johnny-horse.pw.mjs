import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

test("records an actual mounted combo, fall and escape from deterministic player inputs", async ({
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
      a = m.fighters[0],
      b = m.fighters[1];
    m.arena.mode = "classico";
    m.rules.arenaMode = "classico";
    a.x = 400;
    b.x = 585;
    b.facing = -1;
    a.meter = 100;
    const chunks = [],
      rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      );
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
    const phases = new Set();
    let frame = 0,
      first = false,
      second = false;
    await new Promise((resolve) => {
      function step() {
        const x = { direction: 0, down: false, pressed: [] },
          y = { direction: 0, down: false, pressed: [] };
        if (frame === 0 || frame === 3) x.down = true;
        if (frame === 3) x.pressed = ["medium"];
        if (a.johnny.horse.phase === "mounted") {
          if (Math.abs(b.x - a.x) > 110) y.direction = -1;
          else if (!first && ["idle", "walk"].includes(b.state)) {
            y.pressed = ["light"];
            first = true;
          } else if (
            !second &&
            a.johnny.horse.comboHits === 1 &&
            b.canCancel("medium")
          ) {
            y.pressed = ["medium"];
            second = true;
          }
        }
        m.step([x, y]);
        l.renderer.tick(m);
        l.renderer.draw(m);
        phases.add(a.johnny.horse.phase);
        if (++frame === 260) resolve();
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    const blob = new Blob(chunks, { type: "video/webm" });
    const data = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsDataURL(blob);
    });
    return {
      data,
      phases: [...phases],
      health: a.health,
      state: a.state,
      horse: a.johnny.horse.phase,
      frames: frame,
    };
  });
  writeFileSync(
    `${out}/mount-combo-panic.webm`,
    Buffer.from(result.data.split(",")[1], "base64"),
  );
  delete result.data;
  writeFileSync(`${out}/video-execution.json`, JSON.stringify(result, null, 2));
  expect(result.phases).toContain("mounting");
  expect(result.phases).toContain("mounted");
  expect(result.phases).toContain("panic");
  expect(result.horse).toBe("absent");
  expect(result.state).toBe("idle");
});
const out =
  process.env.MSFD_JOHNNY_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/horse";
mkdirSync(out, { recursive: true });
async function save(page, name) {
  const png = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(`${out}/${name}.png`, Buffer.from(png.split(",")[1], "base64"));
}
async function doubleDown(page, key) {
  await page.keyboard.down("s");
  await page.waitForTimeout(60);
  await page.keyboard.up("s");
  await page.waitForTimeout(80);
  await page.keyboard.down("s");
  await page.waitForTimeout(60);
  await page.keyboard.up("s");
  await page.keyboard.press(key);
}
test("Slow Dancer is summoned with real keyboard input and has mounted attacks", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page
    .getByRole("radio", {
      name: "Selecionar Johnny Joestar & Gyro Zeppeli",
      exact: true,
    })
    .check();
  await page.locator("#confirm-character").click();
  await page
    .getByRole("radio", { name: "Selecionar Samurai", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 120000,
  });
  await c.focus();
  await doubleDown(page, "k");
  await expect.poll(()=>c.getAttribute("data-animation"),{intervals:[16],timeout:5000}).toBe("horseMount");
  await save(page, "mounting");
  await expect(c).toHaveAttribute("data-animation", "horseIdle", {
    timeout: 3000,
  });
  await save(page, "mounted-idle");
  await page.keyboard.down("d");
  await expect(c).toHaveAttribute("data-animation", "horseWalk");
  await page.waitForTimeout(300);
  await save(page, "mounted-walk");
  await page.keyboard.up("d");
  await page.keyboard.press("j");
  await expect(c).toHaveAttribute("data-animation", "horseLight");
  await page.waitForTimeout(180);
  await save(page, "mounted-nail");
  await page.waitForTimeout(400);
  await page.keyboard.press("k");
  await expect(c).toHaveAttribute("data-animation", "horseMedium");
  await page.waitForTimeout(360);
  await save(page, "mounted-barrage");
  await page.waitForTimeout(600);
  await page.keyboard.press("l");
  await expect(c).toHaveAttribute("data-animation", "horseHeavy");
  await page.waitForTimeout(220);
  await save(page, "mounted-charge");
  expect(errors).toEqual([]);
});
test("two real combo contacts dismount Johnny without softlock, followed by a visible fleeing horse", async ({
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
  const mounted = await page.evaluate(() => {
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
    b.x = 900;
    a.meter = 100;
    const accepted = a.attack("johnnySlowDancer");
    for (let t = 0; t < 125 && a.johnny.horse.phase !== "mounted"; t++)
      l.advance();
    b.x = a.x + 115;
    b.facing = -1;
    return { accepted, phase: a.johnny.horse.phase };
  });
  expect(mounted).toEqual({ accepted: true, phase: "mounted" });
  const first = await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match,
      a = m.fighters[0],
      b = m.fighters[1],
      empty = { direction: 0, down: false, up: false, pressed: [] };
    m.step([empty, { ...empty, pressed: ["light"] }]);
    l.renderer.tick(m);
    l.renderer.draw(m);
    for (let t = 0; t < 60 && a.johnny.horse.comboHits < 1; t++) {
      m.step([empty, empty]);
      l.renderer.tick(m);
      l.renderer.draw(m);
    }
    return {
      hits: a.johnny.horse.comboHits,
      phase: a.johnny.horse.phase,
      health: a.health,
      state: a.state,
    };
  });
  expect(first.hits).toBe(1);
  expect(first.phase).toBe("mounted");
  await save(page, "mounted-first-hit");
  const second = await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match,
      a = m.fighters[0],
      b = m.fighters[1],
      empty = { direction: 0, down: false, up: false, pressed: [] };
    for (let t = 0; t < 10 && m.hitstop; t++) {
      m.step([empty, empty]);
      l.renderer.tick(m);
      l.renderer.draw(m);
    }
    m.step([empty, { ...empty, pressed: ["medium"] }]);
    l.renderer.tick(m);
    l.renderer.draw(m);
    for (let t = 0; t < 70 && a.johnny.horse.phase === "mounted"; t++) {
      m.step([empty, empty]);
      l.renderer.tick(m);
      l.renderer.draw(m);
    }
    return {
      hits: a.johnny.horse.comboHits,
      phase: a.johnny.horse.phase,
      health: a.health,
      state: a.state,
      combo: a.combo,
      stun: a.stun,
      vx: a.vx,
    };
  });
  expect(second.phase).toBe("panic");
  expect(second.hits).toBe(2);
  expect(second.state).toBe("hitstun");
  expect(second.combo).toBeGreaterThanOrEqual(2);
  expect(second.health).toBeLessThan(first.health);
  await save(page, "panic-dismount");
  await page.evaluate(() => window.arenaLab.advance(24));
  await save(page, "horse-fleeing");
  const end = await page.evaluate(() => {
    const l = window.arenaLab;
    l.advance(190);
    return {
      horse: l.match.fighters[0].johnny.horse.phase,
      states: l.match.fighters.map((f) => f.state),
      phase: l.match.phase,
    };
  });
  expect(end.horse).toBe("absent");
  expect(end.states.some((s) => s === "grabbed" || s === "grabbing")).toBe(
    false,
  );
  expect(end.phase).toBe("fight");
  writeFileSync(
    `${out}/horse-execution.json`,
    JSON.stringify({ mounted, first, second, end, errors }, null, 2),
  );
  expect(errors).toEqual([]);
});
