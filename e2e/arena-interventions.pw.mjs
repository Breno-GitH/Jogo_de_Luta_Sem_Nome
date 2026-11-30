import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = process.env.MSFD_EVIDENCE_DIR ?? "docs/arenas/evidencias/intervencoes-budokai-cairo";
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
const ids = [
  "tien-kikoho",
  "chiaotzu-psi",
  "jackie-thunder",
  "nam-dive",
  "yamcha-fang",
  "piccolo-blast",
  "petshop-ice",
  "petshop-dive",
  "cream-void",
  "cream-spiral",
  "emerald-splash",
  "emerald-net",
  "star-strike",
  "street-lamp",
  "street-manhole",
  "water-tower",
];
test("all interventions enter, warn, attack physically and leave; procedural effects freeze with The World", async ({
  page,
}) => {
  test.setTimeout(420000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const proof = [];
  for (const id of ids) {
    const info = await page.evaluate((id) => {
      const l = window.arenaLab,
        db = ["tien", "chiaotzu", "jackie", "nam", "yamcha", "piccolo"].some(
          (n) => id.startsWith(n),
        ),
        area =
          id.startsWith("petshop") || id.startsWith("cream")
            ? "mansion"
            : id === "star-strike" || id === "water-tower"
              ? "viaduct"
              : "street";
      l.reset(db ? "budokai" : "cairo", "goku", "samurai");
      if (!db) l.cairoArea(area);
      if (!l.assist(id)) throw Error("Failed " + id);
      const h = l.assistInfo();
      l.match.fighters[0].x =
        id === "emerald-net"
          ? h.lane - 75
          : id === "star-strike"
            ? h.source.x - h.side * 55
            : h.lane;
      l.match.fighters[1].x = 1200;
      l.advance(h.attackAt - 22);
      return l.assistInfo();
    }, id);
    expect(info.beat.phase).toBe("prepare");
    expect(
      await page.evaluate(() => window.arenaLab.match.fighters[0].health),
    ).toBe(1000);
    if (["petshop-ice", "cream-void", "emerald-splash"].includes(id))
      await shot(page, id + "-preparacao");
    const sample = await page.evaluate(() => {
      const l = window.arenaLab;
      l.advance(40);
      const h = l.assistInfo(),
        before = JSON.stringify(l.match.arena);
      l.renderer.draw(l.match);
      const readOnly = before === JSON.stringify(l.match.arena);
      l.match.temporal.s.ledger[0].cooldown = 0;
      l.match.temporal.activate(0);
      l.advance(15);
      const frozen = before === JSON.stringify(l.match.arena);
      l.match.temporal.finish();
      l.match.temporal.s.endFlash = 0;
      l.advance(1);
      return { phase: h.beat.phase, readOnly, frozen };
    });
    expect(sample).toMatchObject({
      phase: "attack",
      readOnly: true,
      frozen: true,
    });
    if (
      [
        "tien-kikoho",
        "jackie-thunder",
        "nam-dive",
        "petshop-ice",
        "cream-void",
        "emerald-splash",
        "emerald-net",
      ].includes(id)
    )
      await shot(page, id + "-ataque");
    const result = await page.evaluate(() => {
      const l = window.arenaLab,
        h = l.assistInfo();
      l.advance(h.duration - h.age + 1);
      const before = JSON.stringify(l.match.arena),
        times = [];
      for (let n = 0; n < 30; n++) {
        const t = performance.now();
        l.renderer.draw(l.match);
        times.push(performance.now() - t);
      }
      return {
        hp: l.match.fighters[0].health,
        active: !!l.match.arena.assists.active,
        terrain: l.match.arena.terrain.map((t) => t.kind),
        p95: times.sort((a, b) => a - b)[28],
        readOnly: before === JSON.stringify(l.match.arena),
      };
    });
    expect(result.active).toBe(false);
    expect(result.readOnly).toBe(true);
    expect(result.hp).toBeLessThan(1000);
    expect(result.hp).toBeGreaterThan(0);
    expect(result.p95).toBeLessThan(70);
    proof.push({ id, ...sample, ...result });
  }
  const resources = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => r.name),
  );
  expect(
    resources.some((u) => /assist-(dragon-fx|stand-fx)\.png/.test(u)),
  ).toBe(false);
  expect(errors).toEqual([]);
  await writeFile(
    `${out}/intervencoes.json`,
    JSON.stringify({ proof, errors }, null, 2),
  );
});
test("Cairo roads connect visibly, preserve resources, release movement and stay covered in all nine Supers", async ({
  page,
}) => {
  test.setTimeout(420000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("cairo", "goku", "samurai");
    l.match.fighters[0].health = 652;
    l.match.fighters[0].meter = 45;
  });
  await shot(page, "cairo-rua-aprovada");
  for (const [to, left] of [
    ["mansion", true],
    ["street", false],
    ["viaduct", false],
  ]) {
    const before = await page.evaluate(
      ({ to, left }) => {
        const l = window.arenaLab,
          m = l.match;
        m.arena.cairo.cooldown = 0;
        m.fighters[0].x = left ? 180 : 1100;
        m.fighters[1].x = left ? 95 : 1185;
        m.fighters[0].setState("idle"); m.fighters[0].buffer.clear();
        l.advance(1, {direction: 0, down: false, pressed: ["heavy"]});
        for (let n = 0; n < 100 && !m.arena.cairo.travel; n++) l.advance(1);
        const before = {
          hp: m.fighters.map((f) => f.health),
          bars: m.fighters.map((f) => f.meter),
          wins: m.wins,
          round: m.round,
          timer: m.timer,
        };
        if (m.arena.cairo.travel?.to !== to) throw Error("Route did not start");
        l.advance(48);
        return before;
      },
      { to, left },
    );
    await shot(page, `ligacao-${to}`);
    const after = await page.evaluate(() => {
      const l = window.arenaLab,
        m = l.match;
      l.advance(52);
      return {
        area: m.arena.cairo.area,
        travel: !!m.arena.cairo.travel,
        hp: m.fighters.map((f) => f.health),
        bars: m.fighters.map((f) => f.meter),
        wins: m.wins,
        round: m.round,
        timer: m.timer,
      };
    });
    expect(after).toEqual({ area: to, travel: false, ...before });
    await shot(page, `cairo-${to}`);
  }
  const supers = [];
  for (const area of ["mansion", "street", "viaduct"])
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
          l.reset("cairo", fighter);
          l.cairoArea(area);
          const m = l.match,
            f = m.fighters[0];
          m.arena.nextEventAt = 1e6;
          m.arena.assists.nextAt = 1e6;
          if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
          f.x = 530;
          m.fighters[1].x = 640;
          f.meter = f.meterMaximum;
          l.advance(1, { direction: 0, down: false, pressed: ["ultimate"] });
          const started = f.state === "attack";
          let frames = 0;
          for (; frames < 1600; frames++) {
            m.step([
              { direction: 0, down: false, pressed: [] },
              { direction: 0, down: false, pressed: [] },
            ]);
            l.renderer.tick(m);
            if (frames % 16 === 0) l.renderer.draw(m);
            if (frames > 80 && !m.cinematicActive && f.state === "idle") break;
          }
          return {
            area,
            fighter,
            started,
            restored: !m.cinematicActive && !m.capture,
            finite: m.fighters.every(
              (f) => Number.isFinite(f.x) && Number.isFinite(f.y),
            ),
            frames,
          };
        },
        { area, fighter },
      );
      expect(result).toMatchObject({
        started: true,
        restored: true,
        finite: true,
      });
      supers.push(result);
    }
  for (const area of ["mansion", "street", "viaduct"])
    for (const camera of [
      { x: 640, y: 360, scale: 0.5 },
      { x: 40, y: -160, scale: 0.6, angle: 0.12 },
      { x: 1240, y: 750, scale: 0.65, angle: -0.12 },
    ]) {
      await page.evaluate((area) => window.arenaLab.cairoArea(area), area);
      expect(
        (await page.evaluate((c) => window.arenaLab.coverageScene(c), camera))
          .transparent,
      ).toBe(0);
    }
  expect(errors).toEqual([]);
  await writeFile(
    `${out}/cairo-supers-e-ligacoes.json`,
    JSON.stringify({ supers, errors }, null, 2),
  );
});
test("the actual game menu opens the approved Cairo and exposes intervention frequency in training", async ({
  page,
}) => {
  test.setTimeout(240000);
  await mkdir(out, { recursive: true });
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page.locator("#character-dio").check();
  await page.locator("#confirm-character").click();
  await page.locator("#opponent-goku").check();
  await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select", "cairo");
  await page.selectOption("#arena-mode", "caotico");
  await page.locator("#fight").click();
  await expect(page.locator("#app")).toHaveAttribute("data-screen", "fight", {
    timeout: 180000,
  });
  await page.keyboard.press("Enter");
  await expect(page.locator("#assist-frequency-label")).toBeVisible();
  await page.selectOption("#assist-frequency", "high");
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-cairo-area",
    "street",
  );
  await page.keyboard.press("d");
  await shot(page, "menu-real-cairo");
});
test("records actual Cream, Horus and Yamcha animation and the connected road camera", async ({
  page,
}) => {
  test.setTimeout(240000);
  await open(page);
  const result = await page.evaluate(async () => {
    const l = window.arenaLab,
      canvas = document.querySelector("canvas"),
      stream = canvas.captureStream(24),
      chunks = [],
      rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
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
    for (const [id, arena, area] of [
      ["yamcha-fang", "budokai", null],
      ["petshop-ice", "cairo", "mansion"],
      ["cream-void", "cairo", "mansion"],
      ["emerald-splash", "cairo", "street"],
    ]) {
      l.reset(arena, "goku", "samurai");
      if (area) l.cairoArea(area);
      l.assist(id);
      const ticks = l.assistInfo().duration;
      for (let n = 0; n < ticks + 4; n += 2) {
        l.advance(2);
        await new Promise((r) => setTimeout(r, 20));
      }
    }
    l.reset("cairo", "goku", "samurai");
    l.match.fighters[0].x = 180; l.match.fighters[1].x = 95;
    l.advance(1, { direction: 0, down: false, pressed: ["heavy"] });
    for (let n = 0; n < 142; n += 2) {
      l.advance(2);
      await new Promise((r) => setTimeout(r, 25));
    }
    rec.stop();
    return await done;
  });
  await writeFile(
    `${out}/personagens-e-passagens.webm`,
    Buffer.from(result, "base64"),
  );
});
