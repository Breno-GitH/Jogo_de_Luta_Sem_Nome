import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const out = "docs/arenas/evidencias/npcs";
test("NPC atlases have complete motion cels, bounded actions, shared freeze and real in-game recordings", async ({ page }) => {
  test.setTimeout(240000); await mkdir(out, { recursive: true });
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await page.evaluate(() => window.arenaLab.pause());
  const atlas = await page.evaluate(async () => {
    const { drawNpcFrame, npcMotionSheets } = await import("/src/render/npc-motion.ts");
    const images = new Map(), results = [];
    for (const path of npcMotionSheets) {
      const image = new Image(); image.src = `./../sprites/${path}`; await image.decode(); images.set(path, image);
      const id = path.split("/").at(-1).replace(".png", ""), actors = id === "budokai-public-motion" ? 2 : 4;
      const contact = document.createElement("canvas"); contact.width = 1280; contact.height = actors * 170;
      const ctx = contact.getContext("2d"); ctx.fillStyle = "#39474f"; ctx.fillRect(0, 0, contact.width, contact.height);
      for (let actor = 0; actor < actors; actor++) {
        const hashes = new Set(), boxes = [];
        for (let frame = 0; frame < 8; frame++) {
          const cel = document.createElement("canvas"); cel.width = 160; cel.height = 160;
          const c = cel.getContext("2d", { willReadFrequently: true });
          drawNpcFrame(c, images, id, actor, frame, 80, 154, id === "budokai-public-motion" && actor === 0 ? 50 : 120, false, 4, 150);
          const data = c.getImageData(0, 0, 160, 160).data; let hash = 2166136261, pixels = 0, top = 160, bottom = 0;
          for (let n = 0; n < data.length; n += 4) {
            if (data[n + 3] < 128) continue;
            pixels++; top = Math.min(top, Math.floor(n / 4 / 160)); bottom = Math.max(bottom, Math.floor(n / 4 / 160));
            hash = Math.imul(hash ^ data[n] ^ data[n+1] << 8 ^ data[n+2] << 16 ^ n, 16777619);
          }
          hashes.add(hash); boxes.push({ frame, pixels, top, bottom });
          ctx.drawImage(cel, frame * 160, actor * 170); ctx.fillStyle = "#e9e5d7"; ctx.font = "11px monospace"; ctx.fillText(`${actor}:${frame}`, frame * 160 + 4, actor * 170 + 166);
        }
        results.push({ id, actor, distinctFrames: hashes.size, boxes });
      }
      results.push({ id, contact: contact.toDataURL("image/png").split(",")[1] });
    }
    return results;
  });
  for (const item of atlas) {
    if (item.contact) { await writeFile(`${out}/${item.id}.png`, Buffer.from(item.contact, "base64")); delete item.contact; }
    else { expect(item.distinctFrames, `${item.id}:${item.actor}`).toBeGreaterThanOrEqual(6); for (const box of item.boxes) { expect(box.pixels).toBeGreaterThan(150); expect(box.top).toBeGreaterThan(0); expect(box.bottom).toBeLessThan(159); } }
  }
  const proof = [];
  for (const id of ["dojo", "budokai", "cairo", "enies", "anteiku", "undertown", "godvalley", "clover"]) {
    await page.evaluate(id => { const lab = window.arenaLab; lab.reset(id, "dio"); lab.advance(150); }, id);
    await writeFile(`${out}/${id}-movimento.png`, await page.locator("canvas").first().screenshot());
    const frozen = await page.evaluate(() => {
      const lab = window.arenaLab, m = lab.match; const before = JSON.stringify(m.arena); lab.renderer.draw(m);
      const readOnly = before === JSON.stringify(m.arena), tick = m.arena.tick; m.temporal.activate(0); lab.advance(45);
      const stopped = tick === m.arena.tick; m.temporal.finish(); lab.advance(1); return { readOnly, stopped, resumed: m.arena.tick === tick + 1 };
    });
    expect(frozen).toEqual({ readOnly: true, stopped: true, resumed: true }); proof.push({ id, ...frozen });
    const video = await page.evaluate(async () => {
      const lab = window.arenaLab, stream = document.querySelector("canvas").captureStream(24), chunks = [];
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" }); recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const done = new Promise(resolve => recorder.onstop = () => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.readAsDataURL(new Blob(chunks, { type: "video/webm" })); stream.getTracks().forEach(t => t.stop()); });
      recorder.start();
      for (let tick = 0; tick < 480; tick += 4) { if (tick === 96) lab.event(); lab.advance(4); await new Promise(r => setTimeout(r, 32)); }
      recorder.stop(); return done;
    });
    await writeFile(`${out}/${id}-rotina-reacao.webm`, Buffer.from(video, "base64"));
    await writeFile(`${out}/${id}-reacao.png`, await page.locator("canvas").first().screenshot());
  }
  expect(errors).toEqual([]); await writeFile(`${out}/resultados.json`, JSON.stringify({ atlas, proof, errors }, null, 2));
});
