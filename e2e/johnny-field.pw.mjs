import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_V6_EVIDENCE_DIR ??
  "deployment/msfd-work/johnny-v6-visual";
mkdirSync(out, { recursive: true });

test("Johnny 6.0 uses approved art for spatial field, territorial choices and the ranged super", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html");
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const result = await page.evaluate(async () => {
    const l = window.arenaLab,
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d"),
      n = () => ({ direction: 0, down: false, pressed: [] });
    const photos = [],
      rows = [],
      videos = [];
    const pic = (name) => photos.push({ name, data: c.toDataURL() });
    const reset = (side = 1, mounted = false, gap = 550) => {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      a.x = side === 1 ? 220 : 1060;
      b.x = a.x + gap * side;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      if (mounted) {
        Object.assign(a.johnny.horse, {
          phase: "mounted",
          remaining: 300,
          facing: side,
        });
      }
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
        r = new MediaRecorder(stream, { mimeType: "video/webm" });
      r.ondataavailable = (e) => chunks.push(e.data);
      r.start();
      return { r, chunks, stream };
    };
    const save = async (r, name) => {
      await new Promise((resolve) => {
        r.r.onstop = resolve;
        r.r.stop();
      });
      r.stream.getTracks().forEach((t) => t.stop());
      const data = await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.readAsDataURL(new Blob(r.chunks, { type: "video/webm" }));
      });
      videos.push({ name, data });
    };
    // Three strategies are actual sequences, not montage illustrations.
    for (const kind of [
      "field-and-hand",
      "coverage-and-tea",
      "ball-bank-and-precision",
    ]) {
      const q = reset(),
        rec = record();
      if (kind === "field-and-hand") {
        q.a.attack("johnnyTrackingHole");
        for (let t = 0; t < 70; t++) {
          await tick(q);
          if (t === 58) pic("moving-hole");
        }
        q.a.attack("johnnyTrackingHole");
        for (let t = 0; t < 60; t++) await tick(q, t < 10 ? { up: true } : {});
        q.a.attack("johnnyWormhole");
        for (let t = 0; t < 65; t++) {
          await tick(q);
          if (t === 22) pic("remote-hand");
        }
        rows.push({
          kind,
          holes: q.s.powers.holes.length,
          spent: q.s.ammo.spent,
          exits: q.s.field.exits.length,
          captured: q.b.state === "grabbed",
        });
      } else if (kind === "coverage-and-tea") {
        q.s.nails = 2;
        q.a.attack("johnnyGoldenTandem");
        for (let t = 0; t < 75; t++)
          await tick(q, t === 4 ? { pressed: ["medium"] } : {});
        const before = q.s.nails;
        q.a.attack("johnnyTea");
        for (let t = 0; t < 70; t++) {
          await tick(q);
          if (t === 20) pic("coverage-and-tea");
        }
        rows.push({
          kind,
          before,
          nails: q.s.nails,
          loaded: q.s.reload.loaded,
          balls: q.s.powers.balls.length,
        });
      } else {
        q.a.attack("johnnyGoldenTandem");
        for (let t = 0; t < 75; t++) {
          await tick(q, t === 4 ? { up: true, pressed: ["heavy"] } : {});
          if (t === 40) pic("physical-ball-bank");
        }
        q.a.attack("johnnyNailBullet");
        for (let t = 0; t < 55; t++)
          await tick(q, { nailHeld: t < 18, up: t < 10 });
        rows.push({
          kind,
          banks: q.s.field.banks,
          spent: q.s.ammo.spent,
          balls: q.s.powers.balls.length,
        });
      }
      await save(rec, kind);
    }
    for (const side of [1, -1]) {
      const q = reset(side),
        rec = record();
      q.a.attack("johnnyCrossfire");
      const fired = [],
        dirs = [];
      let spent = 0;
      for (let t = 0; t < 100; t++) {
        await tick(q, t === 14 ? {pressed:["heavy"]} : t === 70 ? {pressed:["medium"]} : {});
        if (q.s.ammo.spent !== spent) {
          spent = q.s.ammo.spent;
          fired.push(q.m.combatFrame);
          dirs.push(q.s.shots.at(-1)?.direction);
        }
        if (t === 24) pic("crossfire-" + side);
      }
      rows.push({
        kind: "crossfire",
        side,
        fired,
        dirs,
        spent,
        states: q.m.fighters.map((f) => f.state),
      });
      await save(rec, "crossfire-" + side);
    }
    for (const mounted of [false, true]) {
      const q = reset(1, mounted, 650),
        rec = record();
      q.a.attack("johnnyInfiniteRotation");
      let began = false,
        shot = false,
        firstAt = 0;
      for (let t = 0; t < 1400; t++) {
        await tick(q);
        if (t === 26) pic("lesson-five-" + mounted);
        shot ||= q.s.shots.some((n) => n.kind === "infinite");
        if (q.s.cinema) {
          began = true;
          if (!firstAt) firstAt = t;
          if (q.s.cinema.age === 632) pic("rupture-" + mounted);
        }
        if (q.s.lastSuper) break;
      }
      rows.push({
        kind: "super",
        mounted,
        began,
        shot,
        firstAt,
        last: q.s.lastSuper,
        spent: q.s.ammo.spent,
        states: q.m.fighters.map((f) => f.state),
      });
      await save(rec, "full-super-" + mounted);
    }
    const q = reset(1, true, 100);
    q.s.nails = 0;
    q.a.attack("stand_medium");
    for (let t = 0; t < 70; t++) await tick(q);
    pic("mounted-zero-ammo");
    rows.push({
      kind: "mounted-zero",
      damage: 1000 - q.b.health,
      spent: q.s.ammo.spent,
    });
    // Save prepared registered atlas for a human review of the original art/pivots.
    const sheet = l.renderer.yutaSheets.get("johnny/crossfire-v2.png");
    if (sheet) {
      const p = document.createElement("canvas");
      p.width = sheet.width;
      p.height = sheet.height;
      p.getContext("2d").drawImage(sheet, 0, 0);
      photos.push({ name: "prepared-existing-crossfire", data: p.toDataURL() });
    }
    return {
      rows,
      photos,
      videos,
      loadedSheets: [...l.renderer.sprites.keys()].filter((k) =>
        k.startsWith("johnny/"),
      ),
    };
  });
  for (const p of result.photos)
    writeFileSync(
      `${out}/${p.name}.png`,
      Buffer.from(p.data.split(",")[1], "base64"),
    );
  for (const v of result.videos)
    writeFileSync(
      `${out}/${v.name}.webm`,
      Buffer.from(v.data.split(",")[1], "base64"),
    );
  writeFileSync(
    `${out}/execution.json`,
    JSON.stringify(
      { rows: result.rows, loadedSheets: result.loadedSheets, errors },
      null,
      2,
    ),
  );
  expect(errors).toEqual([]);
  expect(result.loadedSheets.some((p) => p.endsWith("-v6.png"))).toBe(false);
  for (const r of result.rows) {
    if (r.kind === "super") {
      expect(r.began).toBe(true);
      expect(r.shot).toBe(true);
      expect(r.last?.damage).toBe(431);
      expect(r.last?.hits).toBe(10);
      expect(r.spent).toBe(1);
      expect(r.states).not.toContain("grabbed");
    }
    if (r.kind === "crossfire") {
      expect(r.fired).toHaveLength(2);
      expect(r.fired[1] - r.fired[0]).toBeGreaterThanOrEqual(20);
      expect(r.spent).toBe(2);
    }
    if (r.kind === "ball-bank-and-precision") expect(r.banks).toBe(1);
    if (r.kind === "coverage-and-tea")
      expect(r.nails).toBeGreaterThan(r.before);
    if (r.kind === "mounted-zero") {
      expect(r.damage).toBeGreaterThan(0);
      expect(r.spent).toBe(0);
    }
  }
});
