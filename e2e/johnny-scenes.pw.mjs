import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_SCENE_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/rework-v2";
mkdirSync(out, { recursive: true });
const open = async (page) => {
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
};
test("Johnny 2.0 has no permanent partner or QTE, and the six mixups remain ordinary playable combat", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const r = await page.evaluate(async () => {
    const l = window.arenaLab,
      canvas = document.querySelector("canvas"),
      images = [],
      rows = [],
      n = () => ({ direction: 0, down: false, pressed: [] });
    const pic = (name) => images.push({ name, data: canvas.toDataURL() });
    for (const [route, move] of [
      ["ricochet", "johnnyNailBarrage"],
      ["ambush", "johnnyCrossfire"],
      ["launcher", "crouch_heavy"],
      ["predator", "crouch_medium"],
      ["horseback", "johnnyNailBarrage"],
      ["spiral", "johnnyGoldenTandem"],
    ]) {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      m.arena.mode = "classico";
      a.x = 400;
      b.x = 600;
      a.meter = 100;
      if (route === "horseback") {
        a.johnny.horse.phase = "mounted";
        a.johnny.horse.remaining = 250;
      }
      pic(`${route}-neutral`);
      a.attack(move);
      const phases = new Set(),
        hits = [];
      let ball = false;
      for (let t = 0; t < 220; t++) {
        if (route === "launcher") {
          m.step([n(), t === 30 ? { ...n(), pressed: ["jump"] } : n()]);
          l.renderer.tick(m);
          l.renderer.draw(m);
        } else l.advance(1, t > 90 ? { ...n(), direction: -1 } : n());
        phases.add(a.johnny.assist.phase);
        hits.push(...m.hits);
        if (m.cinematicActive)
          throw Error("A normal mixup took captive control");
        if (t === 20) pic(`${route}-entry`);
        if (!ball && a.johnny.powers.balls.some((x) => x.phase === "flight")) {
          pic(`${route}-flight`);
          ball = true;
        }
      }
      rows.push({
        route,
        phases: [...phases],
        hits: hits.map((x) => ({
          move: x.move,
          frame: x.frame,
          blocked: x.blocked,
        })),
        x: a.x,
        states: m.fighters.map((x) => x.state),
        legacy: "relay" in a.johnny,
      });
    }
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    l.advance(60);
    const a = l.match.fighters[0],
      sheets = l.renderer.yutaSheets,
      c = canvas.getContext("2d"),
      original = c.drawImage;
    let gyroCalls = 0;
    c.drawImage = function (...args) {
      if (
        ["gyro-v2", "gyro-relay-v1", "valkyrie-v1"].some(
          (n) => args[0] === sheets.get(`johnny/${n}.png`),
        )
      )
        gyroCalls++;
      return original.apply(this, args);
    };
    try {
      l.renderer.draw(l.match);
    } finally {
      c.drawImage = original;
    }
    pic("neutral-solo");
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const combat = l.match;
    combat.arena.mode = "classico";
    combat.fighters[0].x = 400;
    combat.fighters[1].x = 600;
    combat.fighters[0].meter = 100;
    const chunks = [],
      stream = canvas.captureStream(30),
      rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
    for (let t = 0; t < 300; t++) {
      await new Promise(requestAnimationFrame);
      const i = n();
      if (t === 0 || t === 120 || t === 123) i.down = true;
      if (t === 1) {
        i.down = true;
        i.direction = 1;
      }
      if (t === 2) {
        i.direction = 1;
        i.pressed = ["medium"];
      }
      if (t > 80 && t < 100) i.direction = -1;
      if (t === 123) i.pressed = ["light"];
      if (t === 168) i.direction = -1;
      if (t === 200) {
        i.direction = -1;
        i.pressed = ["dash"];
      }
      l.advance(1, i);
      if (combat.cinematicActive) throw Error("Normal combat entered a scene");
    }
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
    return { rows, images, gyroCalls, phase: a.johnny.assist.phase, video };
  });
  writeFileSync(
    `${out}/zoner-gameplay-v2.webm`,
    Buffer.from(r.video.split(",")[1], "base64"),
  );
  delete r.video;
  for (const x of r.images)
    writeFileSync(
      `${out}/${x.name}.png`,
      Buffer.from(x.data.split(",")[1], "base64"),
    );
  delete r.images;
  writeFileSync(`${out}/mixups.json`, JSON.stringify(r, null, 2));
  expect(r.gyroCalls).toBe(0);
  expect(r.phase).toBe("absent");
  for (const row of r.rows) {
    expect(row.legacy).toBe(false);
    expect(row.states).not.toContain("grabbed");
    expect(row.phases).toContain("enter");
    expect(row.phases).toContain("action");
    expect(row.hits.length).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});
test("manual tea reload grants one unit per complete sip, can stop partially and preserves healing", async ({
  page,
}) => {
  test.setTimeout(180000);
  await open(page);
  const r = await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    l.match.arena.mode = "classico";
    const a = l.match.fighters[0];
    a.johnny.nails = 0;
    a.health = 700;
    a.attack("johnnyTea");
    l.advance(31);
    const before = a.johnny.nails;
    l.advance();
    const one = a.johnny.nails,
      png = document.querySelector("canvas").toDataURL();
    l.advance(1, { direction: -1, down: false, pressed: [] });
    l.advance(14);
    const partial = {
      nails: a.johnny.nails,
      hp: a.health,
      phase: a.johnny.reload.phase,
    };
    a.attack("johnnyTea");
    l.advance(95);
    return {
      before,
      one,
      partial,
      full: {
        nails: a.johnny.nails,
        hp: a.health,
        cooldown: a.johnny.teaCooldown,
      },
      png,
    };
  });
  writeFileSync(
    `${out}/partial-reload.png`,
    Buffer.from(r.png.split(",")[1], "base64"),
  );
  delete r.png;
  writeFileSync(`${out}/reload.json`, JSON.stringify(r, null, 2));
  expect(r.before).toBe(0);
  expect(r.one).toBe(1);
  expect(r.partial).toEqual({ nails: 1, hp: 700, phase: "off" });
  expect(r.full.nails).toBe(5);
  expect(r.full.hp).toBe(739);
});
test("compact ACT4 Super has human-relative scale, eight unique impacts, no extra horse and real video", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const r = await page.evaluate(async () => {
    const l = window.arenaLab,
      canvas = document.querySelector("canvas"),
      n = () => ({ direction: 0, down: false, pressed: [] }),
      images = [],
      scenarios = [];
    const bbox = (image, x, y, w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const q = c.getContext("2d");
      q.drawImage(image, x, y, w, h, 0, 0, w, h);
      const p = q.getImageData(0, 0, w, h).data;
      let lo = h,
        hi = 0;
      for (let yy = 0; yy < h; yy++)
        for (let xx = 0; xx < w; xx++)
          if (p[(yy * w + xx) * 4 + 3] >= 128) {
            lo = Math.min(lo, yy);
            hi = Math.max(hi, yy);
          }
      return hi - lo + 1;
    };
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const sheets = l.renderer.yutaSheets,
      actHeight = bbox(sheets.get("johnny/act4-super-v1.png"), 0, 0, 512, 384),
      sprite = l.renderer.presentations[1].animator.sprite(),
      human =
        bbox(
          l.renderer.sprites.get(sprite.sheet),
          sprite.x,
          sprite.y,
          sprite.width,
          sprite.height,
        ) * sprite.scale;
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
      l.advance(1, { ...n(), pressed: ["ultimate"] });
      let began = false,
        frames = 0;
      const hits = [],
        horseCounts = [];
      for (let t = 0; t < 270; t++) {
        l.advance();
        frames++;
        const s = a.johnny.cinema;
        if (s) began = true;
        hits.push(...m.hits);
        if (s && [30, 52, 90, 116, 174].includes(s.age) && !s.hold && !mounted)
          images.push({ name: `super-${s.age}`, data: canvas.toDataURL() });
        if (s && [20, 40, 75, 110].includes(s.age) && !s.hold) {
          const c = canvas.getContext("2d"),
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
          horseCounts.push({ empty, ridden });
        }
        if (began && !s) break;
      }
      scenarios.push({
        mounted,
        frames,
        began,
        last: a.johnny.lastSuper,
        hits: hits
          .filter((x) => x.move.startsWith("johnnySuper:"))
          .map((x) => x.move),
        states: m.fighters.map((x) => x.state),
        horseCounts,
      });
    }
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const m = l.match,
      [a, b] = m.fighters;
    m.arena.mode = "classico";
    a.x = 400;
    b.x = 540;
    a.meter = 100;
    const chunks = [],
      stream = canvas.captureStream(60),
      rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
    l.advance(1, { ...n(), pressed: ["ultimate"] });
    let began = false;
    const costs = [];
    for (let t = 0; t < 270; t++) {
      await new Promise(requestAnimationFrame);
      const start = performance.now();
      l.advance();
      costs.push(performance.now() - start);
      if (a.johnny.cinema) began = true;
      if (began && !a.johnny.cinema) break;
    }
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
    costs.sort((a, b) => a - b);
    return {
      actHeight,
      human,
      ratio: actHeight / human,
      scenarios,
      images,
      video,
      performance: {
        p95: costs[Math.floor(costs.length * 0.95)],
        max: costs.at(-1),
      },
    };
  });
  for (const x of r.images)
    writeFileSync(
      `${out}/${x.name}.png`,
      Buffer.from(x.data.split(",")[1], "base64"),
    );
  delete r.images;
  writeFileSync(
    `${out}/infinite-rotation-v2.webm`,
    Buffer.from(r.video.split(",")[1], "base64"),
  );
  delete r.video;
  writeFileSync(`${out}/super.json`, JSON.stringify(r, null, 2));
  expect(r.ratio).toBeGreaterThanOrEqual(1.25);
  expect(r.ratio).toBeLessThanOrEqual(1.55);
  for (const s of r.scenarios) {
    expect(s.frames).toBeLessThanOrEqual(260);
    expect(s.began).toBe(true);
    expect(s.last.hits).toBe(8);
    expect(s.last.damage).toBe(335);
    expect(new Set(s.hits).size).toBe(8);
    expect(s.states).not.toContain("grabbed");
    expect(s.horseCounts.every((x) => x.empty + x.ridden <= 1)).toBe(true);
  }
  expect(errors).toEqual([]);
});
