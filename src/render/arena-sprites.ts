export type EventImages = ReadonlyMap<string, HTMLImageElement>;
type Crop = { x: number; y: number; w: number; h: number };
const cache = new WeakMap<HTMLImageElement, Map<string, Crop[]>>();
function crops(image: HTMLImageElement, columns = 4, rows = 2): Crop[] {
  let grids = cache.get(image); if (!grids) { grids = new Map(); cache.set(image, grids); }
  const key = `${columns}:${rows}`, existing = grids.get(key); if (existing) return existing;
  const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const c = canvas.getContext("2d", { willReadFrequently: true })!; c.drawImage(image, 0, 0);
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
  const frames = Array.from({ length: columns * rows }, (_, f) => {
    const left = Math.round(f % columns * canvas.width / columns), top = Math.round(Math.floor(f / columns) * canvas.height / rows);
    const right = Math.round((f % columns + 1) * canvas.width / columns), bottom = Math.round((Math.floor(f / columns) + 1) * canvas.height / rows);
    let x0 = right, y0 = bottom, x1 = left, y1 = top;
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] < 40) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return x1 >= x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: left, y: top, w: right - left, h: bottom - top };
  });
  grids.set(key, frames); return frames;
}
export function drawArenaSprite(c: CanvasRenderingContext2D, images: EventImages | undefined, id: string, frame: number, x: number, y: number,
  width: number, height = width, flip = false, rotation = 0, anchor = 1, anchorX = .5, grid = { columns: 4, rows: 2 }) {
  const image = images?.get(`arenas/events/${id}.png`); if (!image?.complete || !image.naturalWidth) return;
  const box = crops(image, grid.columns, grid.rows)[Math.max(0, Math.min(grid.columns * grid.rows - 1, Math.floor(frame)))], scale = Math.min(width / box.w, height / box.h);
  const w = Math.round(box.w * scale), h = Math.round(box.h * scale);
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(rotation); c.scale(flip ? -1 : 1, 1); c.imageSmoothingEnabled = false;
  c.drawImage(image, box.x, box.y, box.w, box.h, -Math.round(w * anchorX), -Math.round(h * anchor), w, h); c.restore();
}
