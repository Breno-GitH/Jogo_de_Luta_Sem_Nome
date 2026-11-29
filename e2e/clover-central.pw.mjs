import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

test("Clover has only its central arena, with real falls on both sides in both modes", async ({ page }) => {
  test.setTimeout(120000); const out = "docs/arenas/evidencias/fidelidade"; await mkdir(out, { recursive: true });
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await page.evaluate(() => window.arenaLab.pause()); const proof = [];
  for (const mode of ["classico", "interativo"]) {
    await page.evaluate(mode => {
      const lab = window.arenaLab; lab.reset("clover", "asta"); lab.match.arena.mode = mode;
      const f = lab.match.fighters[0]; f.x = 400; f.y = 570; f.vy = 8; f.setState("air"); lab.advance(15);
    }, mode);
    expect(await page.evaluate(() => window.arenaLab.match.fighters[0].y)).toBe(580);
    await writeFile(`${out}/clover-${mode}-central.png`, await page.locator("canvas").first().screenshot());
    for (const [side, x] of [["esquerda", 90], ["direita", 1190]]) {
      await page.evaluate(({ mode, x }) => {
        const lab = window.arenaLab; lab.reset("clover", "asta"); lab.match.arena.mode = mode;
        const f = lab.match.fighters[0]; f.x = x; f.y = 580; f.setState("air"); lab.advance(35);
      }, { mode, x });
      const falling = await page.evaluate(() => { const m = window.arenaLab.match; return { y: m.fighters[0].y, support: m.arena.supports[0], rounds: m.roundsToWin }; });
      expect(falling.y).toBeGreaterThan(650); expect(falling.support).toBeNull(); expect(falling.rounds).toBe(3);
      await writeFile(`${out}/clover-${mode}-queda-${side}.png`, await page.locator("canvas").first().screenshot());
      await page.evaluate(() => window.arenaLab.advance(90));
      expect(await page.evaluate(() => window.arenaLab.match.fighters[0].health)).toBe(0);
      proof.push({ mode, side, ...falling, fallKO: true });
    }
  }
  await writeFile(`${out}/clover-central-resultados.json`, JSON.stringify(proof, null, 2));
});
