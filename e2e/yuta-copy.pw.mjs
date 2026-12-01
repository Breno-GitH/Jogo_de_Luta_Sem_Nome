import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA_COPY_EVIDENCE_DIR ??
  "docs/characters/yuta/evidence/copy";
mkdirSync(out, { recursive: true });
const shot = async (page, name) => {
  const data = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(data.split(",")[1], "base64"),
  );
};
const ids = [
  "yutaCursedRush",
  "yutaRisingCut",
  "yutaExecution",
  "yutaCursedSpeech",
  "yutaThinIce",
  "yutaDhruv",
];
test("all six new techniques have real staged bodies, sprite FX, damage/control and manual copy cooperation", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
  const proof = [];
  for (const id of ids) {
    const windup = await page.evaluate((id) => {
      const l = window.arenaLab;
      l.reset("dojo", "yuta", "samurai");
      l.match.arena.mode = "classico";
      const [a, b] = l.match.fighters;
      a.x = 450;
      b.x =
        450 +
        (id === "yutaThinIce"
          ? 170
          : id === "yutaDhruv" || id === "yutaCursedSpeech"
            ? 150
            : 90);
      a.meter = 100;
      if (!a.attack(id)) throw Error("Cannot execute " + id);
      const start = a.move.startup;
      l.advance(start - 4);
      return {
        move: a.moveId,
        frame: a.stateFrame,
        health: a.health,
        meter: a.meter,
        sheet: document.querySelector("canvas").dataset.sheet,
      };
    }, id);
    expect(windup.sheet).toBe(
      id.startsWith("yutaCursedSpeech") ||
        ["yutaThinIce", "yutaDhruv"].includes(id)
        ? "yuta/copied-body-v4.png"
        : "yuta/katana-v4.png",
    );
    await shot(page, id + "-prepare");
    const contact = await page.evaluate((id) => {
      const l = window.arenaLab,
        [a, b] = l.match.fighters;
      l.advance(id === "yutaDhruv" ? 35 : 5);
      return {
        health: b.health,
        stun: b.stun,
        state: b.state,
        ownerHealth: a.health,
        copy: JSON.parse(JSON.stringify(a.yuta.copy)),
      };
    }, id);
    await shot(page, id + "-contact");
    if (id === "yutaCursedSpeech") {
      expect(contact.ownerHealth).toBe(994);
      expect(contact.state).toBe("hitstun");
      await page.evaluate(() => {
        const l = window.arenaLab,
          a = l.match.fighters[0];
        if (!a.attack("yutaRikaPunch"))
          throw Error("Manual memory continuation unavailable");
        for (let t = 0; t < 50 && !a.yuta.rika.struck; t++) l.advance();
      });
      await shot(page, "speech-rika-cooperation");
    } else if (id === "yutaThinIce") expect(contact.health).toBeLessThan(1000);
    const after = await page.evaluate(() => {
      const l = window.arenaLab;
      l.advance(190);
      const [a, b] = l.match.fighters;
      return {
        health: b.health,
        routes: a.yuta.copy.routes.length,
        phase: a.state,
        rika: a.yuta.rika.phase,
        spent: a.yuta.copy.spent,
      };
    });
    expect(after.routes).toBe(0);
    expect(after.phase).toBe("idle");
    expect(after.rika).toBe("hidden");
    if (id !== "yutaCursedSpeech") expect(after.health).toBeLessThan(1000);
    else expect(after.spent).toBe(true);
    proof.push({ id, windup, contact, after });
  }
  writeFileSync(
    `${out}/techniques.json`,
    JSON.stringify({ proof, errors }, null, 2) + "\n",
  );
  expect(errors).toEqual([]);
});
test("six copied/katana commands work from the player's actual keyboard and return control", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await page.locator("#training").click();
  await page
    .getByRole("radio", { name: "Selecionar Yuta Okkotsu", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page
    .getByRole("radio", { name: "Selecionar Samurai", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 90000,
  });
  await page.evaluate(() => {
    const chunks = [],
      rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      );
    window.yutaCopyRecording = { rec, chunks };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  for (let n = 0; n < ids.length; n++) {
    await page.locator("#reset-positions").click();
    await c.focus();
    await page.keyboard.down("d");
    await page.waitForFunction(() => {
      const d = document.querySelector("canvas").dataset;
      return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 160;
    });
    await page.keyboard.up("d");
    await page.keyboard.press("s", { delay: 35 });
    await page.keyboard.down(n < 3 ? "d" : "a");
    await page.keyboard.press(["j", "k", "l"][n % 3], { delay: 30 });
    await page.keyboard.up(n < 3 ? "d" : "a");
    await expect(c).toHaveAttribute("data-move", ids[n]);
    await expect(c).toHaveAttribute(
      "data-sheet",
      n < 3 ? "yuta/katana-v4.png" : "yuta/copied-body-v4.png",
    );
    await page.waitForTimeout(ids[n] === "yutaDhruv" ? 850 : 550);
    await shot(page, ids[n] + "-keyboard");
    await expect(c).toHaveAttribute("data-physics-state", "idle");
    await page.waitForTimeout(600);
  }
  const video = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { rec, chunks } = window.yutaCopyRecording;
        rec.onstop = () => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
        };
        rec.stop();
      }),
  );
  writeFileSync(
    `${out}/yuta-techniques.webm`,
    Buffer.from(video.split(",")[1], "base64"),
  );
  expect(errors).toEqual([]);
});
