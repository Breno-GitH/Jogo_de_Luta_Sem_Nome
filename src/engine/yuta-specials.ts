import type { Fighter } from "./combat";
import type { Move, Button, Capsule, Rect, HitWindow } from "./types";
import type { CommandBuffer } from "./input";
import { yutaHurtboxes } from "./yuta-normals";
import {
  yutaAssistMoves,
  isYutaAssist,
  canCallRika,
  rikaStageBusy,
} from "./yuta-rika";
import { copiedIds } from "./yuta-copy";
import { canManifestYuta } from "./yuta-super";
import { pureLoveBeamId, canBeginYutaBeam, beamProfile } from "./yuta-beam";
import {
  canManifestStrike,
  manifestStrike,
  manifestStrikeId,
} from "./yuta-manifest";
export const yutaSpecialIds = [
  "yutaCursedRush",
  "yutaRisingCut",
  "yutaExecution",
  "yutaCursedSpeech",
  "yutaPureLoveBeam",
  "yutaDhruv",
  "yutaRikaPunch",
  "yutaRikaGrab",
  "yutaManifest",
] as const;
export type YutaSpecialId = (typeof yutaSpecialIds)[number];
export interface YutaTechnique {
  name: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  stun: number;
  push: number;
  launch: number;
  cost: number;
  row: number;
  contact: number;
  blade?: Capsule;
  drive?: Move["drive"];
  knockdown?: boolean;
  holds?: number[];
  windows?: HitWindow[];
  blades?: Record<number, Capsule>;
  hopAt?: number;
  hopVelocity?: number;
}
const blade = (
  x: number,
  y: number,
  xx: number,
  yy: number,
  r = 8,
): Capsule => ({ a: { x, y }, b: { x: xx, y: yy }, r });
export const yutaTechniques: Record<string, YutaTechnique> = {
  yutaCursedRush: {
    name: "Investida Amaldiçoada",
    startup: 9,
    active: 8,
    recovery: 21,
    damage: 48,
    stun: 29,
    push: 1,
    launch: 0,
    cost: 6,
    row: 0,
    contact: 2,
    blade: blade(24, -70, 132, -70, 10),
    drive: { from: 1, to: 17, speed: 14 },
  },
  yutaRisingCut: {
    name: "Corte Ascendente",
    startup: 12,
    active: 9,
    recovery: 24,
    damage: 72,
    stun: 35,
    push: 1.3,
    launch: -15.5,
    cost: 10,
    row: 1,
    contact: 2,
    blade: blade(20, -35, 106, -158, 15),
    drive: { from: 2, to: 12, speed: 8 },
    hopAt: 11,
    hopVelocity: -7,
  },
  yutaExecution: {
    name: "Execução Amaldiçoada",
    startup: 18,
    active: 27,
    recovery: 24,
    damage: 34,
    stun: 28,
    push: 0.5,
    launch: 0,
    cost: 18,
    row: 2,
    contact: 1,
    holds: [18, 7, 8, 6, 6, 24],
    windows: [
      {
        id: 0,
        fromTick: 18,
        toTick: 22,
        damage: 34,
        stun: 23,
        push: 0.5,
        launch: 0,
      },
      {
        id: 1,
        fromTick: 25,
        toTick: 29,
        damage: 34,
        stun: 24,
        push: 0.8,
        launch: -1,
      },
      {
        id: 2,
        fromTick: 39,
        toTick: 45,
        damage: 78,
        stun: 29,
        push: 10,
        launch: -4,
        knockdown: true,
      },
    ],
    blades: {
      1: blade(28, -110, 124, -28, 10),
      2: blade(20, -40, 132, -135, 10),
      4: blade(34, -142, 150, -15, 13),
    },
    drive: { from: 3, to: 18, speed: 4 },
  },
  yutaRushReturn: {
    name: "Corte de Retorno",
    startup: 7,
    active: 5,
    recovery: 18,
    damage: 42,
    stun: 30,
    push: 1,
    launch: -1,
    cost: 4,
    row: 3,
    contact: 2,
    blade: blade(22, -37, 132, -120, 11),
    drive: { from: 1, to: 8, speed: 6 },
  },
  yutaRushFinish: {
    name: "Arremate da Investida",
    startup: 10,
    active: 5,
    recovery: 25,
    damage: 64,
    stun: 28,
    push: 8,
    launch: -5,
    cost: 6,
    row: 4,
    contact: 2,
    blade: blade(25, -132, 148, -24, 12),
    knockdown: true,
    drive: { from: 1, to: 10, speed: 7 },
  },
  yutaCursedSpeech: {
    name: "Fala Amaldiçoada",
    startup: 28,
    active: 4,
    recovery: 34,
    damage: 0,
    stun: 26,
    push: 0,
    launch: 0,
    cost: 28,
    row: 3,
    contact: 3,
  },
  yutaPureLoveBeam: {
    name: "Pure Love Beam",
    startup: 34,
    active: 18,
    recovery: 38,
    damage: 0,
    stun: 0,
    push: 0,
    launch: 0,
    cost: 24,
    row: 4,
    contact: 6,
    holds: [5, 5, 6, 6, 6, 6, 6, 6, 6, 12, 12, 14],
  },
  yutaDhruv: {
    name: "Shikigamis de Dhruv",
    startup: 26,
    active: 1,
    recovery: 31,
    damage: 0,
    stun: 0,
    push: 0,
    launch: 0,
    cost: 20,
    row: 5,
    contact: 2,
  },
};
export function yutaSpecialHolds(id: string) {
  const t = yutaTechniques[id],
    out: number[] = [];
  if (t.holds) return [...t.holds];
  for (let i = 0; i < t.contact; i++)
    out.push(
      Math.floor(t.startup / t.contact) + (i < t.startup % t.contact ? 1 : 0),
    );
  out.push(t.active);
  const rest = 5 - t.contact;
  for (let i = 0; i < rest; i++)
    out.push(Math.floor(t.recovery / rest) + (i < t.recovery % rest ? 1 : 0));
  return out;
}
const coreMoves: Record<string, Move> = Object.fromEntries(
  Object.entries(yutaTechniques).map(([id, t]) => {
    const contact =
      id === "yutaCursedSpeech"
        ? [{ x: 28, y: -135, w: 200, h: 128 }]
        : t.blade
          ? [t.blade]
          : [];
    return [
      id,
      {
        special: "yuta",
        kind: "yutaTechnique",
        startup: t.startup,
        active: t.active,
        recovery: t.recovery,
        damage: t.damage,
        stun: t.stun,
        blockstun: id === "yutaCursedSpeech" ? 8 : 13,
        push: t.push,
        launch: t.launch,
        rank: id === "yutaExecution" ? 3 : 2,
        level: "mid",
        box: { x: 0, y: 0, w: 0, h: 0 },
        cancels:
          id === "yutaRisingCut"
            ? ["jump"]
            : id === "yutaCursedSpeech"
              ? ["light", "medium", "heavy"]
              : [],
        ...(id === "yutaCursedSpeech"
          ? {
              cancelWindow: { fromTick: t.startup + 1, toTick: t.startup + 14 },
            }
          : {}),
        cost: t.cost,
        meterGain:
          id === "yutaCursedSpeech"
            ? 0
            : t.windows || id.startsWith("yutaRush")
              ? 3
              : 10,
        drive: t.drive,
        hopAt: t.hopAt,
        hopVelocity: t.hopVelocity,
        hitWindows: t.windows,
        knockdown: t.knockdown,
        hitstop: id === "yutaCursedSpeech" ? 7 : 8,
        poses: yutaSpecialHolds(id).map((ticks, i) => ({
          ticks,
          phase:
            i < t.contact
              ? "startup"
              : t.blades
                ? t.blades[i]
                  ? "active"
                  : "recovery"
                : i === t.contact
                  ? "active"
                  : "recovery",
          hurtboxes: yutaHurtboxes.standing,
          hitboxes: t.blades
            ? t.blades[i]
              ? [t.blades[i]]
              : []
            : i === t.contact
              ? contact
              : [],
        })),
      } satisfies Move,
    ];
  }),
);
export const yutaSpecialMoves: Record<string, Move> = {
  ...coreMoves,
  ...yutaAssistMoves,
  [manifestStrikeId]: manifestStrike,
  yutaManifest: {
    special: "yuta",
    startup: 60,
    active: 1,
    recovery: 1,
    damage: 0,
    stun: 0,
    blockstun: 0,
    push: 0,
    launch: 0,
    rank: 2,
    level: "mid",
    box: { x: 0, y: 0, w: 0, h: 0 },
    cancels: [],
  },
};
/** A finite manual rekka: contact alone never executes the next attack. */
export function yutaFollowUp(f: Fighter) {
  if (
    !f.yuta ||
    f.state !== "attack" ||
    !f.hitConfirmed ||
    !f.move ||
    f.airborne
  )
    return;
  const next =
    f.moveId === "yutaCursedRush"
      ? { id: "yutaRushReturn", button: "light" as const }
      : f.moveId === "yutaRushReturn"
        ? { id: "yutaRushFinish", button: "medium" as const }
        : undefined;
  if (
    !next ||
    f.stateFrame < f.move.startup + 1 ||
    f.stateFrame > f.move.startup + f.move.active + 11
  )
    return;
  return next;
}
export function yutaSpeechBox(tick: number): Rect | undefined {
  const t = yutaTechniques.yutaCursedSpeech,
    age = tick - t.startup;
  return age < 0 || age >= t.active
    ? undefined
    : { x: 28, y: -135, w: (200 * (age + 1)) / t.active, h: 128 };
}
export function yutaSpecialCommand(
  buffer: CommandBuffer,
  button: Button,
): YutaSpecialId | undefined {
  const motion = buffer.gokuSpecial(button);
  if (!motion) return;
  const offset = motion === "ki" ? 0 : motion === "kamehameha" ? 3 : 6,
    index = ["light", "medium", "heavy"].indexOf(button);
  return index < 0 ? undefined : yutaSpecialIds[offset + index];
}
export function canStartYutaSpecial(f: Fighter, id: string) {
  if (f.yuta?.manifest.exhaustion) return false;
  if (id === manifestStrikeId) return canManifestStrike(f);
  if (id === "yutaManifest")
    return f.yuta?.manifest.remaining
      ? canManifestStrike(f)
      : canManifestYuta(f);
  if (isYutaAssist(id)) return canCallRika(f, id);
  const t = yutaTechniques[id];
  if (
    !t ||
    !f.yuta ||
    f.airborne ||
    f.health <= 0 ||
    f.match?.cinematicActive ||
    f.match?.capture ||
    f.match?.temporal.isFrozen(f.id) ||
    (f.match && rikaStageBusy(f.match))
  )
    return false;
  const copy = copiedIds[id];
  if (
    id === pureLoveBeamId &&
    (!canBeginYutaBeam(f) ||
      f.meter < beamProfile(f.yuta.manifest.remaining > 0).cost)
  )
    return false;
  if (id === "yutaCursedSpeech" && f.yuta.relay.speechUsed) return false;
  if (copy && f.yuta.copy.cooldowns[copy]) return false;
  if (id === "yutaRushReturn" || id === "yutaRushFinish")
    return f.meter >= t.cost && yutaFollowUp(f)?.id === id;
  return (
    f.meter >= t.cost &&
    (["idle", "walk", "crouch", "dash", "landing", "jumpStart"].includes(
      f.state,
    ) ||
      f.canSpecialCancel())
  );
}
