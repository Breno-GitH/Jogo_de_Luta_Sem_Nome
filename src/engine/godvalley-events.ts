import type { ArenaState } from "./arenas";
import type { ArenaEventSpec, ArenaEventState, EventTiming } from "./arena-events";
import type { Rect } from "./types";
import type { GodEventKind } from "./godvalley-areas";

export const isGodEvent = (kind: string): kind is GodEventKind => ["canyon-shock", "cliff-rockfall", "pier-collapse", "cargo-roll", "naval-cannon", "deck-collapse", "valley-collapse"].includes(kind);
export function godEventSpec(a: ArenaState, requested?: string): ArenaEventSpec {
  const g = a.god!, area = g?.area ?? "island";
  let order: GodEventKind[] = area === "island" ? ["canyon-shock", "cliff-rockfall"] : area === "port" ? ["cliff-rockfall", "cargo-roll", "naval-cannon"] : ["naval-cannon", "cargo-roll"];
  if (g?.objects[area].find(o => o.kind === "cargo")?.broken) order = order.filter(kind => kind !== "cargo-roll");
  if (area === "port" && g.objects.port.filter(o => o.kind === "rock").every(o => o.broken)) order = order.filter(kind => kind !== "cliff-rockfall");
  if (area === "port" && !g.lower && !g.pierBroken && g.objects.port.some(o => o.kind === "pier" && o.health < o.maximum * .5)) order = [...order, "pier-collapse"];
  if (area === "deck" && !g.deckBroken && g.objects.deck[0].health < 125) order = [...order, "deck-collapse"];
  const kind = isGodEvent(requested ?? "") ? requested as GodEventKind : g?.pendingEvent ?? order[Math.max(0, a.eventSerial - 1) % order.length];
  const specs: Record<GodEventKind, ArenaEventSpec> = {
    "canyon-shock": { kind, label: "ABALO NA RAVINA", warningLabel: "PENHASCO CEDENDO", damage: 14, radius: 75, sources: [{ x: 155, y: 390 }, { x: 1120, y: 390 }], lanes: [355, 925, 640], timing: { preparation: 36, warning: 84, action: 48, impact: 14, aftermath: 180, cooldown: 780 } },
    "cliff-rockfall": { kind, label: "DESMORONAMENTO ROCHOSO", warningLabel: "ROCHA SOLTANDO · SAIA DA SOMBRA", damage: 12, radius: 65, sources: area === "port" ? [{ x: 180, y: 240 }] : [{ x: 155, y: 330 }, { x: 1120, y: 330 }], lanes: area === "port" ? [370] : [355, 925], timing: { preparation: 36, warning: 90, action: 52, impact: 16, aftermath: 180, cooldown: 780 } },
    "pier-collapse": { kind, label: "CAIS COMPROMETIDO", warningLabel: "MADEIRA SOLTANDO · AFASTE-SE", damage: 7, radius: 100, sources: [{ x: 640, y: 580 }], lanes: [640], timing: { preparation: 40, warning: 100, action: 46, impact: 18, aftermath: 120, cooldown: 900 } },
    "cargo-roll": { kind, label: "CARGA DESAMARRADA", warningLabel: "CORDA ROMPENDO · BARRIL NO CONVÉS", damage: 9, radius: 48, sources: [{ x: 180, y: 530 }], lanes: [900], timing: { preparation: 32, warning: 78, action: 108, impact: 16, aftermath: 150, cooldown: 840 } },
    "naval-cannon": { kind, label: "CANHÃO NAVAL", warningLabel: "CANHÃO PREPARANDO · SETOR MARCADO", damage: 12, radius: 65, sources: area === "port" ? [{ x: 1080, y: 390 }] : [{ x: 265, y: 422 }], lanes: area === "deck" ? [600, 930, 760] : [600, 880], timing: { preparation: 32, warning: 90, action: 42, impact: 16, aftermath: 180, cooldown: 840 } },
    "deck-collapse": { kind, label: "ESCOTILHA ROMPENDO", warningLabel: "CONVÉS INSTÁVEL · COMPARTIMENTO ABAIXO", damage: 7, radius: 90, sources: [{ x: 930, y: 565 }], lanes: [930], timing: { preparation: 32, warning: 90, action: 46, impact: 18, aftermath: 120, cooldown: 900 } },
    "valley-collapse": { kind, label: "GOD VALLEY EM COLAPSO", warningLabel: "ABALO EXTRAORDINÁRIO · ROTA DO PORTO ABERTA", damage: 0, radius: 0, sources: [{ x: 585, y: 170 }], lanes: [640], timing: { preparation: 72, warning: 150, action: 100, impact: 50, aftermath: 210, cooldown: 1200 } },
  };
  return { ...specs[kind], kind };
}
export function godMovingObject(h: ArenaEventState, t: EventTiming) {
  const p = Math.max(0, Math.min(1, (h.age - t.preparation - t.warning) / t.action));
  if (h.kind === "cargo-roll") return { x: 180 + 900 * p, y: 578, p };
  if (h.kind === "naval-cannon") return { x: h.source.x + (h.x - h.source.x) * p, y: h.source.y + (580 - h.source.y) * p - Math.sin(Math.PI * p) * 120, p };
  return { x: h.source.x + (h.x - h.source.x) * p, y: h.source.y + (580 - h.source.y) * p * p, p };
}
export function godEventVolumes(a: ArenaState, h: ArenaEventState, t: EventTiming): Rect[] {
  const age = h.age - t.preparation - t.warning, p = godMovingObject(h, t);
  if (age < 0 || age >= t.action + t.impact || h.kind === "valley-collapse") return [];
  if (h.kind === "cargo-roll") return [{ x: p.x - 42, y: 505, w: 84, h: 75 }];
  if (h.kind === "naval-cannon") return age >= t.action ? [{ x: h.x - 65, y: 495, w: 130, h: 90 }] : [{ x: p.x - 16, y: p.y - 16, w: 32, h: 32 }];
  if (h.kind === "cliff-rockfall") return p.p < .15 ? [] : [{ x: p.x - 55, y: p.y - 110, w: 110, h: 115 }];
  return age >= t.action ? [{ x: h.x - godEventSpec(a, h.kind).radius, y: 510, w: godEventSpec(a, h.kind).radius * 2, h: 75 }] : [];
}
export function applyGodConsequence(a: ArenaState, h: ArenaEventState) {
  const g = a.god; if (!g) return;
  g.pendingEvent = undefined;
  const object = g.objects[g.area].find(o => !o.health && !o.broken);
  if (object) object.broken = true;
  if (h.kind === "cliff-rockfall") {
    const rock = g.objects[g.area].find(o => o.kind === "rock" && o.x === h.source.x);
    if (rock) { rock.broken = true; rock.health = 0; }
  }
  if (h.kind === "cargo-roll") for (const cargo of g.objects[g.area].filter(o => o.kind === "cargo")) { cargo.broken = true; cargo.health = 0; }
  if (h.kind === "valley-collapse") { g.catastrophe = true; a.phase = Math.max(4, a.phase); return; }
  if (h.kind === "pier-collapse" && g.area === "port") { g.pierBroken = true; for (const o of g.objects.port.filter(o => o.kind === "pier")) { o.health = 0; o.broken = true; } }
  if (h.kind === "deck-collapse" && g.area === "deck") { g.deckBroken = true; const hatch = g.objects.deck.find(o => o.kind === "hatch")!; hatch.health = 0; hatch.broken = true; g.pending = { to: "hold", lower: false, direction: 1, vertical: true, victim: 0 }; }
  if (h.kind === "naval-cannon") a.terrain.push({ id: `naval-scar:${h.serial}`, kind: "naval-scar", x: h.x - 65, y: 580, w: 130, h: 12, age: 0, life: 0, health: 0, hitBy: [], eventKind: h.kind });
  else if (h.kind !== "canyon-shock") a.terrain.push({ id: `god-debris:${h.serial}`, kind: h.kind === "cliff-rockfall" ? "rubble" : "naval-debris", x: h.x - 55, y: 580, w: 110, h: 30, age: 0, life: 0, health: 60, hitBy: [], eventKind: h.kind });
  a.terrain = a.terrain.slice(-12);
  if (h.kind === "naval-cannon") for (const o of g.objects[g.area].filter(o => ["pier", "hatch"].includes(o.kind) && Math.abs(o.x - h.x) < 150)) {
    o.health = Math.max(0, o.health - 80);
    if (!o.health && !o.broken) { g.pendingEvent = o.kind === "hatch" ? "deck-collapse" : "pier-collapse"; a.nextEventAt = a.eventClock; }
  }
}
