import type { Fighter, Match } from "../engine/combat";
import { registerArenaSheet } from "./arena-registration";
import { rikaStageBusy } from "../engine/yuta-rika";

/** Intro uses the same faithful companion body, independently of combat commands. */
export function drawYutaEntrance(
  c: CanvasRenderingContext2D,
  f: Fighter,
  image?: HTMLImageElement,
) {
  if (
    f.data.id !== "yuta" ||
    f.match?.phase !== "intro" ||
    f.state !== "entrance" ||
    !image?.complete ||
    !image.naturalWidth
  )
    return;
  const age = f.stateFrame - 55;
  if (age < 0 || age > 78) return;
  const opacity = Math.min(1, age / 16, (78 - age) / 20),
    cells = registerArenaSheet(image, 6, 4),
    frame = Math.min(5, Math.floor(age / 6)),
    cel = cells[age < 36 ? 0 : 1][age < 36 ? frame : Math.floor(age / 9) % 6],
    scale = 185 / cells[1][0].height;
  c.save();
  c.globalAlpha = opacity;
  c.translate(Math.round(f.x - f.facing * 65), Math.round(f.y - 20));
  c.scale(f.facing, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(
    cel.image,
    -cel.pivot * scale,
    -cel.height * scale,
    cel.width * scale,
    cel.height * scale,
  );
  c.restore();
}

export function drawRika(
  c: CanvasRenderingContext2D,
  f: Fighter,
  image?: HTMLImageElement,
) {
  const r = f.yuta?.rika;
  if (
    !r ||
    r.phase === "hidden" ||
    f.match?.phase !== "fight" || rikaStageBusy(f.match) ||
    !image?.complete ||
    !image.naturalWidth
  )
    return;
  let row = 1,
    frame = 0,
    opacity = 1;
  if (r.phase === "emerging") {
    row = 0;
    frame = Math.min(5, Math.floor(r.tick / 2));
    opacity = Math.min(1, r.tick / 5);
  } else if (r.phase === "preparing") {
    row = r.command === "grab" ? 3 : 2;
    frame = r.tick < 5 ? 0 : 1;
  } else if (r.phase === "attacking" || r.phase === "intercepting") {
    row = 2;
    frame = r.tick < 4 ? 3 : 4;
  } else if (r.phase === "grabbing") {
    row = 3;
    frame = r.holding ? (r.tick < 6 ? 2 : 3) : 1;
  } else if (r.phase === "recovering") {
    row = r.command === "grab" ? 3 : 2;
    frame = r.tick < 8 ? 4 : 5;
  } else if (r.phase === "returning") {
    row = 0;
    frame = Math.max(0, 5 - Math.floor(r.tick / 2));
    opacity = 1 - r.tick / 20;
  } else {
    frame = Math.floor(r.tick / 3) % 6;
    opacity = Math.max(0, 0.4 - r.tick * 0.05);
  }
  const cells = registerArenaSheet(image, 6, 4),
    cel = cells[row][frame],
    scale = 165 / cells[1][0].height;
  c.save();
  c.translate(Math.round(r.x), Math.round(r.y));
  c.scale(r.facing, 1);
  c.globalAlpha = opacity;
  c.imageSmoothingEnabled = false;
  c.drawImage(
    cel.image,
    -Math.round(cel.pivot * scale),
    -Math.round(cel.height * scale),
    Math.round(cel.width * scale),
    Math.round(cel.height * scale),
  );
  c.restore();
}

/** Pixel-stepped cursed impact sparks; no energy or impact atlas is sampled. */
export function drawYutaImpacts(c: CanvasRenderingContext2D, match: Match) {
  for (const e of match.events) {
    if (!e.yuta) continue;
    const age = (e.total ?? 16) - e.life,
      p = Math.min(1, age / 16),
      size = e.yuta.kind === "rika" ? 38 : 26;
    c.save();
    c.translate(Math.round(e.x), Math.round(e.y));
    c.globalAlpha = 1 - p;
    c.strokeStyle = e.blocked ? "#e7dfb4" : "#c8b4ff";
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = (i * Math.PI) / 6,
        r = size * (0.25 + p * 0.8) * (i % 2 ? 0.65 : 1),
        x = Math.round((Math.cos(a) * r) / 2) * 2,
        y = Math.round((Math.sin(a) * r) / 2) * 2;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
    if (!e.blocked)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + (e.yuta.kind === "rika" ? 0.2 : 0),
          r = size * (0.3 + p),
          x = Math.round((Math.cos(a) * r) / 2) * 2,
          y = Math.round((Math.sin(a) * r) / 2) * 2;
        c.fillStyle = i % 2 ? "#eee8ff" : "#8e70dc";
        c.fillRect(x, y, age < 7 ? 4 : 2, age < 7 ? 4 : 2);
      }
    c.restore();
  }
}
