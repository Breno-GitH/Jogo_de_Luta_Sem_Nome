import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = "docs/arenas/evidencias/enies-avancado";
test("normal training menu reaches the lower bridge through a scheduled cannon impact", async ({ page }) => {
  test.setTimeout(240000); await mkdir(out, { recursive: true }); const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" }); await page.locator("#training").click();
  await page.locator("#character-luffy").check(); await page.locator("#confirm-character").click();
  await page.locator("#opponent-goku").check(); await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select", "enies"); await page.selectOption("#arena-mode", "interativo"); await page.locator("#fight").click();
  await expect(page.locator("#app")).toHaveAttribute("data-screen", "fight", { timeout: 180000 });
  const canvas = page.locator("canvas").first(); await page.keyboard.press("Enter"); await expect(canvas).toHaveAttribute("data-intro-stage", "none", { timeout: 30000 });
  await page.locator("#infinite-health").uncheck();
  await expect(canvas).toHaveAttribute("data-arena-level", "1", { timeout: 40000 });
  await expect(canvas).toHaveAttribute("data-arena-transition", "none", { timeout: 8000 });
  await shot(page, "enies-jogo-publicado");
  expect(errors).toEqual([]);
});
async function open(page) {
  await mkdir(out, { recursive: true }); await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
}
async function shot(page, name) { await page.locator("canvas").first().screenshot({ path: `${out}/${name}.png` }); }
async function record(page, name, ticks) {
  const bytes = await page.evaluate(async ticks => {
    const lab = window.arenaLab, chunks = [], stream = document.querySelector("canvas").captureStream(24), recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
    const done = new Promise(resolve => recorder.onstop = () => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1]); r.readAsDataURL(new Blob(chunks, { type: "video/webm" })); stream.getTracks().forEach(t => t.stop()); });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; recorder.start();
    for (let n = 0; n < ticks; n += 2) { lab.advance(2); await new Promise(r => setTimeout(r, 30)); }
    recorder.stop(); return done;
  }, ticks);
  await writeFile(`${out}/${name}.webm`, Buffer.from(bytes, "base64"));
}
test("Enies has three distinct salvos, physical persistent breaches, coherent lower ships and a safe shared descent", async ({ page }) => {
  test.setTimeout(240000); await open(page); const proof = [], errors = []; page.on("pageerror", e => errors.push(e.message));
  for (const kind of ["buster-call", "bridge-support", "concentrated-salvo"]) {
    const info = await page.evaluate(kind => {
      const lab = window.arenaLab; lab.reset("enies", "luffy"); lab.match.fighters[0].x = 80; lab.match.fighters[1].x = 1200; lab.eventKind(kind); return lab.eventInfo();
    }, kind);
    for (const [phase, age] of [["origem", 1], ["aviso", info.timing.preparation + 20], ["disparo", info.timing.preparation + info.timing.warning + 2], ["impacto", info.impactAt + 2], ["piso-rompido", info.impactAt + 60], ["persistencia", info.impactAt + 140]]) {
      await page.evaluate(age => { const lab = window.arenaLab; lab.advance(age - lab.eventInfo().age); }, age); await shot(page, `${kind}-${phase}`);
    }
    const result = await page.evaluate(() => {
      const lab = window.arenaLab, m = lab.match, before = JSON.stringify(m.arena), hp = m.fighters.map(f => f.health);
      lab.renderer.draw(m); const readOnly = before === JSON.stringify(m.arena); m.temporal.activate(0); lab.advance(30);
      const frozen = before === JSON.stringify(m.arena); m.temporal.finish();
      return { readOnly, frozen, hp, holes: m.arena.terrain.filter(t => t.kind === "bridge-breach").length, source: m.arena.hazard.source };
    });
    expect(result.holes).toBe(kind === "bridge-support" ? 1 : kind === "buster-call" ? 3 : 5);
    expect(result.hp).toEqual([1000, 1000]); expect(result.readOnly).toBe(true); expect(result.frozen).toBe(true); proof.push({ kind, ...result });
    await page.evaluate(kind => { const lab = window.arenaLab; lab.reset("enies", "luffy"); lab.match.fighters[0].x = 80; lab.match.fighters[1].x = 1200; lab.eventKind(kind); }, kind);
    await record(page, kind, info.impactAt + 160);
  }
  const resources = await page.evaluate(() => {
    const lab = window.arenaLab; lab.reset("enies", "xebec"); lab.eventKind("buster-call"); const h = lab.eventInfo(); lab.match.fighters[0].x = h.x - 66;
    lab.advance(h.impactAt + 1); return lab.match.fighters.map(f => [f.health, f.meter]);
  });
  await shot(page, "queda-inicio"); await page.evaluate(() => window.arenaLab.advance(40)); await shot(page, "queda-em-movimento");
  await page.evaluate(() => window.arenaLab.advance(44)); await shot(page, "nivel-inferior");
  expect(await page.evaluate(() => window.arenaLab.match.arena.level)).toBe(1);
  expect(await page.evaluate(() => window.arenaLab.match.fighters.map(f => [f.health, f.meter]))).toEqual(resources);
  await page.evaluate(() => { const lab = window.arenaLab; lab.eventKind("concentrated-salvo"); lab.match.fighters[0].x = 80; lab.match.fighters[1].x = 1200; lab.advance(lab.eventInfo().impactAt + 65); });
  await shot(page, "inferior-salva");
  expect(await page.evaluate(() => window.arenaLab.match.arena.hazard.source.y)).toBe(345);
  for (const camera of [{ x: 640, y: 360, scale: .5 }, { x: 40, y: -160, scale: .6, angle: .14 }, { x: 1240, y: 750, scale: .65, angle: -.12 }])
    expect((await page.evaluate(camera => window.arenaLab.coverageScene(camera), camera)).transparent).toBe(0);
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("enies", "luffy"); lab.eventKind("buster-call"); lab.match.fighters[0].x = lab.eventInfo().x - 66; });
  await record(page, "bombardeio-e-queda", 330);
  expect(errors).toEqual([]); await writeFile(`${out}/resultados.json`, JSON.stringify({ proof, errors, heightDamage: 0 }, null, 2));
});
test("all nine supers remain playable above and below the bombarded bridge", async ({ page }) => {
  test.setTimeout(360000); await open(page); const proof = [];
  for (const level of [0, 1]) for (const fighter of ["samurai", "dio", "goku", "luffy", "sasuke", "kaneki", "ben", "xebec", "asta"]) {
    const result = await page.evaluate(({ level, fighter }) => {
      const lab = window.arenaLab; lab.reset("enies", fighter); lab.match.arena.level = level;
      const m = lab.match, f = m.fighters[0]; f.x = 530; m.fighters[1].x = 640; f.meter = f.meterMaximum;
      if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
      lab.advance(1, { direction: 0, down: false, pressed: ["ultimate"] }); const started = f.state === "attack";
      for (let n = 0; n < 1600; n++) {
        m.step([{ direction: 0, down: false, pressed: [] }, { direction: 0, down: false, pressed: [] }]); lab.renderer.tick(m); if (n % 12 === 0) lab.renderer.draw(m);
        if (n > 80 && !m.cinematicActive && f.state === "idle") break;
      }
      return { level, fighter, started, restored: !m.cinematicActive && !m.capture, finite: m.fighters.every(f => Number.isFinite(f.x) && Number.isFinite(f.y)) };
    }, { level, fighter });
    expect(result.started).toBe(true); expect(result.restored).toBe(true); expect(result.finite).toBe(true); proof.push(result);
  }
  await writeFile(`${out}/supers.json`, JSON.stringify(proof, null, 2));
});
