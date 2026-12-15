import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_V5_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/rework-v5";
mkdirSync(out, { recursive: true });
test("Johnny 5.0: real ground/mounted moves, cooperation, zero ammo, panic and full ACT4", async ({
  page,
}) => {
  test.setTimeout(300000);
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
      n = () => ({ direction: 0, down: false, pressed: [] }),
      rows = [],
      pictures = [],
      videos = [];
    const setup = (mounted = false, side = 1, gap = 250, arena = "dojo") => {
      l.reset(arena, "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      a.x = side === 1 ? 390 : 890;
      b.x = a.x + gap * side;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      if (mounted) {
        a.johnny.horse.phase = "mounted";
        a.johnny.horse.remaining = 300;
        a.johnny.horse.facing = side;
      }
      return { m, a, b, s: a.johnny };
    };
    const caption = (text) => {
      ctx.save();
      ctx.fillStyle = "#101b2be8";
      ctx.fillRect(380, 660, 530, 31);
      ctx.fillStyle = "#f8e2b8";
      ctx.font = "13px monospace";
      ctx.textAlign = "center";
      ctx.fillText(text, 645, 680);
      ctx.restore();
    };
    const pic = (name) => pictures.push({ name, data: c.toDataURL() });
    const record = () => {
      const chunks = [],
        stream = c.captureStream(60),
        r = new MediaRecorder(stream, { mimeType: "video/webm" });
      r.ondataavailable = (e) => chunks.push(e.data);
      r.start();
      return { r, stream, chunks };
    };
    const save = async (rec, name) => {
      await new Promise((resolve) => {
        rec.r.onstop = resolve;
        rec.r.stop();
      });
      rec.stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(rec.chunks, { type: "video/webm" }),
        data = await new Promise((resolve) => {
          const f = new FileReader();
          f.onload = () => resolve(f.result);
          f.readAsDataURL(blob);
        });
      videos.push({ name, data });
    };
    const tick = async (m, input = n(), other = n(), label = "") => {
      await new Promise(requestAnimationFrame);
      m.step([input, other]);
      l.renderer.tick(m);
      l.renderer.draw(m);
      if (label) caption(label);
    };
    const motion = (family, button, side, t) =>
      family === 2
        ? t === 0 || t === 3
          ? { ...n(), down: true, pressed: t === 3 ? [button] : [] }
          : n()
        : t === 0
          ? { ...n(), down: true }
          : t === 1
            ? { ...n(), down: true, direction: family === 0 ? side : -side }
            : t === 2
              ? {
                  ...n(),
                  direction: family === 0 ? side : -side,
                  pressed: [button],
                }
              : n();
    const commands = [
      [0, "light", "johnnyNailBullet"],
      [0, "medium", "johnnyNailBarrage"],
      [0, "heavy", "johnnyGoldenDrill"],
      [1, "light", "johnnyTrackingHole"],
      [1, "medium", "johnnyWormhole"],
      [1, "heavy", "johnnyCrossfire"],
      [2, "light", "johnnyTea"],
      [2, "medium", "johnnySlowDancer"],
      [2, "heavy", "johnnyGoldenTandem"],
    ];
    for (const mounted of [false, true]) {
      const rec = record();
      for (const [family, button, id] of commands) {
        const { m, a, s } = setup(
          mounted,
          1,
          id === "johnnyGoldenTandem" ? 180 : 250,
        );
        if (id === "johnnyTea") {
          a.health = 700;
          s.nails = 0;
        }
        let began = false,
          riding = false;
        const clips = new Set();
        for (
          let t = 0;
          t < (id === "johnnySlowDancer" || id === "johnnyTea" ? 145 : 100);
          t++
        ) {
          let input = motion(family, button, 1, t);
          if (mounted && t > 8 && t < 32 && family !== 2) input.direction = -1;
          await tick(m, input, n(), `${mounted ? "MONTADO" : "CHÃO"} / ${id}`);
          began ||= a.moveId === id;
          riding ||= s.assist.riding && s.assist.phase === "action";
          clips.add(l.renderer.presentations[0].animator.clipName);
          if (t === 24 || t === 40)
            pic(`${mounted ? "mounted" : "ground"}-${id}-${t}`);
        }
        rows.push({
          kind: "special",
          mounted,
          id,
          began,
          riding,
          clips: [...clips],
          nails: s.nails,
          spent: s.ammo.spent,
          horse: s.horse.phase,
          states: m.fighters.map((f) => f.state),
          capture: !!m.capture,
        });
      }
      await save(
        rec,
        mounted ? "mounted-nine-specials-v5" : "ground-nine-specials-v5",
      );
    }
    let rec = record();
    for (const mounted of [false, true])
      for (const id of [
        "stand_light",
        "stand_medium",
        "stand_heavy",
        "crouch_medium",
        "crouch_heavy",
      ]) {
        const { m, a, b, s } = setup(mounted, 1, 65);
        s.nails = 0;
        a.attack(id);
        let hits = 0;
        for (let t = 0; t < 75; t++) {
          await tick(
            m,
            n(),
            n(),
            `ZERO UNHAS / ${mounted ? "MONTADO" : "CHÃO"} / ${id}`,
          );
          hits += m.hits.filter((h) => h.attacker === 0 && !h.blocked).length;
          if (t === a.move?.startup + 1) pic(`zero-${mounted}-${id}`);
        }
        rows.push({
          kind: "zero",
          mounted,
          id,
          hits,
          nails: s.nails,
          spent: s.ammo.spent,
          hp: b.health,
          states: m.fighters.map((f) => f.state),
        });
      }
    await save(rec, "zero-ammo-physical-v5");
    rec = record();
    for (const kind of [
      "ricochet",
      "transfer",
      "mark",
      "double",
      "whirl",
      "muscle",
      "recoil",
      "guard",
      "multi",
      "glide",
    ]) {
      const { m, a, b, s } = setup(
        false,
        1,
        ["recoil", "guard"].includes(kind)
          ? 90
          : kind === "muscle"
            ? 190
            : kind === "whirl"
              ? 180
              : 300,
      );
      let seen = false,
        knife = false,
        muscle = false,
        actions = 1;
      const starter = {
        ricochet: "johnnyNailBarrage",
        transfer: "johnnyGoldenDrill",
        mark: "johnnyTrackingHole",
        double: "johnnyGoldenTandem",
        whirl: "johnnyGoldenTandem",
        muscle: "johnnyGoldenTandem",
        multi: "johnnyGoldenTandem",
      }[kind];
      if (starter) a.attack(starter);
      for (let t = 0; t < 150; t++) {
        let input = n();
        if (t === 5 && ["ricochet", "mark"].includes(kind))
          input.pressed = ["medium"];
        if (t === 5 && kind === "transfer")
          input = { ...n(), down: true, pressed: ["light"] };
        if (t === 5 && kind === "double") input.pressed = ["heavy"];
        if (t === 5 && kind === "whirl") input.pressed = ["medium"];
        if (t === 5 && kind === "muscle")
          input = { ...n(), down: true, pressed: ["light"] };
        if (t === 0 && ["recoil", "guard"].includes(kind))
          input = { ...n(), direction: -1, pressed: ["dash"] };
        if (t === 1 && kind === "guard")
          input = { ...n(), direction: -1, pressed: ["medium"] };
        if (
          kind === "multi" &&
          s.assist.phase === "recover" &&
          s.assist.actions < 2
        )
          input = {...n(),down:true,pressed:["light"]};
        if (t === 0 && kind === "glide")
          input = { ...n(), down: true, direction: -1, pressed: ["dash"] };
        if (t === 10 && kind === "glide") input.pressed = ["light"];
        if (
          kind === "guard" &&
          !knife &&
          s.assist.phase === "action" &&
          s.assist.tick >= 8
        ) {
          const g = s.gyro;
          m.projectiles.push({
            id: 999,
            owner: 1,
            move: "knife",
            x: g.x + 60,
            y: g.y - 80,
            previousX: g.x + 60,
            previousY: g.y - 80,
            vx: -10,
            vy: 0,
            facing: -1,
            age: 0,
            life: 40,
            sprite: 0,
            damage: 20,
            stun: 14,
            blockstun: 10,
          });
          knife = true;
        }
        await tick(m, input, n(), `GYRO / ${kind.toUpperCase()}`);
        muscle ||= !!s.tactics.muscle;
        actions = Math.max(actions, s.assist.actions);
        seen ||= s.assist.phase === "action" || s.tactics.glide.active;
        if (t === 25 || t === 50) pic(`${kind}-${t}`);
      }
      rows.push({
        kind,
        seen,
        actions,
        redirects: s.tactics.redirects,
        guards: s.tactics.guards,
        muscle,
        spent: s.ammo.spent,
        assist: s.assist.phase,
        states: m.fighters.map((f) => f.state),
      });
    }
    await save(rec, "gyro-and-glide-v5");
    rec = record();
    {
      const { m, a, b, s } = setup(true, 1, 95);
      b.meter = 100;
      b.attack("stand_light");
      let panic = false;
      for (let t = 0; t < 170; t++) {
        if (t === 19 || t === 48) b.attack("stand_medium");
        await tick(m, n(), n(), "MONTARIA / REAÇÃO AO COMBO");
        panic ||= s.horse.phase === "panic";
        if (t === 40) pic("horse-panic");
      }
      rows.push({
        kind: "panic",
        panic,
        states: m.fighters.map((f) => f.state),
        spent: s.ammo.spent,
        horse: s.horse.phase,
      });
    }
    await save(rec, "horse-panic-v5");
    for (const side of [1, -1]) {
      rec = record();
      const { m, a, s } = setup(false, side, 110);
      a.attack("johnnyInfiniteRotation");
      let began = false;
      for (let t = 0; t < 1400; t++) {
        await tick(
          m,
          n(),
          n(),
          `ACT4 / ${side === 1 ? "DIREITA" : "ESQUERDA"}`,
        );
        began ||= m.cinematicActive;
        if (t === 110 || t === 200) pic(`act4-${side}-${t}`);
        if (began && !m.cinematicActive && s.lastSuper) break;
      }
      rows.push({
        kind: "super",
        side,
        began,
        last: s.lastSuper,
        states: m.fighters.map((f) => f.state),
      });
      await save(rec, `full-super-${side}-v5`);
    }
    const atlas = [];
    for (const [name, img] of l.renderer.yutaSheets) {
      if (!name.startsWith("johnny/") || !name.endsWith("-v5.png")) continue;
      const d = img
        .getContext("2d")
        .getImageData(0, 0, img.width, img.height).data;
      let opaque = 0,
        edge = 0;
      const w =
          name.includes("mounted") || name.includes("valkyrie") ? 384 : 256,
        h = w === 384 ? 320 : 256;
      for (let y = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++)
          if (d[(y * img.width + x) * 4 + 3] >= 128) {
            opaque++;
            if (x % w < 2 || x % w >= w - 2 || y % h < 2 || y % h >= h - 2)
              edge++;
          }
      atlas.push({ name, width: img.width, height: img.height, opaque, edge });
    }
    return { rows, pictures, videos, atlas };
  });
  for (const p of result.pictures)
    writeFileSync(
      `${out}/${p.name}.png`,
      Buffer.from(p.data.split(",")[1], "base64"),
    );
  delete result.pictures;
  for (const v of result.videos)
    writeFileSync(
      `${out}/${v.name}.webm`,
      Buffer.from(v.data.split(",")[1], "base64"),
    );
  delete result.videos;
  writeFileSync(
    `${out}/browser-v5.json`,
    JSON.stringify({ ...result, errors }, null, 2),
  );
  expect(errors).toEqual([]);
  expect(result.atlas).toHaveLength(9);
  for (const sheet of result.atlas) {
    expect(sheet.opaque, sheet.name).toBeGreaterThan(300);
    expect(sheet.edge, sheet.name).toBe(0);
  }
  for (const row of result.rows) {
    if (row.kind === "special") {
      expect(row.began, row.id).toBe(true);
      expect(row.capture, row.id).toBe(false);
    }
    if (row.kind === "zero") {
      expect(row.hits, row.id).toBeGreaterThan(0);
      expect(row.spent).toBe(0);
    }
    if (row.kind === "multi") expect(row.actions).toBe(2);
    if (row.kind === "guard") expect(row.guards).toBe(1);
    if (row.kind === "muscle") expect(row.muscle).toBe(true);
    if (row.kind === "panic") {
      expect(row.panic).toBe(true);
      expect(row.spent).toBe(0);
    }
    if (row.kind === "super") {
      expect(row.began).toBe(true);
      expect(row.last?.reason).toBe("finished");
    }
    expect(row.states).not.toContain("grabbed");
  }
});

test("published build: mount expiry releases combat and the cleaned Gyro atlas is actually loaded", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html");
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const result = await page.evaluate(() => {
    const l = window.arenaLab,
      n = () => ({ direction: 0, down: false, pressed: [] }),
      rows = [];
    for (const id of [
      "stand_medium",
      "stand_heavy",
      "crouch_heavy",
      "johnnyGoldenTandem",
    ]) {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      a.x = 390;
      b.x = 490;
      a.facing = 1;
      b.facing = -1;
      a.meter = 100;
      a.johnny.horse.phase = "mounted";
      a.johnny.horse.remaining = 2;
      a.attack(id);
      for (let t = 0; t < 160; t++) {
        m.step([n(), n()]);
        l.renderer.tick(m);
        l.renderer.draw(m);
      }
      rows.push({
        id,
        hp: b.health,
        spent: a.johnny.ammo.spent,
        state: a.state,
        horse: a.johnny.horse.phase,
        shapes: a.attackShapes().length,
        capture: !!m.capture,
        assist: a.johnny.assist.phase,
      });
    }
    const source = l.renderer.sprites.get("johnny/gyro-cooperation-v5.png"),
      c = document.createElement("canvas");
    c.width = source.width;
    c.height = source.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(source, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let clear = 0,
      opaque = 0;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] === 0) clear++;
      if (d[i] >= 128) opaque++;
    }
    return {
      rows,
      clear,
      opaque,
      atlasLoaded: l.renderer.yutaSheets.has("johnny/spin-fx-v5.png"),
    };
  });
  writeFileSync(
    `${out}/published-browser.json`,
    JSON.stringify({ ...result, errors }, null, 2),
  );
  await page
    .locator("canvas")
    .first()
    .screenshot({ path: `${out}/published-expiry.png` });
  expect(errors).toEqual([]);
  expect(result.clear).toBeGreaterThan(1000);
  expect(result.opaque).toBeGreaterThan(1000);
  expect(result.atlasLoaded).toBe(true);
  for (const r of result.rows) {
    expect(r.hp, r.id).toBe(1000);
    expect(r.spent).toBe(0);
    expect(r.state).toBe("idle");
    expect(r.shapes).toBe(0);
    expect(r.capture).toBe(false);
    expect(r.horse).toBe("absent");
    expect(r.assist).toBe("absent");
  }
});
