import type { ArenaState } from "./arenas";
import type { ArenaEventSpec, ArenaEventState } from "./arena-events";

export type EniesEventKind = "buster-call" | "bridge-support" | "concentrated-salvo";
export const isEniesBombardment = (kind: string): kind is EniesEventKind => ["buster-call", "bridge-support", "concentrated-salvo"].includes(kind);
const sources = [{ x: 120, y: 345 }, { x: 1160, y: 345 }];
export const eniesEventSpecs: Record<EniesEventKind, ArenaEventSpec> = {
  "buster-call": { kind: "buster-call", label: "BUSTER CALL", warningLabel: "CANHÕES APONTADOS", timing: { preparation: 30, warning: 66, action: 48, impact: 42, aftermath: 90, cooldown: 660 }, radius: 58, damage: 12, sources, lanes: [370, 910, 640] },
  "bridge-support": { kind: "bridge-support", label: "SUPORTE SOB FOGO", warningLabel: "DUAS SALVAS NO PILAR · AFASTE-SE", timing: { preparation: 36, warning: 96, action: 56, impact: 48, aftermath: 130, cooldown: 840 }, radius: 70, damage: 12, sources, lanes: [290, 990] },
  "concentrated-salvo": { kind: "concentrated-salvo", label: "SALVA CONCENTRADA", warningLabel: "CINCO CANHÕES · SETORES MARCADOS", timing: { preparation: 42, warning: 108, action: 54, impact: 70, aftermath: 130, cooldown: 1080 }, radius: 58, damage: 14, sources, lanes: [640] },
};
export function eniesEventSpec(a: ArenaState, kind?: string, serial = a.eventSerial): ArenaEventSpec {
  const order: EniesEventKind[] = ["buster-call", "bridge-support", "concentrated-salvo"];
  const spec = eniesEventSpecs[isEniesBombardment(kind ?? "") ? kind as EniesEventKind : order[Math.max(0, serial - 1) % order.length]];
  return a.level ? { ...spec, sources: [{ x: 190, y: 345 }, { x: 1090, y: 345 }] } : spec;
}
export const eniesShotCount = (h: ArenaEventState) => h.kind === "concentrated-salvo" ? 5 : h.kind === "bridge-support" ? 2 : 3;
export const eniesShotDelay = (h: ArenaEventState, shot: number) => shot * (h.kind === "bridge-support" ? 18 : 13);
export const eniesBreachDelay = (h: ArenaEventState, shot: number) => eniesShotDelay(h, shot) + (h.kind === "bridge-support" && shot === 1 ? 36 : 0);
export const eniesShotX = (h: ArenaEventState, shot: number) => h.x + (h.kind === "bridge-support" ? 0 : h.kind === "concentrated-salvo" ? (shot - 2) * 112 : (shot - 1) * 66);
export const eniesShotY = (h: ArenaEventState) => h.kind === "bridge-support" ? 440 : h.y;
