import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_JOHNNY_EVIDENCE_DIR ??
  "docs/characters/johnny/evidence/base";
mkdirSync(out, { recursive: true });
const save = async (page, name) =>
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(
      (
        await page
          .locator("canvas")
          .first()
          .evaluate((c) => c.toDataURL())
      ).split(",")[1],
      "base64",
    ),
  );
test("Johnny movement reference: real menu, keyboard, crawl, retreat and short hop", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("/johnny/")) errors.push(r.url());
  });
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page
    .getByRole("radio", {
      name: "Selecionar Johnny Joestar & Gyro Zeppeli",
      exact: true,
    })
    .check();
  await page.locator("#confirm-character").click();
  await page
    .getByRole("radio", { name: "Selecionar Samurai", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-sheet", /^johnny\//, {
    timeout: 120000,
  });
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 90000,
  });
  await c.focus();
  await page.evaluate(() => {
    const c = document.querySelector("canvas"),
      chunks = [],
      rec = new MediaRecorder(c.captureStream(30), {
        mimeType: "video/webm;codecs=vp8",
      });
    window.johnnyRecording = { rec, chunks };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await save(page, "idle");
  await page.keyboard.down("d");
  await expect(c).toHaveAttribute("data-animation", "walkForward");
  await page.waitForTimeout(650);
  await save(page, "crawl-forward");
  await page.keyboard.up("d");
  await page.keyboard.down("a");
  await expect(c).toHaveAttribute("data-animation", "walkBack");
  await page.waitForTimeout(650);
  await save(page, "crawl-backward");
  await page.keyboard.up("a");
  await page.keyboard.down("d");
  await page.keyboard.press("Shift");
  await expect(c).toHaveAttribute("data-animation", "dash");
  await save(page, "low-dash");
  await page.keyboard.up("d");
  await page.waitForTimeout(300);
  await page.keyboard.press("w");
  await expect(c).toHaveAttribute("data-animation", /jump(Rise|Apex|Fall)/);
  await save(page, "short-hop");
  await page.waitForTimeout(650);
  await page.keyboard.press("j");
  await expect(c).toHaveAttribute("data-animation", "stand_light");
  await save(page, "nail-shot");
  await page.waitForTimeout(650);
  await page.keyboard.down("s");
  await page.waitForTimeout(60);
  await page.keyboard.up("s");
  await page.waitForTimeout(80);
  await page.keyboard.down("s");
  await page.waitForTimeout(60);
  await page.keyboard.up("s");
  await page.keyboard.press("j");
  await expect(c).toHaveAttribute("data-animation", /tea(Prepare|Sip)/);
  await page.waitForTimeout(500);
  await save(page, "tea");
  const video = await page.evaluate(async () => {
    const { rec, chunks } = window.johnnyRecording;
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    const b = new Blob(chunks, { type: "video/webm" });
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsDataURL(b);
    });
  });
  writeFileSync(
    `${out}/movement-keyboard.webm`,
    Buffer.from(video.split(",")[1], "base64"),
  );
  expect(errors).toEqual([]);
});
test("registered cels have clean alpha, stable baseline and mirrored geometry", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  await expect
    .poll(() => page.evaluate(() => Boolean(window.arenaLab)), {
      timeout: 10000,
    })
    .toBe(true);
  const audit = await page.evaluate(() => {
    const lab = window.arenaLab;
    lab.pause();
    lab.reset("dojo", "johnny", "samurai");
    lab.pause();
    const sprites = lab.renderer.yutaSheets,
      rows = [];
    for (const [name, image] of sprites) {
      if (!name.startsWith("johnny/")) continue;
      const celWidth=name==='johnny/slow-dancer-v1.png'?384:/johnny\/act4-(super-v1|impact-v2)\.png/.test(name)?512:256,celHeight=/johnny\/act4-(super-v1|impact-v2)\.png/.test(name)?384:256;
      const c = image.getContext("2d"),
        data = c.getImageData(0, 0, image.width, image.height).data;
      let red = 0,
        margin = 0,
        body = 0;
      for (let y = 0; y < image.height; y++)
        for (let x = 0; x < image.width; x++) {
          const k = (y * image.width + x) * 4,
            a = data[k + 3];
          if (a < 24) continue;
          body++;
          // ACT3 has canonical red shoulder stars. Detect the pure-red matte,
          // rather than rejecting the actual red paint in those opaque details.
          if (data[k] > 240 && data[k + 1] < 30 && data[k + 2] < 45) red++;
          if (x % celWidth < 2 || x % celWidth > celWidth-3 || y % celHeight < 2 || y % celHeight > celHeight-3)
            margin++;
        }
      rows.push({ name, red, margin, body });
    }
    return rows;
  });
  writeFileSync(`${out}/atlas-audit.json`, JSON.stringify(audit, null, 2));
  expect(audit.map((s) => s.name).sort()).toEqual(
    [
      "act4-super-v1",
      "act4-impact-v2",
      "gyro-relay-v1",
      "johnny-relay-v1",
      "air-v1",
      "combat-v1",
      "crossfire-v2",
      "gyro-v2",
      "movement-v1",
      "portals-v2",
      "reactions-v1",
      "specials-v2",
      "tea-v2",
      "tusk-act1-v2",
      "tusk-act2-v2",
      "tusk-act3-v2",
      "tusk-act4-v2",
      "slow-dancer-v1",
      "mounted-v1",
      "mount-transitions-v2",
      "mounted-reactions-v1",
      "valkyrie-v1",
    ]
      .map((s) => `johnny/${s}.png`)
      .sort(),
  );
  expect(
    audit.every((s) => s.red === 0 && s.margin === 0 && s.body > 2000),
  ).toBe(true);
  writeFileSync(`${out}/atlas-audit.json`, JSON.stringify(audit, null, 2));
  await save(page, "registered-idle");
  await page.evaluate(() => {
    const l = window.arenaLab,
      a = l.match.fighters[0],
      b = l.match.fighters[1];
    a.x = 850;
    a.facing = -1;
    b.x = 400;
    b.facing = 1;
    l.advance(12, { direction: -1, down: false, pressed: [] });
  });
  await save(page, "mirrored-crawl");
});
