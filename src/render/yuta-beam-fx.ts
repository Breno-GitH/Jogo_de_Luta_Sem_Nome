import type { Fighter, Match } from "../engine/combat";
import {
  beamProfile,
  beamMouth,
  beamPhase,
  beamVolume,
} from "../engine/yuta-beam";
import { rikaV5Cel } from "./rika-v5-art";

export function beamCel(
  full: boolean,
  age: number,
  startup: number,
  active: number,
  recovery: number,
) {
  const phase =
    age < startup ? "charge" : age < startup + active ? "fire" : "recovery";
  return {
    row: phase === "charge" ? 0 : 1,
    frame:
      phase === "charge"
        ? Math.min(5, Math.floor((age / startup) * 6))
        : phase === "fire"
          ? Math.min(2, Math.floor(((age - startup) / active) * 3))
          : 3 +
            Math.min(2, Math.floor(((age - startup - active) / recovery) * 3)),
    phase,
  };
}
// Mouth coordinates are relative to each registered body cel, not to a stale follower position.
const mouthX = [
    [0.63, 0.64, 0.7, 0.72, 0.75, 0.84],
    [0.87, 0.855, 0.78, 0.76, 0.7, 0.67],
    [0.62, 0.64, 0.65, 0.67, 0.68, 0.7],
    [0.73, 0.73, 0.73, 0.7, 0.62, 0.62],
  ],
  mouthY = [
    [0.38, 0.4, 0.41, 0.47, 0.47, 0.5],
    [0.5, 0.5, 0.5, 0.45, 0.37, 0.38],
    [0.38, 0.4, 0.44, 0.47, 0.55, 0.68],
    [0.69, 0.69, 0.61, 0.52, 0.46, 0.42],
  ];
export function drawBeamRika(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  o: { x: number; y: number },
  facing: number,
  full: boolean,
  age: number,
  startup: number,
  active: number,
  recovery: number,
  alpha = 1,
) {
  if (!image?.complete || !image.naturalWidth) return;
  const pose = beamCel(full, age, startup, active, recovery),
    selected = rikaV5Cel(image, pose.row * 6 + pose.frame),
    cel = selected.cel,
    scale = (full ? 270 : 210) / selected.reference,
    mouthRow = (full ? 2 : 0) + pose.row;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = alpha;
  c.translate(o.x, o.y);
  c.scale(facing, 1);
  c.drawImage(
    cel.image,
    -cel.width * mouthX[mouthRow][pose.frame] * scale,
    -cel.height * mouthY[mouthRow][pose.frame] * scale,
    cel.width * scale,
    cel.height * scale,
  );
  c.restore();
}
/** Bounded paths and deterministic harmonics; no particles or canvases are allocated in this draw loop. */
export function drawLoveEnergy(
  c: CanvasRenderingContext2D,
  o: { x: number; y: number },
  facing: number,
  age: number,
  startup: number,
  active: number,
  recovery: number,
  range: number,
  radius: number,
  full: boolean,
  seed = 0,
) {
  range = Math.max(1, range);
  const charge = Math.min(1, age / startup),
    a = age - startup,
    fire = a >= 0 && a < active,
    tail =
      a >= active ? Math.max(0, 1 - (a - active) / Math.min(14, recovery)) : 1;
  if (tail <= 0) return;
  c.save();
  c.translate(o.x, o.y);
  c.scale(facing, 1);
  c.globalCompositeOperation = "screen";
  if (a >= active) {
    c.globalAlpha = tail * 0.7;
    c.fillStyle = "#e8c8ef";
    for (let i = 0; i < 12; i++) {
      const x = (i * 43 + age * 5) % range,
        y = Math.sin(i * 1.7 + age * 0.2) * (radius + (a - active) * 2);
      c.fillRect(x, y, 2, 2);
    }
    c.restore();
    return;
  }
  if (!fire && a < 0) {
    const r = 5 + charge * 18,
      g = c.createRadialGradient(0, 0, 1, 0, 0, r * 2.8);
    g.addColorStop(0, "#fff9ff");
    g.addColorStop(0.3, "#ffd4ee");
    g.addColorStop(0.65, "#c383db80");
    g.addColorStop(1, "#6733a000");
    c.fillStyle = g;
    c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
    for (let i = 0; i < 9; i++) {
      const theta = (i * Math.PI * 2) / 9 + age * 0.13,
        x = Math.cos(theta) * (48 - charge * 28),
        y = Math.sin(theta) * (36 - charge * 20);
      c.strokeStyle = i % 2 ? "#e2b4f0" : "#f9e4ed";
      c.lineWidth = 1 + charge;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x * 0.4, y * 0.2, 0, 0);
      c.stroke();
    }
  } else {
    const envelope = fire ? Math.min(1, (a + 1) / 3) : tail,
      finalPulse = a >= active - 5 ? 1.12 : 1,
      w = radius * envelope * finalPulse * (1 + Math.sin(age * 1.8) * 0.07);
    const flare = c.createRadialGradient(
      -3,
      0,
      1,
      0,
      0,
      w * (full ? 2.25 : 1.9),
    );
    flare.addColorStop(0, "#fffef5");
    flare.addColorStop(0.28, "#fff1f8");
    flare.addColorStop(0.58, "#e7a8e2a0");
    flare.addColorStop(1, "#a366c900");
    c.fillStyle = flare;
    c.beginPath();
    c.ellipse(0, 0, w * 2.3, w * 2.3, 0, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(0, -w * 1.6, 0, w * 1.6);
    g.addColorStop(0, "#71369d00");
    g.addColorStop(0.18, "#b16ac786");
    g.addColorStop(0.36, "#f4b7da");
    g.addColorStop(0.5, "#fffdf8");
    g.addColorStop(0.64, "#f5c2e3");
    g.addColorStop(0.82, "#a969d188");
    g.addColorStop(1, "#71369d00");
    c.globalAlpha = tail;
    c.fillStyle = g;
    c.beginPath();
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i <= 24; i++) {
        const t = side ? 24 - i : i,
          x = (range * t) / 24,
          y =
            (side ? 1 : -1) *
            ((t === 24 ? 0.2 : t === 23 ? 0.6 : 1) *
              w *
              (0.75 +
                Math.sin(t * 0.7 + age * 1.1 + seed) * 0.1 +
                Math.cos(t * 1.4 - age) * 0.08));
        if (!side && !i) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    }
    c.closePath();
    c.fill();
    c.strokeStyle = "#fffdf5";
    c.lineWidth = Math.max(2, w * 0.24);
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i <= 18; i++)
      c.lineTo((range * i) / 18, Math.sin(i * 1.7 - age * 2) * 2);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const x = (age * 31 + i * 113 + seed * 7) % range;
      c.strokeStyle = i % 2 ? "#ffd2ec" : "#d9a8e9";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x - 30, Math.sin(i + age) * w * 0.8);
      c.lineTo(x + 14, Math.cos(i + age) * w * 0.6);
      c.stroke();
    }
    c.fillStyle = "#ffe9f8";
    for (let i = 0; i < 8; i++) {
      const x = (age * 17 + i * 67) % range,
        y = Math.sin(i * 2.6 + age * 0.4) * (w + 9);
      c.fillRect(x, y, 2 + (i % 2), 2);
    }
  }
  c.restore();
}
export function drawYutaBeam(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Map<string, HTMLImageElement>,
) {
  if (m.cinematicActive) return;
  for (const f of m.fighters) {
    const cast = f.yuta?.beam.active;
    if (!cast || f.state !== "attack") continue;
    const p = beamProfile(cast.full),
      o = beamMouth(f, cast)!,
      pose = beamPhase(cast),
      fade = cast.full
        ? 1
        : Math.min(
            1,
            cast.age / 8,
            Math.max(0, (p.startup + p.active + p.recovery - cast.age) / 12),
          );
    drawBeamRika(
      c,
      images.get(`yuta/rika-${cast.full ? "manifest" : "normal"}-beam-v5.png`),
      o,
      cast.facing,
      cast.full,
      cast.age,
      p.startup,
      p.active,
      p.recovery,
      fade,
    );
    const range =
      beamVolume(f, cast)?.w ??
      Math.max(1, Math.min(p.range, cast.facing > 0 ? 1280 - o.x : o.x));
    drawLoveEnergy(
      c,
      o,
      cast.facing,
      cast.age,
      p.startup,
      p.active,
      p.recovery,
      range,
      p.radius,
      cast.full,
      cast.serial,
    );
    if (cast.full && pose === "charge") {
      c.save();
      c.strokeStyle = "#e8d8ee";
      c.lineWidth = 2;
      c.globalAlpha = Math.min(1, cast.age / p.startup);
      c.beginPath();
      c.moveTo(f.x + cast.facing * 36, f.y - 70);
      c.quadraticCurveTo(f.x + cast.facing * 78, f.y - 150, o.x, o.y);
      c.stroke();
      c.restore();
    }
  }
}
