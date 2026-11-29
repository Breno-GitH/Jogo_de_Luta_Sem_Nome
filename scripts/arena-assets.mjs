import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
const entries = [];
for (const directory of ["arenas", "sprites/arenas/events"]) {
  for (const entry of readdirSync(new URL(`../public/${directory}/`, import.meta.url), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".png")) continue;
    const path = `${directory}/${entry.name}`;
    entries.push([path, createHash("sha256").update(readFileSync(new URL(`../public/${path}`, import.meta.url))).digest("hex").slice(0, 16)]);
  }
}
entries.sort(([a], [b]) => a.localeCompare(b, "en"));
const target = new URL("../src/data/arena-assets.json", import.meta.url), text = JSON.stringify(Object.fromEntries(entries), null, 2) + "\n";
const existing = existsSync(target) ? readFileSync(target, "utf8").replace(/\r\n/g, "\n") : "";
if (process.argv.includes("--check")) { if (existing !== text) { console.error("Atualize os identificadores das artes: node scripts/arena-assets.mjs"); process.exitCode = 1; } }
else if (existing !== text) writeFileSync(target, text);
