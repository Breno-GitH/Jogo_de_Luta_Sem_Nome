import type { CharacterData, Move } from "./types";
export const pokemonId = "pokemon";
export const pokemonIds = [
  "pikachu",
  "charizard",
  "greninja",
  "lucario",
  "gengar",
  "snorlax",
] as const;
export type PokemonId = (typeof pokemonIds)[number];
export type PokemonPower =
  "electric" | "fire" | "water" | "aura" | "shadow" | "normal";
export interface PokemonForm extends CharacterData {
  height: number;
  width: number;
  pushHeight: number;
  color: string;
  power: PokemonPower;
  normalNames: string[];
  techniques: [string, string, string];
}
const specs = [
  [
    "pikachu",
    "Pikachu",
    85,
    47,
    6.7,
    -15.7,
    0.68,
    "#ffe153",
    "electric",
    [
      "Cauda Rápida",
      "Cauda de Ferro",
      "Rasteira de Cauda",
      "Lançamento Elétrico",
      "Patada Aérea",
      "Cauda Descendente",
    ],
    ["Thunderbolt", "Quick Attack", "Electro Ball"],
  ],
  [
    "charizard",
    "Charizard",
    175,
    82,
    4.2,
    -14.4,
    0.8,
    "#ff923e",
    "fire",
    [
      "Garra",
      "Asa de Ataque",
      "Garra Baixa",
      "Asa Ascendente",
      "Garra Aérea",
      "Cauda Descendente",
    ],
    ["Flamethrower", "Dragon Claw", "Wing Attack"],
  ],
  [
    "greninja",
    "Greninja",
    130,
    57,
    6.5,
    -17,
    0.66,
    "#58c8ec",
    "water",
    [
      "Palma Ninja",
      "Corte Cruzado",
      "Rasteira Ninja",
      "Salto Ascendente",
      "Chute Aéreo",
      "Mergulho Ninja",
    ],
    ["Water Shuriken", "Night Slash", "Waterfall"],
  ],
  [
    "lucario",
    "Lucario",
    138,
    57,
    5.2,
    -15.5,
    0.73,
    "#7cc9f5",
    "aura",
    [
      "Jab de Aura",
      "Palma Dupla",
      "Golpe Baixo",
      "Punho Ascendente",
      "Chute de Aura",
      "Chute Descendente",
    ],
    ["Aura Sphere", "Force Palm", "Extreme Speed"],
  ],
  [
    "gengar",
    "Gengar",
    110,
    74,
    4.9,
    -13.8,
    0.58,
    "#b88bea",
    "shadow",
    [
      "Garra Sombria",
      "Garra Cruzada",
      "Garra Baixa",
      "Garra Ascendente",
      "Garra Aérea",
      "Peso Espectral",
    ],
    ["Shadow Ball", "Shadow Punch", "Dark Pulse"],
  ],
  [
    "snorlax",
    "Snorlax",
    170,
    113,
    2.9,
    -12.6,
    0.95,
    "#83b9b8",
    "normal",
    [
      "Palma Pesada",
      "Pancada Dupla",
      "Patada Baixa",
      "Palma Ascendente",
      "Queda de Peso",
      "Esmagamento",
    ],
    ["Hyper Beam", "Heavy Slam", "Body Slam"],
  ],
] as const;
function makeForm(s: (typeof specs)[number]): PokemonForm {
  const [
      id,
      name,
      height,
      width,
      speed,
      jump,
      gravity,
      color,
      power,
      normalNames,
      techniques,
    ] = s,
    slow = id === "snorlax" ? 5 : id === "charizard" ? 3 : 0;
  const box = (w: number, h: number) => ({ x: -w / 2, y: -h, w, h });
  const moves: Record<string, Move> = {};
  for (const [stance, si] of ["stand", "crouch", "air"].map(
    (v, i) => [v, i] as const,
  ))
    for (const [button, bi] of ["light", "medium"].map(
      (v, i) => [v, i] as const,
    )) {
      const startup = 6 + slow + bi * 5,
        active = 3 + bi,
        recovery = 11 + slow + bi * 7,
        reach = width * 0.52 + 31 + bi * 22;
      moves[stance + "_" + button] = {
        startup,
        active,
        recovery,
        damage: 24 + slow * 2 + bi * 23,
        stun: 13 + bi * 8,
        blockstun: 7 + bi * 4,
        push: 2.1 + bi * 2,
        launch:
          stance === "crouch" && bi ? -11 : stance === "air" && bi ? 5 : 0,
        level:
          stance === "crouch" ? "low" : stance === "air" ? "overhead" : "mid",
        rank: 1 + bi,
        cancels: bi ? ["special", "jump"] : ["light", "medium", "special"],
        box: {
          x: 6,
          y: -height * (si === 1 ? 0.49 : 0.73),
          w: reach,
          h: height * (si === 1 ? 0.42 : 0.55),
        },
        hitstop: 4 + bi * 2,
        knockdown: stance === "air" && bi === 1,
        commandClip: stance + "_" + button,
      };
    }
  const duration = id === "snorlax" ? 34 : 28,
    hitTick = duration - 8;
  moves.throw = {
    startup: 8 + slow,
    active: 3,
    recovery: 24,
    damage: 0,
    stun: 0,
    blockstun: 0,
    push: 0,
    launch: 0,
    level: "throw",
    kind: "grab",
    rank: 3,
    cancels: [],
    box: { x: 8, y: -Math.min(height * 0.8, 108), w: width * 0.6 + 23, h: 75 },
    hitstop: 0,
  };
  return {
    id: "pokemon",
    name,
    health: 1000,
    speed,
    jump,
    gravity,
    height,
    width,
    pushHeight: height * 0.65,
    color,
    power,
    normalNames: [...normalNames],
    techniques: [...techniques],
    combatLimits: { maxHits: 10, maxAirHits: 5, maxTicks: 230 },
    meterMaximum: 100,
    meterGainScale: 1,
    locomotion: {
      backSpeed: speed * 0.76,
      airSpeed: speed * 0.92,
      jumpStartup: slow + 5,
      landingTicks: 7 + slow,
      dashForward: [4, 8, 11, 13, 12, 10, 7, 4].map((v) => (v * speed) / 5),
      backdash: [4, 7, 10, 10, 8, 6, 3].map((v) => (v * speed) / 5),
    },
    hurtboxes: {
      standing: [box(width, height)],
      crouching: [box(width + 7, height * 0.64)],
      air: [{ x: -width / 2, y: -height + 9, w: width, h: height - 15 }],
    },
    moves,
    grabSequence: {
      startFromContact: true,
      duration,
      hitTick,
      damage: id === "snorlax" ? 105 : 78,
      recoveryTicks: 17,
      victimTrack: [
        { tick: 0, x: width * 0.5 + 22, y: 0, clip: "grabbed" },
        { tick: 8, x: width * 0.5 + 20, y: -24, clip: "grabbed" },
        { tick: hitTick, x: width * 0.5 + 42, y: -12, clip: "damageAir" },
        { tick: duration, x: width * 0.5 + 70, y: 0, clip: "damageAir" },
      ],
      release: { vx: 10, vy: -6, stun: 32 },
    },
    lifecycle: {
      entranceDistance: 0,
      entranceWalkTicks: 0,
      entranceSpeed: 0,
      tauntTicks: 40,
      getupTicks: 24,
      koTicks: 60,
    },
  };
}
export const pokemonForms = Object.fromEntries(
  specs.map((s) => [s[0], makeForm(s)]),
) as Record<PokemonId, PokemonForm>;
