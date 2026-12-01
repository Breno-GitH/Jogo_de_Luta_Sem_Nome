import type { ArenaState } from "../engine/arenas";
import type { Match } from "../engine/combat";
import {
  cairoAreas,
  cairoLabels,
  cairoTravelProgress,
  type CairoArea,
  type CairoObject,
} from "../engine/cairo-areas";
import { assistBeat } from "../engine/arena-assists";
import { visibleWorldBounds } from "./arena";
import type { EventImages } from "./arena-sprites";
import { drawCairoStreet } from "./cairo-fx";
import { drawArenaSprite } from "./arena-sprites";

function scene(
  c: CanvasRenderingContext2D,
  area: CairoArea,
  images: EventImages,
) {
  const bounds = visibleWorldBounds(c);
  c.fillStyle = "#211d35";
  c.fillRect(
    bounds.left,
    bounds.top,
    bounds.right - bounds.left,
    bounds.bottom - bounds.top,
  );
  const img = images.get(`cairo-stardust-${area}`);
  if (img?.complete && img.naturalWidth)
    c.drawImage(img, -320, area === "mansion" ? -250 : -180, 1920, 1080);
  if (bounds.bottom > 900) {
    c.fillStyle = "#443a48";
    c.fillRect(
      bounds.left,
      900,
      bounds.right - bounds.left,
      bounds.bottom - 900,
    );
  }
}
/** Connected lateral camera move: no blackout or round reset between districts. */
export function drawCairoBackground(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  images: EventImages,
) {
  const state = a.cairo;
  if (!state) return false;
  const t = state.travel;
  c.save();
  if (!t) scene(c, state.area, images);
  else {
    const p = cairoTravelProgress(state),
      seam = t.direction > 0 ? 1280 * (1 - p) : 1280 * p;
    c.save();
    c.beginPath();
    c.rect(
      t.direction > 0 ? -3000 : seam,
      -3000,
      t.direction > 0 ? seam + 3000 : 6000,
      6000,
    );
    c.clip();
    c.translate(-t.direction * 1280 * p, 0);
    scene(c, t.from, images);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(
      t.direction > 0 ? seam : -3000,
      -3000,
      t.direction > 0 ? 6000 : seam + 3000,
      6000,
    );
    c.clip();
    c.translate(t.direction * 1280 * (1 - p), 0);
    scene(c, t.to, images);
    c.restore();
    // The same illuminated road runs beneath both districts during the move.
    const gradient = c.createLinearGradient(0, 565, 0, 720);
    gradient.addColorStop(0, "#5b4a5060");
    gradient.addColorStop(1, "#393342");
    c.fillStyle = gradient;
    c.fillRect(-320, 565, 1920, 340);
    c.fillStyle = "#d0aa7880";
    for (let x = -320; x < 1600; x += 72)
      c.fillRect(Math.round(x - ((t.direction * p * 1280) % 72)), 590, 36, 2);
  }
  c.restore();
  return true;
}
function lamp(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  fall = 0,
) {
  c.save();
  c.translate(x, y);
  c.rotate(fall * Math.PI * 0.48);
  c.fillStyle = "#26262c";
  c.fillRect(-5, -height, 10, height);
  c.fillStyle = "#73694e";
  c.fillRect(-2, -height, 2, height);
  c.fillRect(-14, -8, 28, 8);
  c.fillRect(-8, -height - 7, 44, 6);
  c.fillStyle = "#b3955b";
  c.fillRect(20, -height - 3, 22, 31);
  c.fillStyle = "#f8de97";
  c.fillRect(24, -height + 2, 14, 21);
  c.restore();
}
function object(
  c: CanvasRenderingContext2D,
  o: CairoObject,
  a: ArenaState,
  images?: EventImages,
) {
  const h = a.assists?.active,
    b = h && assistBeat(h),
    active = h?.objectId === o.id,
    p = active && b?.phase === "attack" ? b.p : 0;
  if (o.erased) {
    if(o.kind!=='gate')return;
    c.fillStyle = "#171423";
    c.beginPath();
    c.ellipse(
      o.x,
      o.y - o.h * 0.45,
      o.w * 0.45,
      Math.max(14, o.h * 0.45),
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
    return;
  }
  if (images && o.kind !== "gate") {
    if (o.kind === "lamp")
      drawArenaSprite(
        c,
        images,
        "assist-urban",
        0,
        o.x,
        o.y,
        100,
        o.h,
        false,
        (active&&b?.phase==='attack'?p:o.broken?1:0) * Math.PI * 0.48,
        1,
        0.19,
      );
    else if (o.kind === "tower") {
      drawArenaSprite(
        c,
        images,
        "assist-urban",
        5,
        o.x,
        o.y,
        190,
        o.h,
        false,
        o.broken ? 0.12 : p * 0.15,
      );
      if (p || o.broken) {
        c.fillStyle = "#a9d3e4a0";
        const reach = p ? Math.min(1, p * 2.4) : 1;
        for (let n = 0; n < 36; n++) {
          const q = n / 35;
          if (q > reach) break;
          const x = o.x + 25 + q * 80,
            y = o.y - 65 + (580 - o.y + 65) * q;
          c.fillRect(Math.round(x), Math.round(y), 5 + Math.round(q * 20), 10);
        }
        if (reach === 1)
          for (let n = 0; n < 12; n++)
            c.fillRect(o.x + 15 + n * 14, 577 - (n % 3) * 3, 10, 2);
      }
    } else
      drawArenaSprite(
        c,
        images,
        "assist-urban",
        3,
        o.x,
        o.y - 3 - (p ? Math.sin(p * Math.PI) * 120 : 0),
        90,
        25,
        false,
        p * 1.5,
      );
    return;
  }
  if (o.kind === "lamp") {
    lamp(c, o.x, o.y, o.h, o.broken ? 1 : p);
  } else if (o.kind === "manhole") {
    c.save();
    c.translate(o.x, o.y - 3 - (p ? Math.sin(p * Math.PI) * 120 : 0));
    c.scale(1, 0.25);
    c.fillStyle = "#25282d";
    c.beginPath();
    c.arc(0, 0, 42, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#888074";
    c.lineWidth = 5;
    c.stroke();
    for (let x = -28; x <= 28; x += 14) {
      c.fillStyle = "#5a5755";
      c.fillRect(x, -28, 5, 56);
    }
    c.restore();
    if (p) {
      c.fillStyle = "#d3c8b480";
      for (let n = 0; n < 9; n++)
        c.fillRect(
          o.x - 35 + n * 8,
          o.y - 8 - (n % 3) * 8 - Math.sin(p * Math.PI) * 40,
          6,
          14,
        );
    }
  } else if (o.kind === "tower") {
    c.save();
    c.translate(o.x, o.y);
    c.rotate(o.broken ? 0.1 : p * 0.15);
    c.fillStyle = "#2c2d3b";
    for (const d of [-52, 52]) c.fillRect(d, -50, 8, 50);
    c.strokeStyle = "#575364";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-50, 0);
    c.lineTo(50, -55);
    c.moveTo(50, 0);
    c.lineTo(-50, -55);
    c.stroke();
    c.fillStyle = o.broken ? "#635e63" : "#888183";
    c.fillRect(-65, -140, 130, 92);
    c.fillStyle = "#44434e";
    c.beginPath();
    c.ellipse(0, -140, 65, 15, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#b0a59a";
    c.lineWidth = 3;
    for (let n = 0; n < 3; n++) {
      c.beginPath();
      c.ellipse(0, -130 + n * 30, 65, 10, 0, 0, Math.PI);
      c.stroke();
    }
    if (p || o.broken) {
      c.fillStyle = "#171a24";
      c.fillRect(14, -90, 24, 10);
      c.fillStyle = "#96c2cd80";
      for (let n = 0; n < 8; n++) c.fillRect(20 + n * 3, -75 + n * 12, 5, 20);
    }
    c.restore();
  } else if (o.kind === "gate" && o.broken) {
    c.strokeStyle = "#25252f";
    c.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const x = o.x - o.w / 2 + (i * o.w) / 8;
      c.beginPath();
      c.moveTo(x, o.y);
      c.lineTo(x + (i < 4 ? -25 : 25), o.y - 80);
      c.stroke();
    }
  }
  if (o.health < o.maximum && !o.broken) {
    c.strokeStyle = "#171421";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(o.x - 4, o.y - o.h * 0.7);
    c.lineTo(o.x + 8, o.y - o.h * 0.5);
    c.lineTo(o.x - 6, o.y - o.h * 0.3);
    c.stroke();
  }
}
export function drawCairoLife(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  images?: EventImages,
) {
  const state = a.cairo;
  if (!state || state.travel) return;
  if (state.area === "street") drawCairoStreet(c, a, images);
  for (const o of state.objects)
    if (o.area === state.area) object(c, o, a, images);
}
export function drawCairoAccess(
  c: CanvasRenderingContext2D,
  m: Match,
  key = "T",
) {
  const state = m.arena.cairo;
  if (!state) return;
  c.save();
  c.font = "bold 12px monospace";
  c.textAlign = "center";
  c.fillStyle = "#efd5a3";
  const t = state.travel;
  if (t) {
    c.fillText(`${cairoLabels[t.from]}  →  ${cairoLabels[t.to]}`, 640, 635);
  } else if (m.phase === "fight" && !m.cinematicActive && !m.capture) {
    const index = cairoAreas.indexOf(state.area);
    for (const [x, to] of [
      [95, cairoAreas[index - 1]],
      [1185, cairoAreas[index + 1]],
    ] as const) {
      if (!to) continue;
      c.fillStyle = "#ffe2a9";
      c.fillText(`${x < 640 ? "←" : "→"} ${cairoLabels[to]}`, x, 590);
      if (m.fighters.some((f) => Math.abs(f.x - x) < 120)) {
        c.fillStyle = "#f7ead1";
        c.fillText("ARREMESSE O RIVAL PARA A PASSAGEM", x, 608);
      }
    }
  }
  c.restore();
}
