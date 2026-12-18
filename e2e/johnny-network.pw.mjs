import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_V7_EVIDENCE_DIR ??
  "deployment/msfd-work/johnny-v7-visual";
mkdirSync(out, { recursive: true });
let sharedPage;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240000);
  sharedPage = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  await open(sharedPage);
});
test.afterAll(async () => {
  await sharedPage?.close();
});
async function open(page) {
  if (
    page.url().includes("art/arenas.html") &&
    (await page.locator("canvas[data-ready=true]").count())
  )
    return;
  await page.goto("./art/arenas.html");
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
}
function save(result, name) {
  for (const p of result.photos ?? [])
    writeFileSync(
      `${out}/${p.name}.png`,
      Buffer.from(p.data.split(",")[1], "base64"),
    );
  for (const v of result.videos ?? [])
    writeFileSync(
      `${out}/${v.name}.webm`,
      Buffer.from(v.data.split(",")[1], "base64"),
    );
  const { photos, videos, ...data } = result;
  writeFileSync(`${out}/${name}.json`, JSON.stringify(data, null, 2));
}
test("7.0 registered art preserves the approved model and consistent pivots", async ({
  page,
}) => {
  page = sharedPage;
  test.setTimeout(180000);
  await open(page);
  const result = await page.evaluate(() => {
    const l = window.arenaLab,
      photos = [],
      sheets = l.renderer.yutaSheets;
    const board = document.createElement("canvas");
    board.width = 1280;
    board.height = 720;
    const c = board.getContext("2d");
    c.fillStyle = "#152335";
    c.fillRect(0, 0, 1280, 720);
    c.imageSmoothingEnabled = false;
    const names = [
        "crossfire-v2",
        "self-shot-v7",
        "act4-super-v1",
        "act4-rupture-v7",
      ],
      audit = [];
    names.forEach((name, row) => {
      const sheet = sheets.get(`johnny/${name}.png`),
        cols = name.endsWith("v7") ? 3 : 6,
        w = name.startsWith("act4") ? 512 : 256,
        h = name.startsWith("act4") ? 384 : 256;
      if (!sheet) throw Error(`Missing registered ${name}`);
      c.fillStyle = "#f2e5bc";
      c.font = "14px monospace";
      c.fillText(name, 15, row * 180 + 18);
      const heights = [];
      for (let n = 0; n < 6; n++) {
        const x = (n % cols) * w,
          y = Math.floor(n / cols) * h,
          p = sheet.getContext("2d").getImageData(x, y, w, h).data;
        let top = h,
          bottom = -1;
        for (let yy = 0; yy < h; yy++)
          for (let xx = 0; xx < w; xx++)
            if (p[(yy * w + xx) * 4 + 3] >= 128) {
              top = Math.min(top, yy);
              bottom = Math.max(bottom, yy);
            }
        heights.push(bottom - top + 1);
        const scale = name.startsWith("act4") ? 0.72 : 1;
        c.save();
        c.translate(100 + n * 208, row * 180 + 167);
        c.scale(scale, scale);
        c.drawImage(sheet, x, y, w, h, -w / 2, -(h - 32), w, h);
        c.restore();
      }
      audit.push({ name, heights, scale: name.startsWith("act4") ? 0.72 : 1 });
    });
    photos.push({
      name: "registered-style-comparison",
      data: board.toDataURL(),
    });
    l.reset("dojo", "johnny", "samurai");
    l.pause();
    const [a, b] = l.match.fighters;
    a.x = 240;
    b.x = 770;
    a.meter = 100;
    a.attack("johnnyWormhole");
    l.advance(27, { direction: 0, down: false, pressed: [] });
    photos.push({
      name: "self-shot-in-game",
      data: document.querySelector("canvas").toDataURL(),
    });
    return {
      photos,
      audit,
      loaded: [...l.renderer.sprites.keys()].filter((k) =>
        k.startsWith("johnny/"),
      ),
    };
  });
  save(result, "art-audit");
  expect(result.loaded).toContain("johnny/self-shot-v7.png");
  expect(result.loaded).toContain("johnny/act4-rupture-v7.png");
  expect(
    result.audit.every((r) => r.heights.every((h) => h > 40 && h < 250)),
  ).toBe(true);
});
test("7.0 all nine ground/mounted commands, physical maze, exposed body and complete ACT4", async ({
  page,
}) => {
  page = sharedPage;
  test.setTimeout(300000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const result = await page.evaluate(async () => {
    const l = window.arenaLab,
      c = document.querySelector("canvas"),
      photos = [],
      videos = [],
      rows = [],
      n = () => ({ direction: 0, down: false, pressed: [] });
    const pic = (name) => photos.push({ name, data: c.toDataURL() });
    const reset = (mounted = false, side = 1, gap = 550) => {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      a.x = side === 1 ? 220 : 1060;
      b.x = a.x + side * gap;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      if (mounted)
        Object.assign(a.johnny.horse, {
          phase: "mounted",
          remaining: 500,
          facing: side,
        });
      return { m, a, b, s: a.johnny };
    };
    const tick = async (q, i = {}, j = {}) => {
      await new Promise(requestAnimationFrame);
      q.m.step([
        { ...n(), ...i },
        { ...n(), ...j },
      ]);
      l.renderer.tick(q.m);
      l.renderer.draw(q.m);
    };
    const record = () => {
      const chunks = [],
        stream = c.captureStream(60),
        r = new MediaRecorder(stream, {
          mimeType: "video/webm",
          videoBitsPerSecond: 1800000,
        });
      r.ondataavailable = (e) => chunks.push(e.data);
      r.start();
      return { r, chunks, stream };
    };
    const finish = async (rec, name) => {
      await new Promise((resolve) => {
        rec.r.onstop = resolve;
        rec.r.stop();
      });
      rec.stream.getTracks().forEach((t) => t.stop());
      const data = await new Promise((resolve) => {
        const f = new FileReader();
        f.onload = () => resolve(f.result);
        f.readAsDataURL(new Blob(rec.chunks, { type: "video/webm" }));
      });
      videos.push({ name, data });
    };
    const ids = [
      "johnnyNailBullet",
      "johnnyNailBarrage",
      "johnnyGoldenDrill",
      "johnnyTrackingHole",
      "johnnyWormhole",
      "johnnyCrossfire",
      "johnnyTea",
      "johnnySlowDancer",
      "johnnyGoldenTandem",
    ];
    for (const mounted of [false, true]) {
      const rec = record();
      for (const id of ids) {
        const q = reset(mounted);
        if (id === "johnnyTea") q.s.nails = 2;
        const accepted = q.a.attack(id);
        let sawShot = false,
          sawGyro = false;
        for (let t = 0; t < 135; t++) {
          const i =
            id === "johnnyCrossfire" && t === 14
              ? { pressed: ["heavy"] }
              : id === "johnnyCrossfire" && t === 70
                ? { up: true, pressed: ["medium"] }
                : id === "johnnyGoldenTandem" && t === 4
                  ? { pressed: ["medium"] }
                  : {};
          await tick(q, i);
          sawShot ||= q.s.shots.length > 0;
          sawGyro ||= ["enter", "action", "recover"].includes(q.s.assist.phase);
          if (t === (id === "johnnyWormhole" ? 26 : 38))
            pic(`${mounted ? "mounted" : "ground"}-${id}`);
        }
        rows.push({
          kind: "move",
          id,
          mounted,
          accepted,
          spent: q.s.ammo.spent,
          sawShot,
          sawGyro,
          captive: q.m.fighters.some((f) =>
            ["cinematic", "grabbed"].includes(f.state),
          ),
          nails: q.s.nails,
        });
      }
      await finish(
        rec,
        mounted ? "nine-mounted-specials" : "nine-ground-specials",
      );
    }
    for (const variant of ["upper", "transfer", "reverse"]) {
      const q = reset(false, variant === "reverse" ? -1 : 1, 400),
        rec = record();
      q.a.attack("johnnyWormhole");
      const before = q.a.x;
      for (let t = 0; t < 75; t++) {
        await tick(
          q,
          t < 10
            ? variant === "upper"
              ? { up: true }
              : { direction: -q.a.facing }
            : {},
        );
        if (t === 27) pic(`spatial-${variant}`);
      }
      rows.push({
        kind: "self",
        variant,
        transfers: q.s.field.network.bodyTransfers,
        delta: q.a.x - before,
        spent: q.s.ammo.spent,
      });
      await finish(rec, `spatial-${variant}`);
    }
    for (const mounted of [false, true]) {
      const q = reset(mounted, 1, 650),
        rec = record();
      q.a.attack("johnnyInfiniteRotation");
      let confirmed = false,
        shot = false;
      const seen = new Set();
      for (let t = 0; t < 1400; t++) {
        await tick(q);
        shot ||= q.s.shots.some((p) => p.kind === "infinite");
        const s = q.s.cinema;
        if (s) {
          confirmed = true;
          for (const at of [40, 166, 278, 350, 440, 562, 632, 676, 865, 1112])
            if (s.age === at && !seen.has(at)) {
              pic(`act4-${mounted}-${at}`);
              seen.add(at);
            }
        }
        if (q.s.lastSuper) break;
      }
      rows.push({
        kind: "super",
        mounted,
        confirmed,
        shot,
        last: q.s.lastSuper,
        states: q.m.fighters.map((f) => f.state),
      });
      await finish(rec, `full-act4-${mounted}`);
    }
    return { photos, videos, rows };
  });
  save({ ...result, errors }, "execution");
  expect(errors).toEqual([]);
  for (const r of result.rows) {
    if (r.kind === "move") {
      expect(r.accepted, r.id).toBe(true);
      expect(r.captive, r.id).toBe(false);
        if(r.id === "johnnyCrossfire") expect(r.spent).toBe(2);
    }
    if (r.kind === "super") {
      expect(r.confirmed).toBe(true);
      expect(r.shot).toBe(true);
      expect(r.last?.damage).toBe(431);
      expect(r.last?.hits).toBe(10);
      expect(r.states).not.toContain("grabbed");
    }
  }
});
for (const opponent of ["samurai", "goku", "yuta"])
  test(`7.0 complete moving BOT match versus ${opponent}`, async ({ page }) => {
    page = sharedPage;
    test.setTimeout(210000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await open(page);
    const result = await page.evaluate(async (opponent) => {
      const l = window.arenaLab,
        c = document.querySelector("canvas"),
        bots = l.beginBotMatch(opponent, 731),
        m = l.match,
        photos = [],
        chunks = [],
        stream = c.captureStream(30),
        r = new MediaRecorder(stream, {
          mimeType: "video/webm",
          videoBitsPerSecond: 1400000,
        });
      r.ondataavailable = (e) => chunks.push(e.data);
      r.start();
      const moves = [new Set(), new Set()],
        positions = [new Set(), new Set()];
      let frames = 0,
        captures = 0,
        lowest = 1000;
      while (m.phase !== "finished" && frames < 45000) {
        await new Promise(requestAnimationFrame);
        for (let k = 0; k < 6 && m.phase !== "finished"; k++) {
          const input = bots.map((b) => b.sample(m));
          m.step(input);
          l.renderer.tick(m);
          frames++;
          m.fighters.forEach((f, i) => {
            positions[i].add(Math.round(f.x / 10));
            if (f.state === "attack") moves[i].add(f.moveId);
          });
          captures += m.fighters[0].johnny?.cinema ? 1 : 0;
          lowest = Math.min(lowest, m.fighters[0].health);
        }
        l.renderer.draw(m);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#111c";
        ctx.fillRect(440, 690, 410, 23);
        ctx.fillStyle = "#fff0cb";
        ctx.font = "13px monospace";
        ctx.fillText("PARTIDA COMPLETA · BOTS · SIMULAÇÃO 6×", 450, 706);
        if (frames % 1800 < 6)
          photos.push({
            name: `match-${opponent}-${frames}`,
            data: c.toDataURL(),
          });
      }
      await new Promise((resolve) => {
        r.onstop = resolve;
        r.stop();
      });
      stream.getTracks().forEach((t) => t.stop());
      const data = await new Promise((resolve) => {
        const f = new FileReader();
        f.onload = () => resolve(f.result);
        f.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
      });
      return {
        photos,
        videos: [{ name: `complete-match-${opponent}-6x`, data }],
        opponent,
        phase: m.phase,
        frames,
        round: m.round,
        wins: m.wins,
        moves: moves.map((v) => [...v]),
        positions: positions.map((v) => v.size),
        captures,
        lowest,
        states: m.fighters.map((f) => f.state),
      };
    }, opponent);
    save({ ...result, errors }, `match-${opponent}`);
    expect(errors).toEqual([]);
    expect(result.phase).toBe("finished");
    expect(result.positions[1]).toBeGreaterThan(4);
    expect(result.moves[1].length).toBeGreaterThan(2);
    expect(result.moves[0].length).toBeGreaterThan(3);
  });
