import type { ArenaState } from "../engine/arenas";
import { cairoAwning, cairoAwningDelay, cairoAwningLanded, cairoFallingAwning, cairoImpactAge, cairoTaxi } from "../engine/cairo-event";
import { eventTiming, isArenaEvent } from "../engine/arena-events";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";
import { drawNpcFrame } from "./npc-motion";

export const cairoSheets = ["cairo-traffic", "cairo-cafe"].map(id => `arenas/events/${id}.png`);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function drawCairoStreet(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  const h = isArenaEvent(a.hazard) && a.hazard.kind === "car-crash" ? a.hazard : undefined;
  const timing = h && eventTiming(a, h), age = h && timing ? cairoImpactAge(h, timing) : -1;
  const broken = a.terrain.some(t => t.kind === "cairo-frame");
  const frame = h ? age >= cairoAwningDelay ? 3 : age >= 0 ? 2 : h.stage === "warning" || h.stage === "action" ? 1 : 0 : broken ? 3 : 0;
  // A canopy lies along a shallow facade plane; the detached, folded cloth
  // leaves that projection and gains its full depth as it falls.
  if(!a.cairo){c.save(); c.translate(cairoAwning.x, frame === 3 ? 344 : cairoAwning.y); c.scale(1, .45);
  sprite(c, images, "cairo-cafe", frame, frame === 1 ? Math.round(Math.sin(a.tick * .8)) : 0, 0, cairoAwning.width, 160); c.restore();}
  if (h && timing) {
    const car = cairoTaxi(h, timing);
    c.save(); c.fillStyle = "#101b2660"; c.beginPath(); c.ellipse(car.x, car.y + 2, car.width * .45, car.width * .025, 0, 0, Math.PI * 2); c.fill(); c.restore();
    sprite(c, images, "cairo-traffic", car.frame, car.x, car.y, car.width, car.width * .5, false,
      h.stage === "action" ? Math.sin(car.progress * Math.PI) * -.045 : 0);
    if (h.stage === "preparation" || h.stage === "warning") {
      c.fillStyle = a.tick % 14 < 9 ? "#ffe0a9" : "#bca774";
      c.fillRect(car.x + car.width * .36, car.y - car.width * .15, Math.max(2, car.width * .04), 3);
    }
    if (h.stage === "action") for (let n = 0; n < 8; n++) {
      c.fillStyle = n % 2 ? "#c5b08a80" : "#8c82716a";
      c.fillRect(Math.round(car.x - n * 8), Math.round(car.y - 5 - n % 3 * 4), 8 + n, 3);
    }
    if (age >= 0 && age < 22) sprite(c, images, "cairo-traffic", 6, h.x, 582, 185 + age * 2, 130);
    if (age >= 0) {
      for (let n = 0; n < 8; n++) {
        const p = (age + n * 11) % 95 / 95;
        c.fillStyle = n % 2 ? "#66777a80" : "#8a867280";
        c.fillRect(Math.round(car.x + 80 + Math.sin(p * 7 + n) * 8), Math.round(car.y - 65 - p * 60), 4 + Math.floor(p * 8), 5);
      }
      const escape = clamp((age - 8) / 90);
      if (escape < 1) {
        c.save(); c.globalAlpha *= Math.min(1, (1 - escape) * 5);
        const x = car.x - 150 + escape * 310, foot = 565 - escape * 75;
        if (age < 25) sprite(c, images, "cairo-traffic", 5, x, foot, 120, 100);
        else drawNpcFrame(c, images, "arena-human-motion", 1, 1 + Math.floor(age / 5) % 4, x, foot, 100);
        c.restore();
      }
    }
    if (["preparation", "warning", "action"].includes(h.stage)) {
      c.fillStyle = "#f7cf8f"; c.font = "bold 11px monospace"; c.textAlign = "center";
      c.fillText("TÁXI SEM CONTROLE · SAIA DA RUA", h.x - 25, 554);
      for (const dx of [-105, 105]) c.fillRect(h.x + dx, 567, 3, 13);
    }
    if (!a.cairo&&age >= 0 && age < cairoAwningDelay) {
      c.fillStyle = a.tick % 12 < 8 ? "#ffe8a9" : "#c78b56"; c.font = "bold 11px monospace"; c.textAlign = "center";
      c.fillText("TOLDO CEDENDO · SAIA DE BAIXO", h.x, 550);
      c.fillRect(h.x - 95, 578, 190, 3);
    }
    const fall = cairoFallingAwning(h, timing);
    if (!a.cairo&&fall.visible) sprite(c, images, "cairo-cafe", 4, fall.x, fall.y, 220, 100, false, fall.progress * .32);
    if (!a.cairo&&age >= cairoAwningLanded && age < cairoAwningLanded + 18)
      sprite(c, images, "cairo-cafe", 6, h.x, 585, 215 + (age - cairoAwningLanded) * 3, 95);
  } else {
    const wreck = a.terrain.find(t => t.kind === "cairo-wreck");
    if (wreck) sprite(c, images, "cairo-traffic", 3, wreck.x, wreck.y, wreck.w, 165);
  }
  for (const item of a.terrain) if (item.kind === "awning-wreck" && item.age >= cairoAwningLanded) {
    sprite(c, images, "cairo-cafe", item.age < cairoAwningLanded + 12 ? 5 : 7, item.x + item.w / 2, 585, item.w, 60);
  }
}
