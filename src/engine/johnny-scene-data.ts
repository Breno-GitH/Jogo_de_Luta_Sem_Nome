import type { Move } from "./types";
export const johnnySuperId = "johnnyInfiniteRotation";
export const johnnySuperMove: Move = {
  kind: johnnySuperId,
  super: true,
  cost: 100,
  startup: 30,
  active: 1,
  recovery: 43,
  damage: 0,
  stun: 18,
  blockstun: 18,
  push: 6,
  launch: 0,
  rank: 4,
  level: "mid",
  cancels: [],
  box: { x: 0, y: 0, w: 0, h: 0 },
  hitstop: 7,
};
export type JohnnyRoute =
  "ricochet" | "ambush" | "launcher" | "predator" | "horseback" | "spiral";
export type SpinDirection = "none" | "up" | "down" | "forward" | "back";
export type SpinButton = "light" | "medium" | "heavy";
/** [tick, Johnny x/lift, victim x/lift, Gyro x/lift], relative to a safe arena anchor. */
export type SpinKey = [number, number, number, number, number, number, number];
export interface SpinBeat {
  at: number;
  damage: number;
  air?: boolean;
  visual: "nail" | "ball" | "hole" | "joint" | "ora";
}
export interface SpinAction {
  duration: number;
  owner: string;
  gyro: string;
  keys: SpinKey[];
  beats: SpinBeat[];
  act: 1 | 2 | 3;
  portal?: boolean;
  ride?: boolean;
}
const beat = (
  at: number,
  damage: number,
  visual: SpinBeat["visual"],
  air = false,
): SpinBeat => ({ at, damage, visual, air });
export const spinActions = {
  ricochet: {
    duration: 28,
    owner: "johnnyRelayShot",
    gyro: "gyroRelayLow",
    act: 1,
    keys: [
      [0, -145, 0, 55, 0, -185, 0],
      [12, -120, 0, 70, 6, -78, 0],
      [18, -115, 0, 92, 12, -58, 0],
      [28, -110, 0, 98, 0, -92, 0],
    ],
    beats: [beat(17, 25, "ball")],
  },
  holeSweep: {
    duration: 30,
    owner: "johnnyRelayLow",
    gyro: "gyroRelayCharge",
    act: 2,
    keys: [
      [0, -110, 0, 98, 0, -92, 0],
      [12, -76, 0, 100, 0, -115, 0],
      [20, -62, 0, 92, 20, -100, 0],
      [30, -60, 0, 100, 0, -125, 0],
    ],
    beats: [beat(20, 28, "hole")],
  },
  spinFinish: {
    duration: 32,
    owner: "johnnyRelayCharge",
    gyro: "gyroRelayCharge",
    act: 2,
    keys: [
      [0, -60, 0, 100, 0, -125, 0],
      [12, -90, 0, 110, 15, -64, 0],
      [24, -90, 0, 135, 35, -42, 0],
      [32, -100, 0, 164, 0, -70, 0],
    ],
    beats: [beat(24, 44, "joint")],
  },
  portalEntry: {
    duration: 28,
    owner: "johnnyWormhole",
    gyro: "gyroRelayDash",
    act: 3,
    portal: true,
    keys: [
      [0, -145, 0, 70, 0, -170, 0],
      [10, -145, 0, 80, 8, -80, 0],
      [20, -68, 0, 112, 18, -28, 0],
      [28, -65, 0, 110, 0, -55, 0],
    ],
    beats: [beat(21, 24, "nail")],
  },
  portalShot: {
    duration: 30,
    owner: "johnnyCrossfire",
    gyro: "gyroRelayLow",
    act: 3,
    portal: true,
    keys: [
      [0, -65, 0, 110, 0, -55, 0],
      [14, -90, 0, 128, 16, -30, 0],
      [23, -92, 0, 150, 28, -16, 0],
      [30, -95, 0, 154, 0, -60, 0],
    ],
    beats: [beat(15, 18, "nail"), beat(23, 18, "nail")],
  },
  ambushBall: {
    duration: 30,
    owner: "johnnyRelayShot",
    gyro: "gyroRelayUpper",
    act: 3,
    portal: true,
    keys: [
      [0, -95, 0, 154, 0, -60, 0],
      [12, -68, 0, 94, 40, 10, 0],
      [22, -45, 0, 46, 55, 28, 0],
      [30, -70, 0, 155, 8, -10, 0],
    ],
    beats: [beat(22, 42, "ball", true)],
  },
  gyroUpper: {
    duration: 28,
    owner: "johnnyRelayShot",
    gyro: "gyroRelayUpper",
    act: 1,
    keys: [
      [0, -145, 0, 68, 0, -170, 0],
      [12, -120, 0, 68, 20, -35, 0],
      [17, -110, 16, 76, 105, -15, 0],
      [28, -98, 30, 90, 120, -35, 0],
    ],
    beats: [beat(16, 24, "ball", true)],
  },
  airVolley: {
    duration: 30,
    owner: "johnnyRelayAir",
    gyro: "gyroRelayDash",
    act: 1,
    keys: [
      [0, -98, 30, 90, 120, -35, 0],
      [12, -45, 42, 90, 112, -80, 0],
      [22, -25, 30, 112, 95, -68, 0],
      [30, -20, 0, 132, 65, -98, 0],
    ],
    beats: [beat(14, 22, "nail", true), beat(23, 22, "nail", true)],
  },
  drillFinish: {
    duration: 30,
    owner: "johnnyRelayCharge",
    gyro: "gyroRelayCharge",
    act: 2,
    keys: [
      [0, -20, 0, 132, 65, -98, 0],
      [12, -60, 0, 110, 30, -85, 0],
      [22, -62, 0, 160, 10, -70, 0],
      [30, -90, 0, 180, 0, -98, 0],
    ],
    beats: [beat(22, 46, "joint")],
  },
  lowCrawl: {
    duration: 28,
    owner: "johnnyRelayLow",
    gyro: "gyroRelayDash",
    act: 1,
    keys: [
      [0, -155, 0, 78, 0, -190, 0],
      [12, -90, 0, 84, 2, -152, 0],
      [18, -55, 0, 94, 10, -105, 0],
      [28, -60, 0, 100, 0, -110, 0],
    ],
    beats: [beat(18, 25, "nail")],
  },
  lowBall: {
    duration: 28,
    owner: "johnnyRelayLow",
    gyro: "gyroRelayLow",
    act: 2,
    keys: [
      [0, -60, 0, 100, 0, -110, 0],
      [12, -45, 0, 118, 2, -48, 0],
      [18, -45, 0, 128, 18, -30, 0],
      [28, -60, 0, 140, 0, -55, 0],
    ],
    beats: [beat(18, 24, "ball")],
  },
  underGuard: {
    duration: 30,
    owner: "johnnyRelayLow",
    gyro: "gyroRelayCharge",
    act: 2,
    keys: [
      [0, -60, 0, 140, 0, -55, 0],
      [12, -35, 0, 135, 10, -90, 0],
      [22, -32, 0, 158, 32, -72, 0],
      [30, -58, 0, 176, 0, -102, 0],
    ],
    beats: [beat(22, 44, "hole")],
  },
  rideCross: {
    duration: 30,
    owner: "horseBarrage",
    gyro: "valkyrieThrow",
    act: 1,
    ride: true,
    keys: [
      [0, -150, 0, 80, 0, -190, 0],
      [12, -70, 0, 92, 8, -120, 0],
      [20, -20, 0, 104, 24, -78, 0],
      [30, 12, 0, 110, 8, -45, 0],
    ],
    beats: [beat(18, 24, "ball")],
  },
  mountedVolley: {
    duration: 30,
    owner: "horseBarrage",
    gyro: "valkyrieGallop",
    act: 2,
    ride: true,
    keys: [
      [0, 12, 0, 110, 8, -45, 0],
      [12, 22, 0, 126, 46, -25, 0],
      [23, -8, 0, 142, 62, 5, 0],
      [30, -42, 0, 148, 28, -35, 0],
    ],
    beats: [beat(15, 22, "nail", true), beat(23, 22, "nail", true)],
  },
  horseSpin: {
    duration: 32,
    owner: "horseDrill",
    gyro: "valkyrieThrow",
    act: 2,
    ride: true,
    keys: [
      [0, -42, 0, 148, 28, -35, 0],
      [12, -65, 0, 142, 12, -58, 0],
      [24, -30, 0, 175, 40, -20, 0],
      [32, -65, 0, 185, 0, -70, 0],
    ],
    beats: [beat(24, 46, "joint")],
  },
  gyroCoil: {
    duration: 28,
    owner: "johnnyRelayCharge",
    gyro: "gyroRelayCharge",
    act: 2,
    keys: [
      [0, -145, 0, 70, 0, -180, 0],
      [12, -116, 0, 82, 14, -90, 0],
      [18, -110, 0, 106, 38, -58, 0],
      [28, -110, 0, 110, 30, -80, 0],
    ],
    beats: [beat(18, 22, "ball", true)],
  },
  splitShots: {
    duration: 26,
    owner: "johnnyRelayShot",
    gyro: "gyroRelayDash",
    act: 1,
    keys: [
      [0, -110, 0, 110, 30, -80, 0],
      [12, -55, 18, 95, 65, -35, 0],
      [20, -20, 24, 120, 70, -70, 0],
      [26, -32, 0, 125, 45, -105, 0],
    ],
    beats: [beat(13, 18, "nail", true), beat(21, 18, "nail", true)],
  },
  tuskPress: {
    duration: 26,
    owner: "johnnyRelayLow",
    gyro: "gyroRelayUpper",
    act: 2,
    keys: [
      [0, -32, 0, 125, 45, -105, 0],
      [12, -65, 0, 122, 32, -40, 0],
      [18, -70, 0, 146, 25, -25, 0],
      [26, -60, 0, 152, 0, -70, 0],
    ],
    beats: [beat(18, 26, "hole")],
  },
} satisfies Record<string, SpinAction>;
export type SpinActionId = keyof typeof spinActions;
export interface SpinPrompt {
  button: SpinButton;
  direction: SpinDirection;
  action: SpinActionId;
  actor: "johnny" | "gyro";
}
const q = (
  button: SpinButton,
  direction: SpinDirection,
  action: SpinActionId,
  actor: "johnny" | "gyro" = "johnny",
): SpinPrompt => ({ button, direction, action, actor });
export const johnnyRoutes: Record<
  JohnnyRoute,
  { name: string; cost: number; nails: number; steps: SpinPrompt[] }
> = {
  ricochet: {
    name: "Golden Ricochet",
    cost: 25,
    nails: 2,
    steps: [
      q("light", "none", "ricochet", "gyro"),
      q("medium", "none", "holeSweep"),
      q("heavy", "none", "spinFinish"),
    ],
  },
  ambush: {
    name: "Wormhole Ambush",
    cost: 25,
    nails: 2,
    steps: [
      q("medium", "none", "portalEntry"),
      q("light", "back", "portalShot"),
      q("heavy", "none", "ambushBall", "gyro"),
    ],
  },
  launcher: {
    name: "Steel Ball Launcher",
    cost: 25,
    nails: 3,
    steps: [
      q("light", "up", "gyroUpper", "gyro"),
      q("medium", "none", "airVolley"),
      q("heavy", "down", "drillFinish"),
    ],
  },
  predator: {
    name: "Ground Predator",
    cost: 25,
    nails: 2,
    steps: [
      q("light", "down", "lowCrawl"),
      q("medium", "down", "lowBall", "gyro"),
      q("heavy", "none", "underGuard"),
    ],
  },
  horseback: {
    name: "Horseback Crossfire",
    cost: 30,
    nails: 3,
    steps: [
      q("light", "forward", "rideCross", "gyro"),
      q("medium", "none", "mountedVolley"),
      q("heavy", "forward", "horseSpin"),
    ],
  },
  spiral: {
    name: "Golden Spiral",
    cost: 35,
    nails: 3,
    steps: [
      q("light", "none", "gyroCoil", "gyro"),
      q("medium", "none", "splitShots"),
      q("light", "up", "tuskPress", "gyro"),
      q("heavy", "none", "spinFinish"),
    ],
  },
};
export const johnnySuperBeats: SpinBeat[] = [
  beat(205, 52, "nail"),
  beat(227, 22, "ora", true),
  beat(240, 22, "ora", true),
  beat(253, 22, "ora", true),
  beat(268, 23, "ora", true),
  beat(284, 23, "ora", true),
  beat(305, 25, "ora", true),
  beat(348, 25, "joint"),
  beat(369, 25, "joint"),
  beat(395, 96, "joint"),
];
export const johnnySuperDuration = 465;
