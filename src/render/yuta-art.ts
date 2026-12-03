import { registerArenaSheet } from "./arena-registration";
import { yutaSheetLayout } from "./yuta-animations";

const cache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
/** Register and cut out original body cels once at loading; no image allocation during combat. */
export function prepareYutaSheet(name: string, image: HTMLImageElement) {
  const layout = yutaSheetLayout[name];
  if (!layout || !image.complete || !image.naturalWidth) return undefined;
  const existing = cache.get(image);
  if (existing) return existing;
  const cells = registerArenaSheet(image, 6, layout.rows),
    atlas = document.createElement("canvas"),
    scale = 130 / layout.reference;
  atlas.width = 256 * 6;
  atlas.height = 256 * layout.rows;
  const c = atlas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  cells.forEach((row, y) =>
    row.forEach((cel, x) => {
      const lift = layout.airborne
        ? 14
        : name.includes("reactions") && y === 1 && x > 0 && x < 5
          ? 12
          : 0;
      c.save();
      // A dedicated cell clip protects adjacent cels even during wide cuts or falls.
      c.beginPath();
      c.rect(x * 256, y * 256, 256, 256);
      c.clip();
      c.drawImage(
        cel.image,
        x * 256 +
          (name.includes("acrobatics") || name.includes("extreme-body")
            ? Math.max(
                4,
                Math.min(
                  128 - Math.round(cel.pivot * scale),
                  252 - Math.round(cel.width * scale),
                ),
              )
            : 128 - Math.round(cel.pivot * scale)),
        y * 256 + 224 - lift - Math.round(cel.height * scale),
        Math.round(cel.width * scale),
        Math.round(cel.height * scale),
      );
      c.restore();
    }),
  );
  cache.set(image, atlas);
  return atlas;
}
