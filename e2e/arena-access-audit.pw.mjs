import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out =
  process.env.MSFD_ACCESS_EVIDENCE_DIR ??
  "docs/arenas/evidencias/auditoria-passagens-npcs";
const routes = [
  ["dojo", "west", "hall", 1200, 1, 66],
  ["dojo", "hall", "west", 80, -1, 66],
  ["dojo", "hall", "veranda", 1200, 1, 66],
  ["dojo", "veranda", "hall", 80, -1, 66],
  ["dojo", "veranda", "garden", 1200, 1, 66],
  ["dojo", "garden", "veranda", 80, -1, 66],
  ["cairo", "mansion", "street", 1185, 1, 100],
  ["cairo", "street", "mansion", 95, -1, 100],
  ["cairo", "street", "viaduct", 1185, 1, 100],
  ["cairo", "viaduct", "street", 95, -1, 100],
  ["godvalley", "island", "port", 1160, 1, 90],
  ["godvalley", "port", "island", 120, -1, 90],
  ["godvalley", "port", "deck", 1150, 1, 90],
  ["godvalley", "deck", "port", 120, -1, 90],
  ["godvalley", "deck", "hold", 1040, 1, 90],
  ["godvalley", "hold", "deck", 1110, 1, 90],
  ["anteiku", "street", "cafe", 425, 1, 84],
  ["anteiku", "cafe", "street", 1225, 1, 84],
  ["undertown", "market", "smoothy", 1160, 1, 156],
  ["undertown", "smoothy", "market", 1160, 1, 156],
];
async function open(page) {
  await mkdir(out, { recursive: true });
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 180000 },
  );
  await page.evaluate(() => window.arenaLab.pause());
}
const shot = (page, name) =>
  page
    .locator("canvas")
    .first()
    .screenshot({ path: `${out}/${name}.png` });
test("all twenty directed connections use actual combat recoil with no interaction chord", async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const proof = [];
  for (const [id, from, to, x, dir, duration] of routes) {
    const result = await page.evaluate(
      ({ id, from, x, dir }) => {
        const l = window.arenaLab;
        l.reset(id, "samurai", "goku");
        const m = l.match,
          a = m.arena;
        a.nextEventAt = 1e9;
        if (a.assists) a.assists.nextAt = 1e9;
        if (a.dojo) a.dojo.room = from;
        if (a.cairo) a.cairo.area = from;
        if (a.anteiku) a.anteiku.area = from;
        if (a.ben) a.ben.area = from;
        if (a.god) {
          a.god.area = from;
          a.level = from === "island" ? 0 : 1;
        }
        m.fighters[0].x = x - dir * 85;
        m.fighters[1].x = x;
        m.fighters[0].facing = dir;
        m.fighters[1].facing = -dir;
        const travel = () =>
          a.dojo?.transition ??
          a.cairo?.travel ??
          a.god?.transition ??
          a.anteiku?.travel ??
          a.ben?.lift;
        l.advance(1, { direction: 0, down: false, pressed: ["heavy"] });
        for (let n = 0; n < 120 && !travel(); n++) l.advance(1);
        if (!travel()) throw Error("No recoil route " + id + "/" + from);
        return {
          hp: m.fighters.map((f) => f.health),
          bars: m.fighters.map((f) => f.meter),
          score: [...m.wins],
          round: m.round,
          timer: m.timer,
        };
      },
      { id, from, x, dir },
    );
    expect(result.hp[1]).toBeLessThan(1000);
    await page.evaluate(() => window.arenaLab.advance(22));
    if (!proof.some((p) => p.id === id)) await shot(page, `${id}-arremesso`);
    const final = await page.evaluate((duration) => {
      const l = window.arenaLab;
      l.advance(duration - 22);
      const m = l.match,
        a = m.arena;
      return {
        area:
          a.dojo?.room ??
          a.cairo?.area ??
          a.god?.area ??
          a.anteiku?.area ??
          a.ben?.area,
        hp: m.fighters.map((f) => f.health),
        bars: m.fighters.map((f) => f.meter),
        score: [...m.wins],
        round: m.round,
        timer: m.timer,
        released: m.fighters.every(
          (f) => !f.stun && !f.hitLaunch && f.y === 580,
        ),
        coverage: l.coverageScene({ x: 640, y: 360, scale: 0.7 }),
      };
    }, duration);
    expect(final).toEqual({
      area: to,
      ...result,
      released: true,
      coverage: { transparent: 0 },
    });
    if (!proof.some((p) => p.id === id)) await shot(page, `${id}-chegada`);
    proof.push({ id, from, to, ...final });
  }
  expect(errors).toEqual([]);
  await writeFile(
    `${out}/vinte-ligacoes.json`,
    JSON.stringify({ proof, errors }, null, 2),
  );
});
test("audits full atlas silhouettes, crowd occlusion and all six Budokai intervention poses", async ({
  page,
}) => {
  test.setTimeout(300000);
  await open(page);
  const proof = [];
  for (const [sheet, rows] of [
    ["assist-crane", 2],
    ["assist-masters", 2],
    ["assist-rivals", 2],
    ["assist-demon", 2],
    ["assist-horus", 2],
    ["assist-cream", 2],
    ["assist-emerald", 2],
    ["assist-fool", 2],
    ["assist-chariot", 2],
    ["assist-crusaders", 2],
    ["budokai-crowd", 4],
    ["budokai-announcer", 2],
    ["budokai-earth-npcs", 3],
  ]) {
    const selectedRows =
      sheet === "assist-rivals"
        ? [1]
        : sheet === "assist-demon"
          ? [0]
          : Array.from({ length: rows }, (_, i) => i);
    const result = await page.evaluate(
      ({ sheet, rows, selectedRows }) =>
        window.arenaLab.npcAudit(sheet, rows, selectedRows),
      { sheet, rows, selectedRows },
    );
    expect(result.frames).toHaveLength(selectedRows.length * 8);
    expect(result.frames.every((c) => c.w > 10 && c.h > 10)).toBe(true);
    if (sheet === "assist-crane") {
      expect(result.frames[0].y + result.frames[0].h).toBeGreaterThan(
        result.height / 2,
      );
      expect(result.frames[2].x + result.frames[2].w).toBeGreaterThan(
        (result.width * 3) / 8,
      );
    }
    await writeFile(
      `${out}/recortes-${sheet}.png`,
      Buffer.from(result.image.split(",")[1], "base64"),
    );
    const { image, ...stats } = result;
    proof.push({ sheet, ...stats });
  }
  for (const id of [
    "tien-kikoho",
    "chiaotzu-psi",
    "jackie-thunder",
    "nam-dive",
    "yamcha-fang",
    "piccolo-blast",
  ]) {
    await page.evaluate((id) => {
      const l = window.arenaLab;
      l.reset("budokai", "goku", "samurai");
      l.assist(id);
      l.advance(l.assistInfo().attackAt - 20);
    }, id);
    await shot(page, `${id}-preparo`);
    await page.evaluate(() => window.arenaLab.advance(48));
    await shot(page, `${id}-ataque`);
  }
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("budokai", "goku", "samurai");
    l.advance(1);
  });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-camera-zoom", String(2 / 3));
  await shot(page, "budokai-arquibancadas-enquadramento-completo");
  await writeFile(`${out}/recortes.json`, JSON.stringify(proof, null, 2));
});
