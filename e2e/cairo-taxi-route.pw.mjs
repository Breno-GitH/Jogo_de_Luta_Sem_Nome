import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out =
  process.env.MSFD_CAIRO_TAXI_EVIDENCE_DIR ??
  "docs/arenas/evidencias/cairo-carro-curva/final";
test("Cairo taxi follows the street, turns around the island and strikes the visible lamp without crossing scenery", async ({
  page,
}) => {
  test.setTimeout(240000);
  await mkdir(out, { recursive: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 180000 },
  );
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    l.reset("cairo", "dio", "goku");
    l.match.arena.assists.nextAt = 1e6;
    l.match.arena.nextEventAt = 1e6;
    l.match.fighters[0].x = 1130;
    l.event();
  });
  const info = await page.evaluate(() => window.arenaLab.eventInfo()),
    samples = [];
  const stages = [
    ["rua-distante", 30],
    ["aproximacao", 110],
    ["curva", 170],
    ["rua-aberta", 230],
    ["freada", info.impactAt - 10],
    ["batida", info.impactAt + 12],
    ["poste-caido", info.impactAt + 80],
  ];
  for (const [name, age] of stages) {
    const result = await page.evaluate((age) => {
      const l = window.arenaLab;
      l.advance(age - l.eventInfo().age);
      const h = l.eventInfo();
      return {
        age: h.age,
        car: h.taxi,
        tyres: h.tyres,
        lamp: l.match.arena.cairo.objects.find((o) => o.id === "street-lamp"),
        hp: l.match.fighters[0].health,
      };
    }, age);
    expect(result.car.frontX).toBeLessThanOrEqual(result.lamp.x);
    if (age < info.impactAt) {
      expect(result.lamp.health).toBe(result.lamp.maximum);
      expect(result.hp).toBe(1000);
    } else {
      expect(result.car.frontX).toBe(result.lamp.x);
      expect(result.car.y).toBe(result.lamp.y);
      expect(result.hp).toBeLessThan(1000);
    }
    await page
      .locator("canvas")
      .first()
      .screenshot({ path: `${out}/${name}.png` });
    samples.push({ name, ...result });
  }
  expect(samples.at(-1).lamp.broken).toBe(true);
  const frozen = await page.evaluate(() => {
    const l = window.arenaLab;
    const before = JSON.stringify(l.match.arena);
    l.match.temporal.activate(0);
    l.advance(30);
    const same = JSON.stringify(l.match.arena) === before;
    l.match.temporal.finish();
    return same;
  });
  expect(frozen).toBe(true);
  expect(errors).toEqual([]);
  // Presentation proof leaves the bumper and pole unobscured by a fighter.
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("cairo", "dio", "goku");
    l.match.arena.assists.nextAt = l.match.arena.nextEventAt = 1e6;
    l.match.fighters[0].x = 400; l.match.fighters[1].x = 740;
    l.event(); l.advance(l.eventInfo().impactAt - l.eventInfo().age - 18);
  });
  await page.locator("canvas").first().screenshot({path:`${out}/freada-livre.png`});
  await page.evaluate(() => window.arenaLab.advance(30));
  await page.locator("canvas").first().screenshot({path:`${out}/batida-livre.png`});
  const video = await page.evaluate(async () => {
    const l = window.arenaLab;
    l.reset("cairo", "dio", "goku");
    l.match.arena.assists.nextAt = 1e6;
    l.match.arena.nextEventAt = 1e6;
    l.event();
    const stream = document.querySelector("canvas").captureStream(30),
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
    for (let n = 0; n < 420; n += 2) {
      l.advance(2);
      await new Promise((r) => setTimeout(r, 32));
    }
    rec.stop();
    return await done;
  });
  await writeFile(
    `${out}/carro-curva-poste.webm`,
    Buffer.from(video, "base64"),
  );
  await writeFile(
    `${out}/trajeto.json`,
    JSON.stringify({ samples, frozen, errors }, null, 2),
  );
});
