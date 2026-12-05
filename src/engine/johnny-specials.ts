import type { Move, Button } from "./types";
import type { CommandBuffer } from "./input";

export const johnnyTechniques = {
  johnnyNailBullet: {
    name: "Nail Bullet",
    family: 0,
    button: "light",
    nails: 1,
    act: 1,
    startup: 12,
    active: 1,
    recovery: 24,
    damage: 35,
    releases: [12],
    air: true,
  },
  johnnyNailBarrage: {
    name: "Nail Barrage",
    family: 0,
    button: "medium",
    nails: 3,
    act: 1,
    startup: 19,
    active: 17,
    recovery: 28,
    damage: 26,
    releases: [19, 26, 33],
    air: true,
  },
  johnnyGoldenDrill: {
    name: "Golden Rectangle Drill",
    family: 0,
    button: "heavy",
    nails: 2,
    act: 2,
    startup: 27,
    active: 1,
    recovery: 36,
    damage: 74,
    releases: [27],
    air: false,
  },
  johnnyTrackingHole: {
    name: "Tracking Hole",
    family: 1,
    button: "light",
    nails: 1,
    act: 2,
    startup: 22,
    active: 1,
    recovery: 30,
    damage: 20,
    releases: [22],
    air: false,
  },
  johnnyWormhole: {
    name: "Wormhole Travel",
    family: 1,
    button: "medium",
    nails: 1,
    act: 3,
    startup: 12,
    active: 20,
    recovery: 19,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnyCrossfire: {
    name: "Spatial Crossfire",
    family: 1,
    button: "heavy",
    nails: 2,
    act: 3,
    startup: 25,
    active: 8,
    recovery: 36,
    damage: 31,
    releases: [25, 31],
    air: false,
  },
  johnnyTea: {
    name: "Chá de ervas",
    family: 2,
    button: "light",
    nails: 0,
    act: 1,
    startup: 35,
    active: 1,
    recovery: 26,
    damage: 0,
    releases: [],
    air: false,
  },
  johnnySlowDancer: {
    name: "Slow Dancer",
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
    name: "Golden Spin Tandem",
    family: 2,
    button: "heavy",
    nails: 2,
    act: 2,
    startup: 23,
    active: 9,
    recovery: 35,
    damage: 32,
    releases: [23, 31],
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
      push: id === "johnnyGoldenDrill" ? 11 : 7,
      launch: id === "johnnyGoldenDrill" ? -5 : 0,
      rank: 3,
      level: "mid",
      box: { x: 0, y: 0, w: 0, h: 0 },
      cancels: [],
      special: "johnny",
      commandClip: id,
      hitstop: id === "johnnyGoldenDrill" ? 7 : 4,
      ...(id === "johnnyGoldenTandem" ? { cost: 35 } : {}),
      ...(id === "johnnySlowDancer" ? { cost: 20 } : {}),
      ...(id === "johnnyWormhole"
        ? { invulnerable: { from: 13, to: 24 } }
        : {}),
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
