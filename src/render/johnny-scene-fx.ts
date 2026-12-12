import type { Match } from "../engine/combat";
import { johnnyScene } from "../engine/johnny-scenes";
import { act4ActionAt, johnnySuperActions } from "../engine/johnny-scene-data";
import { Animator } from "./animator";
import { gyroAnimations, act4SuperAnimations } from "./johnny-animations";
import { slowDancerAnimations } from "./johnny-horse-animations";
import { drawGoldenSpiral } from "./johnny-spin-fx";
type Sheets = Map<string, HTMLImageElement | HTMLCanvasElement>;
const gyro = new Animator(gyroAnimations),
  horse = new Animator(slowDancerAnimations),
  act4 = new Animator(act4SuperAnimations);
/** 195 opaque pixels in the reveal cel become 140.4 world pixels, around the feet pivot. */
export const ACT4_SCENE_SCALE = 0.72;
function draw(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  a: Animator,
  clip: string,
  t: number,
  x: number,
  y: number,
  facing: number,
  alpha = 1,
  renderScale = 1,
) {
  a.update(clip);
  a.seekTick(t);
  const s = a.sprite(),
    image = sheets.get(s.sheet);
  if (!image) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(Math.round(x), Math.round(y));
  c.scale(facing * renderScale, renderScale);
  c.drawImage(
    image,
    s.x,
    s.y,
    s.width,
    s.height,
    -s.pivot.x,
    -s.pivot.y,
    s.width,
    s.height,
  );
  c.restore();
}
export function johnnySceneCamera(m: Match) {
  const s = johnnyScene(m);
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    t = s.age,
    action = act4ActionAt(t);
  const scale =
    s.phase === "reveal"
      ? 1.14
      : s.phase === "heavy"
        ? 1.12
        : s.phase === "ora2"
          ? 1.11
          : s.phase === "thanks"
            ? 1.08
            : s.phase === "rotation"
              ? 1.1
              : 1.06;
  const half = 640 / scale,
    focus = s.phase === "thanks" ? a.x + 45 * s.facing : (a.x + b.x) / 2;
  const contact =
    action &&
    t >= action.contact &&
    t < action.contact + Math.min(3, action.weight + 1);
  return {
    x: Math.max(half, Math.min(1280 - half, focus)),
    y: 360,
    scale,
    shakeX: contact ? Math.sin(s.clock * 2.1) * action.weight : 0,
    shakeY: s.hold ? Math.min(2, s.hold) : 0,
  };
}
export function drawJohnnySceneCompanions(
  c: CanvasRenderingContext2D,
  m: Match,
  sheets: Sheets,
) {
  const s = johnnyScene(m);
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    g = a.johnny!.gyro,
    t = s.age;
  if (t < 90 || t >= 290 || s.phase === "release")
    draw(
      c,
      sheets,
      gyro,
      t < 34 || (t >= 290 && t < 308)
        ? "transfer"
        : t < 70
          ? "gyroRelayLow"
          : "backward",
      t >= 290 ? t - 290 : t,
      g.x,
      g.y,
      s.facing,
    );
  if (!s.mounted && s.phase !== "release") {
    if (t < 34)
      draw(
        c,
        sheets,
        horse,
        "gallop",
        t,
        a.johnny!.prelude?.x ?? a.x,
        s.floor,
        s.facing,
      );
    else if (t >= 52 && t < 82)
      draw(
        c,
        sheets,
        horse,
        "gallop",
        t,
        a.x - (t - 52) * 22 * s.facing,
        s.floor,
        -s.facing,
      );
  }
  if (s.phase === "release" || t < 58 || t >= 340) return;
  const action = act4ActionAt(t);
  let clip = "idle",
    tick = (t - 58) % 48,
    x = b.x - 78 * s.facing,
    y = t >= 94 ? Math.min(s.floor, b.y + 25) : s.floor;
  if (t < 76) {
    clip = "reveal";
    tick = t - 58;
  } else if (action) {
    clip = action.clip;
    const before = t <= action.contact;
    const frame = before
      ? Math.min(
          3,
          Math.floor(
            (3 * (t - action.start)) / (action.contact - action.start),
          ),
        )
      : Math.min(
          5,
          3 +
            Math.floor(
              (3 * (t - action.contact)) / (action.end - action.contact),
            ),
        );
    const data = act4SuperAnimations.clips[clip];
    tick = (data.durations ?? [1, 1, 1, 1, 1, 1])
      .slice(0, frame)
      .reduce((sum, n) => sum + n, 0);
    const u = (t - action.start) / (action.end - action.start);
    x += (Math.sin(u * Math.PI) * 9 - 5) * s.facing;
    if (s.phase === "ora2")
      y -= action.clip.startsWith("pursuit") ? Math.sin(u * Math.PI) * 24 : 0;
  } else if (t >= 330) {
    clip = "heavy3";
    tick = 5;
  }
  draw(
    c,
    sheets,
    act4,
    clip,
    tick,
    x,
    y,
    s.facing,
    Math.min(1, (t - 58) / 6, (342 - t) / 6),
    ACT4_SCENE_SCALE,
  );
}
export function drawJohnnySceneEffects(
  c: CanvasRenderingContext2D,
  m: Match,
  _sheets: Sheets,
) {
  const s = johnnyScene(m);
  if (!s || s.phase === "release") return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    g = a.johnny!.gyro,
    t = s.age,
    action = act4ActionAt(t);
  if (t < 60) {
    const flow = Math.min(1, Math.max(0, (t - 12) / 30));
    drawGoldenSpiral(c, g.x + 28 * s.facing, g.y - 90, t, 18);
    drawGoldenSpiral(
      c,
      g.x + (a.x - g.x) * flow,
      g.y - 90 + (a.y - 55 - g.y + 90) * flow,
      t,
      14 + flow * 13,
    );
    c.save();
    c.strokeStyle = "#eacb77aa";
    c.lineWidth = 1.5;
    c.translate(a.x + 30 * s.facing, a.y - 70);
    for (let i = 0; i < 4; i++) {
      const r = 12 + i * 10;
      c.beginPath();
      c.moveTo(-r, -r * 0.62);
      c.lineTo(r, -r * 0.62);
      c.lineTo(r, r * 0.62);
      c.stroke();
    }
    c.restore();
  }
  if (t >= 46 && t <= 63) {
    const u = Math.min(1, (t - 46) / 14),
      x = a.x + (b.x - a.x) * u,
      y = a.y - 50 + (b.y - 70 - a.y + 50) * u;
    drawGoldenSpiral(c, x, y, t, 12);
    c.save();
    c.strokeStyle = "#fff1bd";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 28 * s.facing, y + 2);
    c.lineTo(x, y);
    c.stroke();
    c.restore();
  }
  if (
    action &&
    t >= action.contact &&
    t < action.contact + Math.min(4, action.weight + 1)
  ) {
    const age = t - action.contact,
      r = 12 + action.weight * 7 + age * 4;
    c.save();
    c.translate(b.x, b.y - action.height);
    c.strokeStyle = action.weight > 1 ? "#ffe8a2" : "#f6e5c4";
    c.globalAlpha = 1 - age * 0.18;
    c.lineWidth = action.weight > 1 ? 3 : 1.5;
    for (let j = 0; j < 6; j++) {
      const theta = (j * Math.PI) / 3 + 0.3;
      c.beginPath();
      c.moveTo(Math.cos(theta) * 5, Math.sin(theta) * 5);
      c.lineTo(Math.cos(theta) * r, Math.sin(theta) * r);
      c.stroke();
    }
    c.restore();
    if (action.weight > 1)
      drawGoldenSpiral(c, b.x, b.y - action.height, t, r * 0.7);
  }
  if (["ora", "ora2"].includes(s.phase) && action) {
    c.save();
    c.strokeStyle = "#f6dfb366";
    c.lineWidth = 1;
    const direction = s.facing,
      acc = s.phase === "ora2" ? 2 : 1;
    for (let i = 0; i < 4 * acc; i++) {
      const y = b.y - 30 - i * 12,
        x = b.x - 90 * direction;
      c.beginPath();
      c.moveTo(x - (24 + i * 4) * direction, y + 3);
      c.lineTo(x + 20 * direction, y);
      c.stroke();
    }
    c.restore();
  }
  if (t >= 308) {
    const r = 18 + Math.min(1, (t - 308) / 12) * 48;
    drawGoldenSpiral(c, b.x - 15 * s.facing, b.y - 65, t, r);
    c.save();
    c.strokeStyle = "#c4d6e9";
    c.globalAlpha = 0.65;
    for (let j = 0; j < 7; j++) {
      const yy = b.y - 15 - j * 15,
        dx = Math.sin(t * 0.35 + j * 0.75) * 12;
      c.beginPath();
      c.ellipse(
        b.x + dx,
        yy,
        19 + j,
        5 + j * 0.4,
        t * 0.03 + j * 0.12,
        0,
        Math.PI * 1.7,
      );
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4 + t * 0.06,
        d = (t - 320) * 3 + (i % 3) * 7;
      if (d > 0 && d < 90) {
        c.fillStyle = i % 2 ? "#e8cb82" : "#d9c8e6";
        c.fillRect(
          b.x + Math.cos(angle) * d,
          b.y - 65 + Math.sin(angle) * d,
          2,
          2,
        );
      }
    }
    c.restore();
  }
}
export function drawJohnnySuperLabel(c: CanvasRenderingContext2D, m: Match) {
  const s = johnnyScene(m);
  if (!s) return;
  c.save();
  c.textAlign = "center";
  c.font = "bold 15px monospace";
  c.fillStyle = "#f5deb0";
  c.fillText(
    s.phase === "thanks"
      ? "ARIGATO, GYRO."
      : "ARIGATO GYRO — INFINITE ROTATION",
    640,
    s.phase === "thanks" ? 515 : 174,
  );
  c.restore();
}
