import type { Fighter } from "../engine/combat";
import { Animator } from "./animator";
import { gyroAnimations } from "./johnny-animations";

const gyroAnim = new Animator(gyroAnimations);
/** One serialized partner per owner; no render-side AI and no gameplay hit callbacks. */
export function drawJohnnyPartner(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Map<string, HTMLImageElement | HTMLCanvasElement>,
) {
  const s = f.johnny;
  if (!s) return;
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
}
export function drawJohnnyShots(c: CanvasRenderingContext2D, f: Fighter) {
  if (!f.johnny) return;
  c.save();
  for (const p of f.johnny.shots) {
    c.strokeStyle = "#c4eff4";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(p.x - p.direction * 15, p.y);
    c.lineTo(p.x, p.y);
    c.stroke();
    c.fillStyle = "#fff0b5";
    c.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 2, 7, 4);
    c.strokeStyle = "#d2ab4c";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(p.x - 5 * p.direction, p.y, 4, 7, p.life * 0.5, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
export function drawJohnnyHud(
  c: CanvasRenderingContext2D,
  f: Fighter,
  x: number,
  light = "J",
) {
  const s = f.johnny;
  if (!s) return;
  c.save();
  c.fillStyle = "#14202de6";
  c.fillRect(x, 646, 320, 36);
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
  c.restore();
}
