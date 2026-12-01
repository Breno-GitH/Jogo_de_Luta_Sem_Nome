import type { Fighter, Match } from "../engine/combat";
import { dhruvPoint } from "../engine/yuta-copy";
import { registerArenaSheet } from "./arena-registration";
import { drawYutaSlash, yutaEffectCel } from "./yuta-sprite-fx";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
let fold: HTMLCanvasElement | undefined;
export interface YutaTechniqueArt {
  slashes?: HTMLImageElement;
  copied?: HTMLImageElement;
  shikigami?: HTMLImageElement;
  bodies?: HTMLImageElement;
}
export function yutaTechniqueCamera(m: Match) {
  const f = m.fighters.find(
    (f) =>
      f.moveId === "yutaCursedSpeech" &&
      f.state === "attack" &&
      f.stateFrame >= 14 &&
      f.stateFrame <= 44,
  );
  if (!f) return;
  const p = Math.sin(((f.stateFrame - 14) / 30) * Math.PI),
    scale = 1 + p * 0.045,
    half = 640 / scale;
  return {
    x: Math.max(
      half,
      Math.min(1280 - half, (m.fighters[0].x + m.fighters[1].x) / 2),
    ),
    y: 360,
    scale,
    shakeX: 0,
    shakeY: 0,
  };
}
function speech(
  c: CanvasRenderingContext2D,
  f: Fighter,
  art: YutaTechniqueArt,
  enabled: boolean,
) {
  const t = f.stateFrame;
  if (t < 14 || t > 46) return;
  if (t >= 26) {
    const r = 50 * Math.min(4, Math.max(1, t - 27)),
      age = Math.max(0, t - 26),
      frame = Math.min(5, Math.floor(age / 2));
    yutaEffectCel(
      c,
      art.copied,
      0,
      frame,
      f.x + f.facing * (22 + r / 2),
      f.y - 109,
      r + 32,
      145,
      f.facing,
      0.5 * (t < 32 ? 1 : clamp((43 - t) / 11)),
      3,
    );
  }
  // A real original portrait makes the canon mouth and tongue seals readable at gameplay scale.
  if (enabled && art.bodies?.complete && art.bodies.naturalWidth && t <= 39) {
    const frames = registerArenaSheet(art.bodies, 6, 4)[3],
      frame = t < 21 ? 1 : t < 27 ? 2 : t < 33 ? 3 : 4,
      cel = frames[frame],
      scale = 148 / frames[3].height,
      left = f.id === 0 ? 42 : 1030;
    c.save();
    c.globalAlpha = Math.min(1, (t - 14) / 4, (40 - t) / 4);
    c.imageSmoothingEnabled = false;
    c.drawImage(cel.image, left, 170, cel.width * scale, cel.height * scale);
    c.restore();
  }
  if (t >= 24 && t <= 41) {
    c.save();
    c.textAlign = "center";
    c.font = "bold 17px monospace";
    c.fillStyle = "#f0e4ff";
    c.strokeStyle = "#251735";
    c.lineWidth = 4;
    c.strokeText("NÃO SE MOVA!", f.x, f.y - 164);
    c.fillText("NÃO SE MOVA!", f.x, f.y - 164);
    c.restore();
  }
}
function thinIce(
  c: CanvasRenderingContext2D,
  f: Fighter,
  art: YutaTechniqueArt,
  enabled: boolean,
) {
  const t = f.stateFrame;
  if (t < 10 || t > 42) return;
  const progress = clamp((t - 10) / 12),
    x = f.x + f.facing * 52,
    y = f.y - 132,
    w = 142,
    h = 118;
  if (enabled && t < 27) {
    if (!fold) {
      fold = document.createElement("canvas");
      fold.width = 160;
      fold.height = 128;
    }
    const bc = fold.getContext("2d")!,
      matrix = c.getTransform(),
      left = f.facing > 0 ? x : x - w,
      sx = Math.max(0, Math.round(matrix.a * left + matrix.e)),
      sy = Math.max(0, Math.round(matrix.d * y + matrix.f)),
      sw = Math.min(c.canvas.width - sx, Math.ceil(w * Math.abs(matrix.a))),
      sh = Math.min(c.canvas.height - sy, Math.ceil(h * Math.abs(matrix.d)));
    if (sw > 0 && sh > 0) {
      bc.clearRect(0, 0, 160, 128);
      bc.drawImage(c.canvas, sx, sy, sw, sh, 0, 0, 160, 128);
      c.save();
      c.translate(x, y);
      c.scale(f.facing, 1);
      c.globalAlpha = 0.65 * progress;
      for (let band = 0; band < 6; band++)
        c.drawImage(
          fold,
          0,
          (band * 128) / 6,
          160,
          128 / 6,
          Math.round(Math.sin(band * 0.8 + t * 0.15) * 10 * progress),
          (band * h) / 6,
          w,
          h / 6 + 1,
        );
      c.restore();
    }
  }
  const age = t - 22,
    row = age < 0 ? 1 : 2,
    frame =
      age < 0
        ? Math.min(5, Math.floor(progress * 6))
        : Math.min(5, Math.floor(age / 3));
  yutaEffectCel(
    c,
    art.copied,
    row,
    frame,
    f.x + f.facing * 112,
    f.y - 79,
    218,
    168,
    f.facing,
    age < 0 ? 0.8 * progress : clamp((43 - t) / 8),
    3,
  );
}
function shikigami(
  c: CanvasRenderingContext2D,
  f: Fighter,
  art: YutaTechniqueArt,
) {
  for (const route of f.yuta!.copy.routes) {
    if (route.age < 0) continue;
    const end = Math.min(70, route.age),
      opacity = route.age > 70 ? clamp((94 - route.age) / 24) : 1;
    c.save();
    c.globalAlpha = opacity;
    c.strokeStyle = "#d9c9ed";
    c.lineWidth = 1;
    c.beginPath();
    const first = Math.max(0, end - 12);
    for (let t = first; t <= end; t += 2) {
      const p = dhruvPoint(route, t);
      t === first ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y);
    }
    c.stroke();
    c.restore();
    if (
      route.age > 70 ||
      !art.shikigami?.complete ||
      !art.shikigami.naturalWidth
    )
      continue;
    const p = dhruvPoint(route),
      next = dhruvPoint(route, route.age + 1),
      cel = registerArenaSheet(art.shikigami, 6, 2)[route.age > 34 ? 1 : 0][
        Math.floor(route.age / 4) % 6
      ],
      reference = registerArenaSheet(art.shikigami, 6, 2)[0][0],
      scale = 48 / reference.height;
    c.save();
    c.translate(Math.round(p.x), Math.round(p.y));
    c.rotate(Math.atan2(next.y - p.y, next.x - p.x) - Math.PI / 2);
    c.globalAlpha = opacity;
    c.imageSmoothingEnabled = false;
    c.drawImage(
      cel.image,
      (-cel.width * scale) / 2,
      (-cel.height * scale) / 2,
      cel.width * scale,
      cel.height * scale,
    );
    c.restore();
  }
}
export function drawYutaTechniques(
  c: CanvasRenderingContext2D,
  m: Match,
  enabled: boolean,
  art: YutaTechniqueArt = {},
) {
  for (const f of m.fighters) {
    if (!f.yuta) continue;
    if (enabled) drawYutaSlash(c, f, art.slashes);
    if (f.state === "attack") {
      if (f.moveId === "yutaCursedSpeech") speech(c, f, art, enabled);
      else if (f.moveId === "yutaThinIce") thinIce(c, f, art, enabled);
    }
    shikigami(c, f, art);
  }
}
