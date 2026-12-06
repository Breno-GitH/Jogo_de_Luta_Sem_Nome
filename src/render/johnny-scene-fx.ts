import type { Match } from "../engine/combat";
import {
  johnnyScene,
  johnnyExpected,
  sceneAction,
} from "../engine/johnny-scenes";
import { johnnyRoutes, johnnySuperBeats } from "../engine/johnny-scene-data";
import { Animator } from "./animator";
import {
  gyroAnimations,
  tuskAnimations,
  act4SuperAnimations,
} from "./johnny-animations";
import {
  slowDancerAnimations,
  valkyrieAnimations,
} from "./johnny-horse-animations";
import type { RelayControls } from "./yuta-qte-ui";
type Sheets = Map<string, HTMLImageElement | HTMLCanvasElement>;
const gyro = new Animator(gyroAnimations),
  horse = new Animator(slowDancerAnimations),
  valkyrie = new Animator(valkyrieAnimations),
  act4 = new Animator(act4SuperAnimations),
  tusks = tuskAnimations.map((x) => new Animator(x));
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
) {
  a.update(clip);
  a.seekTick(t);
  const s = a.sprite(),
    image = sheets.get(s.sheet);
  if (!image) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(Math.round(x), Math.round(y));
  c.scale(facing, 1);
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
    b = m.fighters[s.victim];
  const scale =
      s.phase === "release"
        ? 1.02
        : s.route === "super"
          ? s.age < 150
            ? 1.04
            : s.age < 330
              ? 1.1
              : 1.06
          : s.phase === "prompt"
            ? 1.1
            : 1.06,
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
    t = s.age,
    p = sceneAction(s);
  const mounted = s.route === "horseback";
  if (mounted)
    draw(
      c,
      sheets,
      valkyrie,
      s.phase === "action" && p?.gyro === "valkyrieThrow" ? "throw" : "gallop",
      t,
      g.x,
      g.y,
      s.facing,
    );
  else
    draw(
      c,
      sheets,
      gyro,
      s.phase === "action"
        ? s.route === "super"
          ? "gyroRelayCharge"
          : p!.gyro
        : "cover",
      s.route === "super" ? t % 30 : t,
      g.x,
      g.y,
      s.facing,
    );
  if (s.route === "super") {
    if (!s.mounted && s.phase !== "release" && t > 12 && t < 65) {
      const x =
        (s.facing === 1 ? -100 : 1380) +
        (a.x - (s.facing === 1 ? -100 : 1380)) * Math.min(1, (t - 12) / 48);
      draw(c, sheets, horse, "gallop", t, x, s.floor, s.facing);
    }
    if (!s.mounted && s.phase === "action" && t >= 198 && t < 240)
      draw(
        c,
        sheets,
        horse,
        "gallop",
        t,
        a.x - (t - 198) * 16 * s.facing,
        s.floor,
        -s.facing,
      );
    if (s.phase === "action" && t >= 150 && t < 440) {
      const beats = johnnySuperBeats.filter((x) => x.visual === "ora"),
        latest = beats.filter((x) => x.at <= t).at(-1),
        idx = latest ? beats.indexOf(latest) : 0;
      const clip =
        t < 198
          ? "reveal"
          : t < 330
            ? idx % 2
              ? "left"
              : "right"
            : t < 405
              ? "finish"
              : "idle";
      const tick =
        t < 198
          ? t - 150
          : t < 330
            ? (t - (latest?.at ?? 205) + 9 + 36) % 18
            : t - 330;
      draw(
        c,
        sheets,
        act4,
        clip,
        tick,
        t < 198 ? a.x - 45 * s.facing : b.x - 155 * s.facing,
        s.floor - 5,
        s.facing,
        Math.min(1, (t - 150) / 15, (440 - t) / 24),
      );
    }
  } else if (s.phase === "action") {
    const ta = tusks[p!.act - 1];
    draw(
      c,
      sheets,
      ta,
      "cast",
      t,
      a.x - 40 * s.facing,
      a.y - (mounted ? 110 : 20),
      s.facing,
      0.95,
    );
  }
  // These are the same two serialized Steel Balls, never extra props painted into a body cel.
  for (const ball of a.johnny!.powers.balls) {
    c.save();
    c.translate(Math.round(ball.x), Math.round(ball.y));
    c.fillStyle = "#26382d";
    c.beginPath();
    c.arc(0, 0, 7, 0, 7);
    c.fill();
    c.fillStyle = "#849953";
    c.beginPath();
    c.arc(-1, -1, 5, 0, 7);
    c.fill();
    c.strokeStyle = "#f0d890";
    c.beginPath();
    c.ellipse(0, 0, 4, 7, ball.age * 0.3, 0, 7);
    c.stroke();
    c.restore();
  }
}
function spiral(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  r: number,
) {
  c.beginPath();
  for (let k = 0; k < 65; k++) {
    const a = k * 0.23 + t * 0.13,
      d = (r * k) / 65;
    const px = x + Math.cos(a) * d,
      py = y + Math.sin(a) * d * 0.75;
    k ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.stroke();
}
export function drawJohnnySceneEffects(
  c: CanvasRenderingContext2D,
  m: Match,
  sheets: Sheets,
) {
  const s = johnnyScene(m);
  if (!s || s.phase === "release") return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    t = s.age,
    p = sceneAction(s);
  c.save();
  c.lineWidth = 2;
  c.strokeStyle = "#efd38d";
  if (s.route === "super") {
    if (t > 70 && t < 198) {
      c.save();
      c.translate(a.x + 30 * s.facing, a.y - 100);
      c.rotate(t * 0.028);
      for (let k = 0; k < 4; k++) {
        const w = 38 + k * 24;
        c.globalAlpha = 0.7 - k * 0.13;
        c.strokeRect(-w / 2, -w / 0.618 / 2, w, w / 0.618);
      }
      c.restore();
    }
    if (t > 190 && t < 210) {
      const u = Math.min(1, (t - 190) / 15),
        x = a.x + (b.x - a.x) * u,
        y = a.y - 50 + (b.y - 60 - (a.y - 50)) * u;
      c.fillStyle = "#f2f5cf";
      c.fillRect(x - 18 * s.facing, y - 3, 20, 6);
      spiral(c, x, y, t, 16);
    }
    if (t > 330 && t < 405) {
      spiral(c, b.x, b.y - 64, t, 70);
      c.strokeStyle = "#efb9f2";
      spiral(c, b.x, b.y - 64, -t, 43);
    }
    if (t >= 395 && t < 420) {
      c.globalAlpha = (420 - t) / 25;
      c.lineWidth = 4;
      for (let k = 0; k < 8; k++) {
        const r = (t - 395) * 4 + 10,
          ang = (k * Math.PI) / 4;
        c.beginPath();
        c.moveTo(b.x + Math.cos(ang) * r, b.y - 60 + Math.sin(ang) * r);
        c.lineTo(
          b.x + Math.cos(ang) * (r + 36),
          b.y - 60 + Math.sin(ang) * (r + 36),
        );
        c.stroke();
      }
    }
  } else if (s.phase === "action") {
    if (p!.portal) {
      for (const x of [a.x + 24 * s.facing, b.x - 45 * s.facing]) {
        c.fillStyle = "#151322";
        c.beginPath();
        c.ellipse(x, a.y - 45, 13, 25, 0, 0, 7);
        c.fill();
        c.stroke();
      }
      if (p!.owner === "johnnyCrossfire") {
        const image = sheets.get("johnny/portals-v2.png");
        if (image) {
          c.save();
          c.translate(b.x - 28 * s.facing, a.y - 40);
          c.scale(s.facing, 1);
          c.drawImage(image, 0, 256, 256, 256, -128, -224, 256, 256);
          c.restore();
        }
      }
    }
    for (const beat of p!.beats) {
      const d = t - beat.at;
      if (beat.visual === "nail" && d >= -7 && d <= 1) {
        const u = Math.max(0, Math.min(1, (d + 7) / 7)),
          x = a.x + (b.x - a.x) * u,
          y =
            a.y -
            (p!.ride ? 145 : 45) +
            (b.y - 60 - (a.y - (p!.ride ? 145 : 45))) * u;
        c.fillStyle = "#f4eed0";
        c.fillRect(x - 12, y - 2, 18, 4);
        spiral(c, x, y, t, 10);
      }
      if (
        (beat.visual === "hole" || beat.visual === "joint") &&
        d > -10 &&
        d < 10
      )
        spiral(c, b.x, b.y - 22, t, 22 + Math.max(0, d) * 3);
    }
  }
  c.restore();
}
export function drawJohnnySceneUi(
  c: CanvasRenderingContext2D,
  m: Match,
  keys: RelayControls,
) {
  const s = johnnyScene(m);
  if (!s) {
    for (const a of m.fighters)
      if (a.johnny?.relay.offer) {
        c.save();
        c.font = "bold 13px monospace";
        c.fillStyle = "#fae8ab";
        c.textAlign = "center";
        c.fillText(
          `${johnnyRoutes[a.johnny.relay.offer.route].name} · ${keys.enter}`,
          640,
          196,
        );
        c.restore();
      }
    return;
  }
  c.save();
  c.textAlign = "center";
  c.font = "bold 17px monospace";
  c.fillStyle = "#f4dfab";
  if (s.route === "super") {
    c.fillText("TUSK ACT4 · INFINITE ROTATION", 640, 178);
    c.restore();
    return;
  }
  const q = johnnyExpected(s)!,
    d = q.direction,
    label = [
      d === "none"
        ? ""
        : d === "up"
          ? keys.up
          : d === "down"
            ? keys.down
            : d === "forward"
              ? s.facing > 0
                ? keys.right
                : keys.left
              : s.facing > 0
                ? keys.left
                : keys.right,
      keys.attack[["light", "medium", "heavy"].indexOf(q.button)],
    ]
      .filter(Boolean)
      .join(" + ");
  c.font = "bold 12px monospace";
  c.fillText(
    `${johnnyRoutes[s.route].name} · ${s.step + 1}/${johnnyRoutes[s.route].steps.length} · ${q.actor === "gyro" ? "GYRO" : "JOHNNY"}`,
    640,
    180,
  );
  if (s.phase === "prompt") {
    c.fillStyle = "#172331ed";
    c.fillRect(597, 202, 86, 58);
    c.strokeStyle = q.actor === "gyro" ? "#accc75" : "#bcdafa";
    c.lineWidth = 2;
    c.strokeRect(597, 202, 86, 58);
    c.beginPath();
    c.arc(
      640,
      231,
      39,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - s.age / 36),
    );
    c.stroke();
    c.fillStyle = "#fff2cc";
    c.font = "bold 19px monospace";
    c.fillText(label, 640, 237);
  } else if (s.grade) {
    c.fillStyle = s.grade === "MISS" ? "#f4a0a0" : "#fff2bc";
    c.font = "bold 18px monospace";
    c.fillText(s.grade, 640, 228);
  }
  c.restore();
}
