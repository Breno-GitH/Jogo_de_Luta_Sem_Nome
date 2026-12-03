import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.MSFD_YUTA_DUO_EVIDENCE_DIR ?? "docs/characters/yuta/evidence/yuta33";
mkdirSync(out, { recursive: true });
async function shot(page, name) {
  const data = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(data.split(",")[1], "base64"),
  );
}
test("normal game: U throw completes, manifestation has paired strikes and movement still responds", async ({
  page,
}) => {
  test.setTimeout(120000);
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
  await page.locator("#infinite-health").uncheck();
  const press = async (key) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(40);
    await page.keyboard.up(key);
  };
  await c.focus();
  await page.keyboard.down("d");
  await page.waitForFunction(() => {
    const d = document.querySelector("canvas").dataset;
    return Math.abs(+d.rootX - +d.rivalX) < 60;
  });
  await page.keyboard.up("d");
  await press("u");
  await expect
    .poll(async () => +(await c.getAttribute("data-target-health")), {
      timeout: 5000,
    })
    .toBeLessThan(1000);
  await shot(page, "normal-U-grab");
  await expect(c).toHaveAttribute("data-physics-state", "idle", {
    timeout: 5000,
  });
  const x = +(await c.getAttribute("data-root-x"));
  await page.keyboard.down("a");
  await page.waitForTimeout(250);
  await page.keyboard.up("a");
  expect(+(await c.getAttribute("data-root-x"))).toBeLessThan(x);
  await page.locator("#fill-collaboration").click();
  await c.focus();
  await press("s");
  await page.waitForTimeout(40); // A released direction must reach one simulation tick before the second tap.
  await page.keyboard.down("s");
  await press("l");
  await page.keyboard.up("s");
  await expect
    .poll(async () => +(await c.getAttribute("data-manifest-remaining")), {
      timeout: 5000,
    })
    .toBeGreaterThan(600);
  await shot(page, "normal-manifestation-active");
  expect(errors).toEqual([]);
  writeFileSync(`${out}/normal-game-errors.json`, JSON.stringify(errors));
});
