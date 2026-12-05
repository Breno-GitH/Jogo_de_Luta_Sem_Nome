import type { RelayQteStep } from "./combo-relay-qte";
export type RelayFamily =
  | "capture"
  | "dance"
  | "catapult"
  | "speech"
  | "tool"
  | "loveBurst"
  | "total"
  | "aerial"
  | "manifestLaunch"
  | "manifestCross"
  | "manifestCapture";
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
  | "cycloneSword"
  | "clawFrenzy"
  | "catapultLaunch"
  | "doublePredator"
  | "fallingExecution"
  | "toolBreaker"
  | "loveBurst"
  | "speech"
  | "grip"
  | "vault"
  | "twinCross"
  | "carousel";
export interface RelayActionProfile {
  duration: number;
  beats: { at: number; damage: number; air: boolean }[];
  keys: number[][];
  yutaClip?: string;
  rika?: { row: number; frames: number[]; holds: number[]; height: number };
  camera?: { scale: number; y: number };
  energy?: number;
}
const beat = (at: number, damage: number, air = false) => ({ at, damage, air });
// [tick, Yuta x/lift, victim x/lift, Rika x/lift], relative to the scene anchor.
export const relayActions: Record<RelayAction, RelayActionProfile> = {
  cycloneSword: {
    duration: 62,
    yutaClip: "yutaCycloneSword",
    camera: { scale: 1.1, y: 350 },
    rika: {
      row: 1,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [7, 8, 9, 10, 12, 16],
      height: 210,
    },
    beats: [beat(19, 17, true), beat(32, 17, true), beat(46, 22, true)],
    keys: [
      [8, -80, 110, 25, 150, -145, 70],
      [19, -10, 205, 60, 235, -100, 100],
      [32, 105, 285, 145, 260, -40, 140],
      [46, 195, 210, 175, 200, 20, 110],
      [62, 135, 100, 130, 155, -20, 75],
    ],
  },
  clawFrenzy: {
    duration: 64,
    yutaClip: "yutaBeamGuard",
    camera: { scale: 1.13, y: 360 },
    rika: {
      row: 0,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [9, 10, 10, 11, 11, 13],
      height: 220,
    },
    beats: [beat(16, 12), beat(30, 13), beat(43, 14, true), beat(54, 20, true)],
    keys: [
      [8, -135, 0, 10, 20, -80, 25],
      [16, -130, 5, 65, 35, -15, 30],
      [30, -110, 10, -20, 70, -85, 65],
      [43, -80, 40, 70, 175, -15, 130],
      [54, -60, 70, 105, 200, 25, 145],
      [64, -40, 85, 125, 170, 45, 100],
    ],
  },
  catapultLaunch: {
    duration: 60,
    yutaClip: "yutaCatapultLaunch",
    camera: { scale: 1.06, y: 350 },
    rika: {
      row: 1,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [10, 10, 10, 10, 10, 10],
      height: 215,
    },
    beats: [beat(42, 24, true)],
    keys: [
      [10, -120, 0, 80, 185, -100, 20],
      [22, -55, 35, 100, 205, -100, 15],
      [30, -20, 100, 120, 225, -100, 45],
      [42, 95, 265, 165, 275, -45, 110],
      [60, 170, 225, 195, 245, -5, 130],
    ],
  },
  doublePredator: {
    duration: 68,
    yutaClip: "yutaPredatorCross",
    camera: { scale: 1.1, y: 360 },
    rika: {
      row: 2,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [9, 11, 11, 11, 12, 14],
      height: 215,
    },
    beats: [beat(18, 18, true), beat(36, 20, true), beat(54, 25)],
    keys: [
      [8, -150, 0, 10, 45, -65, 30],
      [18, -100, 25, 85, 145, 5, 105],
      [28, 165, 165, 80, 180, -10, 130],
      [36, 95, 140, -15, 125, 85, 110],
      [45, -20, 60, 30, 90, 105, 190],
      [54, 0, 10, 85, 0, 10, 70],
      [68, -30, 0, 135, 0, -60, 20],
    ],
  },
  fallingExecution: {
    duration: 72,
    yutaClip: "yutaFallingExecution",
    camera: { scale: 1.07, y: 350 },
    rika: {
      row: 3,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [10, 10, 12, 12, 12, 16],
      height: 215,
    },
    beats: [beat(20, 17, true), beat(42, 19), beat(57, 30)],
    keys: [
      [8, -70, 120, 45, 225, 0, 210],
      [20, -40, 170, 70, 255, 5, 240],
      [30, 90, 130, 130, 155, 80, 195],
      [42, 70, 25, 145, 30, 25, 120],
      [57, 125, 0, 180, 0, -40, 65],
      [72, 80, 0, 220, 0, -80, 20],
    ],
  },
  toolBreaker: {
    duration: 62,
    yutaClip: "yutaSwordReversal",
    camera: { scale: 1.15, y: 360 },
    rika: {
      row: 3,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [10, 10, 10, 10, 10, 12],
      height: 210,
    },
    beats: [beat(31, 24), beat(45, 29, true)],
    keys: [
      [10, -115, 0, 70, 30, -160, 35],
      [21, -65, 0, 65, 25, -145, 40],
      [31, -5, 0, 90, 45, -110, 65],
      [45, 45, 35, 135, 125, -70, 90],
      [62, 20, 0, 175, 140, -80, 50],
    ],
  },
  loveBurst: {
    duration: 76,
    yutaClip: "yutaBeamCinematic",
    camera: { scale: 1.02, y: 360 },
    energy: 24,
    rika: {
      row: 0,
      frames: [0, 1, 2, 3, 4, 5],
      holds: [8, 8, 10, 10, 16, 24],
      height: 210,
    },
    beats: [beat(43, 28), beat(53, 34)],
    keys: [
      [8, -150, 0, 105, 50, -200, 10],
      [20, -135, 0, 120, 65, -180, 10],
      [32, -130, 0, 140, 60, -175, 0],
      [43, -135, 0, 180, 20, -175, 0],
      [53, -145, 0, 250, 0, -185, 0],
      [76, -140, 0, 280, 0, -200, 0],
    ],
  },
  vault: {
    duration: 54,
    beats: [beat(20, 22, true), beat(33, 26, true)],
    keys: [
      [8, -80, 40, 40, 190, -120, 90],
      [20, -10, 210, 50, 240, -190, 65],
      [33, 70, 290, 120, 235, -100, 80],
      [42, 150, 190, 185, 150, -10, 95],
      [54, 160, 70, 230, 100, 10, 90],
    ],
  },
  twinCross: {
    duration: 54,
    beats: [beat(18, 22, true), beat(32, 24, true)],
    keys: [
      [8, -60, 0, 40, 30, 150, 30],
      [18, -10, 10, 70, 50, 150, 35],
      [32, 90, 35, 160, 100, 220, 110],
      [54, 80, 0, 195, 110, 120, 80],
    ],
  },
  carousel: {
    duration: 58,
    beats: [beat(23, 24, true), beat(43, 24, true)],
    keys: [
      [8, -140, 0, 70, 170, -10, 160],
      [23, -150, 25, 100, 230, 10, 200],
      [32, -100, 70, -40, 220, -100, 190],
      [43, -50, 120, -150, 160, -215, 160],
      [58, -90, 70, -10, 180, -130, 130],
    ],
  },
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
  bladeLift: {
    duration: 44,
    beats: [beat(22, 36, true)],
    keys: [
      [8, -60, 10, 10, 30, -140, 50],
      [22, 25, 60, 65, 150, -110, 100],
      [35, 85, 180, 120, 240, -50, 150],
      [44, 85, 160, 155, 250, 25, 180],
    ],
  },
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
        action: "doublePredator",
        button: "light",
        direction: "any",
        label: "DOUBLE PREDATOR",
      },
      {
        actor: "yuta",
        action: "fallingExecution",
        button: "medium",
        direction: "any",
        label: "FALLING EXECUTION",
      },
      {
        actor: "yuta",
        action: "toolBreaker",
        button: "heavy",
        direction: "any",
        label: "CORTES DE RETORNO",
      },
    ],
  };
}
export function cinematicSteps(
  family: RelayFamily,
  needsSpeech = false,
): RelayQteStep[] {
  if (family === "manifestLaunch")
    return [
      q("yuta", "boost", "medium", "RIKA — IMPULSO COMPLETO", 25, "up"),
      q("yuta", "vault" as RelayAction, "light", "MORTAL E CORTES AÉREOS", 0),
      q("rika", "uppercut", "heavy", "INTERCEPTAÇÃO CONJUNTA", 20),
      q("yuta", "airSpin", "medium", "GIRO AMALDIÇOADO", 15, "forward", 24),
      {
        ...q(
          "rika",
          "rikaSlam",
          "heavy",
          "MARTELO AÉREO DE RIKA",
          25,
          "down",
          22,
        ),
        finish: true,
      },
    ];
  if (family === "manifestCross")
    return [
      q(
        "yuta",
        "twinCross" as RelayAction,
        "light",
        "ATAQUE POR DOIS ÂNGULOS",
        20,
      ),
      q("rika", "carousel" as RelayAction, "medium", "CAPTURA E GIRO", 25),
      q(
        "yuta",
        "vault" as RelayAction,
        "light",
        "ACROBACIA DE KATANA",
        20,
        "up",
        24,
      ),
      {
        ...q("rika", "joint", "heavy", "EXECUÇÃO SIMULTÂNEA", 25, "down", 22),
        finish: true,
      },
    ];
  if (family === "manifestCapture")
    return [
      q("rika", "grip", "medium", "CAPTURA MANIFESTADA", 15),
      q(
        "yuta",
        "vault" as RelayAction,
        "light",
        "SALTO SOBRE O ALVO",
        20,
        "up",
      ),
      q(
        "rika",
        "carousel" as RelayAction,
        "medium",
        "REPOSICIONAR E ARREMESSAR",
        20,
        "forward",
        24,
      ),
      q(
        "yuta",
        "twinCross" as RelayAction,
        "light",
        "CORTES CRUZADOS",
        15,
        "any",
        24,
      ),
      {
        ...q("yuta", "joint", "heavy", "FINALIZAÇÃO EM DUPLA", 25, "down", 22),
        finish: true,
      },
    ];
  if (family === "loveBurst")
    return [
      q("yuta", "doubleCut", "light", "DOIS CORTES — APROXIMAÇÃO", 15),
      q("rika", "clawFrenzy", "medium", "GARRAS DE RIKA", 20),
      q("yuta", "cycloneSword", "heavy", "CYCLONE SWORD", 20, "up", 24),
      {
        ...q(
          "yuta",
          "loveBurst",
          "heavy",
          "PURE LOVE — LOVE BURST",
          35,
          "forward",
          24,
        ),
        finish: true,
      },
    ];
  if (family === "capture")
    return [
      q("rika", "catchThrow", "medium", "ARREMESSO PARA TRÁS", 20),
      q(
        "yuta",
        "toolBreaker",
        "light",
        "KATANA — INTERCEPTAÇÃO",
        25,
        "up",
        24,
      ),
      q("rika", "clawFrenzy", "medium", "RIKA CLAW FRENZY", 20, "forward", 24),
      final(30),
    ];
  if (family === "catapult")
    return [
      q("yuta", "catapultLaunch", "medium", "RIKA CATAPULT", 30, "up"),
      q("yuta", "cycloneSword", "light", "GIRO DE KATANA — TRÊS CORTES", 20),
      q("rika", "clawFrenzy", "heavy", "GARRAS AÉREAS DE RIKA", 20, "up", 24),
      {
        ...q(
          "yuta",
          "fallingExecution",
          "medium",
          "FALLING EXECUTION",
          30,
          "forward",
          22,
        ),
        finish: true,
      },
    ];
  if (family === "tool")
    return [
      q("yuta", "toolBreaker", "medium", "CORTES DE RETORNO", 20),
      q("rika", "doublePredator", "light", "DOUBLE PREDATOR", 25),
      final(35),
    ];
  if (family === "speech")
    return [
      ...(needsSpeech ? [q("yuta", "speech", "light", "DON’T MOVE!", 20)] : []),
      q("yuta", "doubleCut", "light", "CORTES EM CRUZ", needsSpeech ? 0 : 20),
      q("rika", "clawFrenzy", "heavy", "RIKA CLAW FRENZY", 25),
      final(),
    ];
  if (family === "total")
    return [
      q("yuta", "doubleCut", "light", "PERSEGUIÇÃO DE KATANA", 10),
      q("rika", "doublePredator", "medium", "DOUBLE PREDATOR", 20),
      q(
        "yuta",
        "catapultLaunch",
        "light",
        "RIKA — CATAPULTA E CORTE AÉREO",
        25,
        "up",
        24,
      ),
      q(
        "yuta",
        "toolBreaker",
        "medium",
        "KATANA — QUEBRA DE RITMO",
        25,
        "forward",
        22,
      ),
      {
        ...q("rika", "joint", "heavy", "FINALIZAÇÃO CONJUNTA", 20, "down", 22),
        finish: true,
      },
    ];
  if (family === "aerial")
    return [
      q("rika", "uppercut", "light", "INTERCEPTAÇÃO AÉREA", 20),
      q("yuta", "cycloneSword", "medium", "CYCLONE SWORD", 25),
      {
        ...q(
          "yuta",
          "fallingExecution",
          "heavy",
          "FALLING EXECUTION",
          35,
          "down",
          24,
        ),
        finish: true,
      },
    ];
  return [
    q("yuta", "cycloneSword", "light", "CYCLONE SWORD", 20),
    q("rika", "doublePredator", "medium", "DOUBLE PREDATOR", 25),
    final(),
  ];
}
