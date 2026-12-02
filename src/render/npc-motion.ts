import type { ArenaState } from "../engine/arenas";
import { eventTiming, isArenaEvent } from "../engine/arena-events";
import type { EventImages } from "./arena-sprites";

export const npcMotionSheets = ["arena-human-motion", "arena-civilians-motion", "ben-residents-motion",
  "clover-cast-motion", "clover-defenders-motion", "clover-judges-motion", "clover-waiting-motion", "budokai-public-motion"].map(id => `arenas/events/${id}.png`);
export interface NpcMotion { frame: number; dx: number; returning: boolean; action: "idle" | "walk" | "work" | "react" | "recover" }
const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** A finite reaction holds its final pose, then recovers once. Walk cels only
 * cycle while the actor moves along its assigned, bounded background route. */
export function npcMotion(a: ArenaState, slot: number, span = 38, walks = true): NpcMotion {
  const h = isArenaEvent(a.hazard) ? a.hazard : undefined, direction = slot % 2 ? 1 : -1;
  let age: number | undefined, recovering = false;
  if (h) {
    const timing = eventTiming(a, h), end = Object.values(timing).reduce((n, v) => n + v, 0) - timing.cooldown;
    if (h.age < end) age = h.age;
    else if (h.age - end < 48) { age = h.age - end; recovering = true; }
  } else if (a.reactionUntil > 0) {
    const since = a.tick - a.reactionUntil;
    if (since >= -36 && since < 48) { age = since < 0 ? since + 36 : since; recovering = since >= 0; }
  }
  if (age !== undefined) {
    const p = clamp(age / (recovering ? 48 : 30));
    const frame = recovering ? p < .3 ? 7 : p < .6 ? 6 : p < .85 ? 5 : 0 : p < .25 ? 5 : p < .65 ? 6 : 7;
    return { frame, dx: direction * Math.min(22, span) * (recovering ? 1 - p : p), returning: recovering,
      action: recovering ? "recover" : "react" };
  }
  const t = (a.tick + slot * 97) % (780 + slot % 5 * 31);
  if (!walks) {
    const phase = t - 140;
    return { frame: phase >= 0 && phase < 64 ? [1, 2, 3, 4, 3, 2, 1, 0][Math.floor(phase / 8)] : 0,
      dx: 0, returning: false, action: phase >= 0 && phase < 64 ? "work" : "idle" };
  }
  if (t >= 140 && t < 204) return { frame: 1 + Math.floor((t - 140) / 6) % 4,
    dx: direction * span * (t - 140) / 64, returning: false, action: "walk" };
  if (t >= 440 && t < 504) return { frame: 1 + Math.floor((t - 440) / 6) % 4,
    dx: direction * span * (1 - (t - 440) / 64), returning: true, action: "walk" };
  return { frame: 0, dx: t >= 204 && t < 440 ? direction * span : 0, returning: false, action: "idle" };
}

interface Cel { x: number; y: number; w: number; h: number; center: number; bottom: number; top: number; width: number }
interface Registration { height: number; cels: Cel[]; widest: number }
// Authored sheets have transparent gutters rather than perfectly equal row
// heights. Register their actual gutters so hats, hair and feet are not cut.
const atlasRows: Record<string, number[]> = {
  "arena-civilians-motion": [0, 213, 438, 660, 887],
  "arena-human-motion": [0, 196, 422, 662, 887],
  "ben-residents-motion": [0, 211, 439, 667, 887],
  "budokai-public-motion": [0, 186, 406, 658, 887],
  "clover-cast-motion": [0, 188, 404, 626, 887],
  "clover-defenders-motion": [0, 219, 437, 661, 887],
  "clover-judges-motion": [0, 216, 438, 658, 887],
  "clover-waiting-motion": [0, 214, 437, 660, 887],
};
const registrations = new WeakMap<HTMLImageElement, Map<string, Registration>>();
const pixels = new WeakMap<HTMLImageElement, Uint8ClampedArray>();
function registration(image: HTMLImageElement, actor: number, sheet: string): Registration {
  let cache = registrations.get(image); if (!cache) { cache = new Map(); registrations.set(image, cache); }
  const key = `${actor}:${sheet}`, existing = cache.get(key); if (existing) return existing;
  let data = pixels.get(image);
  if (!data) {
    const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const c = canvas.getContext("2d", { willReadFrequently: true })!; c.drawImage(image, 0, 0);
    data = c.getImageData(0, 0, canvas.width, canvas.height).data; pixels.set(image, data);
  }
  const columns = sheet === "budokai-public-motion" ? 4 : 8, cw = image.naturalWidth / columns;
  const cuts = atlasRows[sheet].map(y => Math.round(y / 887 * image.naturalHeight));
  const cels = Array.from({length: 8}, (_, frame) => {
    const row = actor * 8 / columns + Math.floor(frame / columns);
    const x0 = Math.round(frame % columns * cw), y0 = cuts[row], ch = cuts[row + 1] - y0;
    let top = ch, bottom = 0, left = cw, right = 0;
    for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < Math.round(x0 + cw); x++) {
      if (data[(y * image.naturalWidth + x) * 4 + 3] < 128) continue;
      top = Math.min(top, y - y0); bottom = Math.max(bottom, y - y0); left = Math.min(left, x - x0); right = Math.max(right, x - x0);
    }
    return { x: x0, y: y0, w: cw, h: ch, center: (left + right) / 2, top, bottom: bottom + 1, width: right - left + 1 };
  });
  const result = { height: Math.max(1, cels[0].bottom - cels[0].top), cels, widest: Math.max(1, ...cels.map(b => b.width)) };
  cache.set(key, result); return result;
}
export function prepareNpcMotion(images: EventImages) {
  for (const path of npcMotionSheets) {
    const image = images.get(path); if (!image?.complete || !image.naturalWidth) continue;
    const publicSheet = path.includes("budokai-public-motion");
    for (let actor = 0; actor < (publicSheet ? 2 : 4); actor++) registration(image, actor, path.split("/").at(-1)!.replace(".png", ""));
  }
}
/** One scale per character, not per pose: crouching stays short and raised arms
 * never shrink the body. Only whole cels are registered to a stable foot pivot. */
export function drawNpcFrame(c: CanvasRenderingContext2D, images: EventImages | undefined, sheet: string, actor: number,
  frame: number, x: number, foot: number, height: number, flip = false, _rows = 4, maxWidth = Infinity) {
  const image = images?.get(`arenas/events/${sheet}.png`); if (!image?.complete || !image.naturalWidth) return false;
  frame = Math.max(0, Math.min(7, Math.floor(frame)));
  const r = registration(image, actor, sheet), scale = Math.min(height / r.height, maxWidth / r.widest), cel = r.cels[frame];
  c.save(); c.translate(Math.round(x), Math.round(foot)); c.scale(flip ? -1 : 1, 1); c.imageSmoothingEnabled = false;
  c.fillStyle = "#101c2438"; c.beginPath(); c.ellipse(0, 1, height * .17, Math.max(1, height * .025), 0, 0, Math.PI * 2); c.fill();
  c.drawImage(image, cel.x, cel.y, cel.w, cel.h, -cel.center * scale, -cel.bottom * scale, cel.w * scale, cel.h * scale); c.restore(); return true;
}
