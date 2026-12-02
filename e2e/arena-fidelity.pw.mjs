import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const out = "docs/arenas/evidencias/fidelidade";
async function save(path, bytes) {
  for (let attempt = 0; ; attempt++) {
    try { await writeFile(path, bytes); return; }
    catch (error) { if (attempt >= 12 || !["EPERM", "EBUSY", "UNKNOWN"].includes(error.code)) throw error; await new Promise(r => setTimeout(r, 250)); }
  }
}
async function capture(page, name) { await save(`${out}/${name}.png`, await page.locator("canvas").first().screenshot()); }
async function open(page) {
  await mkdir(out, { recursive: true }); await page.goto("./art/arenas.html");
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
}
async function record(page, name, setup, ticks) {
  await page.evaluate(setup);
  const base64 = await page.evaluate(async ticks => {
    const lab = window.arenaLab, chunks = [], stream = document.querySelector("canvas").captureStream(24);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise(resolve => recorder.onstop = () => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.readAsDataURL(new Blob(chunks, { type: "video/webm" })); stream.getTracks().forEach(t => t.stop());
    });
    recorder.start();
    for (let n = 0; n < ticks; n += 2) { lab.advance(2); await new Promise(r => setTimeout(r, 30)); }
    recorder.stop(); return done;
  }, ticks);
  await save(`${out}/${name}.webm`, Buffer.from(base64, "base64"));
}

test("Clover exam has a separate animated team match, grounded observers and safe internal drops", async ({ page }) => {
  test.setTimeout(180000); await open(page);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  for (const tick of [12, 120, 235, 360]) {
    await page.evaluate(tick => { const lab = window.arenaLab; lab.reset("clover", "asta"); lab.advance(tick); }, tick);
    await capture(page, `clover-exame-${tick}`);
  }
  const proof = await page.evaluate(() => {
    const lab = window.arenaLab, m = lab.match, before = JSON.stringify(m.arena), times = [];
    for (let n = 0; n < 30; n++) { const at = performance.now(); lab.renderer.draw(m); times.push(performance.now() - at); }
    const readOnly = before === JSON.stringify(m.arena), f = m.fighters[0];
    f.x = 640; f.y = 945; f.health = 731; f.setState("air"); lab.advance(2);
    return { readOnly, drawP95: times.sort((a,b) => a-b)[28], hp: f.health, y: f.y, roundsToWin: m.roundsToWin };
  });
  expect(proof.readOnly).toBe(true); expect(proof.drawP95).toBeLessThan(90);
  expect(proof.hp).toBe(731); expect(proof.y).toBe(580); expect(proof.roundsToWin).toBe(3);
  await record(page, "clover-disputa-dos-cristais", () => { window.arenaLab.reset("clover", "asta"); }, 480);
  expect(errors).toEqual([]); await save(`${out}/clover-resultados.json`, JSON.stringify({ ...proof, errors }, null, 2));
});

test("Anteiku has connected street and cafe, exclusive interventions, both super backdrops and camera coverage", async ({ page }) => {
  test.setTimeout(480000); await open(page);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const results = [];
  for (const area of ["street", "cafe"]) {
    await page.evaluate(area => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.anteikuArea(area); lab.advance(12); }, area);
    await capture(page, `anteiku-${area}-intacta`);
    for (const camera of [{ x: 640, y: 360, scale: .5 }, { x: 40, y: -160, scale: .6, angle: .14 }, { x: 1240, y: 750, scale: .65, angle: -.12 }]) {
      expect((await page.evaluate(camera => window.arenaLab.coverageScene(camera), camera)).transparent).toBe(0);
    }
  }
  for (const kind of ["storm", "ccg-raid", "cafe-rattle", "cafe-intervention"]) {
    const info = await page.evaluate(kind => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.anteikuEvent(kind); return lab.eventInfo(); }, kind);
    for (const [phase, age] of [["aviso", info.timing.preparation + 15], ["acao", info.impactAt - Math.floor(info.timing.action / 2)], ["impacto", info.impactAt + 2], ["consequencia", info.impactAt + info.timing.impact + 25]]) {
      await page.evaluate(age => { const lab = window.arenaLab; lab.advance(age - lab.eventInfo().age); }, age);
      await capture(page, `anteiku-${kind}-${phase}`);
    }
    await page.evaluate(kind => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.anteikuEvent(kind); }, kind);
    await record(page, `anteiku-${kind}`, () => {}, info.impactAt + info.timing.impact + 90);
    results.push({ kind, source: info.source, target: info.x, timing: info.timing });
  }
  for (const area of ["street", "cafe"]) {
    const travel = await page.evaluate(area => {
      const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.anteikuArea(area);
      lab.match.fighters[0].health = 623; lab.match.fighters[0].meter = 77;
      const started = lab.enterCafe(); lab.advance(20); return started;
    }, area);
    expect(travel).toBe(true); await capture(page, `anteiku-${area}-passagem`);
    await page.evaluate(() => window.arenaLab.advance(65));
    const after = await page.evaluate(() => { const m = window.arenaLab.match; return { area: m.arena.anteiku.area, hp: m.fighters[0].health, meter: m.fighters[0].meter, travel: !!m.arena.anteiku.travel }; });
    expect(after).toEqual({ area: area === "street" ? "cafe" : "street", hp: 623, meter: 77, travel: false });
  }
  await record(page, "anteiku-entrada", () => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.enterCafe(); }, 110);
  await record(page, "anteiku-retorno", () => { const lab = window.arenaLab; lab.reset("anteiku", "kaneki"); lab.anteikuArea("cafe"); lab.enterCafe(); }, 110);
  for (const area of ["street", "cafe"]) for (const fighter of ["samurai", "dio", "goku", "luffy", "sasuke", "kaneki", "ben", "xebec", "asta"]) {
    const result = await page.evaluate(({area, fighter}) => {
      const lab = window.arenaLab; lab.reset("anteiku", fighter); lab.anteikuArea(area);
      const m = lab.match, f = m.fighters[0]; f.x = 530; m.fighters[1].x = 640; f.meter = f.meterMaximum;
      if (f.omnitrix) f.omnitrix.active = f.omnitrix.selected = "echoEcho";
      lab.advance(1, { direction: 0, down: false, pressed: ["ultimate"] }); const started = f.state === "attack";
      let cinematic = false;
      for (let n = 0; n < 1600; n++) { m.step([{direction:0, down:false, pressed:[]}, {direction:0, down:false, pressed:[]}]); lab.renderer.tick(m); if (n % 12 === 0) lab.renderer.draw(m); cinematic ||= m.cinematicActive; if (n > 80 && !m.cinematicActive && f.state === "idle") break; }
      return { area, fighter, started, cinematic, restored: !m.cinematicActive && !m.capture, finite: m.fighters.every(f => Number.isFinite(f.x) && Number.isFinite(f.y)) };
    }, {area, fighter});
    expect(result.started).toBe(true); expect(result.restored).toBe(true); expect(result.finite).toBe(true);
    results.push(result);
  }
  expect(errors).toEqual([]); await save(`${out}/anteiku-resultados.json`, JSON.stringify({ results, errors }, null, 2));
});

test("all three Buster Call shells visibly destroy the bridge before the descent", async ({ page }) => {
  test.setTimeout(180000); await open(page);
  await page.evaluate(() => { const lab = window.arenaLab; lab.reset("enies", "luffy"); lab.event(); });
  const info = await page.evaluate(() => window.arenaLab.eventInfo());
  for (let shot = 0; shot < 3; shot++) {
    await page.evaluate(age => { const lab = window.arenaLab; lab.advance(age - lab.eventInfo().age); }, info.impactAt + shot * 13 + 1);
    const holes = await page.evaluate(() => window.arenaLab.match.arena.terrain.filter(t => t.kind === "bridge-breach").length);
    expect(holes).toBe(shot + 1); await capture(page, `enies-impacto-${shot + 1}`);
  }
  await record(page, "enies-salva-e-destruicao", () => { const lab = window.arenaLab; lab.reset("enies", "luffy"); lab.event(); }, info.impactAt + info.timing.impact + 115);
});
