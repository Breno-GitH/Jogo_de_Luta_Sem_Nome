import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { build } from "esbuild";
import { resolve } from "node:path";
const bundled = await build({
  stdin: {
    contents:
      'export {prepareYutaSheet} from "./src/render/yuta-art"; export {yutaSheetLayout} from "./src/render/yuta-animations";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
  globalName: "YutaArt",
  platform: "browser",
});
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--no-proxy-server"],
});
try {
  const page = await browser.newPage();
  await page.route("http://msfd-art.local/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.startsWith("/sprites/yuta/")) {
      const path = resolve("public", pathname.slice(1));
      if (!path.startsWith(resolve("public/sprites/yuta") + "\\"))
        throw Error("Outside Yuta assets");
      return route.fulfill({ path });
    }
    return route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Yuta atlas registration</title>",
    });
  });
  await page.goto("http://msfd-art.local/", { waitUntil: "domcontentloaded" });
  await page.addScriptTag({ content: bundled.outputFiles[0].text });
  const result = await page.evaluate(async () => {
    const { prepareYutaSheet, yutaSheetLayout } = window.YutaArt;
    const proof = document.createElement("canvas");
    proof.width = 1536;
    proof.height = 256 * Object.keys(yutaSheetLayout).length;
    const c = proof.getContext("2d");
    c.fillStyle = "#233447";
    c.fillRect(0, 0, proof.width, proof.height);
    const metrics = [];
    let row = 0,
      base;
    for (const [name, layout] of Object.entries(yutaSheetLayout)) {
      const im = new Image();
      im.src = "/sprites/" + name;
      await im.decode();
      const atlas = prepareYutaSheet(name, im);
      for (let n = 0; n < 6; n++)
        c.drawImage(atlas, n * 256, 0, 256, 256, n * 256, row * 256, 256, 256);
      if (name === "yuta/movement-v3.png") {
        const single = document.createElement("canvas");
        single.width = single.height = 256;
        single
          .getContext("2d")
          .drawImage(atlas, 0, 0, 256, 256, 0, 0, 256, 256);
        base = single.toDataURL();
      }
      const d = atlas
        .getContext("2d")
        .getImageData(0, 0, atlas.width, atlas.height).data;
      for (let r = 0; r < layout.rows; r++)
        for (let col = 0; col < 6; col++) {
          let x0 = 256,
            y0 = 256,
            x1 = 0,
            y1 = 0,
            count = 0,
            edge = 0;
          for (let y = 0; y < 256; y++)
            for (let x = 0; x < 256; x++)
              if (
                d[((r * 256 + y) * atlas.width + col * 256 + x) * 4 + 3] > 24
              ) {
                count++;
                x0 = Math.min(x0, x);
                y0 = Math.min(y0, y);
                x1 = Math.max(x1, x);
                y1 = Math.max(y1, y);
                if (!x || x === 255 || !y || y === 255) edge++;
              }
          metrics.push({
            name,
            frame: r * 6 + col,
            count,
            x0,
            y0,
            x1,
            y1,
            edge,
          });
        }
      c.fillStyle = "#f7daa0";
      c.font = "14px monospace";
      c.fillText(name, 12, row * 256 + 20);
      row++;
    }
    return { base, proof: proof.toDataURL(), metrics };
  });
  mkdirSync("docs/characters/yuta/evidence/base", { recursive: true });
  for (const [path, data] of [
    ["public/sprites/yuta/base.png", result.base],
    ["docs/characters/yuta/evidence/base/registered-cels.png", result.proof],
  ])
    writeFileSync(path, Buffer.from(data.split(",")[1], "base64"));
  writeFileSync(
    "docs/characters/yuta/evidence/base/registration.json",
    JSON.stringify(result.metrics, null, 2) + "\n",
  );
  const bad = result.metrics.filter((m) => m.edge || m.count < 100);
  console.log(
    JSON.stringify({
      cels: result.metrics.length,
      clipped: bad,
      base: "public/sprites/yuta/base.png",
    }),
  );
  if (bad.length) process.exitCode = 1;
} finally {
  await browser.close();
}
