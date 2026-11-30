import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = "docs/arenas/evidencias/uchiha-estrutura";
test("normal training controls damage the side masonry and trigger its collapse", async ({ page }) => {
  test.setTimeout(240000); await mkdir(out, { recursive: true }); const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" }); await page.locator("#training").click();
  await page.locator("#character-samurai").check(); await page.locator("#confirm-character").click();
  await page.locator("#opponent-goku").check(); await page.locator("#confirm-character").click();
  await page.selectOption("#arena-select", "uchiha"); await page.selectOption("#arena-mode", "interativo"); await page.locator("#fight").click();
  await expect(page.locator("#app")).toHaveAttribute("data-screen", "fight", { timeout: 180000 });
  const canvas = page.locator("canvas").first(); await page.keyboard.press("Enter"); await expect(canvas).toHaveAttribute("data-intro-stage", "none", { timeout: 30000 });
  await page.keyboard.down("a"); await expect.poll(async () => Number(await canvas.getAttribute("data-root-x")), { timeout: 10000 }).toBeLessThanOrEqual(145); await page.keyboard.up("a");
  for (let n = 0; n < 3; n++) { await page.keyboard.press("l"); await page.waitForTimeout(650); }
  await expect(canvas).toHaveAttribute("data-arena-event", "masonry-fall", { timeout: 5000 }); await shot(page, "uchiha-golpes-no-jogo-publicado");
  expect(errors).toEqual([]);
});
async function open(page) {
  await mkdir(out, { recursive: true }); await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 180000 });
  await page.evaluate(() => window.arenaLab.pause());
}
async function shot(page, name) { await page.locator("canvas").first().screenshot({ path: `${out}/${name}.png` }); }
async function record(page, name, ticks) {
  const data = await page.evaluate(async ticks => {
    const lab = window.arenaLab, chunks = [], stream = document.querySelector("canvas").captureStream(24);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
    const finished = new Promise(resolve => recorder.onstop = () => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1]); r.readAsDataURL(new Blob(chunks, { type: "video/webm" })); stream.getTracks().forEach(t => t.stop()); });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; recorder.start();
    for (let n = 0; n < ticks; n += 2) { lab.advance(2); await new Promise(r => setTimeout(r, 30)); }
    recorder.stop(); return finished;
  }, ticks); await writeFile(`${out}/${name}.webm`, Buffer.from(data, "base64"));
}
test("Uchiha architecture responds to real attacks, falling contacts, persistent ruins and time stop", async ({ page }) => {
  test.setTimeout(360000); await open(page); const errors = []; page.on("pageerror", e => errors.push(e.message)); const proof = [];
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("uchiha", "samurai"); lab.match.arena.nextEventAt = 1e6; }); await shot(page, "salao-intacto");
  const hit = await page.evaluate(() => {
    const lab = window.arenaLab, m = lab.match, f = m.fighters[0], p = m.arena.uchiha.objects.find(o => o.id === "pillar-left");
    f.x = 170; f.facing = -1; m.fighters[1].x = 1200; f.attack("stand_heavy"); lab.advance(70);
    return { before: p.maximum, after: p.health, opponentHP: m.fighters[1].health };
  }); expect(hit.after).toBeLessThan(hit.before); expect(hit.opponentHP).toBe(1000); await shot(page, "pilar-danificado-por-golpe");
  for (const kind of ["column-collapse", "masonry-fall", "roof-collapse"]) {
    const info = await page.evaluate(kind => { const lab = window.arenaLab; lab.reset("uchiha", "sasuke"); lab.match.fighters[0].x = 700; lab.match.fighters[1].x = 1100; lab.eventKind(kind); return lab.eventInfo(); }, kind);
    for (const [phase, age] of [["aviso", 70], ["queda", info.impactAt - 10], ["impacto", info.impactAt + 4], ["consequencia", info.impactAt + 110]]) {
      await page.evaluate(age => { const lab = window.arenaLab; lab.advance(age - lab.eventInfo().age); }, age); await shot(page, `${kind}-${phase}`);
    }
    const result = await page.evaluate(() => {
      const lab = window.arenaLab, m = lab.match, before = JSON.stringify(m.arena); lab.renderer.draw(m); const readOnly = before === JSON.stringify(m.arena);
      m.temporal.activate(0); lab.advance(30); const frozen = before === JSON.stringify(m.arena); m.temporal.finish();
      return { readOnly, frozen, roof: m.arena.uchiha.roofBroken, broken: m.arena.uchiha.objects.filter(o => o.broken).length, rubble: m.arena.terrain.filter(t => t.kind === "rubble").length };
    }); expect(result.readOnly).toBe(true); expect(result.frozen).toBe(true); expect(result.broken).toBeGreaterThan(0); expect(result.roof).toBe(kind === "roof-collapse"); proof.push({ kind, ...result });
    for (const camera of [{ x: 640, y: 360, scale: .5 }, { x: 20, y: -160, scale: .6, angle: .12 }, { x: 1240, y: 750, scale: .65, angle: -.12 }]) expect((await page.evaluate(camera => window.arenaLab.coverageScene(camera), camera)).transparent).toBe(0);
    await page.evaluate(kind => { const lab = window.arenaLab; lab.reset("uchiha", "sasuke"); lab.match.fighters[0].x = 700; lab.match.fighters[1].x = 1100; lab.eventKind(kind); }, kind);
    await record(page, kind, info.impactAt + 120);
  }
  expect(errors).toEqual([]); await writeFile(`${out}/resultados.json`, JSON.stringify({ hit, proof, errors }, null, 2));
});
test("all nine Supers finish in intact and ruined Uchiha; Kirin triggers its own delayed roof collapse", async ({ page }) => {
  test.setTimeout(360000); await open(page); const proof = [];
  for (const ruined of [false, true]) for (const fighter of ["samurai", "dio", "goku", "luffy", "sasuke", "kaneki", "ben", "xebec", "asta"]) {
    const result = await page.evaluate(({ ruined, fighter }) => {
      const lab = window.arenaLab; lab.reset("uchiha", fighter);
      if (ruined) { lab.eventKind("roof-collapse"); lab.advance(lab.eventInfo().impactAt + 120); lab.match.arena.hazard = undefined; }
      const m = lab.match, f = m.fighters[0]; f.x = 530; m.fighters[1].x = 587; f.meter = f.meterMaximum;
      if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
      lab.advance(1, { direction: 0, down: false, pressed: ["ultimate"] }); const started = f.state === "attack";
      let peak = false;
      for (let n = 0; n < 1700; n++) { m.step([{ direction: 0, down: false, pressed: [] }, { direction: 0, down: false, pressed: [] }]); lab.renderer.tick(m); if (n % 12 === 0) lab.renderer.draw(m); peak ||= m.cinematicActive; if (n > 80 && !m.cinematicActive && f.state === "idle") break; }
      if (fighter === "sasuke" && !ruined) lab.advance(230);
      lab.renderer.draw(m);
      return { ruined, fighter, started, peak, restored: !m.cinematicActive && !m.capture, finite: m.fighters.every(f => Number.isFinite(f.x) && Number.isFinite(f.y)), roof: m.arena.uchiha.roofBroken };
    }, { ruined, fighter });
    expect(result.started).toBe(true); expect(result.restored).toBe(true); expect(result.finite).toBe(true);
    if (fighter === "sasuke") { expect(result.peak).toBe(true); expect(result.roof).toBe(true); await shot(page, ruined ? "kirin-nas-ruinas" : "kirin-ruinas-finais"); }
    proof.push(result);
  }
  await writeFile(`${out}/supers.json`, JSON.stringify(proof, null, 2));
});
