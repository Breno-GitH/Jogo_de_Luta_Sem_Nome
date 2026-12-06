import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_SCENE_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/scenes";
mkdirSync(out, { recursive: true });
test("keyboard accepts cooperative relay, resolves a real J prompt and starts Super with R", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    l.match.arena.mode = "classico";
    const [a, b] = l.match.fighters;
    a.x = 400;
    b.x = 540;
    a.meter = 100;
    a.attack("stand_medium");
    for (let t = 0; t < 50 && !a.johnny.relay.offer; t++) l.advance();
  });
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await page.locator("#pause").click();
  await page.waitForFunction(
    () =>
      window.arenaLab.match.fighters[0].johnny.relay.scene?.phase === "prompt",
    {},
    { polling: "raf", timeout: 5000 },
  );
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    const s = l.match.fighters[0].johnny.relay.scene;
    l.advance(Math.max(0, 17 - s.age));
  });
  await page.keyboard.press("j");
  await page.locator("#pause").click();
  await page.waitForFunction(
    () =>
      window.arenaLab.match.fighters[0].johnny.relay.scene?.results.length > 0,
    {},
    { polling: "raf" },
  );
  const result = await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    return l.match.fighters[0].johnny.relay.scene;
  });
  writeFileSync(`${out}/keyboard-qte.json`, JSON.stringify(result, null, 2));
  expect(result.results[0]).toBe("PERFECT");
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    l.match.arena.mode = "classico";
    const [a, b] = l.match.fighters;
    a.x = 400;
    b.x = 540;
    a.meter = 100;
  });
  await page.keyboard.press("r");
  await page.locator("#pause").click();
  await expect(c).toHaveAttribute("data-johnny-route", "super", {
    timeout: 5000,
  });
  await page.evaluate(() => window.arenaLab.pause());
});
test("Super draws one Slow Dancer when started mounted or on the floor", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const counts = await page.evaluate(() => {
    const l = window.arenaLab,
      report = [];
    for (const mounted of [false, true]) {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      m.arena.mode = "classico";
      a.x = 400;
      b.x = 540;
      a.meter = 100;
      if (mounted) {
        a.johnny.horse.phase = "mounted";
        a.johnny.horse.remaining = 200;
      }
      l.advance(1, { direction: 0, down: false, pressed: ["ultimate"] });
      for (let n = 0; n < 600; n++) {
        l.advance();
        const s = a.johnny.relay.scene;
        if (!s) {
          if (a.johnny.relay.last) break;
          continue;
        }
        if (![30, 100, 210, 260].includes(s.age) || s.hold) continue;
        const sheets = l.renderer.yutaSheets,
          c = document.querySelector("canvas").getContext("2d"),
          original = c.drawImage;
        let empty = 0,
          ridden = 0;
        c.drawImage = function (...args) {
          if (args[0] === sheets.get("johnny/slow-dancer-v1.png")) empty++;
          if (args[0] === sheets.get("johnny/mounted-v1.png")) ridden++;
          return original.apply(this, args);
        };
        try {
          l.renderer.draw(m);
        } finally {
          c.drawImage = original;
        }
        report.push({ mounted, tick: s.age, empty, ridden });
      }
    }
    return report;
  });
  writeFileSync(
    `${out}/horse-render-counts.json`,
    JSON.stringify(counts, null, 2),
  );
  expect(counts.length).toBeGreaterThanOrEqual(8);
  for (const row of counts) {
    expect(row.empty + row.ridden).toBeLessThanOrEqual(1);
    if (row.mounted) expect(row.ridden).toBe(1);
  }
});
test("six cooperative routes execute their actual cels and guaranteed QTE contacts; ACT4 Super records real frames", async ({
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
  const evidence = await page.evaluate(async () => {
    const l = window.arenaLab,
      canvas = document.querySelector("canvas"),
      pictures = [],
      routes = [];
    const n = () => ({ direction: 0, down: false, pressed: [] });
    const image = (name) => pictures.push({ name, png: canvas.toDataURL() });
    for (const route of [
      "ricochet",
      "ambush",
      "launcher",
      "predator",
      "horseback",
      "spiral",
    ]) {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        a = m.fighters[0],
        b = m.fighters[1];
      m.arena.mode = "classico";
      m.rules.arenaMode = "classico";
      a.x = 400;
      b.x = 590;
      a.meter = 100;
      if (route === "horseback") {
        a.johnny.horse.phase = "mounted";
        a.johnny.horse.remaining = 230;
      }
      const starter = route === "ambush" ? "johnnyCrossfire" : "stand_medium";
      a.attack(starter);
      const input = {
        ...n(),
        up: route === "launcher",
        down: route === "predator",
        direction: route === "spiral" ? -1 : 0,
      };
      for (let t = 0; t < 90 && !a.johnny.relay.offer; t++) l.advance(1, input);
      const offer = a.johnny.relay.offer?.route;
      l.advance(1, { ...n(), pressed: ["light", "medium"] });
      let scene = a.johnny.relay.scene;
      const clips = new Set(),
        contacts = [];
      let prompt = false,
        action = false;
      for (let t = 0; t < 650 && scene; t++) {
        let i = n();
        if (scene.phase === "prompt" && scene.age === 17) {
          const steps = {
            ricochet: [
              ["light", "none"],
              ["medium", "none"],
              ["heavy", "none"],
            ],
            ambush: [
              ["medium", "none"],
              ["light", "back"],
              ["heavy", "none"],
            ],
            launcher: [
              ["light", "up"],
              ["medium", "none"],
              ["heavy", "down"],
            ],
            predator: [
              ["light", "down"],
              ["medium", "down"],
              ["heavy", "none"],
            ],
            horseback: [
              ["light", "forward"],
              ["medium", "none"],
              ["heavy", "forward"],
            ],
            spiral: [
              ["light", "none"],
              ["medium", "none"],
              ["light", "up"],
              ["heavy", "none"],
            ],
          };
          const [button, d] = steps[route][scene.step];
          i.pressed = [button];
          i.up = d === "up";
          i.down = d === "down";
          i.direction =
            d === "forward" ? scene.facing : d === "back" ? -scene.facing : 0;
        }
        l.advance(1, i);
        scene = a.johnny.relay.scene;
        clips.add(l.renderer.presentations[0].animator.clipName);
        contacts.push(...m.hits);
        if (scene?.phase === "prompt" && !prompt) {
          image(`${route}-qte`);
          prompt = true;
        }
        if (scene?.phase === "action" && scene.age === 20 && !action) {
          image(`${route}-impact`);
          action = true;
        }
      }
      routes.push({
        route,
        offer,
        last: a.johnny.relay.last,
        clips: [...clips],
        contacts: contacts.filter((x) => x.move.startsWith("johnnyScene:"))
          .length,
        states: m.fighters.map((x) => x.state),
      });
    }
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const m = l.match,
      a = m.fighters[0],
      b = m.fighters[1];
    m.arena.mode = "classico";
    m.rules.arenaMode = "classico";
    a.x = 400;
    b.x = 540;
    a.meter = 100;
    const chunks = [],
      stream = canvas.captureStream(60),
      rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.start();
    const intervals = [];
    let previousFrame = 0;
    const timing = [],
      phases = new Set(),
      seen = new Set();
    let began = false;
    const contacts = [];
    l.advance(1, { ...n(), pressed: ["ultimate"] });
    for (let t = 0; t < 650; t++) {
      const now = await new Promise(requestAnimationFrame);
      if (previousFrame) intervals.push(now - previousFrame);
      previousFrame = now;
      const start = performance.now();
      l.advance(1);
      timing.push(performance.now() - start);
      const s = a.johnny.relay.scene;
      contacts.push(...m.hits);
      if (s) {
        began = true;
        phases.add(s.phase);
        for (const [tick, name] of [
          [100, "golden-rectangle"],
          [180, "act4-reveal"],
          [240, "act4-ora"],
          [370, "infinite-rotation"],
        ])
          if (s.age === tick && !seen.has(name)) {
            image(name);
            seen.add(name);
          }
      }
      if (began && !s) break;
    }
    image("super-return");
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: "video/webm" }),
      video = await new Promise((resolve) => {
        const f = new FileReader();
        f.onload = () => resolve(f.result);
        f.readAsDataURL(blob);
      });
    timing.sort((a, b) => a - b);
    return {
      routes,
      pictures,
      video,
      super: {
        began,
        last: a.johnny.relay.last,
        contacts: contacts.filter((x) => x.move.startsWith("johnnyScene:"))
          .length,
        states: m.fighters.map((x) => x.state),
        timing: {
          p95: timing[Math.floor(timing.length * 0.95)],
          max: timing.at(-1),
          frames: timing.length,
          fps: (1000 * intervals.length) / intervals.reduce((a, b) => a + b, 0),
          frameIntervalP95: [...intervals].sort((a, b) => a - b)[
            Math.floor(intervals.length * 0.95)
          ],
          frameIntervalMax: Math.max(...intervals),
        },
      },
    };
  });
  for (const p of evidence.pictures)
    writeFileSync(
      `${out}/${p.name}.png`,
      Buffer.from(p.png.split(",")[1], "base64"),
    );
  writeFileSync(
    `${out}/infinite-rotation.webm`,
    Buffer.from(evidence.video.split(",")[1], "base64"),
  );
  delete evidence.video;
  delete evidence.pictures;
  writeFileSync(`${out}/execution.json`, JSON.stringify(evidence, null, 2));
  for (const r of evidence.routes) {
    expect(r.offer).toBe(r.route);
    expect(r.last.reason).toBe("finished");
    expect(r.last.results.every((x) => x === "PERFECT")).toBe(true);
    expect(r.last.damage).toBeGreaterThan(0);
    expect(r.contacts).toBeGreaterThanOrEqual(3);
    expect(r.states).not.toContain("grabbed");
    expect(r.clips.length).toBeGreaterThanOrEqual(3);
  }
  expect(evidence.super.began).toBe(true);
  expect(evidence.super.last.reason).toBe("finished");
  expect(evidence.super.contacts).toBe(10);
  expect(evidence.super.states).not.toContain("grabbed");
  expect(errors).toEqual([]);
});
