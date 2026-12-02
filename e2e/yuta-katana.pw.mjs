import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA_KATANA_EVIDENCE_DIR ??
  "docs/characters/yuta/evidence/katana-v4";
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
test("katana approaches, manual extensions, triple contact and aerial pursuit work with original sprites", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  await page.evaluate(() => window.arenaLab.pause());
  const init = async (gap = 100) =>
    page.evaluate((gap) => {
      const l = window.arenaLab;
      l.reset("dojo", "yuta", "samurai");
      l.match.arena.mode = "classico";
      l.match.fighters[0].x = 350;
      l.match.fighters[1].x = 350 + gap;
      l.match.fighters[0].meter = 100;
    }, gap);
  await init(300);
  const rush = await page.evaluate(() => {
    const l = window.arenaLab,
      [a, b] = l.match.fighters;
    a.attack("yutaCursedRush");
    const hits = [];
    for (let t = 0; t < 60 && !a.hitConfirmed; t++) {
      l.advance();
      hits.push(...l.match.hits);
    }
    return {
      x: a.x,
      rival: b.x,
      health: b.health,
      hits: JSON.parse(JSON.stringify(hits)),
    };
  });
  expect(rush.health).toBeLessThan(1000);
  await shot(page, "rush-300px-contact");
  for (const [id, name] of [
    ["yutaRushReturn", "manual-reverse-cut"],
    ["yutaRushFinish", "manual-finisher"],
  ]) {
    const hit = await page.evaluate((id) => {
      const l = window.arenaLab,
        a = l.match.fighters[0];
      while (l.match.hitstop) l.advance();
      l.advance();
      if (!a.attack(id)) throw Error("Cannot confirm " + id);
      for (let t = 0; t < 60 && !a.hitConfirmed; t++) l.advance();
      return {
        health: l.match.fighters[1].health,
        move: a.moveId,
        connected: a.hitConfirmed,
      };
    }, id);
    expect(hit.connected).toBe(true);
    await shot(page, name);
  }
  await init();
  await page.evaluate(() =>
    window.arenaLab.match.fighters[0].attack("yutaExecution"),
  );
  const execution = [];
  for (let n = 0; n < 3; n++) {
    const hit = await page.evaluate(() => {
      const l = window.arenaLab;
      do {
        l.advance();
      } while (!l.match.hits.length && l.match.fighters[0].state === "attack");
      return {
        frame: l.match.fighters[0].stateFrame,
        health: l.match.fighters[1].health,
        hits: JSON.parse(JSON.stringify(l.match.hits)),
        knockdown: l.match.fighters[1].knockedDown,
      };
    });
    expect(hit.hits).toHaveLength(1);
    execution.push(hit);
    await shot(page, `execution-cut-${n + 1}`);
  }
  expect(execution.map((x) => x.knockdown)).toEqual([false, false, true]);
  await init(95);
  await page.evaluate(() =>
    window.arenaLab.match.fighters[0].attack("yutaRisingCut"),
  );
  const air = await page.evaluate(() => {
    const l = window.arenaLab,
      a = l.match.fighters[0],
      hits = [];
    let stage = 0;
    for (let t = 0; t < 100; t++) {
      let i;
      if (!l.match.hitstop && !stage && a.canCancel("jump")) {
        i = { pressed: ["jump"], direction: 1 };
        stage++;
      } else if (stage === 1 && a.state === "air") {
        i = { pressed: ["light"] };
        stage++;
      } else if (!l.match.hitstop && stage === 2 && a.canCancel("medium")) {
        i = { pressed: ["medium"] };
        stage++;
      } else if (!l.match.hitstop && stage === 3 && a.canCancel("heavy")) {
        i = { pressed: ["heavy"] };
        stage++;
      }
      l.advance(1, i);
      hits.push(...l.match.hits);
      if (l.match.hits.some((h) => h.move === "air_medium")) break;
    }
    return {
      hits: JSON.parse(JSON.stringify(hits)),
      y: a.y,
      rivalY: l.match.fighters[1].y,
    };
  });
  expect(air.hits.some((h) => h.move === "air_medium")).toBe(true);
  await shot(page, "rising-air-pursuit");
  await page.evaluate(() => window.arenaLab.advance(180));
  expect(
    await page.evaluate(() =>
      window.arenaLab.match.fighters.map((f) => f.state),
    ),
  ).toEqual(["idle", "idle"]);
  writeFileSync(
    `${out}/katana.json`,
    JSON.stringify({ rush, execution, air, errors }, null, 2),
  );
  expect(errors).toEqual([]);
});

test("player keyboard confirms the optional rush and aerial route in real time", async ({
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
    window.yutaKatanaRecording = { rec, chunks };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  const approach = async () => {
    await page.locator("#reset-positions").click();
    await c.focus();
    await page.keyboard.down("d");
    await page.waitForFunction(() => {
      const d = document.querySelector("canvas").dataset;
      return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 145;
    });
    await page.keyboard.up("d");
  };
  const hit = async (combo) =>
    page.waitForFunction((combo) => {
      const d = document.querySelector("canvas").dataset;
      return Number(d.combo) >= combo && d.hitstop === "0";
    }, combo);
  const quarter = async (key) => {
    await page.keyboard.press("s", { delay: 30 });
    await page.keyboard.down("d");
    await page.keyboard.press(key, { delay: 25 });
    await page.keyboard.up("d");
  };
  await approach();
  await quarter("j");
  await expect(c).toHaveAttribute("data-move", "yutaCursedRush");
  await hit(1);
  await page.keyboard.press("j", { delay: 20 });
  await expect(c).toHaveAttribute("data-move", "yutaRushReturn");
  await hit(2);
  await page.keyboard.press("k", { delay: 20 });
  await expect(c).toHaveAttribute("data-move", "yutaRushFinish");
  await expect(c).toHaveAttribute("data-combo", "3");
  await shot(page, "keyboard-manual-rush");
  await expect(c).toHaveAttribute("data-physics-state", "idle");
  await page.waitForTimeout(900);
  await approach();
  await quarter("k");
  await expect(c).toHaveAttribute("data-move", "yutaRisingCut");
  await hit(1);
  await page.keyboard.press("w", { delay: 20 });
  await expect(c).toHaveAttribute("data-physics-state", "air");
  await page.keyboard.press("j", { delay: 20 });
  await expect(c).toHaveAttribute("data-move", "air_light");
  await hit(2);
  await page.keyboard.press("k", { delay: 20 });
  await expect(c).toHaveAttribute("data-move", "air_medium");
  await expect(c).toHaveAttribute("data-combo", "3");
  await shot(page, "keyboard-aerial-pursuit");
  await expect(c).toHaveAttribute("data-physics-state", "idle");
  const video = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const { rec, chunks } = window.yutaKatanaRecording;
        rec.onstop = () => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
        };
        rec.stop();
      }),
  );
  writeFileSync(
    `${out}/katana-combos.webm`,
    Buffer.from(video.split(",")[1], "base64"),
  );
  expect(errors).toEqual([]);
});
