import type { Move, Button } from "./types";
import type { CommandBuffer } from "./input";

export const johnnyTechniques = {
  johnnyNailBullet: {
    name: "Tusk ACT1: Dead Eye",
    family: 0,
    button: "light",
    nails: 1,
    act: 1,
    startup: 6,
    active: 1,
    recovery: 18,
    damage: 46,
    releases: [6],
    air: true,
  },
  johnnyNailBarrage: {
    name: "Tusk ACT2: Rotation Mortar",
    family: 0,
    button: "medium",
    nails: 1,
    act: 2,
    startup: 12,
    active: 1,
    recovery: 17,
    damage: 72,
    releases: [12],
    air: true,
  },
  johnnyGoldenDrill: {
    name: "Golden Rectangle: Dimensional Cannon",
    family: 0,
    button: "heavy",
    nails: 1,
    act: 2,
    startup: 18,
    active: 1,
    recovery: 21,
    damage: 110,
    releases: [18],
    air: false,
  },
  johnnyTrackingHole: {
    name: "Tusk ACT2: Phantom Minefield",
    family: 1,
    button: "light",
    nails: 1,
    act: 2,
    startup: 12,
    active: 1,
    recovery: 19,
    damage: 25,
    releases: [12],
    air: false,
  },
  johnnyWormhole: {
    name: "Tusk ACT3: Dimensional Shell",
    family: 1,
    button: "medium",
    nails: 0,
    act: 3,
    startup: 12,
    active: 12,
    recovery: 12,
    damage: 52,
    releases: [],
    air: false,
  },
  johnnyCrossfire: {
    name: "Tusk ACT3: Omnidirectional Execution",
    family: 1,
    button: "heavy",
    nails: 1,
    act: 3,
    startup: 12,
    active: 1,
    recovery: 13,
    damage: 58,
    releases: [25, 31],
    air: false,
  },
  johnnyTea: {
    name: "Gyro's Protection: Emergency Tea",
    family: 2,
    button: "light",
    nails: 0,
    act: 1,
    startup: 12,
    active: 57,
    recovery: 10,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnySlowDancer: {
    name: "Slow Dancer: Cavalry Breaker",
    family: 2,
    button: "medium",
    nails: 0,
    act: 1,
    startup: 42,
    active: 1,
    recovery: 12,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnyGoldenTandem: {
    name: "Gyro: Absolute Checkmate",
    family: 2,
    button: "heavy",
    nails: 0,
    act: 2,
    startup: 6,
    active: 1,
    recovery: 11,
    damage: 32,
    releases: [],
    air: false,
  },
} as const;
export type JohnnySpecialId = keyof typeof johnnyTechniques;
export const isJohnnySpecial = (id: string): id is JohnnySpecialId =>
  Object.hasOwn(johnnyTechniques, id);
export const johnnySpecialMoves: Record<string, Move> = Object.fromEntries(
  Object.entries(johnnyTechniques).map(([id, t]) => [
    id,
    {
      startup: t.startup,
      active: t.active,
      recovery: t.recovery,
      damage: t.damage,
      meterGain: id==="johnnyNailBarrage"?4:id==="johnnyGoldenDrill"?7:6,
      stun: id === "johnnyGoldenDrill" ? 29 : 20,
      blockstun: id === "johnnyGoldenDrill" ? 18 : 12,
      push: id === "johnnyGoldenDrill" ? 13 : id === "johnnyNailBullet" ? 9 : 7,
      launch: id === "johnnyGoldenDrill" ? -5 : 0,
      rank: 3,
      level: "mid",
      box: { x: 0, y: 0, w: 0, h: 0 },
      cancels: [],
      special: "johnny",
      commandClip: id,
      hitstop: id === "johnnyGoldenDrill" ? 7 : 4,
      ...(id === "johnnyGoldenTandem" ? { cost: 0 } : {}),
      ...(id === "johnnySlowDancer" ? { cost: 20 } : {}),
    } satisfies Move,
  ]),
);
export const johnnySpecialNails: Record<string, number> = Object.fromEntries(
  Object.entries(johnnyTechniques).map(([id, t]) => [id, t.nails]),
);
export function johnnyCommand(
  buffer: CommandBuffer,
  b: Button,
): JohnnySpecialId | undefined {
  if (!["light", "medium", "heavy"].includes(b)) return;
  const motion = buffer.gokuSpecial(b, 24, 6, 24, 2);
  let family =
    motion === "ki"
      ? 0
      : motion === "kamehameha"
        ? 1
        : motion === "teleport"
          ? 2
          : -1;
  if (family < 0) {
    const action = buffer.actions.find((a) => a.button === b);
    if (!action) return;
    const history = buffer.directions.filter(
      (d) =>
        d.frame <= action.frame &&
        action.frame - d.frame <= 24 &&
        (d.serial ?? 0) <= (action.serial ?? Infinity),
    );
    if (history.at(-1)?.value === 5) history.pop();
    const tail = history.slice(-3);
    if (
      tail.length === 3 &&
      tail[0].value === 2 &&
      tail[1].value === 5 &&
      tail[2].value === 2 &&
      action.frame - tail[2].frame <= 6 &&
      (tail[2].serial ?? tail[2].frame) - (tail[1].serial ?? tail[1].frame) >= 2
    )
      family = 2;
  }
  return (Object.keys(johnnyTechniques) as JohnnySpecialId[]).find(
    (id) =>
      johnnyTechniques[id].family === family &&
      johnnyTechniques[id].button === b,
  );
}
