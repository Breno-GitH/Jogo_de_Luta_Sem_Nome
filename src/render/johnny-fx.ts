import type { Fighter } from "../engine/combat";
import { Animator } from "./animator";
import { gyroAnimations, tuskAnimations } from "./johnny-animations";
import { ballHome } from "../engine/johnny-powers";
import { slowDancerAnimations } from "./johnny-horse-animations";

const gyroAnim = new Animator(gyroAnimations);
const horseAnim = new Animator(slowDancerAnimations);
const tuskAnim = tuskAnimations.map((data) => new Animator(data));
type Sheets = Map<string, HTMLImageElement | HTMLCanvasElement>;
function body(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  a: Animator,
  x: number,
  y: number,
  direction: number,
) {
  const s = a.sprite(),
    image = sheets.get(s.sheet);
  if (!image) return;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(direction, 1);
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
function spinBall(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  moving: boolean,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (moving) {
    c.strokeStyle = "#d4cf7a66";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, 0, 12, 8, tick * 0.4, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "#223b2b";
  c.beginPath();
  c.arc(0, 0, 7, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#75954c";
  c.beginPath();
  c.arc(-1, -1, 5.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#d7d79a";
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(-1, -1, 2.5, 4, tick * 0.3, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#dfedbc";
  c.fillRect(-3, -4, 2, 2);
  c.restore();
}
/** One serialized partner per owner; no render-side AI and no gameplay hit callbacks. */
export function drawJohnnyPartner(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Map<string, HTMLImageElement | HTMLCanvasElement>,
) {
  const s = f.johnny;
  if (!s) return;
  const h = s.horse;
  if (h && h.phase !== "absent" && h.phase !== "mounted") {
    const clip =
      h.phase === "panic"
        ? h.tick <= 10
          ? "rear"
          : "panic"
        : h.phase === "mounting"
          ? "trot"
          : "gallop";
    horseAnim.update(clip);
    horseAnim.seekTick(
      h.phase === "mounting"
        ? 0
        : h.phase === "panic" && h.tick > 10
          ? h.tick - 10
          : h.tick,
    );
    c.save();
    c.fillStyle = "#0005";
    c.beginPath();
    c.ellipse(h.x, h.y + 5, 70, 11, 0, 0, 7);
    c.fill();
    body(c, sheets, horseAnim, h.x, h.y, h.facing);
    c.restore();
  }
  const g = s.gyro;
  const clip =
    f.state === "attack" && f.moveId === "johnnyTea"
      ? "tea"
      : f.health <= 0
        ? "cover"
        : g.mode;
  gyroAnim.update(clip);
  gyroAnim.seekTick(clip === "tea" ? f.stateFrame : g.tick);
  const sprite = gyroAnim.sprite(),
    image = sheets.get(sprite.sheet);
  if (!image) return;
  c.save();
  c.translate(Math.round(g.x), Math.round(g.y));
  c.scale(g.facing, 1);
  c.drawImage(
    image,
    sprite.x,
    sprite.y,
    sprite.width,
    sprite.height,
    -sprite.pivot.x,
    -sprite.pivot.y,
    sprite.width,
    sprite.height,
  );
  c.restore();
  const p = s.powers;
  if (!p) return;
  for (const ball of p.balls) {
    const at = ball.phase === "available" ? ballHome(f, ball.slot) : ball;
    spinBall(c, at.x, at.y, g.tick + ball.age, ball.phase === "flight");
  }
  if (p.tusk) {
    const t = p.tusk,
      a = tuskAnim[t.act - 1];
    a.update(t.mode);
    a.seekTick(t.tick);
    c.save();
    c.globalAlpha =
      t.mode === "appear"
        ? Math.min(1, 0.3 + t.tick / 12)
        : t.mode === "withdraw"
          ? Math.max(0, 1 - t.tick / 18)
          : 0.94;
    body(
      c,
      sheets,
      a,
      f.x - f.facing * (t.act === 1 ? 35 : 42),
      f.y - (h?.phase === "mounted" ? 115 : t.act === 1 ? 25 : 30),
      f.facing,
    );
    c.restore();
  }
}
function portal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  ground = false,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.fillStyle = "#0b0919";
  c.strokeStyle = "#c6a557";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, ground ? 24 : 12, ground ? 7 : 24, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.strokeStyle = "#e4b6e7aa";
  c.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.ellipse(
      0,
      0,
      (ground ? 26 : 14) + i * 3,
      (ground ? 8 : 26) + i * 2,
      Math.sin(tick * 0.13 + i) * 0.1,
      0,
      Math.PI * 1.6,
    );
    c.stroke();
  }
  c.restore();
}
/** Portals mask the intentionally occluded arm; remote cels never duplicate a visible forearm. */
export function drawJohnnyPortals(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Sheets,
  front = false,
) {
  const p = f.johnny?.powers;
  if (!p) return;
  if (p.portal) {
    const q = p.portal,
      t = f.stateFrame;
    if (!front) {
      portal(c, q.fromX, q.fromY - 24, t);
      portal(c, q.toX, q.toY - (q.up ? 42 : 0) - 24, t);
    }
  }
  if (p.crossfire && f.state === "attack" && f.moveId === "johnnyCrossfire") {
    const q = p.crossfire,
      t = f.stateFrame;
    if (t >= 12 && t <= 33) {
      if (!front) {
        portal(c, f.x + 25 * f.facing, f.y - 46, t);
        portal(c, q.x - 19 * f.facing, q.y, t);
        const image = sheets.get("johnny/portals-v2.png");
        if (image) {
          c.save();
          c.translate(q.x, q.y + 7);
          c.scale(f.facing, 1);
          c.drawImage(image, 0, 256, 256, 256, -128, -224, 256, 256);
          c.restore();
        }
      } else {
        c.save();
        c.strokeStyle = "#e4b6e7";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(
          f.x + 25 * f.facing,
          f.y - 46,
          12,
          24,
          0,
          -Math.PI * 0.5,
          Math.PI * 0.5,
        );
        c.stroke();
        c.restore();
      }
    }
  }
  if (
    !front &&
    f.state === "attack" &&
    f.moveId === "johnnyInfiniteRotation" &&
    f.stateFrame < 30
  ) {
    const mounted = f.johnny?.horse.phase === "mounted",
      y = f.y - (mounted ? 145 : 51),
      x = f.x + f.facing * (mounted ? 50 : 36);
    c.save();
    c.strokeStyle = "#f4d790";
    c.globalAlpha = 0.3 + f.stateFrame / 60;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + f.facing * 200, f.y - 51);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.ellipse(
      x,
      y,
      8 + f.stateFrame * 0.25,
      12 + f.stateFrame * 0.25,
      f.stateFrame * 0.1,
      0,
      7,
    );
    c.stroke();
    c.restore();
  }
  if (front) return;
  for (const h of p.holes) {
    c.save();
    c.globalAlpha = h.age < 12 ? 0.5 + h.age / 24 : Math.min(1, h.life / 15);
    portal(c, h.x, h.y - 1, h.age, true);
    c.restore();
  }
  if (
    f.state === "attack" &&
    ["johnnyGoldenDrill", "johnnyGoldenTandem"].includes(f.moveId)
  ) {
    const t = f.stateFrame;
    if (t < 28) {
      c.save();
      c.translate(
        f.x + (f.johnny?.horse.phase === "mounted" ? 50 : 32) * f.facing,
        f.y - (f.johnny?.horse.phase === "mounted" ? 145 : 48),
      );
      c.rotate(t * 0.09);
      c.strokeStyle = "#e3c66d";
      c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++)
        c.strokeRect(-13 - i * 3, -8 - i * 2, 26 + i * 6, 16 + i * 4);
      c.restore();
    }
  }
}
export function drawJohnnyShots(c: CanvasRenderingContext2D, f: Fighter) {
  if (!f.johnny) return;
  c.save();
  for (const p of f.johnny.shots) {
    const drill = p.kind === "drill";
    c.save();
    c.translate(Math.round(p.x), Math.round(p.y));
    c.rotate(Math.atan2(p.vy, p.vx));
    c.strokeStyle = "#c4eff4";
    c.lineWidth = drill ? 4 : 2;
    c.beginPath();
    c.moveTo(-15, 0);
    c.lineTo(0, 0);
    c.stroke();
    c.fillStyle = "#fff0b5";
    c.fillRect(
      -(drill ? 6 : 3),
      -(drill ? 4 : 2),
      drill ? 13 : 7,
      drill ? 8 : 4,
    );
    c.strokeStyle = "#d2ab4c";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(-5, 0, 4, 7, p.life * 0.5, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  c.restore();
}
export function drawJohnnyHud(
  c: CanvasRenderingContext2D,
  f: Fighter,
  x: number,
  light = "J",
  medium = "K",
) {
  const s = f.johnny;
  if (!s) return;
  c.save();
  c.fillStyle = "#14202de6";
  c.fillRect(x, 646, 320, s.horse.cooldown ? 52 : 36);
  c.font = "10px monospace";
  c.fillStyle = "#e5d8f6";
  c.fillText(`UNHAS ${s.nails}/10`, x + 5, 658);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i < s.nails ? "#cadff5" : "#344456";
    c.fillRect(x + 95 + i * 11, 650, 7, 11);
  }
  c.fillStyle = s.teaCooldown ? "#acb1c5" : "#e5daab";
  c.fillText(
    `CHÁ ↓↓${light} · ${s.teaCooldown ? Math.ceil(s.teaCooldown / 60) + "s" : "PRONTO"}`,
    x + 5,
    675,
  );
  const p = s.powers;
  if (p) {
    c.fillStyle = "#d7dfb4";
    c.fillText(
      `STEEL BALLS ${p.balls.filter((b) => b.phase === "available").length}/2`,
      x + 214,
      658,
    );
    if (p.tandem.remaining) {
      c.fillStyle = "#f5d478";
      c.fillText(
        `GOLDEN TANDEM ${Math.ceil(p.tandem.remaining / 60)}s · ${p.tandem.bonusLeft}`,
        x + 155,
        675,
      );
    } else if (p.wormholeCooldown) {
      c.fillStyle = "#bdb5d8";
      c.fillText(`ACT3 ${Math.ceil(p.wormholeCooldown / 60)}s`, x + 226, 675);
    }
  }
  if (s.horse.cooldown) {
    c.fillStyle = "#ddcba4";
    c.fillText(
      s.horse.phase === "mounted"
        ? `SLOW DANCER ${Math.ceil(s.horse.remaining / 60)}s · ↓↓${medium} DESMONTAR`
        : `SLOW DANCER · ${Math.ceil(s.horse.cooldown / 60)}s`,
      x + 5,
      691,
    );
  }
  c.restore();
}
