import type { ArenaState } from "../engine/arenas";
import type { Match } from "../engine/combat";
import { currentTournamentReaction } from "../engine/budokai";
import {
  isBudokaiEvent,
  tournamentMovingPieces,
} from "../engine/budokai-events";
import {
  eventSpec,
  eventTiming,
  impactAt,
  isArenaEvent,
} from "../engine/arena-events";
import { ringBounds } from "../engine/arena-terrain";
import { visibleWorldBounds } from "./arena";
import { drawArenaSprite as prop, type EventImages } from "./arena-sprites";

export const budokaiSheets = [
  "budokai-crowd",
  "budokai-announcer",
  "budokai-earth-npcs",
  "budokai-shenlong",
  "budokai-energy",
  "budokai-serpent-fx",
  "budokai-balls",
  "budokai-transit",
].map((s) => `arenas/events/${s}.png`);
export const tournamentWorld = {
  left: -320,
  top: -180,
  width: 1920,
  height: 1080,
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => {
  const p = clamp(n);
  return p * p * (3 - 2 * p);
};
function paintWorld(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  snake: boolean,
) {
  const bounds = visibleWorldBounds(c),
    w = tournamentWorld;
  const sky = c.createLinearGradient(
    0,
    bounds.top,
    0,
    Math.max(bounds.top + 1, bounds.bottom),
  );
  sky.addColorStop(0, snake ? "#ce84df" : "#1676df");
  sky.addColorStop(1, snake ? "#f8ce66" : "#d4e9ec");
  c.fillStyle = sky;
  c.fillRect(
    bounds.left,
    bounds.top,
    bounds.right - bounds.left,
    bounds.bottom - bounds.top,
  );
  if (image?.complete && image.naturalWidth)
    c.drawImage(image, w.left, w.top, w.width, w.height);
  // Beyond the authored overscan, distance is atmosphere, never a repeated building.
  if (bounds.bottom > w.top + w.height) {
    c.fillStyle = snake ? "#f4c64d" : "#53914f";
    c.fillRect(
      bounds.left,
      w.top + w.height,
      bounds.right - bounds.left,
      bounds.bottom - w.top - w.height,
    );
  }
}
export function drawBudokaiBackground(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  images: EventImages,
) {
  const b = a.budokai;
  if (!b) return false;
  c.save();
  const snake = b.area === "snake",
    s = b.sequence;
  paintWorld(c, images.get(snake ? "budokai-snake" : "budokai-world"), snake);
  if (s && s.kind !== "wish") {
    const p =
      s.kind === "departure"
        ? smooth((s.tick - 80) / 110)
        : smooth((s.tick - 35) / 95);
    c.globalAlpha = p;
    paintWorld(
      c,
      images.get(s.kind === "departure" ? "budokai-snake" : "budokai-world"),
      s.kind === "departure",
    );
    c.globalAlpha = 1;
  }
  if (snake && !s) {
    c.fillStyle = "#ffe3a028";
    for (let n = 0; n < 18; n++) {
      const x = ((n * 149 + a.tick * 0.17) % 1780) - 250,
        y = 240 + (n % 4) * 37;
      c.fillRect(Math.round(x), y, 40 + (n % 5) * 7, 2);
    }
  }
  c.restore();
  return true;
}
interface Cel {
  x: number;
  y: number;
  w: number;
  h: number;
  center: number;
  bottom: number;
  top: number;
}
const registered = new WeakMap<
  HTMLImageElement,
  Map<string, { cels: Cel[]; scaleHeight: number }>
>();
/** Register a stable body scale and foot pivot once; raised arms never shrink a person. */
function person(
  c: CanvasRenderingContext2D,
  images: EventImages | undefined,
  sheet: string,
  row: number,
  frame: number,
  x: number,
  y: number,
  height: number,
  flip = false,
) {
  const image = images?.get(`arenas/events/${sheet}.png`);
  if (!image?.complete || !image.naturalWidth) return;
  let maps = registered.get(image);
  if (!maps) {
    maps = new Map();
    registered.set(image, maps);
  }
  const key = String(row);
  let data = maps.get(key);
  const rows =
    sheet === "budokai-crowd" ? 4 : sheet === "budokai-earth-npcs" ? 3 : 2;
  if (!data) {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const cuts =
      sheet === "budokai-earth-npcs"
        ? [0, 280 / 724, 555 / 724, 1]
        : Array.from({ length: rows + 1 }, (_, i) => i / rows);
    const cels = Array.from({ length: 8 }, (_, index) => {
      const left = Math.round((index * canvas.width) / 8),
        right = Math.round(((index + 1) * canvas.width) / 8),
        top = Math.round(cuts[row] * canvas.height),
        bottom = Math.round(cuts[row + 1] * canvas.height);
      let x0 = right,
        x1 = left,
        y0 = bottom,
        y1 = top;
      for (let py = top; py < bottom; py++)
        for (let px = left; px < right; px++) {
          if (pixels[(py * canvas.width + px) * 4 + 3] < 128) continue;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
          y0 = Math.min(y0, py);
          y1 = Math.max(y1, py);
        }
      return {
        x: left,
        y: top,
        w: right - left,
        h: bottom - top,
        center: (x0 + x1) / 2 - left,
        bottom: y1 + 1 - top,
        top: y0 - top,
      };
    });
    data = { cels, scaleHeight: Math.max(1, cels[0].bottom - cels[0].top) };
    maps.set(key, data);
  }
  const cell = data.cels[Math.max(0, Math.min(7, frame))],
    scale = height / data.scaleHeight;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(flip ? -1 : 1, 1);
  c.drawImage(
    image,
    cell.x,
    cell.y,
    cell.w,
    cell.h,
    -cell.center * scale,
    -cell.bottom * scale,
    cell.w * scale,
    cell.h * scale,
  );
  c.restore();
}
function crowdPose(a: ArenaState, index: number) {
  const b = a.budokai!,
    kind = currentTournamentReaction(a),
    age = a.tick - b.reactionAt - index * 7;
  if (age < 0) return 0;
  if (kind === "panic") return age < 18 ? 4 : age < 36 ? 5 : 6;
  if (kind === "super" || kind === "transform")
    return age < 15 ? 4 : age < 65 ? 5 : age < 85 ? 4 : 0;
  if (kind === "ringout")
    return age < 20 ? 3 : age < 45 ? 4 : age < 110 ? 2 : 0;
  if (kind === "return") return age < 110 ? 7 : age < 150 ? 2 : 1;
  if (kind === "combo") return age < 20 ? 1 : age < 65 ? 2 : age < 90 ? 3 : 0;
  if (kind === "edge") return 3;
  const tick = (a.tick + index * 71) % 420;
  return tick >= 170 && tick < 215 ? 1 : 0;
}
export function drawBudokaiLife(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  m: Match | undefined,
  images?: EventImages,
) {
  const b = a.budokai;
  if (!b) return;
  if (b.area === "tournament") {
    const positions = [
      [-160, 420],
      [25, 420],
      [205, 420],
      [1075, 420],
      [1255, 420],
      [1435, 420],
      [-230, 378],
      [1510, 378],
    ];
    positions.forEach(([x, y], i) =>
      person(
        c,
        images,
        "budokai-crowd",
        i % 4,
        crowdPose(a, i),
        x,
        y,
        63,
        i % 3 === 1,
      ),
    );
    const kind = currentTournamentReaction(a),
      age = a.tick - b.reactionAt;
    let frame =
      kind === "announce"
        ? 1
        : kind === "combo"
          ? 2
          : kind === "edge"
            ? 3
            : kind === "ringout"
              ? 6
              : kind === "return"
                ? 7
                : kind === "super" || kind === "transform"
                  ? age < 18
                    ? 4
                    : 5
                  : 0;
    if (b.sequence?.kind === "departure")
      frame = age < 20 ? 8 : age < 40 ? 9 : age < 70 ? 10 : age < 110 ? 11 : 12;
    person(
      c,
      images,
      "budokai-announcer",
      frame >= 8 ? 1 : 0,
      frame % 8,
      290,
      466,
      99,
    );
    if (a.mode !== "classico")
      for (const x of ringBounds(a)) {
        c.fillStyle = "#fff0b1";
        c.fillRect(x - 2, 566, 4, 15);
        c.fillStyle = "#bd543b";
        c.fillRect(x - 3, 579, 6, 3);
      }
  }
  if (
    (b.area === "snake" ||
      (b.sequence?.kind === "departure" && b.sequence.tick > 50)) &&
    m
  )
    for (const f of m.fighters) {
      const opacity =
        b.sequence?.kind === "departure"
          ? clamp((b.sequence.tick - 50) / 24)
          : 1;
      c.save();
      c.globalAlpha *= opacity;
      c.strokeStyle = "#fff9a7";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(f.x, f.y - 145, 20, 5, -0.12, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
}
export function drawBudokaiEvents(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  images?: EventImages,
) {
  const b = a.budokai;
  if (!b || b.sequence) return;
  const h =
      isArenaEvent(a.hazard) && isBudokaiEvent(a.hazard.kind)
        ? a.hazard
        : undefined,
    t = h && eventTiming(a, h),
    warning = h && ["preparation", "warning"].includes(h.stage),
    action = h?.stage === "action";
  if (!h || !t) return;
  const pieces = tournamentMovingPieces(h, t),
    age = h.age - impactAt(a, h);
  if (warning) {
    const spec = eventSpec(a, h),
      x = h.kind === "ki-crossfire" ? h.source.x : h.x;
    c.save();
    c.globalAlpha = 0.4 + 0.3 * Math.sin(a.tick * 0.25);
    prop(
      c,
      images,
      "budokai-energy",
      h.kind === "ring-shockwave" ? 4 : 0,
      x,
      575,
      55,
      70,
    );
    c.restore();
    c.save();
    c.fillStyle = "#fff2bd";
    c.font = "bold 11px monospace";
    c.textAlign = "center";
    c.fillText(spec.warningLabel, 640, 475);
    c.restore();
    if (h.kind === "spirit-gust")
      prop(c, images, "budokai-serpent-fx", 4, 160, 515, 100, 35);
  }
  if (action)
    for (const p of pieces) {
      if (h.kind === "spirit-gust") {
        prop(
          c,
          images,
          "budokai-serpent-fx",
          4 + Math.min(3, Math.floor(p.p * 4)),
          p.x,
          p.y,
          150,
          40,
        );
        continue;
      }
      const wave = h.kind === "ring-shockwave",
        cross = h.kind === "ki-crossfire",
        frame = wave
          ? 4 + Math.min(3, Math.floor(p.p * 4))
          : cross
            ? 2
            : p.p < 0.6
              ? 1
              : 3;
      prop(
        c,
        images,
        "budokai-energy",
        frame,
        p.x,
        p.y,
        wave ? 90 : cross ? 110 : 140,
        wave ? 44 : cross ? 70 : 130,
        cross && h.source.x > 640,
        0,
        0.5,
      );
    }
  if (age >= 0 && age < t.impact + t.aftermath && h.kind !== "spirit-gust") {
    c.save();
    c.globalAlpha *= 1 - clamp(age / (t.impact + t.aftermath));
    prop(
      c,
      images,
      "budokai-energy",
      h.kind === "ring-shockwave" ? 7 : 3,
      h.x,
      560,
      150 + age * 2,
      130,
      false,
      0,
      0.5,
    );
    c.restore();
  }
}
export function drawBudokaiWorldFx(
  c: CanvasRenderingContext2D,
  m: Match,
  images: EventImages,
) {
  const b = m.arena.budokai,
    s = b?.sequence;
  if (!b || !s || s.kind === "wish") return;
  const departure = s.kind === "departure",
    tick = s.tick;
  if (departure && tick >= 15 && tick < 80) {
    c.save();
    c.globalAlpha *= Math.sin(((tick - 15) / 65) * Math.PI);
    prop(c, images, "budokai-transit", 3, 640, 660, 650, 550);
    c.restore();
  }
  for (const f of m.fighters) {
    const show = departure ? tick >= 20 : tick >= 30;
    if (!show) continue;
    const p = departure ? clamp((tick - 20) / 100) : clamp((tick - 30) / 95),
      frame = (departure ? 0 : 4) + Math.min(3, Math.floor(p * 4));
    c.save();
    c.globalAlpha *= departure
      ? Math.min(1, (tick - 20) / 18)
      : Math.min(1, (150 - tick) / 18);
    prop(c, images, "budokai-transit", frame, f.x, 605, 240, 420);
    c.restore();
  }
}
/** Screen-space cinematic is composited over the real arena, before the normal HUD. */
export function drawBudokaiCutscene(
  c: CanvasRenderingContext2D,
  m: Match,
  backgrounds: EventImages,
  images: EventImages,
) {
  const b = m.arena.budokai,
    s = b?.sequence;
  if (!b || !s) return;
  c.save();
  c.textAlign = "center";
  if (s.kind === "wish") {
    const tick = s.tick,
      image = backgrounds.get("budokai-earth");
    c.globalAlpha = smooth(tick / 22);
    if (image?.complete) c.drawImage(image, 0, 0, 1280, 720);
    c.fillStyle = `rgba(6,18,22,${0.75 * smooth((tick - 65) / 80)})`;
    c.fillRect(0, 0, 1280, 565);
    const ballLight = clamp((tick - 60) / 50);
    for (let n = 0; n < 7; n++) {
      const angle = (n / 7) * Math.PI * 2,
        x = 685 + Math.cos(angle) * 46,
        y = 625 + Math.sin(angle) * 14;
      prop(c, images, "budokai-balls", n, x, y, 27, 27);
      if (ballLight) {
        c.save();
        c.globalAlpha *= ballLight * 0.45;
        c.globalCompositeOperation = "lighter";
        prop(c, images, "budokai-transit", 1, x, y + 3, 40, 100);
        c.restore();
      }
    }
    if (tick >= 100) {
      const frame =
        tick < 135
          ? 0
          : tick < 170
            ? 1
            : tick < 205
              ? 2
              : tick < 230
                ? 3
                : tick < 305
                  ? Math.floor(tick / 12) % 3
                    ? 4
                    : 3
                  : tick < 350
                    ? 5
                    : tick < 390
                      ? 6
                      : 7;
      prop(
        c,
        images,
        "budokai-shenlong",
        frame,
        755 + Math.sin(tick / 35) * 8,
        555,
        640,
        tick < 205 ? 180 + (tick - 100) * 3.4 : 535,
      );
    }
    const pose =
      tick < 28
        ? 0
        : tick < 47
          ? 1
          : tick < 70
            ? 2
            : tick < 105
              ? 3
              : tick < 225
                ? 4
                : tick < 310
                  ? 5
                  : tick < 370
                    ? 6
                    : 7;
    person(c, images, "budokai-earth-npcs", 0, pose, 465, 661, 128);
    person(
      c,
      images,
      "budokai-earth-npcs",
      1,
      Math.max(0, pose - 1),
      865,
      661,
      126,
    );
    person(c, images, "budokai-earth-npcs", 2, pose, 985, 661, 82);
    c.fillStyle = "#102125e8";
    c.fillRect(240, 665, 800, 38);
    c.fillStyle = "#fff0b7";
    c.font = "bold 17px monospace";
    c.fillText(
      tick < 90
        ? "AS SETE ESFERAS FORAM REUNIDAS"
        : tick < 225
          ? "SURJA, SHENLONG!"
          : tick < 350
            ? "Shenlong, traga os lutadores de volta à vida!"
            : "O DESEJO FOI CONCEDIDO",
      640,
      690,
    );
  } else {
    const tick = s.tick,
      death = s.kind === "departure";
    const flash = death
      ? Math.max(0, 1 - Math.abs(tick - 42) / 16)
      : Math.max(0, 1 - Math.abs(tick - 62) / 25);
    if (flash) {
      c.fillStyle = `rgba(255,246,213,${flash * 0.9})`;
      c.fillRect(0, 0, 1280, 720);
    }
    c.fillStyle = "#0b1022d9";
    c.fillRect(0, 0, 1280, 18);
    c.fillRect(0, 688, 1280, 32);
    c.fillStyle = "#fff0bd";
    c.font = "bold 17px monospace";
    c.fillText(
      death
        ? tick < 40
          ? "O CONFRONTO ULTRAPASSOU OS LIMITES DO TORNEIO"
          : tick < 110
            ? "OS DOIS LUTADORES PARTEM PARA O OUTRO MUNDO"
            : "CAMINHO DA SERPENTE · A DISPUTA CONTINUA"
        : "RESSURREIÇÃO · O ROUND DECISIVO VOLTA AO BUDOKAI",
      640,
      710,
    );
  }
  c.restore();
}
