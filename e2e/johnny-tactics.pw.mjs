import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_TACTICS_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/rework-v3";
mkdirSync(out, { recursive: true });

test("Johnny spatial regression: nine commands, strategic Gyro calls and defensible mobility on both sides", async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  const r = await page.evaluate(async () => {
    const l = window.arenaLab,
      c = document.querySelector("canvas"),
      ctx = c.getContext("2d"),
      n = () => ({ direction: 0, down: false, pressed: [] });
    const pictures = [],
      rows = [],
      videos = [];
    const setup = (side = 1, gap = 270) => {
      l.reset("dojo", "johnny", "samurai");
      l.pause();
      const m = l.match,
        [a, b] = m.fighters;
      m.arena.mode = "classico";
      m.rules.arenaMode = "classico";
      a.x = side === 1 ? 380 : 900;
      b.x = a.x + gap * side;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      return { m, a, b };
    };
    const motion = (family, button, side, t) =>
      family === 2
        ? t === 0
          ? { ...n(), down: true }
          : t === 3
            ? { ...n(), down: true, pressed: [button] }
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
    const capture = (name) => pictures.push({ name, png: c.toDataURL() });
    const start = () => {
      const chunks = [],
        stream = c.captureStream(60),
        rec = new MediaRecorder(stream, { mimeType: "video/webm" });
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.start();
      return { rec, chunks, stream };
    };
    const stop = async (record, name) => {
      await new Promise((resolve) => {
        record.rec.onstop = resolve;
        record.rec.stop();
      });
      record.stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(record.chunks, { type: "video/webm" });
      const data = await new Promise((resolve) => {
        const f = new FileReader();
        f.onload = () => resolve(f.result);
        f.readAsDataURL(blob);
      });
      videos.push({ name, data });
    };
    const caption = (label) => {
      ctx.save();
      ctx.fillStyle = "#14202de6";
      ctx.fillRect(390, 655, 510, 30);
      ctx.fillStyle = "#f0dfae";
      ctx.textAlign = "center";
      ctx.font = "14px monospace";
      ctx.fillText(label, 645, 675);
      ctx.restore();
    };
    let recording = start();
    for (const [family, button, id, label] of [
      [0, "light", "johnnyNailBullet", "1 / NAIL SHOTS"],
      [0, "medium", "johnnyNailBarrage", "2 / NAIL BARRAGE"],
      [0, "heavy", "johnnyGoldenDrill", "3 / GOLDEN RECTANGLE"],
      [1, "light", "johnnyTrackingHole", "4 / MOVING WORMHOLE"],
      [1, "medium", "johnnyWormhole", "5 / SPATIAL MANIPULATION"],
      [1, "heavy", "johnnyCrossfire", "6 / SPATIAL CROSSFIRE"],
      [2, "light", "johnnyTea", "7 / TEA TIME"],
      [2, "medium", "johnnySlowDancer", "8 / SLOW DANCER"],
      [2, "heavy", "johnnyGoldenTandem", "9 / GYRO GOLDEN TERRITORY"],
    ]) {
      const { m, a, b } = setup(
        1,
        id === "johnnyWormhole" ? 110 : id === "johnnyGoldenTandem" ? 205 : 270,
      );
      if (id === "johnnyTea") {
        a.johnny.nails = 2;
        a.health = 700;
      }
      let began = false;
      const clips = new Set(),
        hits = [];
      for (let t = 0; t < (id === "johnnySlowDancer" ? 180 : 110); t++) {
        await new Promise(requestAnimationFrame);
        l.advance(1, motion(family, button, 1, t));
        began ||= a.moveId === id;
        clips.add(l.renderer.presentations[0].animator.clipName);
        hits.push(...m.hits.map((h) => ({ move: h.move, blocked: h.blocked })));
        caption(label);
        if (t === 28 || t === 60) capture(`${id}-${t}`);
      }
      rows.push({
        kind: "special",
        id,
        began,
        clips: [...clips],
        nails: a.johnny.nails,
        hp: a.health,
        hits,
        horse: a.johnny.horse.phase,
      });
    }
    await stop(recording, "nine-specials-v3");
    recording = start();
    for (const kind of [
      "ricochet",
      "transfer",
      "mark",
      "double",
      "whirl",
      "recoil",
      "guard",
      "remote",
    ]) {
      const { m, a, b } = setup(
          1,
          kind === "ricochet" ||
            kind === "transfer" ||
            kind === "mark" ||
            kind === "double"
            ? 400
            : kind === "whirl"
              ? 180
              : kind === "recoil"
                ? 90
                : 110,
        ),
        phases = new Set(),
        hits = [],
        properties = new Set();
      let seen = false,
        ball = false,
        remoteFired = false;
      const id = {
        ricochet: "johnnyNailBarrage",
        transfer: "johnnyGoldenDrill",
        mark: "johnnyTrackingHole",
        double: "johnnyCrossfire",
        whirl: "johnnyCrossfire",
        recoil: "",
        guard: "",
        remote: "johnnyWormhole",
      }[kind];
      const family = ["ricochet", "transfer"].includes(kind)
        ? 0
        : ["mark", "double", "remote", "whirl"].includes(kind)
          ? 1
          : 2;
      const button = ["ricochet", "remote"].includes(kind)
        ? "medium"
        : kind === "mark"
          ? "light"
          : "heavy";
      let knife = false;
      for (let t = 0; t < 145; t++) {
        await new Promise(requestAnimationFrame);
        let input = motion(family, button, 1, t);
        if (kind === "recoil" || kind === "guard")
          input =
            t === 0
              ? { ...n(), direction: -1, pressed: ["dash"] }
              : kind === "guard" && t === 1
                ? { ...n(), direction: -1, pressed: ["medium"] }
                : n();
        else if (
          t === 8 &&
          ["ricochet", "transfer", "mark", "double"].includes(kind)
        )
          input = {
            ...n(),
            pressed: [
              kind === "transfer"
                ? "light"
                : kind === "double"
                  ? "heavy"
                  : "medium",
            ],
            down: kind === "transfer",
          };
        if (
          kind === "guard" &&
          !knife &&
          a.johnny.assist.phase === "action" &&
          a.johnny.assist.tick >= 8
        ) {
          const g = a.johnny.gyro;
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
        l.advance(1, input);
        const s = a.johnny;
        phases.add(s.assist.phase);
        seen ||= s.assist.phase === "action";
        remoteFired ||= !!s.field.remote?.fired;
        ball ||= s.powers.balls.some((b) =>
          ["orbit", "ricochet", "flight"].includes(b.phase),
        );
        for (const nail of s.shots)
          if (nail.property) properties.add(nail.property);
        hits.push(...m.hits.map((h) => h.move));
        caption(`GYRO / ${kind.toUpperCase()}`);
        if (t === 30 || t === 48) capture(`gyro-${kind}-${t}`);
      }
      rows.push({
        kind,
        seen,
        remoteFired,
        nails: a.johnny.nails,
        ball,
        phases: [...phases],
        properties: [...properties],
        hits,
        redirects: a.johnny.tactics.redirects,
        guards: a.johnny.tactics.guards,
        mark: !!a.johnny.tactics.mark,
        assist: a.johnny.assist.phase,
        cinematic: m.cinematicActive,
      });
    }
    await stop(recording, "gyro-strategic-functions-v3");
    recording = start();
    for (const side of [1, -1])
      for (const kind of [
        "glide",
        "remote",
        "wormhole",
        "block",
        "collision",
        "recovery",
      ]) {
        const { m, a, b } = setup(
          side,
          kind === "glide" || kind === "collision"
            ? 100
            : kind === "remote"
              ? 110
              : kind === "wormhole"
                ? 600
                : kind === "recovery"
                  ? 80
                  : 170,
        );
        let began = false,
          echo = false,
          damages = 0,
          blocked = false;
        const initialX = a.x;
        if (kind === "collision")
          m.arena.terrain.push({
            kind: "lamp",
            x: side === 1 ? 440 : 800,
            y: 580,
            w: 40,
            h: 150,
          });
        for (let t = 0; t < 120; t++) {
          await new Promise(requestAnimationFrame);
          let input = n(),
            rival = n();
          if (kind === "glide" || kind === "collision")
            input =
              t === 0
                ? {
                    ...n(),
                    down: true,
                    direction: kind === "collision" ? side : -side,
                    pressed: ["dash"],
                  }
                : n();
          if (kind === "remote") input = motion(1, "medium", side, t);
          if (kind === "wormhole") {
            if (t < 3) input = motion(0, "light", side, t);
            else if (t <= 10) input = { ...n(), up: true };
            if (t >= 65 && t <= 67) input = motion(1, "light", side, t - 65);
          }
          if (kind === "block") input = motion(0, "heavy", side, t);
          if (kind === "recovery")
            input =
              t === 5
                ? { ...n(), pressed: ["medium"] }
                : motion(2, "heavy", side, t);
          if (kind === "block") rival = { ...n(), direction: side, down: true };
          if (kind === "recovery")
            rival = {
              ...n(),
              down: true,
              direction: t < 52 ? side : 0,
              pressed: t === 56 ? ["medium"] : [],
            };
          m.step([input, rival]);
          l.renderer.tick(m);
          l.renderer.draw(m);
          began ||= a.state === "attack";
          echo ||= a.johnny.powers.holes.length > 0;
          blocked ||= m.hits.some((h) => h.blocked);
          damages += m.hits.filter((h) => !h.blocked).length;
          if ((b.x - a.x) * side < 60) throw Error("Glide crossed the rival");
          if (m.cinematicActive)
            throw Error("A normal action captured the rival");
          caption(`${side === 1 ? "RIGHT" : "LEFT"} / ${kind.toUpperCase()}`);
          if (t === 15 || t === 75) capture(`${kind}-${side}-${t}`);
        }
        rows.push({
          kind,
          side,
          began,
          echo,
          blocked,
          damages,
          moved: a.x - initialX,
          nails: a.johnny.nails,
          hp: b.health,
          attackerHp: a.health,
          states: m.fighters.map((f) => f.state),
        });
      }
    await stop(recording, "glide-remote-wormhole-defense-v3");
    return { rows, pictures, videos };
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
    `${out}/tactics-browser.json`,
    JSON.stringify({ ...r, errors }, null, 2),
  );
  expect(errors).toEqual([]);
  expect(r.rows.filter((x) => x.kind === "special").every((x) => x.began)).toBe(
    true,
  );
  for (const row of r.rows.filter((x) => x.seen !== undefined)) {
    if (row.kind === "remote") {
      expect(row.seen).toBe(false);
      expect(row.remoteFired).toBe(true);
      expect(row.nails).toBe(9);
    } else expect(row.seen).toBe(true);
    expect(row.assist).toBe("absent");
    expect(row.cinematic).toBe(false);
  }
  expect(r.rows.find((x) => x.kind === "ricochet").redirects).toBe(1);
  expect(r.rows.find((x) => x.kind === "transfer").properties).toEqual([
    "confirm",
  ]);
  expect(r.rows.find((x) => x.kind === "mark").mark).toBe(true);
  expect(r.rows.find((x) => x.kind === "guard").guards).toBe(1);
  for (const row of r.rows.filter((x) => x.side)) {
    expect(row.began).toBe(true);
    expect(row.states).not.toContain("grabbed");
    if (row.kind === "wormhole") {
      expect(row.echo).toBe(true);
      expect(row.nails).toBe(9);
    }
    if (row.kind === "recovery")
      expect(row.attackerHp, `recovery side ${row.side}`).toBeLessThan(980);
    if (row.kind === "block") {
      expect(row.blocked).toBe(true);
      expect(row.hp).toBe(1000);
    }
  }
});
