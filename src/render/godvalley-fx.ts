import type { ArenaState } from "../engine/arenas";
import type { Match } from "../engine/combat";
import { eventSpec, eventTiming, impactAt, isArenaEvent } from "../engine/arena-events";
import { godAreaImage, godAreaLabels, godRoutes, godTravelProgress } from "../engine/godvalley-areas";
import { godMovingObject, isGodEvent } from "../engine/godvalley-events";
import { descentProgress } from "../engine/arena-layouts";
import { drawArena, visibleWorldBounds } from "./arena";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";
import { drawNpcFrame, npcMotion } from "./npc-motion";

export function drawGodBackground(c: CanvasRenderingContext2D, a: ArenaState, images: ReadonlyMap<string, HTMLImageElement>): boolean {
  const g = a.god; if (!g) return false;
  const still = { ...a, level: 0 as const, phase: 0, transition: undefined }, t = g.transition, b = visibleWorldBounds(c);
  const texture = (area: typeof g.area, _lower = false) => images.get(godAreaImage(area));
  drawArena(c, still, texture(g.area, g.lower));
  if (a.transition) {
    const p = descentProgress(a); c.save(); c.beginPath(); c.rect(b.left, 710, b.right - b.left, 2000); c.clip(); c.translate(0, 720); drawArena(c, still, texture("port")); c.restore();
    // The common descent camera follows actors down; the lower scene is real port art.
    if (p >= 1) drawArena(c, still, texture("port"));
    return true;
  }
  if (t) {
    const p = godTravelProgress(t);
    if (t.from === t.to) {
      c.save(); c.globalAlpha = p; drawArena(c, still, texture(t.to, t.toLower)); c.restore();
    } else for (const [area, lower, offset] of [[t.from, t.fromLower, -t.direction * 1280 * p], [t.to, t.toLower, t.direction * 1280 * (1 - p)]] as const) {
      c.save(); c.beginPath(); c.rect(offset, b.top, 1280, b.bottom - b.top); c.clip(); c.translate(Math.round(offset), 0); drawArena(c, still, texture(area, lower)); c.restore();
    }
  }
  if (!t && g.area === "deck" && g.deckBroken) {
    const x = 850, width = 160;
    c.save(); c.beginPath(); c.moveTo(x, 570); c.lineTo(x + width - 15, 568); c.lineTo(x + width, 585); c.lineTo(x + width - 8, 609); c.lineTo(x + 5, 607); c.closePath(); c.clip();
    const below = texture("hold");
    if (below?.complete && below.naturalWidth) c.drawImage(below, below.naturalWidth * .4, below.naturalHeight * .18, below.naturalWidth * .16, below.naturalHeight * .10, x, 565, width, 50);
    c.fillStyle = "#172128a0"; c.fillRect(x, 565, width, 50); c.restore();
  }
  const h = isArenaEvent(a.hazard) ? a.hazard : undefined;
  if (h?.kind === "valley-collapse" && !g.catastrophe) {
    const p = Math.max(0, Math.min(1, h.age / impactAt(a, h)));
    c.strokeStyle = `rgba(245,223,166,${.35 + p * .4})`; c.lineWidth = 2;
    for (let n = 0; n < 3; n++) { const r = (h.age * 3 + n * 80) % 300; c.beginPath(); c.ellipse(580, 410, r, r * .18, 0, 0, Math.PI * 2); c.stroke(); }
  }
  return true;
}
export function drawGodLife(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  const g = a.god; if (!g || g.transition || a.transition) return;
  const port = g.area === "port", island = g.area === "island";
  for (const [index, x] of (island ? [260, 1060] : port ? [320, 980] : [500, 1080]).entries()) {
    const motion = npcMotion(a, index + 93, 16);
    drawNpcFrame(c, images, index ? "arena-human-motion" : "arena-civilians-motion", 3, motion.frame, x + motion.dx, island ? 545 : 508, island ? 96 : 78, !!index);
  }
  if (g.area !== "hold") for (let n = 0; n < 14; n++) {
    const x = (n * 113 + a.tick * .4) % 1280, y = port && g.lower ? 390 : port ? 460 : 374;
    c.fillStyle = "#e6f5f58a"; c.fillRect(Math.round(x), y + n % 3 * 9, 11 + n % 5 * 4, 2);
  }
}
export function drawGodEvents(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  const g = a.god; if (!g || g.transition || a.transition) return;
  const h = isArenaEvent(a.hazard) && isGodEvent(a.hazard.kind) ? a.hazard : undefined, t = h && eventTiming(a, h), p = h && t ? godMovingObject(h, t) : undefined;
  const warning = h && ["preparation", "warning"].includes(h.stage), action = h?.stage === "action", impact = h && h.age - impactAt(a, h);
  if (g.area === "island" || g.area === "port") for (const o of g.objects[g.area].filter(o => o.kind === "rock")) {
    if (o.broken) continue;
    const active = h && ["cliff-rockfall", "canyon-shock"].includes(h.kind) && h.source.x === o.x;
    if (g.area === "port") {
      if (!active || warning) sprite(c, images, "godvalley", 4, o.x, 240, 125, 130, false, warning ? Math.sin(a.tick / 3) * .015 : 0);
    } else sprite(c, images, "godvalley", active ? warning ? 1 : action ? 2 : 3 : o.health < o.maximum ? 1 : 0, o.x, 535, 165, 210, o.x > 640);
  }
  const cargo = g.objects[g.area].find(o => o.kind === "cargo");
  if (cargo && !cargo.broken && (!h || h.kind !== "cargo-roll" || warning)) sprite(c, images, "godvalley-naval", 3, cargo.x, 540, 90, 100, false, warning && h?.kind === "cargo-roll" ? Math.sin(a.tick / 3) * .03 : 0);
  if (g.area === "deck" || g.area === "hold") sprite(c, images, "godvalley-naval", action && h?.kind === "naval-cannon" && p!.p < .12 ? 1 : 0, 170, 530, 225, 135);
  for (const item of a.terrain) {
    if (item.kind === "rubble") sprite(c, images, "godvalley", 7, item.x + item.w / 2, 585, item.w, 40);
    if (item.kind === "naval-debris" || item.kind === "naval-scar") sprite(c, images, "godvalley-naval", 7, item.x + item.w / 2, 585, item.w, item.kind === "naval-scar" ? 18 : 40);
  }
  for (const o of g.objects[g.area].filter(o => ["pier", "hatch"].includes(o.kind) && o.health < o.maximum && !o.broken)) sprite(c, images, "godvalley-naval", 6, o.x, 590, o.w, 20);
  if (!h || !t || !p) return;
  if (warning) {
    c.fillStyle = "#f3d5a2"; c.font = "bold 11px monospace"; c.textAlign = "center"; c.fillText(eventSpec(a, h).warningLabel, 640, 470);
    if (h.kind !== "valley-collapse") {
      c.fillStyle = a.tick % 16 < 10 ? "#edac646e" : "#92653970"; c.beginPath(); c.ellipse(h.x, 581, eventSpec(a, h).radius, 10, 0, 0, Math.PI * 2); c.fill();
      if (h.kind === "cargo-roll") { c.strokeStyle = "#efc88a"; c.setLineDash([9, 13]); c.beginPath(); c.moveTo(220, 585); c.lineTo(1080, 585); c.stroke(); c.setLineDash([]); }
    }
    if (["pier-collapse", "deck-collapse"].includes(h.kind)) sprite(c, images, "godvalley-naval", 6, h.x, 586, 185, 30);
  }
  if (action) {
    if (h.kind === "cargo-roll") sprite(c, images, "godvalley-naval", 3, p.x, p.y, 90, 90, false, p.p * 13);
    if (h.kind === "naval-cannon") sprite(c, images, "godvalley-naval", 2, p.x, p.y, 34, 34, false, p.p * 9, .5);
    if (["cliff-rockfall", "canyon-shock"].includes(h.kind)) sprite(c, images, "godvalley", 4, p.x, p.y, h.kind === "cliff-rockfall" ? 125 : 155, 130, false, p.p * .9);
    if (["pier-collapse", "deck-collapse"].includes(h.kind)) sprite(c, images, "godvalley-naval", 6, h.x, 582 + p.p ** 2 * 100, 190, 48, false, p.p * .3);
  }
  if (impact !== undefined && impact >= 0 && impact < 40 && h.kind !== "valley-collapse") {
    const stone = ["cliff-rockfall", "canyon-shock"].includes(h.kind);
    sprite(c, images, stone ? "godvalley" : "godvalley-naval", stone ? 6 : 5, h.x, 590, 150 + impact * 2, stone ? 130 : 95);
    for (let n = 0; n < 14; n++) { c.fillStyle = stone ? ["#d9ac70", "#ac673d", "#75523b"][n % 3] : ["#d99a57", "#a56b34", "#644024"][n % 3]; const y = 580 - impact * (2 + n % 4) + impact * impact * .16; c.fillRect(h.x + (n % 7 - 3) * impact * .8, y, stone ? 5 : 9, 3 + n % 4); }
  }
}
export function drawGodAccess(c: CanvasRenderingContext2D, a: ArenaState, m: Match, interactionKey = "T") {
  const g = a.god; if (!g || a.mode === "classico" || m.cinematicActive || m.capture) return;
  const destination = g.transition?.to ?? g.area;
  c.save(); c.textAlign = "center"; c.font = "bold 11px monospace"; c.fillStyle = "#edce9b";
  c.fillText(`GOD VALLEY · ${godAreaLabels[destination]}`, 640, 180);
  if (g.transition) c.fillText(g.transition.to === "deck" ? "EMBARCANDO PELA PRANCHA" : g.transition.to === "hold" ? "DESCENDO PELA ESCOTILHA" : "PASSAGEM ENTRE AS ENCOSTAS", 640, 198);
  else for (const route of godRoutes(a)) {
    if (!m.fighters.some(f => Math.abs(f.x - route.x) < 220)) continue;
    const x = Math.max(150, Math.min(1130, route.x)); c.fillStyle = "#201b18dd"; c.fillRect(x - 130, 390, 260, 34); c.fillStyle = "#f0d29c";
    c.fillText(route.label, x, 404); c.font = "10px monospace"; c.fillText(`↓ + ${interactionKey} · OU GOLPE FORTE NA PASSAGEM`, x, 419); c.font = "bold 11px monospace";
  }
  c.restore();
}
