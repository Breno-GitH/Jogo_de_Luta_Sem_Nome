import { registerArenaSheet } from "./arena-registration";

const cache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const layouts: Record<
  string,
  { rows: number; reference: number; target: number }
> = {
  "johnny/movement-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/combat-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/reactions-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/air-v1.png": { rows: 4, reference: 174, target: 74 },
  "johnny/gyro-v1.png": { rows: 5, reference: 216, target: 135 },
  "johnny/tea-v1.png": { rows: 2, reference: 235, target: 74 },
  "johnny/gyro-v2.png": { rows: 5, reference: 216, target: 135 },
  "johnny/tea-v2.png": { rows: 2, reference: 235, target: 74 },
  "johnny/specials-v2.png": { rows: 4, reference: 185, target: 74 },
  "johnny/portals-v2.png": { rows: 2, reference: 286, target: 74 },
  "johnny/crossfire-v2.png": { rows: 1, reference: 310, target: 74 },
  "johnny/tusk-act1-v2.png": { rows: 3, reference: 265, target: 55 },
  "johnny/tusk-act2-v2.png": { rows: 3, reference: 272, target: 76 },
  "johnny/tusk-act3-v2.png": { rows: 3, reference: 275, target: 112 },
  "johnny/tusk-act4-v2.png": { rows: 4, reference: 240, target: 190 },
};
/** Load-time alpha registration; cels share a pivot, without rotating or stretching body parts. */
export function prepareJohnnySheet(name: string, image: HTMLImageElement) {
  const layout = layouts[name];
  if (!layout) return;
  const found = cache.get(image);
  if (found) return found;
  const rows = registerArenaSheet(image, 6, layout.rows),
    atlas = document.createElement("canvas");
  atlas.width = 1536;
  atlas.height = 256 * layout.rows;
  const c = atlas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  rows.forEach((row, y) =>
    row.forEach((cel, x) => {
      const scale =
        name.includes("tea") && y === 1
          ? 135 / 442
          : layout.target / layout.reference;
      c.save();
      c.beginPath();
      c.rect(x * 256, y * 256, 256, 256);
      c.clip();
      c.drawImage(
        cel.image,
        x * 256 + 128 - Math.round(cel.pivot * scale),
        y * 256 + 224 - Math.round(cel.height * scale),
        Math.round(cel.width * scale),
        Math.round(cel.height * scale),
      );
      c.restore();
    }),
  );
  cache.set(image, atlas);
  return atlas;
}
