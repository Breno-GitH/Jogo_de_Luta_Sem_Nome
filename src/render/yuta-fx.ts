import type { Fighter } from "../engine/combat";
import { registerArenaSheet } from "./arena-registration";

/** Cosmetic first meeting; the companion gains command-driven combat states in stage two. */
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
