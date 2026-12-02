import type { RelayQteStep } from "./combo-relay-qte";
export type RelayFamily =
  "capture" | "dance" | "catapult" | "speech" | "spatial" | "total" | "aerial";
export type RelayAction =
  | "doubleCut"
  | "catchThrow"
  | "uppercut"
  | "bladeLift"
  | "boost"
  | "airDouble"
  | "airSpin"
  | "directional"
  | "downFinal"
  | "rikaSlam"
  | "joint"
  | "fold"
  | "speech"
  | "grip";
export interface RelayActionProfile {
  duration: number;
  beats: { at: number; damage: number; air: boolean }[];
  keys: number[][];
}
const beat = (at: number, damage: number, air = false) => ({ at, damage, air });
// [tick, Yuta x/lift, victim x/lift, Rika x/lift], relative to the scene anchor.
export const relayActions: Record<RelayAction, RelayActionProfile> = {
  doubleCut: {
    duration: 42,
    beats: [beat(18, 22), beat(29, 24, true)],
    keys: [
      [8, -75, 0, 10, 5, -150, 0],
      [18, -30, 10, 55, 55, -130, 0],
      [29, 60, 30, 115, 120, -110, 40],
      [42, 75, 0, 160, 130, -80, 60],
    ],
  },
  catchThrow: {
    duration: 50,
    beats: [beat(25, 24, true), beat(41, 28, true)],
    keys: [
      [8, -130, 0, 70, 120, -10, 110],
      [18, -140, 0, 85, 160, 10, 145],
      [30, -160, 0, 20, 200, -55, 180],
      [41, -170, 0, -65, 120, -140, 110],
      [50, -130, 20, -10, 90, -100, 70],
    ],
  },
  uppercut: {
    duration: 44,
    beats: [beat(22, 36, true)],
    keys: [
      [8, -120, 0, -15, 50, -90, 40],
      [22, -110, 15, 70, 240, -5, 170],
      [35, -90, 60, 105, 270, 20, 190],
      [44, -70, 100, 130, 260, 35, 180],
    ],
  },
  bladeLift:{duration:44,beats:[beat(22,36,true)],keys:[[8,-60,10,10,30,-140,50],[22,25,60,65,150,-110,100],[35,85,180,120,240,-50,150],[44,85,160,155,250,25,180]]},
  boost: {
    duration: 60,
    beats: [],
    keys: [
      [10, -120, 0, 120, 170, -50, 0],
      [20, -25, 10, 140, 230, -50, 0],
      [28, 0, 60, 150, 260, -50, 15],
      [40, 115, 200, 165, 270, -40, 10],
      [60, 130, 240, 180, 260, -85, 0],
    ],
  },
  airDouble: {
    duration: 44,
    beats: [beat(16, 22, true), beat(30, 25, true)],
    keys: [
      [8, -40, 230, 50, 250, -120, 100],
      [16, 30, 255, 90, 235, -110, 100],
      [30, 90, 270, 145, 240, -90, 120],
      [44, 100, 260, 160, 260, -70, 130],
    ],
  },
  airSpin: {
    duration: 44,
    beats: [beat(22, 32, true)],
    keys: [
      [10, -65, 180, 25, 205, -140, 80],
      [22, 25, 255, 110, 235, -110, 120],
      [35, 100, 230, 170, 200, -90, 100],
      [44, 110, 205, 180, 195, -80, 80],
    ],
  },
  directional: {
    duration: 42,
    beats: [beat(24, 34, true)],
    keys: [
      [8, -40, 210, 45, 220, -120, 80],
      [24, 110, 195, 175, 215, -95, 100],
      [42, 130, 180, 205, 185, -65, 90],
    ],
  },
  downFinal: {
    duration: 52,
    beats: [beat(34, 52)],
    keys: [
      [10, 0, 220, 80, 240, -90, 150],
      [20, 80, 210, 120, 205, -60, 130],
      [34, 120, 40, 160, 0, -30, 40],
      [52, 100, 0, 220, 0, -40, 0],
    ],
  },
  rikaSlam: {
    duration: 50,
    beats: [beat(35, 54)],
    keys: [
      [10, -130, 110, 30, 210, -50, 210],
      [24, -100, 80, 80, 180, 0, 190],
      [35, -70, 15, 110, 0, 40, 40],
      [50, -70, 0, 210, 0, 30, 0],
    ],
  },
  joint: {
    duration: 66,
    beats: [beat(27, 28, true), beat(46, 34)],
    keys: [
      [10, -170, 0, 80, 100, -10, 100],
      [20, -70, 10, 80, 100, 5, 95],
      [27, 0, 45, 100, 120, 25, 110],
      [46, 70, 20, 155, 0, 75, 70],
      [66, 60, 0, 220, 0, -100, 0],
    ],
  },
  fold: {
    duration: 48,
    beats: [beat(24, 32, true)],
    keys: [
      [8, -100, 0, 25, 40, -150, 40],
      [18, -20, 0, 100, 80, -130, 80],
      [24, 10, 10, 145, 130, -110, 100],
      [36, -10, 20, -40, 160, -130, 140],
      [48, -70, 20, -10, 140, -100, 130],
    ],
  },
  speech: {
    duration: 42,
    beats: [beat(24, 0)],
    keys: [
      [8, -120, 0, 60, 50, -80, 0],
      [24, -110, 0, 55, 45, -80, 20],
      [42, -90, 0, 55, 40, -75, 15],
    ],
  },
  grip: {
    duration: 42,
    beats: [beat(24, 18, true)],
    keys: [
      [10, -120, 50, 60, 210, -20, 190],
      [24, -90, 60, 80, 230, 5, 215],
      [42, -120, 0, 70, 130, -5, 115],
    ],
  },
};
const q = (
  actor: string,
  action: RelayAction,
  button: RelayQteStep["button"],
  label: string,
  cost: number,
  direction: RelayQteStep["direction"] = "any",
  duration = 26,
): RelayQteStep => ({
  actor,
  action,
  button,
  label,
  cost,
  direction,
  duration,
});
function final(cost = 35): RelayQteStep {
  return {
    ...q(
      "yuta",
      "downFinal",
      "heavy",
      "ESCOLHA A FINALIZAÇÃO",
      cost,
      "any",
      22,
    ),
    finish: true,
    options: [
      {
        actor: "rika",
        action: "rikaSlam",
        button: "light",
        direction: "any",
        label: "SOCO AÉREO DE RIKA",
      },
      {
        actor: "yuta",
        action: "downFinal",
        button: "medium",
        direction: "any",
        label: "CORTE DESCENDENTE",
      },
      {
        actor: "yuta",
        action: "joint",
        button: "heavy",
        direction: "any",
        label: "CAPTURA + KATANA",
      },
    ],
  };
}
export function cinematicSteps(
  family: RelayFamily,
  needsSpeech = false,
): RelayQteStep[] {
  if (family === "capture")
    return [
      q("rika", "catchThrow", "medium", "ARREMESSO LATERAL", 20),
      q("yuta", "doubleCut", "light", "INTERCEPTAÇÃO — DOIS CORTES", 25),
      q("yuta", "bladeLift", "medium", "CORTE ASCENDENTE", 0, "up", 24),
      final(),
    ];
  if (family === "catapult")
    return [
      q("yuta", "boost", "medium", "RIKA LANÇA YUTA", 30, "up"),
      q("yuta", "airDouble", "light", "DOIS CORTES AÉREOS", 0),
      q("yuta", "airDouble", "medium", "CORTE DIAGONAL", 0, "any", 24),
      q("yuta", "airSpin", "heavy", "GIRO ASCENDENTE", 0, "up", 22),
      q("yuta", "directional", "medium", "CORTE DIRECIONAL", 0, "forward", 22),
      {
        ...q(
          "yuta",
          "downFinal",
          "heavy",
          "GRANDE CORTE DESCENDENTE",
          35,
          "down",
          22,
        ),
        finish: true,
      },
    ];
  if (family === "spatial")
    return [
      q("yuta", "fold", "medium", "DOBRAR O ESPAÇO", 20),
      q("rika", "uppercut", "light", "INTERCEPTAR A DISTORÇÃO", 25),
      final(),
    ];
  if (family === "speech")
    return [
      ...(needsSpeech ? [q("yuta", "speech", "light", "DON’T MOVE!", 20)] : []),
      q(
        "yuta",
        "doubleCut",
        "light",
        "CORTE HORIZONTAL E DIAGONAL",
        needsSpeech ? 0 : 20,
      ),
      q("rika", "uppercut", "heavy", "LANÇAMENTO DE RIKA", 25),
      final(),
    ];
  if (family === "total")
    return [
      q("yuta", "doubleCut", "light", "DANÇA DE ABERTURA", 10),
      q("rika", "catchThrow", "medium", "CAPTURA E DEVOLUÇÃO", 20),
      q("yuta", "airDouble", "light", "PERSEGUIÇÃO AÉREA", 25, "up", 24),
      q("rika", "grip", "medium", "SEGUNDA CAPTURA", 35, "any", 22),
      {
        ...q("rika", "joint", "heavy", "FINALIZAÇÃO CONJUNTA", 10, "down", 20),
        finish: true,
      },
    ];
  if (family === "aerial")
    return [
      q("rika", "uppercut", "light", "INTERCEPTAÇÃO AÉREA", 20),
      q("yuta", "airDouble", "medium", "DEVOLUÇÃO E CORTES", 25),
      final(),
    ];
  return [
    q("yuta", "doubleCut", "light", "DANÇA DAS LÂMINAS", 20),
    q("rika", "catchThrow", "medium", "INTERCEPTAR E DEVOLVER", 25),
    final(),
  ];
}
