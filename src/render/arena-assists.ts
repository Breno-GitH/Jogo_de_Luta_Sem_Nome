import type { ArenaState } from "../engine/arenas";
import type { Match } from "../engine/combat";
import {
  assistBeat,
  assistPosition,
  assistProjectiles,
  assistSpecs,
  creamRoute,
  type ActiveAssist,
  type AssistActor,
} from "../engine/arena-assists";
import type { EventImages } from "./arena-sprites";

export const assistSheets = [
  "crane",
  "masters",
  "rivals",
  "demon",
  "horus",
  "cream",
  "emerald",
  "fool",
  "chariot",
  "crusaders",
  "urban",
].map((s) => `arenas/events/assist-${s}.png`);
const bodies: Partial<Record<AssistActor, [string, number, number]>> = {
  tien: ["crane", 0, 138],
  chiaotzu: ["crane", 1, 78],
  jackie: ["masters", 0, 122],
  nam: ["masters", 1, 136],
  yamcha: ["rivals", 1, 134],
  piccolo: ["demon", 0, 151],
  petshop: ["horus", 0, 58],
  kakyoin: ["emerald", 0, 112],
  jotaro: ["crusaders", 1, 155],
};
type Cel = {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  foot: number;
  top: number;
};
const registration = new WeakMap<
  HTMLImageElement,
  Map<number, { cells: Cel[]; height: number }>
>();
function bodyBounds(
  bytes: Uint8ClampedArray,
  stride: number,
  x: number,
  y: number,
  right: number,
  bottom: number,
) {
  const w = right - x,
    h = bottom - y,
    visited = new Uint8Array(w * h),
    queue = new Int32Array(w * h);
  let best = { count: 0, left: x, top: y, right: x, bottom: y };
  for (let start = 0; start < w * h; start++) {
    if (visited[start]) continue;
    visited[start] = 1;
    const px = start % w,
      py = Math.floor(start / w);
    if (bytes[((y + py) * stride + x + px) * 4 + 3] < 160) continue;
    let head = 0,
      tail = 1,
      count = 0,
      l = px,
      r = px,
      t = py,
      b = py;
    queue[0] = start;
    while (head < tail) {
      const k = queue[head++],
        xx = k % w,
        yy = Math.floor(k / w);
      count++;
      l = Math.min(l, xx);
      r = Math.max(r, xx);
      t = Math.min(t, yy);
      b = Math.max(b, yy);
      for (const n of [
        k - w,
        k + w,
        xx ? k - 1 : -1,
        xx < w - 1 ? k + 1 : -1,
      ]) {
        if (n < 0 || n >= w * h || visited[n]) continue;
        visited[n] = 1;
        const nx = n % w,
          ny = Math.floor(n / w);
        if (bytes[((y + ny) * stride + x + nx) * 4 + 3] >= 160)
          queue[tail++] = n;
      }
    }
    if (count > best.count)
      best = { count, left: x + l, top: y + t, right: x + r, bottom: y + b };
  }
  return best;
}
/** A single idle-body scale per row prevents pose-dependent shrinking. */
export function drawAssistBody(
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
  const img = images?.get(`arenas/events/assist-${sheet}.png`);
  if (!img?.complete || !img.naturalWidth) return;
  let rows = registration.get(img);
  if (!rows) {
    rows = new Map();
    registration.set(img, rows);
  }
  let data = rows.get(row);
  if (!data) {
    const probe = document.createElement("canvas");
    probe.width = img.naturalWidth;
    probe.height = img.naturalHeight;
    const p = probe.getContext("2d", { willReadFrequently: true })!;
    p.drawImage(img, 0, 0);
    const bytes = p.getImageData(0, 0, probe.width, probe.height).data;
    const cells = Array.from({ length: 8 }, (_, i) => {
      const x = Math.round((i * probe.width) / 8),
        right = Math.round(((i + 1) * probe.width) / 8),
        y = Math.round((row * probe.height) / 2),
        bottom = Math.round(((row + 1) * probe.height) / 2);
      const bounds = bodyBounds(bytes, probe.width, x, y, right, bottom),
        left = bounds.left,
        top = bounds.top,
        r = bounds.right,
        b = bounds.bottom;
      return {
        x: left,
        y: top,
        w: r - left + 1,
        h: b - top + 1,
        cx: (r - left) / 2,
        foot: b - top + 1,
        top: 0,
      };
    });
    data = { cells, height: Math.max(1, cells[1].foot - cells[1].top) };
    rows.set(row, data);
  }
  const cel = data.cells[Math.min(7, Math.max(0, frame))],
    scale = height / data.height;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(flip ? -1 : 1, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(
    img,
    cel.x,
    cel.y,
    cel.w,
    cel.h,
    -cel.cx * scale,
    -cel.foot * scale,
    cel.w * scale,
    cel.h * scale,
  );
  c.restore();
}
const q = (n: number) => Math.round(n / 2) * 2;
function poly(
  c: CanvasRenderingContext2D,
  points: number[][],
  fill: string,
  stroke?: string,
) {
  c.beginPath();
  points.forEach(([x, y], i) =>
    i ? c.lineTo(q(x), q(y)) : c.moveTo(q(x), q(y)),
  );
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
  }
}
function line(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  xx: number,
  yy: number,
  color: string,
  width = 2,
) {
  const steps = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(xx - x), Math.abs(yy - y)) / 3),
  );
  c.fillStyle = color;
  for (let i = 0; i <= steps; i++)
    c.fillRect(
      q(x + ((xx - x) * i) / steps),
      q(y + ((yy - y) * i) / steps),
      width,
      width,
    );
}
function ring(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  age = 0,
) {
  for (let i = 0; i < 46; i++) {
    const a = ((i + age * 0.15) * Math.PI * 2) / 46;
    line(
      c,
      x + Math.cos(a) * rx,
      y + Math.sin(a) * ry,
      x + Math.cos(a + 0.08) * rx,
      y + Math.sin(a + 0.08) * ry,
      color,
      2,
    );
  }
}
const hash = (n: number) =>
  ((Math.imul(n ^ 0x7f4a7c15, 1664525) + 1013904223) >>> 0) / 4294967296;
function dust(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  seed: number,
  color = "#e8d6ad",
  count = 22,
) {
  if (t < 0 || t > 65) return;
  for (let n = 0; n < count; n++) {
    const r = hash(seed + n * 13),
      a = hash(seed + n * 29) * Math.PI,
      age = t + hash(n + seed) * 8,
      dx = Math.cos(a) * age * (0.7 + r * 2),
      dy = -Math.sin(a) * age * 0.8 + age * age * 0.009;
    const size = Math.max(2, 8 * (1 - t / 65) * (r + 0.5));
    c.globalAlpha = Math.max(0, (1 - t / 65) * 0.65);
    c.fillStyle = color;
    c.fillRect(q(x + dx), q(y + dy), q(size) + 2, q(size) + 2);
  }
  c.globalAlpha = 1;
}
function bolt(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  xx: number,
  yy: number,
  t: number,
) {
  const points = [[x, y]];
  for (let i = 1; i < 14; i++) {
    const p = i / 14;
    points.push([
      x + (xx - x) * p + (hash(i * 17 + Math.floor(t / 3)) * 2 - 1) * 12,
      y + (yy - y) * p + (hash(i * 31 + Math.floor(t / 3)) * 2 - 1) * 22,
    ]);
  }
  points.push([xx, yy]);
  for (let pass = 0; pass < 2; pass++)
    for (let i = 1; i < points.length; i++)
      line(
        c,
        ...(points[i - 1] as [number, number]),
        ...(points[i] as [number, number]),
        pass ? "#fff7d7" : "#ebc143",
        pass ? 2 : 6,
      );
}
function crystal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ice: boolean,
) {
  const colors = ice
    ? ["#d9f7ff", "#599ecb", "#91d8ec"]
    : ["#baffc8", "#16744f", "#3edb85"];
  poly(
    c,
    [
      [x, y - h / 2],
      [x + w / 2, y],
      [x, y + h / 2],
      [x - w / 2, y],
    ],
    colors[0],
    ice ? "#365974" : "#153e37",
  );
  poly(
    c,
    [
      [x, y - h / 2],
      [x + w / 2, y],
      [x, y + h / 2],
      [x - 2, y],
    ],
    colors[1],
  );
  line(c, x, y - h / 2, x - w / 2, y, colors[2], 2);
}
function voidBall(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
) {
  c.fillStyle = "#100b20";
  c.beginPath();
  c.arc(q(x), q(y), q(r), 0, Math.PI * 2);
  c.fill();
  for (let k = 0; k < 4; k++) {
    const color = ["#312342", "#68406c", "#b683ca", "#e1c0eb"][k];
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI * 2) / 32 + t * 0.025 + k,
        rr = r + Math.sin(i * 2.3 + t * 0.15 + k) * 5 + k * 2;
      line(
        c,
        x + Math.cos(a) * rr,
        y + Math.sin(a) * rr,
        x + Math.cos(a + 0.09) * rr,
        y + Math.sin(a + 0.09) * rr,
        color,
        2,
      );
    }
  }
}
const pose = (h: ActiveAssist) => {
  const b = assistBeat(h);
  return b.phase === "entry"
    ? 0
    : b.phase === "idle"
      ? 1
      : b.phase === "prepare"
        ? b.p < 0.5
          ? 2
          : 3
        : b.phase === "attack"
          ? b.p < 0.5
            ? 4
            : 5
          : b.phase === "recover"
            ? 6
            : 7;
};
function warning(c: CanvasRenderingContext2D, h: ActiveAssist) {
  if (h.decorative) return;
  const beat = assistBeat(h);
  if (beat.phase !== "prepare" && beat.phase !== "attack") return;
  const color = h.id.startsWith("cream")
    ? "#cf9ae8"
    : h.id.startsWith("emerald")
      ? "#5dffc8"
      : h.id.startsWith("petshop")
        ? "#b9f4ff"
        : "#ffe39d";
  c.save();
  c.globalAlpha = beat.phase === "prepare" ? 0.35 + beat.p * 0.5 : 0.4;
  if (h.id === "emerald-net") {
    for (const dx of [-75, 75]) {
      line(c, h.lane + dx, 430, h.lane + dx, 580, color, 2);
      ring(c, h.lane + dx, 578, 24, 6, color);
    }
  } else if (h.id.startsWith("cream")) {
    const r = creamRoute(h),
      from = Math.min(r.start, r.end),
      to = Math.max(r.start, r.end);
    for (let x = from; x < to; x += 24) line(c, x, 579, x + 12, 579, color, 2);
  } else {
    ring(c, h.lane, 579, h.id === "piccolo-blast" ? 120 : 75, 16, color, h.age);
    for (const dx of [-80, 80])
      line(c, h.lane + dx, 566, h.lane + dx, 582, color, 3);
  }
  c.restore();
}
function creamPose(
  c: CanvasRenderingContext2D,
  images: EventImages | undefined,
  h: ActiveAssist,
) {
  const b = assistBeat(h),
    pos = assistPosition(h);
  let row = 0,
    frame = 5;
  if (b.phase === "prepare") {
    const f = 5 + Math.min(5, Math.floor(b.p * 6));
    row = f >= 8 ? 1 : 0;
    frame = f % 8;
  } else if (["attack", "recover", "exit"].includes(b.phase)) return;
  drawAssistBody(c, images, "cream", row, frame, pos.x, pos.y, 158, h.side > 0);
}
/** NPC identity uses sprites; every attack, warning, trail and particle below is code. */
export function drawArenaAssists(
  c: CanvasRenderingContext2D,
  a: ArenaState,
  m: Match | undefined,
  images?: EventImages,
) {
  const s = a.assists;
  if (!s || a.budokai?.sequence || a.cairo?.travel) return;
  const h = s.active;
  if (!h) {
    if (a.budokai?.area === "tournament") {
      drawAssistBody(c, images, "crane", 1, 1, 1210, 423, 48);
      drawAssistBody(
        c,
        images,
        "rivals",
        1,
        a.tick % 480 < 35 ? 2 : 1,
        76,
        423,
        76,
      );
    } else if (a.cairo?.area === "mansion") {
      drawAssistBody(c, images, "horus", 0, 1, 1070, 265, 58);
    } else if (a.cairo?.area === "street") {
      drawAssistBody(c, images, "emerald", 0, 1, 1010, 332, 82);
      drawAssistBody(
        c,
        images,
        "crusaders",
        0,
        a.tick % 540 < 65 ? 2 : 1,
        910,
        338,
        63,
      );
    } else if (a.cairo?.area === "viaduct") {
      drawAssistBody(c, images, "crusaders", 0, 1, 245, 420, 75);
    }
    return;
  }
  const spec = assistSpecs[h.id],
    b = assistBeat(h),
    pos = assistPosition(h);
  warning(c, h);
  if (h.id.startsWith("cream")) creamPose(c, images, h);
  else if (spec.actor !== "urban") {
    const body = bodies[spec.actor];
    if (body) {
      let frame = pose(h),
        p = pos;
      if (h.id === "nam-dive")
        frame =
          b.phase === "prepare"
            ? b.p < 0.2
              ? 2
              : 3
            : b.phase === "attack"
              ? b.p < 0.62
                ? 4
                : 5
              : frame;
      if (h.id === "petshop-dive" && b.phase === "attack") {
        const v = assistProjectiles(h)[0];
        if (v) p = { x: v.x, y: v.y + 35 };
        frame = 5;
      }
      drawAssistBody(
        c,
        images,
        ...(body.slice(0, 2) as [string, number]),
        frame,
        p.x,
        p.y,
        body[2],
        h.side > 0,
      );
    }
  }
  if (
    (spec.actor === "petshop" || spec.actor === "kakyoin") &&
    ["prepare", "attack", "recover"].includes(b.phase)
  ) {
    c.save();
    c.globalAlpha =
      b.phase === "recover" ? 1 - b.p : Math.min(1, b.p * 4 + 0.25);
    drawAssistBody(
      c,
      images,
      spec.actor === "petshop" ? "horus" : "emerald",
      1,
      b.phase === "prepare"
        ? 2 + Math.min(1, Math.floor(b.p * 2))
        : b.phase === "attack"
          ? 4 + Math.min(1, Math.floor(b.p * 2))
          : 6,
      pos.x - h.side * 68,
      pos.y - 8,
      spec.actor === "petshop" ? 133 : 145,
      h.side > 0,
    );
    c.restore();
  }
  if (h.id.startsWith("petshop") && h.variant === 0) {
    drawAssistBody(
      c,
      images,
      "fool",
      0,
      b.phase === "attack" ? 4 : 1,
      620,
      580,
      44,
    );
    if (["prepare", "attack"].includes(b.phase)) {
      drawAssistBody(
        c,
        images,
        "fool",
        1,
        b.phase === "attack" ? 4 : 2,
        650,
        580,
        110,
      );
      for (let k = 0; k < 6; k++)
        ring(c, 650, 570 - k * 10, 45 - k * 3, 5, "#ceb27d", h.age + k);
    }
  }
  if (h.id.startsWith("cream")) {
    drawAssistBody(
      c,
      images,
      "chariot",
      0,
      b.phase === "attack" ? 4 : 1,
      h.side < 0 ? 1090 : 190,
      580,
      123,
      h.side < 0,
    );
    if (b.phase === "attack")
      drawAssistBody(
        c,
        images,
        "chariot",
        1,
        4,
        h.side < 0 ? 1020 : 260,
        580,
        132,
        h.side < 0,
      );
  }
  if (!h.decorative && ["prepare", "attack"].includes(b.phase)) {
    c.save();
    c.textAlign = "center";
    c.font = "bold 12px monospace";
    c.lineWidth = 4;
    c.strokeStyle = "#141628";
    c.strokeText(spec.label, 640, 175);
    c.fillStyle = "#f2e6c2";
    c.fillText(spec.label, 640, 175);
    c.restore();
  }
}
export function drawAssistEffects(c: CanvasRenderingContext2D, m: Match) {
  const a = m.arena,
    s = a.assists,
    h = s?.active;
  if (!s || a.cairo?.travel || a.budokai?.sequence) return;
  c.save();
  c.imageSmoothingEnabled = false;
  if (h && !h.decorative) {
    const b = assistBeat(h),
      pos = assistPosition(h),
      dir = -h.side,
      seed = h.serial * 73;
    const attack = b.phase === "attack";
    if (b.phase === "prepare") {
      if (h.id === "jackie-thunder" && b.p > 0.4)
        bolt(
          c,
          pos.x + dir * 30,
          pos.y - 75,
          pos.x + dir * 65,
          pos.y - 65,
          h.age,
        );
      if (
        h.id === "tien-kikoho" ||
        h.id === "piccolo-blast" ||
        h.id === "chiaotzu-psi"
      )
        for (let i = 0; i < 9; i++) {
          const ang = (i * Math.PI * 2) / 9 + h.age * 0.03,
            r = 30 + 20 * (1 - b.p);
          line(
            c,
            pos.x + Math.cos(ang) * r,
            pos.y - 80 + Math.sin(ang) * r,
            pos.x + Math.cos(ang) * (r - 7),
            pos.y - 80 + Math.sin(ang) * (r - 7),
            h.id === "chiaotzu-psi" ? "#f7a6e4" : "#fff2b1",
            2,
          );
        }
    }
    if (attack) {
      if (h.id === "jackie-thunder") {
        bolt(c, pos.x + dir * 42, pos.y - 85, h.lane, 525, h.age);
        for (let i = 0; i < 4; i++)
          bolt(
            c,
            h.lane,
            525,
            h.lane + Math.cos(i * 1.7 + h.age) * 45,
            525 + Math.sin(i * 1.7 + h.age) * 50,
            h.age + i,
          );
      }
      if (h.id === "tien-kikoho" && b.p > 0.2) {
        poly(
          c,
          [
            [pos.x - 12, pos.y - 90],
            [pos.x + 12, pos.y - 90],
            [h.lane + 80, 565],
            [h.lane - 80, 565],
          ],
          "#fff2b458",
        );
        poly(
          c,
          [
            [h.lane - 80, 565],
            [h.lane + 80, 565],
            [h.lane + 105, 581],
            [h.lane - 105, 581],
          ],
          "#fffbd9a8",
          "#ffdf84",
        );
        dust(c, h.lane, 575, b.tick - 10, seed);
      }
      if (h.id === "piccolo-blast" && b.p > 0.25) {
        const x = pos.x + dir * 35,
          y = pos.y - 80;
        poly(
          c,
          [
            [x, y - 10],
            [h.lane + 120, 510],
            [h.lane + 120, 565],
            [h.lane - 120, 565],
            [h.lane - 120, 510],
            [x, y + 10],
          ],
          "#f1e79f59",
        );
        ring(
          c,
          h.lane,
          540,
          110 * Math.sin(b.p * Math.PI),
          80,
          "#fff9c1",
          h.age,
        );
        dust(c, h.lane, 575, b.tick - 20, seed);
      }
      if (h.id === "chiaotzu-psi")
        for (let i = 0; i < 4; i++)
          ring(
            c,
            h.lane,
            515,
            (30 + i * 10) * (1 + 0.08 * Math.sin(h.age * 0.2)),
            40 + i * 5,
            i % 2 ? "#ffe2f3" : "#f0a0e2",
            h.age,
          );
      if (h.id === "nam-dive") {
        for (let n = 0; n < 8; n++)
          line(
            c,
            pos.x - 30 + n * 9,
            pos.y - 110,
            pos.x - 30 + n * 9,
            pos.y - 145 - n * 3,
            "#ede9da99",
            2,
          );
        if (b.p > 0.62) dust(c, h.lane, 580, (b.p - 0.62) * 100, seed);
      }
      if (h.id === "yamcha-fang" || h.id === "star-strike") {
        for (let n = 0; n < 4; n++) {
          const x = pos.x + dir * (30 + n * 12);
          line(
            c,
            x,
            pos.y - 95 + n * 8,
            x + dir * 55,
            pos.y - 85 + n * 8,
            n % 2 ? "#fff0bb" : "#e9d6ef",
            2,
          );
        }
        dust(c, pos.x, 578, b.tick % 35, seed, "#bfb4a3", 10);
      }
      for (const p of assistProjectiles(h)) {
        if (h.id === "petshop-ice") {
          crystal(c, p.x, p.y, p.w, p.h, true);
          for (let n = 0; n < 4; n++)
            crystal(c, p.x - dir * n * 4, p.y - n * 9, 4, 9, true);
        } else if (h.id === "petshop-dive")
          for (let n = 0; n < 9; n++)
            crystal(c, p.x - dir * n * 9, p.y - 20 - n * 3, 8, 22, true);
        else if (h.id === "emerald-splash" || h.id === "emerald-net") {
          crystal(c, p.x, p.y, 18, 34, false);
          for (let n = 0; n < 4; n++)
            line(
              c,
              p.x - dir * (8 + n * 5),
              p.y - n * 3,
              p.x - dir * (12 + n * 5),
              p.y - n * 3,
              "#63e8ac80",
              2,
            );
        } else if (h.id.startsWith("cream")) {
          voidBall(c, p.x, p.y, p.w * 0.46, h.age);
          dust(c, p.x, 580, b.tick % 55, seed, "#9c93ae", 15);
        }
      }
      if (h.id === "emerald-net")
        for (let i = 0; i < 2; i++) {
          const x = h.lane + i * 150 - 75;
          line(c, pos.x, pos.y - 65, x, 450, "#2c785e", 4);
          line(c, x, 450, x, 580, "#8bffcd", 2);
          ring(c, x, 578, 25, 6, "#b5ffdf", h.age);
        }
    }
    if (
      b.phase === "recover" &&
      ["tien-kikoho", "nam-dive", "piccolo-blast"].includes(h.id)
    )
      dust(c, h.lane, 580, b.tick + 20, seed);
  }
  for (const bind of s.bindings) {
    const f = m.fighters[bind.seat];
    if (bind.kind === "psychic")
      for (let i = 0; i < 3; i++)
        ring(c, f.x, f.y - 50, 26 + i * 5, 50 + i * 4, "#e9a5e3", s.clock);
    else {
      for (let i = 0; i < 5; i++)
        crystal(c, f.x - 23 + i * 12, f.y - 15 - (i % 2) * 20, 16, 35, true);
    }
    c.fillStyle = "#fff2c9";
    c.font = "10px monospace";
    c.textAlign = "center";
    c.fillText("ALTERNE GOLPES E PULO PARA ESCAPAR", f.x, f.y - 155);
  }
  c.restore();
}
/** Shared procedural light for the tournament's spirit and resurrection scenes. */
export function drawSpiritAura(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  height = 220,
  blue = false,
) {
  c.save();
  const color = blue ? "#bdeefa" : "#ffea9e";
  for (let pass = 0; pass < 3; pass++) {
    c.globalAlpha = (3 - pass) * 0.08;
    poly(
      c,
      [
        [x - 38 - pass * 12, y],
        [x - 27 - pass * 11, y - height * 0.5],
        [x, y - height],
        [x + 27 + pass * 11, y - height * 0.5],
        [x + 38 + pass * 12, y],
      ],
      color,
    );
  }
  c.globalAlpha = 0.7;
  ring(c, x, y - height + 16, 20, 5, color, t);
  for (let n = 0; n < 22; n++) {
    const p = (t * 0.025 + n * 0.137) % 1,
      xx = x + Math.sin(n * 2.4 + t * 0.02) * 46 * (1 - p),
      yy = y - p * height;
    c.fillStyle = n % 3 ? color : "#fffaf0";
    c.fillRect(q(xx), q(yy), 2, n % 3 ? 6 : 3);
  }
  ring(c, x, y - 2, 48, 10, color, t);
  c.restore();
}
export function drawSpiritBurst(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  blue = false,
) {
  c.save();
  const color = blue ? "#c6efff" : "#ffe3a4";
  for (let k = 0; k < 3; k++) {
    c.globalAlpha = Math.max(0, 1 - t / 70) * (0.8 - k * 0.2);
    ring(c, x, y, 20 + t * (2 + k * 0.8), 12 + t * (1 + k * 0.1), color, t);
  }
  c.globalAlpha = 1;
  dust(c, x, y, t, 183, color, 35);
  c.restore();
}
