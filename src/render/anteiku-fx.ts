import type { ArenaState } from "../engine/arenas";
import type { Match } from "../engine/combat";
import { anteikuDoor, anteikuTravelTicks } from "../engine/anteiku-arena";
import { eventProjectile, eventStage, impactAt, isArenaEvent } from "../engine/arena-events";
import { drawArena, visibleWorldBounds } from "./arena";
import { drawArenaSprite as sprite, type EventImages } from "./arena-sprites";

export const anteikuSheets = ["anteiku-staff", "anteiku-interventions"].map(id => `arenas/events/${id}.png`);
const ease = (p: number) => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
export function drawAnteikuBackground(c: CanvasRenderingContext2D, a: ArenaState, backgrounds: EventImages): boolean {
  if (a.id !== "anteiku") return false;
  const trip = a.anteiku?.travel;
  const paint = (area: string) => drawArena(c, { ...a, phase: 0, id: area === "cafe" ? "dojo" : "anteiku" }, backgrounds.get(area === "cafe" ? "anteiku-interior" : "anteiku"));
  if (!trip) { paint(a.anteiku?.area ?? "street"); return true; }
  const bounds = visibleWorldBounds(c), p = trip.tick / anteikuTravelTicks;
  c.save(); c.translate(0, (trip.to === "cafe" ? 1 : -1) * 30 * Math.sin(p * Math.PI)); paint(p < .5 ? trip.from : trip.to); c.restore();
  c.save(); c.fillStyle = `rgba(20,16,25,${Math.sin(p * Math.PI) ** 8 * .94})`; c.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top); c.restore();
  return true;
}
export function drawAnteikuResidents(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  if (a.anteiku?.area !== "cafe" || a.anteiku.travel) return;
  const h = isArenaEvent(a.hazard) ? a.hazard : undefined;
  const reaction = a.tick < a.reactionUntil || !!h && h.stage !== "cooldown";
  for (const [column, x, y, height] of [[0, 1050, 550, 124], [1, 385, 550, 135], [2, 875, 550, 126], [3, 175, 550, 134]]) {
    if (column === 0 && h?.kind === "cafe-intervention" && h.stage !== "cooldown") continue;
    c.save();
    if (column === 1) { c.beginPath(); c.rect(250, 300, 300, 160); c.clip(); }
    const recoil = reaction && column !== 1 ? (x < 640 ? -8 : 8) : 0;
    sprite(c, images, "anteiku-staff", column + (reaction ? 4 : 0), x + recoil, y, 145, height);
    c.restore();
  }
  // Small steam curls above real cups never become gameplay volumes.
  for (let i = 0; i < 4; i++) {
    const t = (a.tick + i * 23) % 85;
    c.fillStyle = `rgba(228,215,184,${(1 - t / 85) * .38})`;
    c.fillRect(610 + i * 16 + Math.round(Math.sin(t / 12) * 2), 435 - t * .22, 2, 5);
  }
}
export function drawAnteikuEvents(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages, match?: Match) {
  const door = anteikuDoor(a), hintX = Math.max(180, Math.min(1100, door));
  const trip = a.anteiku?.travel;
  if (trip) {
    c.fillStyle = "#f1d7ac"; c.font = "bold 15px monospace"; c.textAlign = "center";
    c.fillText(trip.tick < 42 ? trip.from === "street" ? "ESCADARIA · SUBINDO AO CAFÉ" : "ANTEIKU · PATAMAR DO SEGUNDO ANDAR" : trip.to === "street" ? "ESCADARIA · DESCENDO À RUA" : "ANTEIKU · INTERIOR DO SEGUNDO ANDAR", 640, 192); return;
  }
  if (match && !match.cinematicActive && match.fighters.some(f => Math.abs(f.x - door) < 130)) {
    c.save(); c.fillStyle = "#171c29d0"; c.fillRect(hintX - 172, 285, 344, 33);
    c.fillStyle = "#e6c498"; c.font = "bold 10px monospace"; c.textAlign = "center";
    c.fillText(a.mode === "classico" ? "ANTEIKU · CLÁSSICO" : a.anteiku?.cooldown ? "AGUARDE A PASSAGEM" : a.anteiku?.area === "cafe" ? "↓ SAÍDA LATERAL · ESCADAS →" : "↓ JUNTO À ESCADARIA · ENTRAR NO CAFÉ", hintX, 300);
    if (a.mode !== "classico") c.fillText("APROXIME AMBOS OS LUTADORES", hintX, 313);
    c.restore();
  }
  const h = isArenaEvent(a.hazard) ? a.hazard : undefined;
  if (!h || h.stage === "cooldown") return;
  const beat = eventStage(a, h), after = h.stage === "aftermath";
  if (h.kind === "ccg-raid") {
    const direction = h.source.x < 640 ? 1 : -1;
    const entering = h.stage === "preparation" ? 1 - ease(beat.progress) : after ? ease(beat.progress) : 0;
    const frame = h.stage === "preparation" ? 0 : h.stage === "warning" ? 1 : h.stage === "action" || h.stage === "impact" ? 2 : 3;
    sprite(c, images, "anteiku-interventions", frame, h.source.x - direction * entering * 330, 566, 210, 146, direction < 0);
    if (h.stage === "action") {
      const p = eventProjectile(a, h), x = Math.round(p.x), y = Math.round(p.y - 18);
      c.fillStyle = "#f9dba7"; c.fillRect(x - direction * 13, y, 17, 3);
      c.fillStyle = "#9e775c"; c.fillRect(x - direction * 27, y + 1, 9, 2);
    }
  } else if (h.kind === "cafe-rattle") {
    if (h.stage === "preparation" || h.stage === "warning") sprite(c, images, "anteiku-interventions", 4, h.source.x + Math.round(Math.sin(a.tick * 1.3) * 2), h.source.y, 45, 38);
    if (h.stage === "action") { const p = eventProjectile(a, h); sprite(c, images, "anteiku-interventions", 4, p.x, p.y, 45, 38, false, p.progress * 2); }
    if (h.stage === "impact" || after) sprite(c, images, "anteiku-interventions", 5, h.x, 585, 105, 30);
  } else if (h.kind === "cafe-intervention") {
    const active = h.stage === "action" || h.stage === "impact";
    const facing = h.source.x < 640 ? 1 : -1;
    if (active) sprite(c, images, "anteiku-interventions", 7, h.source.x + facing * 13, 465, 165, 125, facing < 0, 0, 1, 0);
    sprite(c, images, "anteiku-staff", active ? 4 : 0, h.source.x, 550, 145, 124, facing < 0);
    if (active) {
      const p = eventProjectile(a, h);
      sprite(c, images, "anteiku-interventions", 6, p.x, p.y - 22, 84, 40, h.source.x > 640, -.15);
    }
    const age = h.age - impactAt(a, h);
    if (age >= 0 && age < 22) for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? "#b43e58" : "#f0a2b0";
      c.fillRect(h.x + (i - 4) * age * .8, 555 - i % 3 * age, 3, 5);
    }
  }
}
