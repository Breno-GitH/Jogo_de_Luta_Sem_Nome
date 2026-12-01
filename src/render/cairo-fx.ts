import type { ArenaState } from "../engine/arenas";
import {
  cairoAwning,
  cairoAwningDelay,
  cairoAwningLanded,
  cairoFallingAwning,
  cairoImpactAge,
  cairoTaxi,
} from "../engine/cairo-event";
import { eventTiming, isArenaEvent } from "../engine/arena-events";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";
import { drawNpcFrame } from "./npc-motion";

export const cairoSheets = ["cairo-traffic", "cairo-cafe"].map(
  (id) => `arenas/events/${id}.png`,
);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function taxi(
  c: CanvasRenderingContext2D,
  images: EventImages | undefined,
  car: { x: number; y: number; width: number; frame: number; yaw: number },
) {
  c.save();
  c.fillStyle = "#101b2660";
  c.beginPath();
  c.ellipse(
    car.x,
    car.y + 1,
    car.width * 0.46,
    car.width * 0.045,
    0,
    0,
    Math.PI * 2,
  );
  c.fill();
  c.translate(car.x, car.y);
  c.scale(car.yaw, 0.82);
  sprite(
    c,
    images,
    "cairo-traffic",
    car.frame,
    0,
    0,
    car.width / car.yaw,
    car.width / car.yaw,
  );
  c.restore();
}
export function drawCairoStreet(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  images?: EventImages,
) {
  const h =
    isArenaEvent(a.hazard) && a.hazard.kind === "car-crash"
      ? a.hazard
      : undefined;
  const timing = h && eventTiming(a, h),
    age = h && timing ? cairoImpactAge(h, timing) : -1;
  const broken = a.terrain.some((t) => t.kind === "cairo-frame");
  const frame = h
    ? age >= cairoAwningDelay
      ? 3
      : age >= 0
        ? 2
        : h.stage === "warning" || h.stage === "action"
          ? 1
          : 0
    : broken
      ? 3
      : 0;
  // A canopy lies along a shallow facade plane; the detached, folded cloth
  // leaves that projection and gains its full depth as it falls.
  if (!a.cairo) {
    c.save();
    c.translate(cairoAwning.x, frame === 3 ? 344 : cairoAwning.y);
    c.scale(1, 0.45);
    sprite(
      c,
      images,
      "cairo-cafe",
      frame,
      frame === 1 ? Math.round(Math.sin(a.tick * 0.8)) : 0,
      0,
      cairoAwning.width,
      160,
    );
    c.restore();
  }
  if (h && timing) {
    const car = cairoTaxi(h, timing);
    taxi(c, images, car);
    if (h.stage === "preparation" || h.stage === "warning") {
      c.fillStyle = a.tick % 14 < 9 ? "#ffe0a9" : "#bca774";
      c.fillRect(
        car.x + car.width * 0.36,
        car.y - car.width * 0.15,
        Math.max(2, car.width * 0.04),
        3,
      );
    }
    if (h.stage === "action" && car.progress > 0.7)
      for (let n = 0; n < 7; n++) {
        const previous = cairoTaxi(
          { ...h, age: Math.max(0, h.age - n * 3) },
          timing,
        );
        c.fillStyle = "#29222d90";
        for (const wheel of [-0.34, 0.1])
          c.fillRect(
            Math.round(previous.x + previous.width * wheel),
            Math.round(previous.y - 4),
            9,
            2,
          );
        c.fillStyle = "#bbaa8e60";
        c.fillRect(
          Math.round(car.x - car.width * 0.36 - n * 3),
          Math.round(car.y - 8 - (n % 3) * 3),
          5 + n,
          3,
        );
      }
    if (age >= 0 && age < 25)
      for (let n = 0; n < 22; n++) {
        const speed = 1 + (n % 5) * 0.45,
          angle = n * 2.39;
        c.fillStyle = n % 3 ? "#cbb79799" : "#c1e5ed";
        c.fillRect(
          Math.round(car.frontX + Math.cos(angle) * age * speed),
          Math.round(
            car.y -
              20 -
              Math.abs(Math.sin(angle)) * age * 1.8 +
              age * age * 0.025,
          ),
          3 + (n % 3),
          3 + (n % 2),
        );
      }
    if (age >= 0) {
      for (let n = 0; n < 8 && age < 110; n++) {
        const p = ((age + n * 11) % 95) / 95;
        c.fillStyle = n % 2 ? "#66777a80" : "#8a867280";
        c.fillRect(
          Math.round(car.x + 80 + Math.sin(p * 7 + n) * 8),
          Math.round(car.y - 65 - p * 60),
          4 + Math.floor(p * 8),
          5,
        );
      }
      const escape = clamp((age - 8) / 90);
      if (escape < 1) {
        c.save();
        c.globalAlpha *= Math.min(1, (1 - escape) * 5);
        const x = car.x - 90 - escape * 190,
          foot = car.y + 12 - escape * 8;
        if (age < 25) sprite(c, images, "cairo-traffic", 5, x, foot, 120, 100);
        else
          drawNpcFrame(
            c,
            images,
            "arena-human-motion",
            1,
            1 + (Math.floor(age / 5) % 4),
            x,
            foot,
            100 - escape * 10,
          );
        c.restore();
      }
    }
    if (["preparation", "warning", "action"].includes(h.stage)) {
      c.fillStyle = "#f7cf8f";
      c.font = "bold 11px monospace";
      c.textAlign = "center";
      c.fillText("TÁXI SEM CONTROLE · SAIA DA RUA", h.x - 25, 554);
      for (const dx of [-105, 105]) c.fillRect(h.x + dx, 567, 3, 13);
    }
    if (!a.cairo && age >= 0 && age < cairoAwningDelay) {
      c.fillStyle = a.tick % 12 < 8 ? "#ffe8a9" : "#c78b56";
      c.font = "bold 11px monospace";
      c.textAlign = "center";
      c.fillText("TOLDO CEDENDO · SAIA DE BAIXO", h.x, 550);
      c.fillRect(h.x - 95, 578, 190, 3);
    }
    const fall = cairoFallingAwning(h, timing);
    if (!a.cairo && fall.visible)
      sprite(
        c,
        images,
        "cairo-cafe",
        4,
        fall.x,
        fall.y,
        220,
        100,
        false,
        fall.progress * 0.32,
      );
    if (!a.cairo && age >= cairoAwningLanded && age < cairoAwningLanded + 18)
      sprite(
        c,
        images,
        "cairo-cafe",
        6,
        h.x,
        585,
        215 + (age - cairoAwningLanded) * 3,
        95,
      );
  } else {
    const wreck = a.terrain.find((t) => t.kind === "cairo-wreck");
    if (wreck)
      taxi(c, images, {
        x: wreck.x,
        y: wreck.y,
        width: wreck.w,
        frame: 3,
        yaw: 1,
      });
  }
  for (const item of a.terrain)
    if (item.kind === "awning-wreck" && item.age >= cairoAwningLanded) {
      sprite(
        c,
        images,
        "cairo-cafe",
        item.age < cairoAwningLanded + 12 ? 5 : 7,
        item.x + item.w / 2,
        585,
        item.w,
        60,
      );
    }
}
