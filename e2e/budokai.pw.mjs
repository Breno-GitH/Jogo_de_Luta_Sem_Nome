import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = "docs/arenas/evidencias/budokai-outro-mundo";
async function open(page) {
  await mkdir(out, { recursive: true });
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 180000 },
  );
  await page.evaluate(() => window.arenaLab.pause());
}
async function shot(page, name) {
  await page
    .locator("canvas")
    .first()
    .screenshot({ path: `${out}/${name}.png` });
}
async function record(page, name, ticks, stills = []) {
  const data = await page.evaluate(
    async ({ ticks, stills }) => {
      const l = window.arenaLab,
        chunks = [],
        stream = document.querySelector("canvas").captureStream(24),
        rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" }),
        frames = {};
      const done = new Promise(
        (resolve) =>
          (rec.onstop = () => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result).split(",")[1]);
            r.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
            stream.getTracks().forEach((t) => t.stop());
          }),
      );
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.start();
      for (let n = 0; n < ticks; n += 2) {
        l.advance(2);
        if (stills.includes(n))
          frames[n] = document
            .querySelector("canvas")
            .toDataURL("image/png")
            .split(",")[1];
        await new Promise((r) => setTimeout(r, 30));
      }
      rec.stop();
      return { video: await done, frames };
    },
    { ticks, stills },
  );
  await writeFile(`${out}/${name}.webm`, Buffer.from(data.video, "base64"));
  for (const [n, bytes] of Object.entries(data.frames))
    await writeFile(`${out}/${name}-${n}.png`, Buffer.from(bytes, "base64"));
}

test("normal game menu loads the new Budokai and preserves player movement and Super controls", async ({
  page,
}) => {
  test.setTimeout(240000);
  await mkdir(out, { recursive: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page.locator("#character-goku").check();
  await page.locator("#confirm-character").click();
  await page.locator("#opponent-samurai").check();
  await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select", "budokai");
  await page.selectOption("#arena-mode", "caotico");
  await page.locator("#fight").click();
  await expect(page.locator("#app")).toHaveAttribute("data-screen", "fight", {
    timeout: 180000,
  });
  const canvas = page.locator("canvas").first();
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-intro-stage", "none", {
    timeout: 30000,
  });
  await expect(canvas).toHaveAttribute("data-budokai-area", "tournament");
  const x = Number(await canvas.getAttribute("data-root-x"));
  await page.keyboard.down("d");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-root-x")))
    .toBeGreaterThan(Math.max(x + 80, 760));
  await page.keyboard.up("d");
  await page.keyboard.press("r");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-fury-tick")), {
      timeout: 5000,
    })
    .toBeGreaterThanOrEqual(0);
  await expect(canvas).toHaveAttribute("data-fury-tick", "-1", {
    timeout: 25000,
  });
  await shot(page, "jogo-publicado");
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => typeof window.arenaLab)).toBe("undefined");
});
test("first round loss, spirit departure, playable Snake Way, equalizer and animated Shenlong resurrection", async ({
  page,
}) => {
  test.setTimeout(420000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("budokai", "goku", "samurai");
    l.match.rules.training = false;
    l.match.arena.nextEventAt = 1e6;
  });
  await shot(page, "torneio-intacto");
  await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match;
    m.fighters[0].x = 570;
    m.fighters[1].x = 620;
    m.fighters[1].health = 1;
    l.advance(1, { direction: 0, down: false, pressed: ["light"] });
    for (let n = 0; n < 180 && m.phase === "fight"; n++) l.advance(1);
    if (m.phase !== "roundEnd") throw Error("First hit did not end the round");
    while (m.phase === "roundEnd") l.advance(1);
    l.advance(1);
  });
  expect(
    await page.evaluate(
      () => window.arenaLab.match.arena.budokai.sequence.kind,
    ),
  ).toBe("departure");
  await record(page, "morte-e-ida", 212, [26, 70, 160]);
  await page.evaluate(() => {
    const l = window.arenaLab;
    for (let n = 0; n < 180 && l.match.phase !== "fight"; n++) l.advance(1);
    l.match.arena.nextEventAt = 1e6;
  });
  await shot(page, "caminho-jogavel");
  const before = await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match;
    const x = m.fighters[0].x;
    l.advance(12, { direction: 1, down: false, pressed: [] });
    return {
      x,
      after: m.fighters[0].x,
      area: m.arena.budokai.area,
      score: m.wins,
      round: m.round,
    };
  });
  expect(before.area).toBe("snake");
  expect(before.score).toEqual([1, 0]);
  expect(before.after).toBeGreaterThan(before.x);
  await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match;
    m.fighters[0].x = 620;
    m.fighters[1].x = 570;
    m.fighters[0].facing = -1;
    m.fighters[1].facing = 1;
    m.fighters[0].health = 1;
    m.fighters[0].setState("idle");
    m.fighters[1].setState("idle");
    m.step([
      { direction: 0, down: false, pressed: [] },
      { direction: 0, down: false, pressed: ["light"] },
    ]);
    for (let n = 0; n < 180 && m.phase === "fight"; n++)
      m.step([
        { direction: 0, down: false, pressed: [] },
        { direction: 0, down: false, pressed: [] },
      ]);
    if (m.phase !== "roundEnd") throw Error("Equalizing hit failed");
    while (m.phase === "roundEnd") l.advance(1);
    l.advance(1);
  });
  expect(await page.evaluate(() => window.arenaLab.match.wins)).toEqual([1, 1]);
  expect(
    await page.evaluate(
      () => window.arenaLab.match.arena.budokai.sequence.kind,
    ),
  ).toBe("wish");
  await record(
    page,
    "shenlong-e-ressurreicao",
    572,
    [40, 150, 250, 330, 475, 560],
  );
  await page.evaluate(() => {
    const l = window.arenaLab;
    for (let n = 0; n < 180 && l.match.phase !== "fight"; n++) l.advance(1);
  });
  await shot(page, "round-decisivo-budokai");
  const proof = await page.evaluate(() => {
    const l = window.arenaLab,
      m = l.match,
      original = JSON.stringify(m.arena);
    l.renderer.draw(m);
    return {
      readOnly: original === JSON.stringify(m.arena),
      area: m.arena.budokai.area,
      phase: m.phase,
      score: m.wins,
      round: m.round,
      hp: m.fighters.map((f) => f.health),
      series: m.budokaiSeries,
    };
  });
  expect(proof).toMatchObject({
    readOnly: true,
    area: "tournament",
    phase: "fight",
    score: [1, 1],
    round: 3,
    hp: [1000, 1000],
    series: { used: true, returned: true, otherworld: false },
  });
  const resources = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => r.name),
  );
  expect(
    resources.some((url) => /budokai-(props|materials)\.png/.test(url)),
  ).toBe(false);
  expect(errors).toEqual([]);
  await writeFile(
    `${out}/rounds-e-cenas.json`,
    JSON.stringify({ before, proof, errors }, null, 2),
  );
});

test("all nine Supers finish on both Budokai forms, ring-out still decides a round", async ({
  page,
}) => {
  test.setTimeout(360000);
  await open(page);
  const proof = [];
  for (const area of ["tournament", "snake"])
    for (const fighter of [
      "samurai",
      "dio",
      "goku",
      "luffy",
      "sasuke",
      "kaneki",
      "ben",
      "xebec",
      "asta",
    ]) {
      const result = await page.evaluate(
        ({ area, fighter }) => {
          const l = window.arenaLab;
          l.reset("budokai", fighter);
          const m = l.match,
            f = m.fighters[0],
            enemy = m.fighters[1];
          m.arena.budokai.area = area;
          m.arena.nextEventAt = 1e6;
          if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
          f.x = 530;
          enemy.x = 640;
          f.meter = f.meterMaximum;
          l.advance(1, { direction: 0, down: false, pressed: ["ultimate"] });
          const started = f.state === "attack";
          let cinematic = false;
          for (let n = 0; n < 1600; n++) {
            m.step([
              { direction: 0, down: false, pressed: [] },
              { direction: 0, down: false, pressed: [] },
            ]);
            l.renderer.tick(m);
            if (n % 12 === 0) l.renderer.draw(m);
            cinematic ||= m.cinematicActive;
            if (n > 80 && !m.cinematicActive && f.state === "idle") break;
          }
          return {
            area,
            fighter,
            started,
            cinematic,
            restored: !m.cinematicActive && !m.capture,
            finite: m.fighters.every(
              (f) => Number.isFinite(f.x) && Number.isFinite(f.y),
            ),
            terrain: m.arena.terrain.length,
          };
        },
        { area, fighter },
      );
      expect(result).toMatchObject({
        started: true,
        restored: true,
        finite: true,
        terrain: 0,
      });
      proof.push(result);
    }
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("budokai", "goku");
    const m = l.match;
    m.rules.training = false;
    m.fighters[0].x = 60;
    m.fighters[0].stun = 20;
    m.fighters[0].setState("hitstun");
    m.hits = [
      {
        serial: 1,
        frame: m.frame,
        attacker: 1,
        victim: 0,
        move: "ringout-proof",
        damage: 50,
        blocked: false,
        combo: 1,
      },
    ];
    l.advance(35);
  });
  expect(
    await page.evaluate(() => ({
      phase: window.arenaLab.match.phase,
      seat: window.arenaLab.match.arena.ringOutSeat,
      message: window.arenaLab.match.message,
    })),
  ).toMatchObject({ phase: "roundEnd", seat: 0, message: "FORA DO RINGUE" });
  await shot(page, "ring-out");
  await writeFile(`${out}/supers.json`, JSON.stringify(proof, null, 2));
});
test("five temporary energy hazards have real contact, leave no objects and keep Super cameras covered", async ({
  page,
}) => {
  test.setTimeout(420000);
  await open(page);
  const proof = [];
  for (const kind of [
    "ki-flare",
    "ki-crossfire",
    "ring-shockwave",
    "snake-pulse",
    "spirit-gust",
  ]) {
    const info = await page.evaluate((kind) => {
      const l = window.arenaLab;
      l.reset("budokai", "goku");
      if (kind.startsWith("snake") || kind === "spirit-gust")
        l.match.arena.budokai.area = "snake";
      l.eventKind(kind);
      l.match.fighters[0].x =
        kind === "ring-shockwave"
          ? 400
          : kind === "spirit-gust"
            ? 640
            : l.eventInfo().x;
      l.match.fighters[1].x = 1200;
      return l.eventInfo();
    }, kind);
    await shot(page, `${kind}-origem`);
    await record(page, kind, info.impactAt + 120, [
      60,
      info.impactAt % 2 ? info.impactAt - 1 : info.impactAt,
    ]);
    await shot(page, `${kind}-consequencia`);
    const result = await page.evaluate(() => {
      const l = window.arenaLab,
        m = l.match,
        before = JSON.stringify(m.arena),
        times = [];
      for (let n = 0; n < 30; n++) {
        const start = performance.now();
        l.renderer.draw(m);
        times.push(performance.now() - start);
      }
      const readOnly = before === JSON.stringify(m.arena);
      m.temporal.activate(0);
      l.advance(25);
      const frozen = before === JSON.stringify(m.arena);
      m.temporal.finish();
      return {
        hp: m.fighters[0].health,
        readOnly,
        frozen,
        renderP95: times.sort((a, b) => a - b)[28],
        terrain: m.arena.terrain.map((t) => t.kind),
        collapsed: m.arena.collapsed,
      };
    });
    expect(result.readOnly).toBe(true);
    expect(result.frozen).toBe(true);
    if (kind !== "spirit-gust") expect(result.hp).toBeLessThan(1000);
    expect(result.collapsed).toEqual([]);
    expect(result.terrain).toEqual([]);
    proof.push({ kind, ...result });
  }
  for (const area of ["tournament", "snake"])
    for (const camera of [
      { x: 640, y: 360, scale: 0.5 },
      { x: 40, y: -160, scale: 0.6, angle: 0.12 },
      { x: 1240, y: 750, scale: 0.65, angle: -0.12 },
    ]) {
      await page.evaluate((area) => {
        const l = window.arenaLab;
        l.reset("budokai", "goku");
        l.match.arena.budokai.area = area;
      }, area);
      expect(
        (await page.evaluate((c) => window.arenaLab.coverageScene(c), camera))
          .transparent,
      ).toBe(0);
    }
  await writeFile(`${out}/perigos.json`, JSON.stringify(proof, null, 2));
});
