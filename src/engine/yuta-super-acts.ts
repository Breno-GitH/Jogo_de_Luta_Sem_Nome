import type { YutaScene } from "./yuta-super";
import type { CopyTechnique } from "./yuta-copy";
export const yutaActs = {
  domain: 0,
  assault: 64,
  rika: 154,
  duo: 224,
  copies: 344,
  restraint: 424,
  jacob: 468,
  return: 548,
  end: 600,
} as const;
export function yutaDomainPhase(t: number) {
  return t < 64
    ? "domain"
    : t < 154
      ? "assault"
      : t < 224
        ? "rika"
        : t < 344
          ? "duo"
          : t < 424
            ? "copies"
            : t < 468
              ? "restraint"
              : t < 548
                ? "jacob"
                : "return";
}
type Impact = "slash" | "punch" | "grip" | "copy" | "light";
export const domainBeats: {
  tick: number;
  damage: number;
  kind: Impact;
  hold: number;
  final?: boolean;
}[] = [
  { tick: 88, damage: 20, kind: "slash", hold: 2 },
  { tick: 102, damage: 16, kind: "slash", hold: 2 },
  { tick: 119, damage: 18, kind: "slash", hold: 2 },
  { tick: 136, damage: 20, kind: "slash", hold: 3 },
  { tick: 150, damage: 22, kind: "slash", hold: 3 },
  { tick: 170, damage: 18, kind: "punch", hold: 4 },
  { tick: 191, damage: 16, kind: "grip", hold: 3 },
  { tick: 212, damage: 18, kind: "punch", hold: 3 },
  ...[236, 250, 266, 283, 300, 317, 337].map((tick, i) => ({
    tick,
    damage: 12,
    kind: (i % 2 ? "punch" : "slash") as Impact,
    hold: i === 6 ? 4 : 2,
  })),
  ...[362, 390, 414].map((tick) => ({
    tick,
    damage: 16,
    kind: "copy" as Impact,
    hold: 3,
  })),
  { tick: 446, damage: 6, kind: "grip", hold: 4 },
  { tick: 493, damage: 80, kind: "light", hold: 5 },
  { tick: 530, damage: 20, kind: "light", hold: 8, final: true },
];
const mix = (a: number, b: number, p: number) =>
  a + (b - a) * Math.max(0, Math.min(1, p));
type Frame = { t: number; a: number; ay: number; b: number; by: number };
const track: Frame[] = [
  { t: 0, a: -190, ay: 580, b: 155, by: 580 },
  { t: 64, a: -190, ay: 580, b: 155, by: 580 },
  { t: 84, a: 78, ay: 580, b: 155, by: 580 },
  { t: 103, a: 65, ay: 580, b: 170, by: 565 },
  { t: 110, a: 85, ay: 530, b: 180, by: 530 },
  { t: 121, a: 140, ay: 395, b: 200, by: 430 },
  { t: 139, a: 255, ay: 505, b: 205, by: 515 },
  { t: 154, a: 80, ay: 550, b: 215, by: 435 },
  { t: 173, a: 35, ay: 580, b: 205, by: 300 },
  { t: 192, a: -100, ay: 580, b: 170, by: 270 },
  { t: 224, a: -175, ay: 580, b: 105, by: 435 },
  { t: 236, a: -95, ay: 580, b: -10, by: 475 },
  { t: 250, a: -150, ay: 545, b: -95, by: 430 },
  { t: 266, a: -65, ay: 390, b: -15, by: 295 },
  { t: 283, a: 5, ay: 385, b: 105, by: 345 },
  { t: 300, a: 50, ay: 515, b: 160, by: 440 },
  { t: 317, a: -15, ay: 580, b: 75, by: 530 },
  { t: 344, a: -170, ay: 580, b: 145, by: 530 },
  { t: 365, a: -115, ay: 580, b: 155, by: 540 },
  { t: 390, a: -150, ay: 580, b: 170, by: 545 },
  { t: 424, a: -175, ay: 580, b: 150, by: 500 },
  { t: 446, a: -175, ay: 580, b: 155, by: 405 },
  { t: 468, a: -175, ay: 580, b: 155, by: 405 },
  { t: 493, a: -175, ay: 580, b: 155, by: 480 },
  { t: 530, a: -175, ay: 580, b: 155, by: 570 },
  { t: 548, a: -175, ay: 580, b: 155, by: 580 },
];
export function yutaDomainMotion(s: YutaScene) {
  const t = s.tick,
    side = s.facing;
  let start = track[0],
    end = track[1];
  for (let i = 1; i < track.length; i++) {
    end = track[i];
    if (t <= end.t) break;
    start = end;
  }
  const p = end.t === start.t ? 1 : (t - start.t) / (end.t - start.t);
  let a = {
      x: 640 + mix(start.a, end.a, p) * side,
      y: mix(start.ay, end.ay, p),
    },
    b = { x: 640 + mix(start.b, end.b, p) * side, y: mix(start.by, end.by, p) };
  if (t < 40) {
    const q = t / 40;
    a = {
      x: mix(s.roots[s.attacker].x, a.x, q),
      y: mix(s.roots[s.attacker].y, a.y, q),
    };
    b = {
      x: mix(s.roots[s.victim].x, b.x, q),
      y: mix(s.roots[s.victim].y, b.y, q),
    };
  }
  if (t >= 548) {
    const q = (t - 548) / 52;
    a = {
      x: mix(a.x, s.roots[s.attacker].x, q),
      y: mix(a.y, s.roots[s.attacker].y, q),
    };
    b = {
      x: mix(b.x, s.roots[s.victim].x, q),
      y: mix(b.y, s.roots[s.victim].y, q),
    };
  }
  return { a, b };
}
export function yutaCinemaCopy(s: YutaScene): {
  technique: CopyTechnique;
  age: number;
} {
  const index = Math.min(2, Math.floor(Math.max(0, s.tick - 344) / 27));
  return { technique: s.copyOrder[index], age: s.tick - 344 - index * 27 };
}
export function yutaDomainPose(s: YutaScene): { clip: string; tick: number } {
  const t = s.tick,
    p = yutaDomainPhase(t);
  if (p === "domain")
    return t < 35
      ? { clip: "yutaDomainSeal", tick: Math.min(33, t) }
      : { clip: "yutaDomainDraw", tick: t - 35 };
  if (p === "assault") {
    if (t >= 109 && t < 140)
      return { clip: "yutaVault", tick: (t - 109) * 1.35 };
    const starts = [64, 94, 109, 125, 140],
      names = [
        "yutaCursedRush",
        "yutaRushReturn",
        "yutaExecution",
        "yutaRisingCut",
        "yutaRushFinish",
      ];
    let i = 0;
    for (let j = 1; j < starts.length; j++) if (t >= starts[j]) i = j;
    return { clip: names[i], tick: (t - starts[i]) * 1.7 };
  }
  if (p === "rika")
    return {
      clip: t < 180 ? "yutaMelee" : "yutaDomainDraw",
      tick: t < 180 ? t - 154 : (t - 180) % 36,
    };
  if (p === "duo") {
    const age = t - 224;
    return age < 26
      ? { clip: "yutaManifestCross", tick: age * 1.1 }
      : age < 48
        ? { clip: "yutaLaunchAcrobatics", tick: (age - 26) * 1.5 }
        : age < 82
          ? { clip: "yutaVault", tick: (age - 48) * 1.4 }
          : age < 101
            ? { clip: "yutaThinIce", tick: (age - 82) * 2 }
            : { clip: "yutaAcroFinish", tick: (age - 101) * 2.1 };
  }
  if (p === "copies") {
    const copy = yutaCinemaCopy(s);
    return {
      clip:
        copy.technique === "sky"
          ? "yutaThinIce"
          : copy.technique === "speech"
            ? "yutaCursedSpeech"
            : "yutaDhruv",
      tick: copy.age * 1.8,
    };
  }
  if (p === "restraint")
    return { clip: "yutaJacob", tick: Math.min(23, t - 424) };
  if (p === "jacob")
    return { clip: "yutaJacob", tick: Math.min(58, 24 + t - 468) };
  return { clip: "idle", tick: t - 548 };
}
export function yutaCinemaRika(
  s: YutaScene,
  a: { x: number; y: number },
  b: { x: number; y: number },
) {
  const t = s.tick,
    p = yutaDomainPhase(t),
    side = s.facing;
  if (s.manifested && p === "assault")
    return {
      sheet: "rika-duo-v8",
      row: 0,
      frame: Math.floor(((t - 64) % 28) / 5) % 6,
      x: b.x + side * 85,
      y: b.y - 12,
      alpha: 1,
    };
  if (s.manifested && p === "domain")
    return {
      sheet: "rika-duo-v8",
      row: 0,
      frame: 0,
      x: a.x - side * 75,
      y: a.y - 35,
      alpha: 1,
    };
  if (p === "rika")
    return {
      sheet: "rika-combat-v7",
      row: t < 181 ? 0 : t < 204 ? 3 : 2,
      frame:
        t < 181
          ? Math.min(5, Math.floor((t - 154) / 5))
          : t < 204
            ? Math.min(4, Math.floor((t - 181) / 5))
            : Math.min(5, Math.floor((t - 204) / 4)),
      x: b.x - side * 95,
      y: b.y + 18,
      alpha: 1,
    };
  if (p === "duo")
    return {
      sheet: "rika-duo-v8",
      row: t < 259 ? 3 : t < 290 ? 1 : t < 320 ? 2 : 0,
      frame: Math.floor(((t - 224) % 30) / 5),
      x: b.x - side * (t < 259 ? -90 : 95),
      y: b.y + 10,
      alpha: 1,
    };
  if (p === "restraint" || p === "jacob")
    return {
      sheet: "rika-combat-v7",
      row: 3,
      frame: t < 446 ? Math.min(3, Math.floor((t - 424) / 6)) : t < 530 ? 3 : 5,
      x: b.x - side * 95,
      y: b.y + 12,
      alpha: t < 535 ? 1 : 0.7,
    };
  return {
    sheet: "rika-relay-v5",
    row: 0,
    frame: 0,
    x: a.x - side * 75,
    y: a.y - 25,
    alpha:
      p === "domain"
        ? 0.8
        : p === "return"
          ? Math.max(0, 1 - (t - 548) / 40)
          : 0.35,
  };
}
