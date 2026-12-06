import type { Match } from "../engine/combat";
import { johnnyScene } from "../engine/johnny-scenes";
import { johnnySuperBeats } from "../engine/johnny-scene-data";
import { Animator } from "./animator";
import { gyroAnimations, act4SuperAnimations } from "./johnny-animations";
import { slowDancerAnimations } from "./johnny-horse-animations";
import { drawGoldenSpiral } from "./johnny-spin-fx";
type Sheets = Map<string, HTMLImageElement | HTMLCanvasElement>;
const gyro = new Animator(gyroAnimations),
  horse = new Animator(slowDancerAnimations),
  act4 = new Animator(act4SuperAnimations);
/** ACT4 2.0 measured ~183px against Samurai 130px. 0.76 targets ~139px. */
export const ACT4_SCENE_SCALE = 0.76;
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
  // Anchor at the Animator pivot (feet); never scale the world position.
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
    scale = s.phase === "ora" ? 1.13 : s.phase === "rotation" ? 1.08 : 1.04,
    half = 640 / scale;
  return {
    x: Math.max(half, Math.min(1280 - half, (a.x + b.x) / 2)),
    y: 360,
    scale,
    shakeX: s.hold ? Math.sin(s.clock * 2) * 2 : 0,
    shakeY: s.hold ? 1 : 0,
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
  draw(c, sheets, gyro, "gyroRelayCharge", t, g.x, g.y, s.facing);
  if (!s.mounted && s.phase !== "release") {
    if (t < 36)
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
    else if (t >= 62 && t < 90)
      draw(
        c,
        sheets,
        horse,
        "gallop",
        t,
        a.x - (t - 62) * 22 * s.facing,
        s.floor,
        -s.facing,
      );
  }
  if (s.phase === "release" || t < 47 || t > 185) return;
  const last = johnnySuperBeats.filter((x) => x.at <= t).at(-1),
    next = johnnySuperBeats.find((x) => x.at >= t && x.visual !== "nail");
  const hit = last && t - last.at < 4 ? last : next;
  const clip =
    t < 71
      ? "reveal"
      : hit?.visual === "upper"
        ? "upper"
        : hit?.visual === "finish" || t >= 157
          ? "finish"
          : hit?.visual === "left"
            ? "left"
            : "right";
  const tick = t < 71 ? (t - 47) * 1.6 : hit ? Math.max(0, t - hit.at + 9) : 0;
  draw(
    c,
    sheets,
    act4,
    clip,
    tick,
    b.x - (clip === "upper" ? 80 : 108) * s.facing,
    s.floor,
    s.facing,
    Math.min(1, (t - 47) / 6, (188 - t) / 7),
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
    t = s.age;
  if (t < 70) {
    drawGoldenSpiral(
      c,
      a.x + 35 * s.facing,
      a.y - 65,
      t,
      28 + Math.sin(t * 0.15) * 6,
    );
    c.save();
    c.strokeStyle = "#ffe6a5";
    c.lineWidth = 1.5;
    c.translate(a.x, a.y - 105);
    c.rotate(t * 0.05);
    for (let j = 0; j < 3; j++) {
      const r = 24 + j * 17;
      c.globalAlpha = 0.5 - j * 0.1;
      c.strokeRect(-r / 2, -r * 0.809, r, r * 1.618);
    }
    c.restore();
  }
  if (t >= 60 && t <= 73) {
    const u = Math.min(1, (t - 60) / 10),
      x = a.x + (b.x - a.x) * u,
      y = a.y - 50 + (b.y - 60 - a.y + 50) * u;
    c.save();
    c.strokeStyle = "#fff0bd";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 25 * s.facing, y);
    c.lineTo(x, y);
    c.stroke();
    c.restore();
    drawGoldenSpiral(c, x, y, t, 12);
  }
  if (s.phase === "rotation") {
    drawGoldenSpiral(c, b.x, b.y - 55, t, 42 + (t - 157) * 1.1);
    c.save();
    c.strokeStyle = "#c3e5ef";
    c.globalAlpha = 0.65;
    c.lineWidth = 1.5;
    for (let j = 0; j < 5; j++) {
      const w = 24 + j * 9;
      c.beginPath();
      c.ellipse(
        b.x,
        b.y - 50,
        w,
        w * 0.45,
        Math.sin(t * 0.17 + j),
        0,
        Math.PI * 1.8,
      );
      c.stroke();
    }
    c.restore();
  }
  if (s.hold) {
    c.save();
    c.translate(b.x, b.y - 65);
    c.strokeStyle = "#ffefbd";
    c.lineWidth = 2.5;
    for (let j = 0; j < 7; j++) {
      const angle = (j * Math.PI * 2) / 7;
      c.beginPath();
      c.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
      c.lineTo(Math.cos(angle) * 27, Math.sin(angle) * 27);
      c.stroke();
    }
    c.restore();
  }
}
export function drawJohnnySuperLabel(c: CanvasRenderingContext2D, m: Match) {
  if (!johnnyScene(m)) return;
  c.save();
  c.textAlign = "center";
  c.font = "bold 15px monospace";
  c.fillStyle = "#f5deb0";
  c.fillText("INFINITE ROTATION — TUSK ACT4", 640, 174);
  c.restore();
}
