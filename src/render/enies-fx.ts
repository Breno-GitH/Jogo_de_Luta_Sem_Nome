import type { ArenaState } from "../engine/arenas";
import { eventProjectile, eventTiming, impactAt, isArenaEvent } from "../engine/arena-events";
import { eniesEventSpec, eniesShotCount, eniesShotDelay, eniesShotX, isEniesBombardment } from "../engine/enies-bombardment";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";

/** The four full ship cells share registration; recoil never changes their scale. */
function marine(c: CanvasRenderingContext2D, images: EventImages | undefined, frame: number, x: number, y: number, bob: number, size = 150) {
  const image = images?.get("arenas/events/enies.png"); if (!image?.complete || !image.naturalWidth) return;
  const w = image.naturalWidth / 4, h = image.naturalHeight / 2, flip = x > 640;
  const ratio = size / 150;
  c.save(); c.translate(x + (flip ? -8 : 8) * ratio, y + 49 * ratio + bob); c.scale(flip ? -1 : 1, 1);
  c.drawImage(image, frame * w, 0, w, h, -size / 2, -size, size, size); c.restore();
}
export function drawEniesBombardment(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages, background?: HTMLImageElement) {
  for (const item of a.terrain) if (item.kind === "bridge-chip") sprite(c, images, "enies-breakage", 7, item.x + item.w / 2, 585, item.w, 24);
  const h = isArenaEvent(a.hazard) && isEniesBombardment(a.hazard.kind) ? a.hazard : undefined;
  const spec = eniesEventSpec(a, h?.kind ?? "buster-call"), timing = h && eventTiming(a, h);
  // Two bombardment vessels, four escort vessels and four distant silhouettes
  // occupy successive water planes. The lower plate already has its far fleet.
  if (!a.level) for (const [x, waterY, size] of [[40,373,58],[225,365,47],[1055,365,47],[1240,373,58],[20,352,24],[260,353,25],[1020,353,25],[1260,352,24]]) {
    const bob = Math.round(Math.sin(a.tick / 47 + x) * .8), drift = Math.sin(a.tick / 400 + x) * 2;
    marine(c, images, 0, x + drift, waterY - 49 * size / 150, bob, size);
  }
  for (const source of spec.sources) {
    const active = h && source.x === h.source.x;
    const firingAge = h && timing ? h.age - timing.preparation - timing.warning : -1;
    const flash = active && h && Array.from({ length: eniesShotCount(h) }, (_, n) => firingAge - eniesShotDelay(h, n)).some(age => age >= 0 && age < 4);
    const smoking = active && firingAge >= 0 && h?.stage !== "cooldown";
    marine(c, images, flash ? 2 : smoking ? 3 : active && h?.stage === "warning" ? 1 : 0, source.x, source.y, Math.round(Math.sin(a.tick / 37 + source.x) * 2));
  }
  // These posts belong to the foreground bridge. Hulls on the sea must pass
  // BEHIND them, even though the original scenery is a single painted plate.
  if (!a.level && background?.complete && background.naturalWidth) for (const flip of [false, true]) {
    const points = [[98,386],[140,380],[181,386],[181,480],[174,485],[174,502],[80,527],[80,426],[98,421]];
    c.save(); c.beginPath(); points.forEach(([x,y], n) => n ? c.lineTo(flip ? 1280-x : x, y) : c.moveTo(flip ? 1280-x : x, y)); c.closePath(); c.clip();
    c.drawImage(background, 0, 0, 1280, 720); c.restore();
  }
  if (!h || !timing) return;
  const impactAge = h.age - impactAt(a, h), warned = ["preparation", "warning", "action"].includes(h.stage);
  for (let shot = 0; shot < eniesShotCount(h); shot++) {
    const x = eniesShotX(h, shot), shell = eventProjectile(a, h, shot);
    if (warned) {
      c.fillStyle = a.tick % 15 < 10 ? "#b7643790" : "#66463090";
      c.beginPath(); c.ellipse(x, 582, h.kind === "bridge-support" ? 70 : 45, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#f3d4a8"; for (const offset of [-45, 45]) c.fillRect(x + offset, 570, 2, 11);
    }
    if (shell.visible) {
      for (let n = 1; n <= 7; n++) {
        const trail = eventProjectile(a, { ...h, age: h.age - n * 2 }, shot); if (!trail.visible) continue;
        c.fillStyle = ["#949ca3a0", "#d4d2c289", "#707b8790"][n % 3];
        c.fillRect(Math.round(trail.x), Math.round(trail.y), 3 + n, 3 + n);
      }
      sprite(c, images, "enies", 4 + Math.floor(h.age / 4) % 2, shell.x, shell.y, 23, 23, false, shell.progress * 8, .5);
    }
    const since = impactAge - eniesShotDelay(h, shot);
    if (since >= 0 && since < 20) sprite(c, images, "enies-breakage", 6, x, h.kind === "bridge-support" ? 455 : 595, 130 + since * 2, 105);
    if (h.kind === "bridge-support" && shot === 1 && since >= 0 && since < 36) {
      const p = since / 36;
      sprite(c, images, "enies-breakage", p < .35 ? 4 : 5, x, 445 + 140 * p * p, 155, 170, false, p * .6);
    }
    if (h.kind === "bridge-support" && shot === 1 && since >= 36 && since < 54)
      sprite(c, images, "enies-breakage", 6, x, 590, 200 + since, 125);
    if (since >= 0 && since < 55) for (let n = 0; n < 14; n++) {
      const vx = ((n * 37 % 17) - 8) * 1.5, dy = -since * (2 + n % 5) + since * since * .18;
      c.fillStyle = ["#eee2ca", "#9fabb9", "#66758c"][n % 3];
      c.fillRect(Math.round(x + vx * since), Math.round(580 + dy), 3 + n % 4 * 2, 3 + n % 3 * 2);
    }
  }
  if (warned) {
    c.fillStyle = "#5c3724"; c.font = "bold 12px monospace"; c.textAlign = "center";
    c.fillText(spec.warningLabel, h.x, 548);
  }
}

/** A hole exposes authored water/underside through a jagged floor-plane mask.
 * The foreground never receives a rectangular crater or a solid blue patch. */
export function drawEniesBreaches(c: CanvasRenderingContext2D, a: ArenaState, lower: HTMLImageElement | undefined, images?: EventImages) {
  if (a.id !== "enies" || a.level) return;
  const holes = a.terrain.filter(t => t.kind === "bridge-breach").sort((l, r) => l.x - r.x);
  const spans: { x: number; w: number }[] = [];
  for (const hole of holes) {
    const last = spans.at(-1);
    if (last && hole.x <= last.x + last.w) last.w = Math.max(last.x + last.w, hole.x + hole.w) - last.x;
    else spans.push({ x: hole.x, w: hole.w });
  }
  for (const hole of spans) {
    const x = hole.x, right = x + hole.w;
    c.save(); c.beginPath(); c.moveTo(x + 12, 566); c.lineTo(right - 16, 564); c.lineTo(right + 2, 576);
    c.lineTo(right - 6, 589); c.lineTo(right - 20, 602); c.lineTo(x + 7, 603); c.lineTo(x - 3, 590); c.lineTo(x + 3, 577); c.closePath(); c.clip();
    if (lower?.complete && lower.naturalWidth) c.drawImage(lower, lower.naturalWidth * .115, lower.naturalHeight * .56,
      Math.min(hole.w, 180) / 1280 * lower.naturalWidth, lower.naturalHeight * .09, x - 4, 560, hole.w + 8, 50);
    else { c.fillStyle = "#26374b"; c.fillRect(x - 4, 560, hole.w + 8, 50); }
    const shade = c.createLinearGradient(0, 564, 0, 608); shade.addColorStop(0, "#182a46e0"); shade.addColorStop(1, "#182a4680");
    c.fillStyle = shade; c.fillRect(x - 4, 560, hole.w + 8, 50); c.restore();
    c.save(); c.translate(x + hole.w / 2, 572); c.scale(1, .25); sprite(c, images, "enies-breakage", 2, 0, 0, hole.w + 12, 400); c.restore();
    c.save(); c.translate(x + hole.w / 2, 613); c.scale(1, .35); sprite(c, images, "enies-breakage", 3, 0, 0, hole.w + 18, 400); c.restore();
  }
}
