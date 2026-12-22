/** Isolate complete bodies from packed atlas rows; never draw neighbouring fragments. */
export interface ArenaCel {
  image: HTMLCanvasElement;
  width: number;
  height: number;
  pivot: number;
  source: { x: number; y: number; w: number; h: number };
}
const registered = new WeakMap<HTMLImageElement, Map<string, ArenaCel[][]>>();
const preparationCosts = new WeakMap<HTMLImageElement, number>();
export const arenaRegistrationCost = (image: HTMLImageElement) => preparationCosts.get(image) ?? 0;
export function registerArenaSheet(
  image: HTMLImageElement,
  columns: number,
  rows: number,
  cacheResult = true,
): ArenaCel[][] {
  let grids = registered.get(image);
  if (!grids) {
    grids = new Map();
    if(cacheResult) registered.set(image, grids);
  }
  const key = `${columns}:${rows}`,
    found = cacheResult ? grids.get(key) : undefined;
  if (found) return found;
  const started = performance.now();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(image, 0, 0);
  const { width, height } = canvas,
    pixels = c.getImageData(0, 0, width, height).data;
  const projection = new Int32Array(height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (pixels[(y * width + x) * 4 + 3] >= 128) projection[y]++;
  const cuts = [0];
  for (let row = 1; row < rows; row++) {
    const expected = (row * height) / rows,
      reach = (height / rows) * 0.28;
    let best = Math.round(expected),
      cost = Infinity;
    for (
      let y = Math.max(cuts[row - 1] + 1, Math.floor(expected - reach));
      y < Math.min(height, expected + reach);
      y++
    ) {
      // A real transparent gutter wins over an equal-height grid cutting off boots or hats.
      const score = projection[y] + Math.abs(y - expected) * 0.015;
      if (score < cost) {
        cost = score;
        best = y;
      }
    }
    cuts.push(best);
  }
  cuts.push(height);
  const result = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, col) => {
      const slot = width / columns,
        padding = Math.ceil(slot * 0.18),
        left = Math.max(0, Math.floor(col * slot) - padding),
        right = Math.min(width, Math.ceil((col + 1) * slot) + padding),
        top = cuts[row],
        bottom = cuts[row + 1],
        w = right - left,
        h = bottom - top,
        labels = new Int32Array(w * h),
        queue = new Int32Array(w * h);
      let serial = 0,
        largest = 0,
        count = 0;
      for (let start = 0; start < w * h; start++) {
        if (
          labels[start] ||
          pixels[
            ((top + Math.floor(start / w)) * width + left + (start % w)) * 4 + 3
          ] < 128
        )
          continue;
        serial++;
        let head = 0,
          tail = 1;
        queue[0] = start;
        labels[start] = serial;
        while (head < tail) {
          const k = queue[head++],
            x = k % w,
            y = Math.floor(k / w);
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx,
                yy = y + dy,
                n = yy * w + xx;
              if (xx < 0 || xx >= w || yy < 0 || yy >= h || labels[n]) continue;
              if (pixels[((top + yy) * width + left + xx) * 4 + 3] >= 128) {
                labels[n] = serial;
                queue[tail++] = n;
              }
            }
        }
        if (tail > count) {
          largest = serial;
          count = tail;
        }
      }
      let x0 = w,
        y0 = h,
        x1 = 0,
        y1 = 0;
      const mask = new Uint8Array(w * h);
      for (let k = 0; k < labels.length; k++)
        if (labels[k] === largest && largest) {
          const x = k % w,
            y = Math.floor(k / w);
          // Retain one antialiased contour pixel, but no separate scraps from the next pose.
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx,
                yy = y + dy;
              if (
                xx < 0 ||
                xx >= w ||
                yy < 0 ||
                yy >= h ||
                pixels[((top + yy) * width + left + xx) * 4 + 3] < 24
              )
                continue;
              mask[yy * w + xx] = 1;
              x0 = Math.min(x0, xx);
              y0 = Math.min(y0, yy);
              x1 = Math.max(x1, xx);
              y1 = Math.max(y1, yy);
            }
        }
      if (!count) x0 = y0 = x1 = y1 = 0;
      const body = document.createElement("canvas");
      body.width = x1 - x0 + 1;
      body.height = y1 - y0 + 1;
      const bc = body.getContext("2d")!,
        clean = bc.createImageData(body.width, body.height);
      let pivotSum = 0,
        pivotCount = 0;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          if (!mask[y * w + x]) continue;
          const from = ((top + y) * width + left + x) * 4,
            to = ((y - y0) * body.width + x - x0) * 4;
          clean.data[to] = pixels[from];
          clean.data[to + 1] = pixels[from + 1];
          clean.data[to + 2] = pixels[from + 2];
          clean.data[to + 3] = pixels[from + 3];
          if (y > y1 - body.height * 0.22 && pixels[from + 3] >= 128) {
            pivotSum += x - x0;
            pivotCount++;
          }
        }
      bc.putImageData(clean, 0, 0);
      return {
        image: body,
        width: body.width,
        height: body.height,
        pivot: pivotCount ? pivotSum / pivotCount : body.width / 2,
        source: { x: left + x0, y: top + y0, w: body.width, h: body.height },
      };
    }),
  );
  if(cacheResult) grids.set(key, result);
  preparationCosts.set(image, performance.now() - started);
  return result;
}
export function drawRegisteredPerson(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  rows: number,
  row: number,
  frame: number,
  x: number,
  y: number,
  height: number,
  flip = false,
  idle = 1,
) {
  if (!image.complete || !image.naturalWidth) return;
  const cells = registerArenaSheet(image, 8, rows)[row];
  if (!cells) return;
  const cel = cells[Math.max(0, Math.min(7, Math.floor(frame)))],
    scale = height / Math.max(1, cells[idle].height);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(flip ? -1 : 1, 1);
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
