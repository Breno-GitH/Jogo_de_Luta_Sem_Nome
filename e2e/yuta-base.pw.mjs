import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA_EVIDENCE_DIR ?? "docs/characters/yuta/evidence/base";
mkdirSync(out, { recursive: true });
const save = async (page, name) => {
  const data = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(data.split(",")[1], "base64"),
  );
};
async function start(page, mode = "training") {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("sprites/yuta/"))
      errors.push(r.url());
  });
  await page.goto("./", { waitUntil: "domcontentloaded", timeout: 35000 });
  await page.locator("#" + mode).click();
  await page
    .getByRole("radio", { name: "Selecionar Yuta Okkotsu", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  if (mode !== "arcade") {
    await page
      .getByRole("radio", { name: "Selecionar Samurai", exact: true })
      .check();
    await page.locator("#confirm-character").click();
  }
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-sheet", /^yuta\//, { timeout: 90000 });
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 90000,
  });
  await c.focus();
  return { c, errors };
}
test("Yuta is playable with all nine original normals and consistent movement in the actual game", async ({
  page,
}) => {
  test.setTimeout(180000);
  const { c, errors } = await start(page);
  await save(page, "yuta-idle");
  await page.evaluate(() => {
    const chunks = [],
      rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      );
    window.yutaRecording = { rec, chunks };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await page.keyboard.down("d");
  await expect(c).toHaveAttribute("data-animation", "walkForward");
  await save(page, "yuta-walk");
  await page.keyboard.up("d");
  for (const [posture, stance] of [
    ["stand", ""],
    ["crouch", "s"],
    ["air", "w"],
  ])
    for (const [rank, button] of [
      ["light", "j"],
      ["medium", "k"],
      ["heavy", "l"],
    ]) {
      await page.waitForTimeout(850);
      await c.focus();
      if (stance === "s") await page.keyboard.down("s");
      if (stance === "w") {
        await page.keyboard.press("w");
        await expect(c).toHaveAttribute("data-physics-state", "air");
      }
      const hit = page.waitForFunction(
        ({ id }) => {
          const c = document.querySelector("canvas");
          return c.dataset.move === id && c.dataset.phase === "active"
            ? c.toDataURL()
            : null;
        },
        { id: posture + "_" + rank },
        { polling: "raf", timeout: 4500 },
      );
      await page.keyboard.press(button, { delay: 25 });
      const data = await (await hit).jsonValue();
      writeFileSync(
        `${out}/${posture}-${rank}.png`,
        Buffer.from(data.split(",")[1], "base64"),
      );
      if (stance === "s") await page.keyboard.up("s");
    }
  const movie = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { rec, chunks } = window.yutaRecording;
        rec.onstop = () => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
        };
        rec.stop();
      }),
  );
  writeFileSync(
    `${out}/yuta-base.webm`,
    Buffer.from(movie.split(",")[1], "base64"),
  );
  await page.locator("#reset-positions").click();
  await c.focus();
  await expect(c).toHaveAttribute("data-animation", "idle");
  await page.keyboard.down("d");
  await page.waitForFunction(() => {
    const d = document.querySelector("canvas").dataset;
    return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 65;
  });
  await page.keyboard.up("d");
  await page.keyboard.press("j", { delay: 30 });
  await expect(c).toHaveAttribute("data-combo", "1");
  await page.keyboard.press("k", { delay: 30 });
  await expect(c).toHaveAttribute("data-combo", "2");
  await page.keyboard.press("l", { delay: 30 });
  await expect(c).toHaveAttribute("data-combo", "3");
  await save(page, "katana-combo");
  expect(errors).toEqual([]);
});
for (const mode of ["versus", "arcade"])
  test("Yuta enters " + mode + " and can fight", async ({ page }) => {
    test.setTimeout(120000);
    const { c, errors } = await start(page, mode);
    await page.keyboard.press("j", { delay: 30 });
    await expect(c).toHaveAttribute("data-move", "stand_light");
    await save(page, mode);
    expect(errors).toEqual([]);
  });
test("Rika's faithful partial form appears during Yuta's real entrance and exits cleanly", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    l.reset("dojo", "yuta", "goku");
    const m = l.match;
    m.phase = "intro";
    m.intro.full = true;
    m.intro.skipped = false;
    m.intro.tick = 95;
    for (const f of m.fighters) {
      f.setState("entrance");
      f.stateFrame = 95;
    }
    l.renderer.tick(m);
    l.renderer.draw(m);
  });
  await save(page, "yuta-rika-entrance");
  await page.evaluate(() => {
    const l = window.arenaLab;
    for (let t = 0; t < 180; t++) l.advance();
  });
  await save(page, "entrance-finished");
  expect(errors).toEqual([]);
  await expect(c).toHaveAttribute("data-match-phase", "fight");
});
