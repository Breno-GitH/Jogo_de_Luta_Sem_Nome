import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_SCENE_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/rework-v3";
mkdirSync(out, { recursive: true });
const open = async (page) => {
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
};
test("Johnny 3.0 has no permanent partner or QTE, and the six mixups remain ordinary playable combat", async ({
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
      ["launcher", "johnnyGoldenTandem"],
      ["predator", "johnnyTrackingHole"],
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
          m.step([t===4?{...n(),up:true,pressed:["medium"]}:n(), t === 20 ? { ...n(), pressed: ["jump"] } : n()]);
          l.renderer.tick(m);
          l.renderer.draw(m);
        } else
          l.advance(
            1,
            t === 5 && ["ricochet", "ambush", "predator", "spiral"].includes(route)
              ? { ...n(), pressed: ["medium"] }
              : t > 90
                ? { ...n(), direction: -1 }
                : n(),
          );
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
        [
          "gyro-v2",
          "gyro-relay-v1",
          "gyro-tactics-v3",
          "valkyrie-v1",
          "gyro-cooperation-v5",
          "valkyrie-actions-v5",
        ].some((n) => args[0] === sheets.get(`johnny/${n}.png`))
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
    `${out}/zoner-gameplay-v3.webm`,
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
    l.advance(22);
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
test("ACT4 3.0 beatdown has original full-body poses, correct rendered scale, both facings and uninterrupted video", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const r = await page.evaluate(async () => {
    const l = window.arenaLab,
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d"),
      n = () => ({ direction: 0, down: false, pressed: [] }),
      pictures = [],
      scenarios = [],
      videos = [];
    const height = (image, sx, sy, w, h) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const q = canvas.getContext("2d");
      q.drawImage(image, sx, sy, w, h, 0, 0, w, h);
      const p = q.getImageData(0, 0, w, h).data;
      let lo = h,
        hi = -1;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          if (p[(y * w + x) * 4 + 3] >= 128) {
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
          }
      return Math.max(0, hi - lo + 1);
    };
    const setup = (side, mounted = false) => {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      m.arena.mode = "classico";
      m.rules.arenaMode = "classico";
      a.x = side === 1 ? 400 : 880;
      b.x = a.x + 140 * side;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      if (mounted) {
        a.johnny.horse.phase = "mounted";
        a.johnny.horse.remaining = 200;
      }
      return { m, a, b };
    };
    for (const [side, mounted] of [
      [1, false],
      [-1, false],
      [1, true],
    ]) {
      const { m, a, b } = setup(side, mounted),
        sheets = l.renderer.yutaSheets,
        actImages = new Map(
          [...sheets]
            .filter(([name]) => name.startsWith("johnny/act4-"))
            .map(([name, img]) => [img, name]),
        ),
        cells = new Set(),
        phases = new Set(),
        hits = [],
        horses = [];
      const original = ctx.drawImage;
      const standingSprite=l.renderer.presentations[1].animator.sprite();
      const standingImage=l.renderer.sprites.get(standingSprite.player2Sheet??standingSprite.sheet);
      const standingWorldHeight=height(standingImage,standingSprite.x,standingSprite.y,standingSprite.width,standingSprite.height)*standingSprite.scale;
      let measure = {},
        horseCounts = { empty: 0, ridden: 0 };
      ctx.drawImage = function (...args) {
        const scene = a.johnny.cinema;
        if (scene) {
          const matrix = ctx.getTransform(),
            name = actImages.get(args[0]);
          if (name) {
            cells.add(`${name}:${args[1]}:${args[2]}`);
            if (scene.age === 700)
              measure.act = {
                sourceHeight: height(
                  args[0],
                  args[1],
                  args[2],
                  args[3],
                  args[4],
                ),
                scale: (Math.abs(matrix.d) * args[8]) / args[4],
              };
          }
          const sprite = l.renderer.presentations[1].animator.sprite(),
            base = l.renderer.sprites.get(sprite.player2Sheet ?? sprite.sheet),
            variant = l.renderer.variants?.get(
              `${l.renderer.opponentPalette}:${sprite.sheet}`,
            );
          if (
            scene.age === 700 &&
            [base, variant].includes(args[0]) &&
            args[3] === sprite.width &&
            args[4] === sprite.height
          )
            measure.human = {
              sourceHeight: height(args[0], args[1], args[2], args[3], args[4]),
              scale: (Math.abs(matrix.d) * args[8]) / args[4],
              spriteScale: sprite.scale,
            };
          if (args[0] === sheets.get("johnny/slow-dancer-v1.png"))
            horseCounts.empty++;
          if (args[0] === sheets.get("johnny/mounted-v1.png"))
            horseCounts.ridden++;
        }
        return original.apply(this, args);
      };
      let began = false,
        frames = 0;
      try {
        l.advance(1, { ...n(), pressed: ["ultimate"] });
        for (; frames < 1400; frames++) {
          horseCounts = { empty: 0, ridden: 0 };
          l.advance();
          const s = a.johnny.cinema;
          if (s) {
            began = true;
            phases.add(s.phase);
            if ([40, 166, 278, 562, 865].includes(s.age) && !s.hold)
              horses.push({ ...horseCounts });
            if (
              [632, 676, 700, 750, 834, 864, 894, 966, 1005, 1110].includes(
                s.age,
              ) &&
              !s.hold &&
              !mounted
            )
              pictures.push({
                name: `act4-${side === 1 ? "right" : "left"}-${s.age}`,
                png: c.toDataURL(),
              });
          }
          hits.push(
            ...m.hits
              .filter((h) => h.move.startsWith("johnnySuper:"))
              .map((h) => h.move),
          );
          if (began && !s) break;
        }
      } finally {
        ctx.drawImage = original;
      }
      const camera = measure.human
        ? measure.human.scale / measure.human.spriteScale
        : 0;
      scenarios.push({
        side,
        mounted,
        frames,
        began,
        last: a.johnny.lastSuper,
        uniqueCells: cells.size,
        phases: [...phases],
        hits,
        states: m.fighters.map((f) => f.state),
        horses,
        measure: {
          ...measure,
          actWorldHeight:
            (measure.act?.sourceHeight * measure.act?.scale) / camera,
          humanWorldHeight: standingWorldHeight,
          ratio:
            (measure.act?.sourceHeight * measure.act?.scale) /
            (camera * standingWorldHeight),
        },
      });
    }
    for (const side of [1, -1]) {
      const { a } = setup(side),
        chunks = [],
        stream = c.captureStream(60),
        rec = new MediaRecorder(stream, { mimeType: "video/webm" }),
        costs = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.start();
      l.advance(1, { ...n(), pressed: ["ultimate"] });
      let began = false,
        returned = 0;
      for (let t = 0; t < 480; t++) {
        await new Promise(requestAnimationFrame);
        const start = performance.now();
        l.advance();
        costs.push(performance.now() - start);
        if (a.johnny.cinema) began = true;
        if (began && !a.johnny.cinema && ++returned >= 30) break;
      }
      await new Promise((resolve) => {
        rec.onstop = resolve;
        rec.stop();
      });
      stream.getTracks().forEach((t) => t.stop());
      const data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
      });
      costs.sort((a, b) => a - b);
      videos.push({
        name: `act4-beatdown-${side === 1 ? "right" : "left"}-v3`,
        data,
        p95: costs[Math.floor(costs.length * 0.95)],
        frames: costs.length,
      });
    }
    return { scenarios, pictures, videos };
  });
  for (const p of r.pictures)
    writeFileSync(
      `${out}/${p.name}.png`,
      Buffer.from(p.png.split(",")[1], "base64"),
    );
  delete r.pictures;
  for (const v of r.videos) {
    writeFileSync(
      `${out}/${v.name}.webm`,
      Buffer.from(v.data.split(",")[1], "base64"),
    );
    delete v.data;
  }
  writeFileSync(
    `${out}/super-v3.json`,
    JSON.stringify({ ...r, errors }, null, 2),
  );
  for (const s of r.scenarios) {
    expect(s.began).toBe(true);
    expect(s.last.reason).toBe("finished");
    expect(s.frames).toBeGreaterThanOrEqual(1080);
    expect(s.frames).toBeLessThanOrEqual(1400);
    expect(s.last.damage).toBe(431);
    expect(s.last.hits).toBe(10);
    expect(new Set(s.hits).size).toBe(10);
    expect(s.uniqueCells).toBeGreaterThanOrEqual(90);
    expect(s.phases).toContain("thanks");
    expect(s.phases).toContain("ora2");
    expect(s.measure.actWorldHeight).toBeGreaterThanOrEqual(135);
    expect(s.measure.actWorldHeight).toBeLessThanOrEqual(145);
    expect(s.measure.ratio).toBeGreaterThan(1);
    expect(s.measure.ratio).toBeLessThanOrEqual(1.15);
    expect(s.horses.every((x) => x.empty + x.ridden <= 1)).toBe(true);
    expect(s.states).not.toContain("grabbed");
  }
  expect(errors).toEqual([]);
});
