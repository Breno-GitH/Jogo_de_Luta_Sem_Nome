import type { Move, Button } from "./types";
import type { CommandBuffer } from "./input";

export const johnnyTechniques = {
  johnnyNailBullet: {
    name: "Tusk ACT1: Nail Execution",
    family: 0,
    button: "light",
    nails: 1,
    act: 1,
    startup: 9,
    active: 1,
    recovery: 16,
    damage: 39,
    releases: [9],
    air: true,
  },
  johnnyNailBarrage: {
    name: "Gyro's Deadly Crossfire",
    family: 0,
    button: "medium",
    nails: 1,
    act: 1,
    startup: 13,
    active: 17,
    recovery: 10,
    damage: 29,
    releases: [13, 21, 29],
    air: true,
  },
  johnnyGoldenDrill: {
    name: "Golden Rectangle: Eternal Pursuit",
    family: 0,
    button: "heavy",
    nails: 1,
    act: 2,
    startup: 21,
    active: 1,
    recovery: 25,
    damage: 84,
    releases: [21],
    air: false,
  },
  johnnyTrackingHole: {
    name: "ACT2: Hunting Ground",
    family: 1,
    button: "light",
    nails: 1,
    act: 2,
    startup: 16,
    active: 1,
    recovery: 19,
    damage: 25,
    releases: [16],
    air: false,
  },
  johnnyWormhole: {
    name: "ACT3: Fragmented Existence",
    family: 1,
    button: "medium",
    nails: 0,
    act: 3,
    startup: 12,
    active: 20,
    recovery: 23,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnyCrossfire: {
    name: "ACT3: Dimensional Nightmare",
    family: 1,
    button: "heavy",
    nails: 1,
    act: 3,
    startup: 25,
    active: 16,
    recovery: 16,
    damage: 37,
    releases: [25, 31],
    air: false,
  },
  johnnyTea: {
    name: "Tea Time: Last Refuge",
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
    name: "Slow Dancer: Steel Ball Run",
    family: 2,
    button: "medium",
    nails: 0,
    act: 1,
    startup: 108,
    active: 1,
    recovery: 12,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnyGoldenTandem: {
    name: "Gyro: Absolute Territory",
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
      ...(id === "johnnyGoldenTandem" ? { cost: 20 } : {}),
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
