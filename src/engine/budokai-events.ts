import type { ArenaState } from "./arenas";
import type {
  ArenaEventSpec,
  ArenaEventState,
  EventTiming,
} from "./arena-events";
import type { Rect } from "./types";
import type { BudokaiEventKind } from "./budokai";

export const isBudokaiEvent = (kind: string): kind is BudokaiEventKind =>
  [
    "ki-flare",
    "ring-shockwave",
    "ki-crossfire",
    "snake-pulse",
    "spirit-gust",
  ].includes(kind);
export function budokaiEventSpec(
  a: ArenaState,
  requested?: string,
): ArenaEventSpec {
  const b = a.budokai!,
    kind = isBudokaiEvent(requested ?? "")
      ? (requested as BudokaiEventKind)
      : (b.pendingEvent ??
        (b.area === "snake"
          ? a.eventSerial % 2
            ? "snake-pulse"
            : "spirit-gust"
          : (["ki-flare", "ring-shockwave", "ki-crossfire"][
              a.eventSerial % 3
            ] as BudokaiEventKind)));
  const timing = (
    preparation: number,
    warning: number,
    action: number,
    impact: number,
    aftermath: number,
    cooldown: number,
  ): EventTiming => ({
    preparation,
    warning,
    action,
    impact,
    aftermath,
    cooldown,
  });
  const specs: Record<BudokaiEventKind, ArenaEventSpec> = {
    "ki-flare": {
      kind,
      label: "RESSONÂNCIA DE KI",
      warningLabel: "KI SE CONCENTRANDO · AFASTE-SE DA LUZ",
      sources: [
        { x: 360, y: 510 },
        { x: 920, y: 510 },
      ],
      lanes: [360, 920],
      radius: 65,
      damage: 12,
      timing: timing(36, 90, 52, 16, 36, 780),
    },
    "ki-crossfire": {
      kind,
      label: "RAJADA RESIDUAL",
      warningLabel: "RAJADA DE KI · SALTE OU ESQUIVE",
      sources: [
        { x: 180, y: 530 },
        { x: 1100, y: 530 },
      ],
      lanes: [1100, 180],
      radius: 60,
      damage: 9,
      timing: timing(30, 90, 96, 12, 28, 720),
    },
    "ring-shockwave": {
      kind,
      label: "ONDA DE KI",
      warningLabel: "ENERGIA NO RINGUE · SALTE A ONDA",
      sources: [{ x: b.waveX, y: 580 }],
      lanes: [b.waveX],
      radius: 150,
      damage: 8,
      timing: timing(28, 84, 72, 14, 32, 660),
    },
    "snake-pulse": {
      kind,
      label: "PULSO DO OUTRO MUNDO",
      warningLabel: "ENERGIA ESPIRITUAL · AFASTE-SE DA LUZ",
      sources: [
        { x: 360, y: 520 },
        { x: 920, y: 520 },
      ],
      lanes: [360, 920],
      radius: 60,
      damage: 6,
      timing: timing(36, 90, 50, 14, 36, 660),
    },
    "spirit-gust": {
      kind,
      label: "CORRENTE DO OUTRO MUNDO",
      warningLabel: "RAJADA À FRENTE · PREPARE-SE",
      sources: [{ x: 160, y: 515 }],
      lanes: [1100],
      radius: 75,
      damage: 0,
      timing: timing(42, 100, 100, 10, 24, 720),
    },
  };
  return { ...specs[kind], kind };
}
export function tournamentMovingPieces(h: ArenaEventState, t: EventTiming) {
  const p = Math.max(
    0,
    Math.min(1, (h.age - t.preparation - t.warning) / t.action),
  );
  if (h.kind === "ring-shockwave")
    return [-1, 1].map((direction) => ({
      x: h.x + direction * 270 * p,
      y: 564,
      p,
    }));
  if (h.kind === "ki-crossfire")
    return [{ x: h.source.x + (1280 - h.source.x * 2) * p, y: 530, p }];
  if (h.kind === "spirit-gust") return [{ x: 160 + 940 * p, y: 515, p }];
  return [{ x: h.x, y: 550, p }];
}
export function tournamentEventVolumes(
  h: ArenaEventState,
  t: EventTiming,
): Rect[] {
  const age = h.age - t.preparation - t.warning;
  if (age < 0 || age >= t.action + t.impact) return [];
  if (h.kind === "spirit-gust")
    return age < t.action
      ? tournamentMovingPieces(h, t).map((p) => ({
          x: p.x - 65,
          y: 480,
          w: 130,
          h: 45,
        }))
      : [];
  if (h.kind === "ki-crossfire")
    return age < t.action
      ? tournamentMovingPieces(h, t).map((p) => ({
          x: p.x - 34,
          y: 490,
          w: 68,
          h: 62,
        }))
      : [];
  if (h.kind === "ring-shockwave")
    return age < t.action
      ? tournamentMovingPieces(h, t).map((p) => ({
          x: p.x - 28,
          y: 538,
          w: 56,
          h: 32,
        }))
      : [];
  // The charged orb blooms once, then fully dissipates: no leftover collision.
  return age >= t.action * 0.6 ? [{ x: h.x - 55, y: 490, w: 110, h: 90 }] : [];
}
export function applyTournamentConsequence(a: ArenaState, h: ArenaEventState) {
  if (a.budokai?.pendingEvent === h.kind) a.budokai.pendingEvent = undefined;
  // These are transient energy hazards. They never create terrain or obstacles.
}
export function canScheduleTournamentEvent(a: ArenaState) {
  return a.budokai?.area === "snake" && !a.budokai.sequence && !a.assists?.active;
}
