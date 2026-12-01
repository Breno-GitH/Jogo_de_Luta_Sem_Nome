import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const out =
  process.env.MSFD_CAIRO_NPC_EVIDENCE_DIR ??
  "docs/arenas/evidencias/cairo-npcs-posicoes";
const cases = [
  ["petshop-ice", "mansion", 0],
  ["petshop-ice", "mansion", 1],
  ["petshop-ice", "mansion", 2],
  ["petshop-dive", "mansion", 0],
  ["petshop-dive", "mansion", 1],
  ["cream-void", "mansion", 0],
  ["cream-void", "mansion", 1],
  ["cream-spiral", "mansion", 2],
  ["emerald-splash", "street", 0],
  ["emerald-net", "street", 1],
  ["emerald-splash", "viaduct", 0],
  ["emerald-net", "viaduct", 1],
  ["star-strike", "viaduct", 0],
  ["star-strike", "viaduct", 1],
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

test("Cairo NPCs follow supported entrances at depth-correct scale and leave zero painted pixels or persistent map changes", async ({
  page,
}) => {
  test.setTimeout(300000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const proof = [];
  for (const [id, area, serial] of cases) {
    const before = await page.evaluate(
      ({ id, area, serial }) => {
        const l = window.arenaLab;
        l.reset("cairo", "goku", "samurai");
        l.cairoArea(area);
        l.match.arena.nextEventAt = 1e6;
        l.match.arena.assists.nextAt = 1e6;
        l.match.arena.assists.serial = serial;
        const map = JSON.stringify({
          objects: l.match.arena.cairo.objects,
          terrain: l.match.arena.terrain,
          saved: l.match.arena.cairo.saved,
        });
        if (l.assistLayerAudit().painted !== 0)
          throw Error("NPC left behind before " + id);
        if (!l.assist(id)) throw Error("Cannot enter " + id);
        l.advance(l.assistInfo().attackAt - 25);
        return {
          map,
          info: l.assistInfo(),
          painted: l.assistLayerAudit().painted,
        };
      },
      { id, area, serial },
    );
    expect(before.painted).toBeGreaterThan(0);
    if (id.startsWith("emerald")) {
      expect(before.info.position).toEqual(
        area === "street" ? { x: 220, y: 315 } : { x: 545, y: 326 },
      );
      expect(before.info.staging.height).toBe(area === "street" ? 104 : 88);
    }
    const selected = serial === 0 || (id === "petshop-ice" && serial === 2);
    if (selected) await shot(page, `${area}-${id}-${serial}-preparo`);
    const attack = await page.evaluate(() => {
      const l = window.arenaLab,
        h = l.assistInfo();
      l.match.fighters[0].x = h.id === "emerald-net" ? h.lane - 75 : h.lane;
      l.advance(25 + Math.floor(h.spec.phases[3] * 0.35));
      return l.assistInfo();
    });
    if (selected) await shot(page, `${area}-${id}-${serial}-ataque`);
    const after = await page.evaluate(() => {
      const l = window.arenaLab,
        h = l.assistInfo();
      l.advance(h.duration - h.age + 1);
      return {
        active: !!l.assistInfo(),
        painted: l.assistLayerAudit().painted,
        bindings: l.match.arena.assists.bindings,
        map: JSON.stringify({
          objects: l.match.arena.cairo.objects,
          terrain: l.match.arena.terrain,
          saved: l.match.arena.cairo.saved,
        }),
      };
    });
    expect(after).toEqual({
      active: false,
      painted: 0,
      bindings: [],
      map: before.map,
    });
    if (
      selected &&
      ["petshop-ice", "cream-void", "emerald-splash", "star-strike"].includes(
        id,
      )
    )
      await shot(page, `${area}-${id}-${serial}-limpo`);
    proof.push({
      id,
      area,
      serial,
      placement: before.info.position,
      staging: before.info.staging,
      attackPosition: attack.position,
      cleanPixels: after.painted,
      unchangedMap: after.map === before.map,
    });
  }
  expect(errors).toEqual([]);
  await writeFile(
    `${out}/posicoes-e-limpeza.json`,
    JSON.stringify({ proof, errors }, null, 2),
  );
});

test("records corrected Cairo entries, physical attacks, flight exits and clean scenery", async ({
  page,
}) => {
  test.setTimeout(240000);
  await open(page);
  const result = await page.evaluate(async () => {
    const l = window.arenaLab,
      canvas = document.querySelector("canvas"),
      stream = canvas.captureStream(24),
      chunks = [];
    const rec = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp8",
    });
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
    for (const [id, area, serial] of [
      ["petshop-ice", "mansion", 2],
      ["petshop-dive", "mansion", 0],
      ["cream-void", "mansion", 1],
      ["cream-spiral", "mansion", 0],
      ["emerald-splash", "street", 0],
      ["emerald-net", "viaduct", 0],
      ["star-strike", "viaduct", 1],
    ]) {
      l.reset("cairo", "goku", "samurai");
      l.cairoArea(area);
      l.match.arena.nextEventAt = 1e6;
      l.match.arena.assists.serial = serial;
      l.assist(id);
      const h = l.assistInfo();
      l.match.fighters[0].x = id === "emerald-net" ? h.lane - 75 : h.lane;
      for (let n = 0; n < h.duration + 8; n += 2) {
        l.advance(2);
        await new Promise((r) => setTimeout(r, 18));
      }
    }
    rec.stop();
    return await done;
  });
  await writeFile(
    `${out}/cairo-entradas-ataques-saidas.webm`,
    Buffer.from(result, "base64"),
  );
});
