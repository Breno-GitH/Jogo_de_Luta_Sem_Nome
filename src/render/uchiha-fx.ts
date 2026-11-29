import type { ArenaState } from "../engine/arenas";
import { eventSpec, eventTiming, impactAt, isArenaEvent } from "../engine/arena-events";
import { isUchihaEvent, uchihaEventObject, uchihaFallPose } from "../engine/uchiha-structure";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";

/** Opening individual side walls exposes the corresponding authored ruins;
 * the throne and other undamaged parts stay on their intact architecture. */
export function drawUchihaWallDamage(c: CanvasRenderingContext2D, a: ArenaState, ruins?: HTMLImageElement) {
  if (!a.uchiha || a.uchiha.roofBroken || !ruins?.complete || !ruins.naturalWidth) return;
  for (const o of a.uchiha.objects) {
    if (!o.broken || !["wall", "stairs", "ornament"].includes(o.kind)) continue;
    const x = o.x - o.w / 2, top = o.y - o.h;
    c.save(); c.beginPath(); c.moveTo(x + 8, top); c.lineTo(x + o.w - 11, top + 3); c.lineTo(x + o.w, top + o.h * .3);
    c.lineTo(x + o.w - 8, o.y); c.lineTo(x + 4, o.y - 1); c.lineTo(x - 4, top + o.h * .45); c.closePath(); c.clip();
    c.drawImage(ruins, 0, 0, 1280, 720); c.restore();
  }
}
export function drawUchihaStructure(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  const state = a.uchiha; if (!state) return;
  const h = isArenaEvent(a.hazard) && isUchihaEvent(a.hazard.kind) ? a.hazard : undefined;
  const timing = h && eventTiming(a, h), pose = h && timing ? uchihaFallPose(a, h, timing) : undefined;
  const active = h && uchihaEventObject(a, h), age = h && timing ? h.age - impactAt(a, h) : -1;
  for (const o of state.objects) {
    if (o.kind === "pillar") {
      const falling = o.id === active?.id && h?.kind === "column-collapse" && pose && (h.stage === "action" || age >= 0 && age < 12);
      const warning = o.id === active?.id && h && ["preparation", "warning"].includes(h.stage);
      const frame = falling ? 2 : o.broken ? 3 : warning || o.health < o.maximum * .8 ? 1 : 0;
      const shake = warning && h?.stage === "warning" ? Math.round(Math.sin(a.tick * .8)) : 0;
      sprite(c, images, "uchiha-structure", frame, o.x + shake, o.y, o.broken && !falling ? o.w * 1.35 : o.w * 2.2, o.broken && !falling ? o.h * .28 : o.h, false, falling ? pose!.angle : 0);
    } else if (o.health < o.maximum && !o.broken && o.kind !== "roof") {
      c.strokeStyle = "#262d27"; c.lineWidth = 2; c.beginPath(); c.moveTo(o.x - 14, o.y - o.h * .8);
      c.lineTo(o.x + 4, o.y - o.h * .55); c.lineTo(o.x - 6, o.y - o.h * .35); c.stroke();
      if (a.tick - state.damageTick < 18) sprite(c, images, "uchiha-structure", 6, o.x, o.y, 35, 40);
    }
  }
  for (const item of a.terrain) if (item.kind === "rubble") sprite(c, images, "uchiha-structure", 7, item.x + item.w / 2, 584, item.w, 48);
  if (!h || !timing || !pose) return;
  const spec = eventSpec(a, h), warning = ["preparation", "warning"].includes(h.stage);
  const lanes = h.kind === "roof-collapse" ? [320, 640, 960] : [h.x];
  if (warning) {
    c.fillStyle = "#d5c28c"; c.font = "bold 11px monospace"; c.textAlign = "center"; c.fillText(spec.warningLabel, 640, 525);
    const warningLanes = h.kind === "column-collapse" && pose.object ? [{ x: pose.object.x + Math.sin(pose.direction * 1.35) * pose.object.h / 2, radius: Math.abs(Math.sin(1.35) * pose.object.h / 2) + 25 }] : lanes.map(x => ({ x, radius: h.kind === "roof-collapse" ? 85 : 72 }));
    for (const { x, radius } of warningLanes) {
      c.fillStyle = a.tick % 16 < 10 ? "#b69d6d80" : "#d6c18b80"; c.beginPath(); c.ellipse(x, 581, radius, 10, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#d9c891"; for (const edge of [-radius, radius]) c.fillRect(Math.round(x + edge), 570, 2, 12);
    }
    if (h.kind === "roof-collapse") for (const x of lanes) sprite(c, images, "uchiha-structure", 4, x, 75 + Math.sin(a.tick / 3 + x) * 2, 170, 140);
  }
  if (h.stage === "action" && h.kind !== "column-collapse") {
    const y = 90 + 490 * pose.p * pose.p;
    for (const x of lanes) sprite(c, images, "uchiha-structure", h.kind === "roof-collapse" ? pose.p < .55 ? 4 : 5 : 6, x, y, h.kind === "roof-collapse" ? 170 : 116, 140, false, pose.p * .25);
  }
  if (age >= 0 && age < 38) for (const x of lanes) {
    for (let n = 0; n < 16; n++) {
      const dx = ((n * 19 % 17) - 8) * age * .4, y = 580 - age * (1 + n % 5) + age * age * .16;
      c.fillStyle = ["#878571", "#b3ae8f", "#414b43"][n % 3]; c.fillRect(Math.round(x + dx), Math.round(y), 3 + n % 4 * 2, 3 + n % 3 * 2);
    }
    c.fillStyle = `rgba(176,169,132,${.2 * (1 - age / 38)})`; c.beginPath(); c.ellipse(x, 567 - age, 90 + age * 2, 17 + age, 0, 0, Math.PI * 2); c.fill();
  }
}
