import { test, expect } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const out = "docs/arenas/evidencias/ruas-e-acessos";
const input = { direction: 0, down: false, pressed: [] };
async function open(page) {
  await mkdir(out, { recursive: true });
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
}
async function shot(page, name) {
  await page.locator("canvas").first().screenshot({ path: `${out}/${name}.png` });
}
async function record(page, name, ticks, heldDown = false) {
  const base64 = await page.evaluate(async ({ ticks, heldDown }) => {
    const lab = window.arenaLab, chunks = [], stream = document.querySelector("canvas").captureStream(24);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise(resolve => recorder.onstop = () => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.readAsDataURL(new Blob(chunks, { type: "video/webm" })); stream.getTracks().forEach(t => t.stop());
    });
    recorder.start();
    for (let n = 0; n < ticks; n += 2) {
      lab.advance(2, { direction: 0, down: heldDown, pressed: [] }); await new Promise(r => setTimeout(r, 30));
    }
    recorder.stop(); return done;
  }, { ticks, heldDown });
  await writeFile(`${out}/${name}.webm`, Buffer.from(base64, "base64"));
}

test("Anteiku exterior uses the approved attachment with a content-versioned URL, including after a cached reload", async ({ page }) => {
  test.setTimeout(180000); await open(page);
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.advance(12); });
  const url = await page.evaluate(() => window.arenaLab.renderer.arenaImages.get("anteiku").src);
  const local = await readFile("public/arenas/anteiku.png"), revision = createHash("sha256").update(local).digest("hex");
  expect(url).toContain(`/arenas/anteiku.png?v=${revision.slice(0, 16)}`);
  expect(Buffer.from(await (await page.request.get(url)).body()).equals(local)).toBe(true);
  await shot(page, "anteiku-exterior-atualizada");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  expect(await page.evaluate(() => window.arenaLab.renderer.arenaImages.get("anteiku").src)).toBe(url);
  await writeFile(`${out}/anteiku-cache.json`, JSON.stringify({ sha256: revision, url, cachedReload: true }, null, 2));
});

for (const mode of ["classico", "interativo"]) test(`first lift call and return at x1240 use held keyboard input in ${mode}`, async ({ page }) => {
  test.setTimeout(180000); await open(page);
  const before = await page.evaluate(mode => {
    const lab = window.arenaLab; lab.reset("undertown", "ben", "ben"); const m = lab.match; m.arena.mode = mode;
    m.fighters[0].x = 1240; m.fighters[1].x = 1100; m.fighters[0].omnitrix.active = "xlr8";
    m.fighters[0].health = 721; m.fighters[1].health = 834; m.fighters[0].meter = 64; lab.advance(1);
    return m.fighters.map(f => [f.health, f.meter, f.omnitrix.active]);
  }, mode);
  await shot(page, `ben-${mode}-primeira-chamada`);
  await page.keyboard.down("s"); await page.locator("#pause").click();
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ben-lift", /^(?:[0-9]|[1-9][0-9]|1[0-4][0-9])$/, { timeout: 8000 });
  await page.keyboard.up("s"); await page.locator("#pause").click();
  await page.evaluate(() => { const lab = window.arenaLab; lab.advance(Math.max(0, 75 - lab.match.arena.ben.lift.tick)); });
  await shot(page, `ben-${mode}-subida`);
  await page.evaluate(() => window.arenaLab.advance(100));
  expect(await page.evaluate(() => window.arenaLab.match.arena.ben.area)).toBe("smoothy");
  expect(await page.evaluate(() => window.arenaLab.match.fighters.map(f => [f.health, f.meter, f.omnitrix.active]))).toEqual(before);
  await shot(page, `ben-${mode}-superficie`);
  await page.evaluate(() => {
    const lab = window.arenaLab; lab.advance(180); lab.match.fighters[0].x = 1240; lab.match.fighters[1].x = 1100; lab.advance(1);
  });
  await record(page, `ben-${mode}-retorno`, 210, true);
  expect(await page.evaluate(() => window.arenaLab.match.arena.ben.area)).toBe("market");
  expect(await page.evaluate(() => window.arenaLab.match.fighters.map(f => [f.health, f.meter, f.omnitrix.active]))).toEqual(before);
  await shot(page, `ben-${mode}-retorno-cidade`);
  await page.evaluate(mode => { const lab = window.arenaLab; lab.reset("undertown", "ben", "ben"); lab.match.arena.mode = mode; lab.match.fighters[0].x = 1240; lab.match.fighters[1].x = 1100; }, mode);
  await record(page, `ben-${mode}-primeira-subida`, 210, true);
});

test("Cairo taxi brakes, crashes and drops its own awning with persistent wreckage and fleeing civilians", async ({ page }) => {
  test.setTimeout(180000); await open(page);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("cairo", "dio"); lab.advance(1); });
  await shot(page, "cairo-intacto");
  await page.evaluate(() => window.arenaLab.event()); const info = await page.evaluate(() => window.arenaLab.eventInfo());
  for (const [name, age] of [["origem", 15], ["aviso", 100], ["freada", info.impactAt - 12], ["colisao", info.impactAt + 3], ["toldo-pendurado", info.impactAt + 30], ["toldo-caindo", info.impactAt + 72], ["destrocos", info.impactAt + 125]]) {
    await page.evaluate(age => { const lab = window.arenaLab; lab.advance(age - lab.eventInfo().age); }, age);
    await shot(page, `cairo-${name}`);
  }
  const proof = await page.evaluate(() => {
    const lab = window.arenaLab, m = lab.match, before = JSON.stringify(m.arena), times = [];
    for (let n = 0; n < 30; n++) { const at = performance.now(); lab.renderer.draw(m); times.push(performance.now() - at); }
    const readOnly = before === JSON.stringify(m.arena); m.temporal.activate(0); lab.advance(30);
    const frozen = before === JSON.stringify(m.arena); m.temporal.finish(); lab.advance(1);
    const resumed = before !== JSON.stringify(m.arena);
    lab.advance(1300);
    return { readOnly, frozen, resumed, p95: times.sort((a,b) => a-b)[28], terrain: m.arena.terrain.map(t => t.kind), nextEvent: !!m.arena.hazard };
  });
  expect(proof.readOnly).toBe(true); expect(proof.frozen).toBe(true); expect(proof.resumed).toBe(true); expect(proof.nextEvent).toBe(false);
  expect(proof.terrain).toContain("cairo-frame"); expect(proof.terrain).toContain("cairo-wreck"); expect(proof.p95).toBeLessThan(90);
  await shot(page, "cairo-persistente");
  for (const camera of [{ x: 640, y: 360, scale: .5 }, { x: 40, y: -160, scale: .6, angle: .14 }, { x: 1240, y: 750, scale: .65, angle: -.12 }])
    expect((await page.evaluate(camera => window.arenaLab.coverageScene(camera), camera)).transparent).toBe(0);
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("cairo", "dio"); lab.event(); });
  await record(page, "cairo-acidente-em-cadeia", info.impactAt + 190);
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("cairo", "dio"); lab.match.arena.mode = "classico"; lab.advance(2400); });
  expect(await page.evaluate(() => window.arenaLab.match.arena.terrain)).toEqual([]);
  expect(errors).toEqual([]); await writeFile(`${out}/cairo-resultados.json`, JSON.stringify({ ...proof, errors }, null, 2));
});

test("all nine supers restore combat in Cairo and both Ben areas", async ({ page }) => {
  test.setTimeout(480000); await open(page); const proof = [];
  for (const area of ["cairo", "market", "smoothy"]) for (const fighter of ["samurai", "dio", "goku", "luffy", "sasuke", "kaneki", "ben", "xebec", "asta"]) {
    const result = await page.evaluate(({ area, fighter }) => {
      const lab = window.arenaLab; lab.reset(area === "cairo" ? "cairo" : "undertown", fighter);
      if (area !== "cairo") lab.benArea(area);
      const m = lab.match, f = m.fighters[0]; f.x = 530; m.fighters[1].x = 640; f.meter = f.meterMaximum;
      if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
      lab.advance(1, { direction: 0, down: false, pressed: ["ultimate"] }); const started = f.state === "attack";
      for (let n = 0; n < 1600; n++) {
        m.step([{ direction: 0, down: false, pressed: [] }, { direction: 0, down: false, pressed: [] }]); lab.renderer.tick(m);
        if (n % 12 === 0) lab.renderer.draw(m);
        if (n > 80 && !m.cinematicActive && f.state === "idle") break;
      }
      return { area, fighter, started, restored: !m.cinematicActive && !m.capture, finite: m.fighters.every(f => Number.isFinite(f.x) && Number.isFinite(f.y)) };
    }, { area, fighter });
    expect(result.started).toBe(true); expect(result.restored).toBe(true); expect(result.finite).toBe(true); proof.push(result);
  }
  await writeFile(`${out}/supers.json`, JSON.stringify(proof, null, 2));
});

test("Ben versus Ben reaches the first lift from the normal training menu and keyboard", async ({ page }) => {
  test.setTimeout(360000); await mkdir(out, { recursive: true });
  await page.goto("./", { waitUntil: "domcontentloaded" }); await page.locator("#training").click();
  await page.locator("#character-ben").check(); await page.locator("#confirm-character").click();
  await page.locator("#opponent-ben").check(); await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select", "undertown"); await page.selectOption("#arena-mode", "classico");
  await page.locator("#fight").click(); const canvas = page.locator("canvas").first();
  await expect(page.locator("#app")).toHaveAttribute("data-screen", "fight", { timeout: 240000 });
  await expect(canvas).toHaveAttribute("data-ben-area", "market", { timeout: 120000 });
  await page.keyboard.press("Enter");
  await expect(canvas).toHaveAttribute("data-intro-stage", "none", { timeout: 30000 });
  await page.keyboard.down("d");
  await expect.poll(async () => Number(await canvas.getAttribute("data-player-x")), { timeout: 12000 }).toBeGreaterThanOrEqual(1100);
  await page.keyboard.up("d");
  await expect.poll(async () => Number(await canvas.getAttribute("data-player-x")), { timeout: 8000 }).toBeGreaterThanOrEqual(1000);
  await shot(page, "treino-ben-porta");
  await page.keyboard.down("s"); await expect(canvas).toHaveAttribute("data-ben-area", "smoothy", { timeout: 10000 }); await page.keyboard.up("s");
  await shot(page, "treino-ben-mr-smoothy");
});
