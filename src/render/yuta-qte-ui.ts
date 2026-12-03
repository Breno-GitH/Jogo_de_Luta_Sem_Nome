import type { Match, Fighter } from "../engine/combat";
import { currentQte } from "../engine/combo-relay-qte";
import { yutaRelayValid } from "../engine/yuta-relay";
export interface RelayControls {
  attack: readonly string[];
  enter: string;
  up: string;
  down: string;
  left: string;
  right: string;
}
export const defaultRelayControls: RelayControls = {
  attack: ["J", "K", "L"],
  enter: "J + K",
  up: "W",
  down: "S",
  left: "A",
  right: "D",
};
export function qteCommandLabel(f: Fighter, keys: RelayControls) {
  const q = f.yuta?.relay.qte;
  if (!q) return keys.enter;
  const step = currentQte(q),
    button =
      keys.attack[["light", "medium", "heavy"].indexOf(step.button)] ??
      keys.enter;
  const direction =
    step.direction === "up"
      ? keys.up
      : step.direction === "down"
        ? keys.down
        : step.direction === "forward"
          ? f.facing > 0
            ? keys.right
            : keys.left
          : step.direction === "back"
            ? f.facing > 0
              ? keys.left
              : keys.right
            : "";
  if (step.options)
    return step.options
      .map((o) => keys.attack[["light", "medium", "heavy"].indexOf(o.button)])
      .join(" / ");
  return direction ? `${direction} + ${button}` : button;
}
/** Compact partner-specific rings are UI; no simulation or damage originates here. */
export function drawYutaQte(
  c: CanvasRenderingContext2D,
  m: Match,
  keys: RelayControls,
) {
  if (m.cinematicActive && !m.yutaRelayScene) return;
  for (const f of m.fighters) {
    if (!f.yuta) continue;
    const q = f.yuta.relay.qte,
      offered = !q && yutaRelayValid(f);
    if (!q && !offered) continue;
    if (
      m.yutaRelayScene &&
      ["entry", "release"].includes(m.yutaRelayScene.phase) &&
      q?.result !== "MISS"
    )
      continue;
    const step = q ? currentQte(q) : undefined,
      actor = step?.actor ?? f.yuta.relay.offer!.partner,
      rika = actor === "rika";
    const root = rika && f.yuta.rika.phase !== "hidden" ? f.yuta.rika : f;
    const x = Math.max(110, Math.min(1170, root.x + (rika ? -35 : 35))),
      y = Math.max(230, Math.min(470, root.y - (rika ? 235 : 220)));
    const prompt = q?.phase === "prompt",
      tone = rika ? "#bd91fa" : "#bcdfff",
      deep = rika ? "#211329" : "#0d1b2e";
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.imageSmoothingEnabled = false;
    const result = q?.result && q.resultAge < 45 ? q.result : null;
    if (result) {
      const p = q!.resultAge / 45;
      c.globalAlpha = 1 - p;
      c.strokeStyle = result === "MISS" ? "#ed8e9b" : "#d9f5ff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 37 + p * 18, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = c.strokeStyle;
      c.font = "bold 15px monospace";
      c.textAlign = "center";
      c.fillText(result, 0, -53);
      c.globalAlpha = 1;
    }
    if (!q || prompt) {
      c.fillStyle = deep;
      c.strokeStyle = tone;
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 8,
          xx = Math.cos(a) * 39,
          yy = Math.sin(a) * 39;
        i ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = "#ffffff30";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 31, 0, Math.PI * 2);
      c.stroke();
      const remaining = q ? 1 - q.age / step!.duration : 1;
      c.strokeStyle = tone;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining);
      c.stroke();
      if (q && Math.abs(q.age - step!.duration * 0.5) <= 3) {
        c.strokeStyle = "#fff8db";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 43, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = rika ? "#e3c8ff" : "#fff";
      c.textAlign = "center";
      c.font = "bold 19px monospace";
      c.fillText(qteCommandLabel(f, keys), 0, 6);
      if (rika) {
        c.strokeStyle = "#e6c9ff";
        c.lineWidth = 2;
        for (let i = -1; i <= 1; i++) {
          c.beginPath();
          c.moveTo(i * 9 - 8, -41);
          c.lineTo(i * 9 + 4, -31);
          c.stroke();
        }
      } else {
        c.strokeStyle = "#e6eef8";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-42, 26);
        c.lineTo(-24, 8);
        c.stroke();
        c.beginPath();
        c.arc(27, -26, 5, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = deep;
      c.fillRect(-158, 47, 316, step?.options ? 69 : 48);
      c.fillStyle = tone;
      c.font = "bold 11px monospace";
      c.fillText(rika ? "RIKA" : "YUTA", 0, 58);
      c.font = "10px monospace";
      c.fillText(q ? step!.label : `COMBO RELAY · ${keys.enter}`, 0, 74);
      if (q && step!.cost) c.fillText(`${step!.cost} COLABORAÇÃO`, 0, 88);
      if (step?.options) {
        c.font = "10px monospace";
        c.fillText(
          step.options
            .map(
              (o) =>
                `${keys.attack[["light", "medium", "heavy"].indexOf(o.button)]}: ${o.action === "doublePredator" ? "CRUZADO" : o.action === "toolBreaker" ? "MANOPLA" : o.action === "rikaSlam" ? "RIKA" : o.action === "joint" ? "DUPLA" : "QUEDA"}`,
            )
            .join(" · "),
          0,
          106,
        );
      }
    }
    c.restore();
  }
}
