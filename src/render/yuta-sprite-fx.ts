import type { Fighter, Match } from "../engine/combat";
import { yutaNormals, type YutaNormalId } from "../engine/yuta-normals";
import { yutaTechniques } from "../engine/yuta-specials";

const cache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
/** Fixed FX cells keep disconnected streaks; body silhouette registration would delete them. */
export function prepareYutaEffects(image: HTMLImageElement, rows = 6) {
  if (!image.complete || !image.naturalWidth) return;
  const existing = cache.get(image);
  if (existing) return existing;
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0);
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  // Suppress low-alpha generation haze while retaining every detached pixel-art fragment.
  for (let i = 3; i < pixels.data.length; i += 4)
    if (pixels.data[i] < 96) pixels.data[i] = 0;
  c.putImageData(pixels, 0, 0);
  const atlas = document.createElement("canvas"),
    a = atlas.getContext("2d")!;
  atlas.width = 1536;
  atlas.height = rows * 256;
  a.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < 6; x++)
      a.drawImage(
        canvas,
        (x * canvas.width) / 6,
        (y * canvas.height) / rows,
        canvas.width / 6,
        canvas.height / rows,
        x * 256,
        y * 256,
        256,
        256,
      );
  cache.set(image, atlas);
  return atlas;
}
export function yutaEffectCel(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  row: number,
  frame: number,
  x: number,
  y: number,
  w: number,
  h: number,
  facing = 1,
  alpha = 1,
  rows = 6,
) {
  if (!image) return;
  const atlas = prepareYutaEffects(image, rows);
  if (!atlas) return;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(facing, 1);
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.drawImage(
    atlas,
    Math.max(0, Math.min(5, frame)) * 256,
    row * 256,
    256,
    256,
    -Math.round(w / 2),
    -Math.round(h / 2),
    Math.round(w),
    Math.round(h),
  );
  c.restore();
}
export function yutaSlashFrame(age: number, active: number) {
  if (age < -2 || age >= active + 8) return;
  return age < 0
    ? age + 2
    : age < active
      ? 2 + Math.min(1, Math.floor(age / Math.max(1, active / 2)))
      : 4 + Math.min(1, Math.floor((age - active) / 4));
}
export function drawYutaSlash(
  c: CanvasRenderingContext2D,
  f: Fighter,
  image?: HTMLImageElement,
) {
  if (!f.yuta || f.state !== "attack" || !f.move || !image) return;
  const normal = yutaNormals[f.moveId as YutaNormalId],
    tech = yutaTechniques[f.moveId];
  if (
    !normal &&
    !tech?.blade &&
    !tech?.windows &&
    f.moveId !== "yutaManifestStrike"
  )
    return;
  let row = 0,
    x = 65,
    y = -65,
    w = 145,
    h = 85,
    start = f.move.startup,
    active = f.move.active;
  if (normal) {
    if (f.moveId === "crouch_heavy" || f.moveId === "air_yutaLift") {
      row = 2;
      x = 53;
      y = -85;
      h = 180;
    } else if (f.moveId.startsWith("crouch")) {
      y = -24;
      h = 60;
    } else if (
      f.moveId === "stand_medium" ||
      (f.moveId.startsWith("air") && !f.moveId.endsWith("light"))
    ) {
      row = 1;
      y = f.moveId.startsWith("air") ? -35 : -70;
      h = 155;
    }
    if (f.moveId.endsWith("heavy")) w += 25;
  } else if (f.moveId === "yutaManifestStrike") {
    row = 1;
    x = 90;
    y = -85;
    w = 245;
    h = 210;
  } else if (f.moveId === "yutaExecution") {
    const hit = tech.windows!.find(
      (v) => f.stateFrame >= v.fromTick - 2 && f.stateFrame < v.toTick + 7,
    );
    if (!hit) return;
    row = hit.id === 0 ? 1 : hit.id === 1 ? 2 : 3;
    start = hit.fromTick;
    active = hit.toTick - hit.fromTick;
    x = 80;
    y = -78;
    w = 220;
    h = 190;
  } else {
    x = 78;
    w = 210;
    h = 110;
    if (f.moveId === "yutaRisingCut" || f.moveId === "yutaRushReturn") {
      row = 2;
      y = -94;
      w = 180;
      h = 205;
    } else if (f.moveId === "yutaRushFinish") {
      row = 1;
      y = -72;
      w = 225;
      h = 200;
    }
  }
  const age = f.stateFrame - start,
    frame = yutaSlashFrame(age, active);
  if (frame === undefined) return;
  yutaEffectCel(
    c,
    image,
    row,
    frame,
    f.x + f.facing * x,
    f.y + y,
    w,
    h,
    f.facing,
    age >= active ? Math.max(0, 1 - (age - active) / 8) : 1,
  );
}
export function drawYutaSpriteImpacts(
  c: CanvasRenderingContext2D,
  match: Match,
  image?: HTMLImageElement,
) {
  if (!image) return;
  for (const e of match.events) {
    if (!e.yuta) continue;
    const total = e.total ?? 16,
      age = total - e.life,
      frame = Math.min(5, Math.floor((age * 6) / total)),
      size = e.yuta.kind === "rika" ? 110 : e.yuta.kind === "sky" ? 96 : 76;
    yutaEffectCel(
      c,
      image,
      e.blocked ? 5 : 4,
      frame,
      e.x,
      e.y,
      size,
      size,
      1,
      Math.min(1, (total - age) / 5),
    );
  }
}
