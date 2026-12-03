import type { YutaScene } from "./yuta-super";
export const yutaActs = {
  domain: 0,
  assault: 56,
  rika: 119,
  duo: 213,
  onslaught: 309,
  restraint: 424,
  jacob: 468,
  return: 548,
  end: 600,
} as const;
export function yutaDomainPhase(t: number) {
  return t < 56
    ? "domain"
    : t < 119
      ? "assault"
      : t < 213
        ? "rika"
        : t < 309
          ? "duo"
          : t < 424
            ? "onslaught"
            : t < 468
              ? "restraint"
              : t < 548
                ? "jacob"
                : "return";
}
type Impact = "slash" | "punch" | "grip" | "light";
export const domainBeats: {
  tick: number;
  damage: number;
  kind: Impact;
  hold: number;
  final?: boolean;
}[] = [
  [84, 18, "punch", 4],
  [96, 16, "slash", 2],
  [112, 16, "slash", 2],
  [130, 18, "slash", 2],
  [146, 18, "punch", 4],
  [164, 16, "grip", 3],
  [184, 22, "slash", 2],
  [205, 18, "punch", 3],
  [234, 14, "slash", 2],
  [250, 16, "punch", 3],
  [268, 14, "slash", 2],
  [286, 16, "punch", 4],
  [304, 14, "slash", 2],
  [333, 14, "grip", 4],
  [354, 14, "punch", 5],
  [374, 12, "slash", 2],
  [392, 12, "slash", 2],
  [414, 12, "punch", 6],
  [446, 6, "grip", 4],
  [493, 80, "light", 5],
  [530, 20, "light", 8],
].map(([tick, damage, kind, hold], i) => ({
  tick: tick as number,
  damage: damage as number,
  kind: kind as Impact,
  hold: hold as number,
  ...(i === 20 ? { final: true } : {}),
}));
// Authored cuts, throws, crossovers and aerial pursuit. All roots share the simulation clock.
const track: number[][] = [
  [0, -190, 580, 165, 580],
  [56, -190, 580, 180, 580],
  [76, -115, 580, 175, 580],
  [84, -90, 580, 195, 550],
  [96, 90, 580, 165, 570],
  [112, 200, 500, 130, 530],
  [130, 90, 440, 160, 450],
  [146, 40, 580, 200, 310],
  [164, -100, 580, 155, 290],
  [184, 80, 310, 145, 345],
  [205, 160, 390, 70, 400],
  [234, 20, 310, 95, 300],
  [250, -40, 350, -20, 270],
  [268, 70, 295, 130, 320],
  [286, 140, 430, 60, 460],
  [304, 30, 550, 100, 545],
  [333, -160, 580, 90, 400],
  [354, -80, 580, 155, 500],
  [374, 100, 580, 165, 560],
  [392, 220, 500, 145, 520],
  [414, -160, 580, 145, 570],
  [424, -175, 580, 155, 470],
  [446, -175, 580, 155, 405],
  [468, -175, 580, 155, 405],
  [493, -175, 580, 155, 480],
  [530, -175, 580, 155, 570],
  [548, -175, 580, 155, 580],
];
const mix = (a: number, b: number, p: number) =>
  a + (b - a) * Math.max(0, Math.min(1, p));
export function yutaDomainMotion(s: YutaScene) {
  let start = track[0],
    end = track[1];
  for (let i = 1; i < track.length; i++) {
    end = track[i];
    if (s.tick <= end[0]) break;
    start = end;
  }
  const p = (s.tick - start[0]) / Math.max(1, end[0] - start[0]),
    side = s.facing;
  let a = {
      x: 640 + mix(start[1], end[1], p) * side,
      y: mix(start[2], end[2], p),
    },
    b = {
      x: 640 + mix(start[3], end[3], p) * side,
      y: mix(start[4], end[4], p),
    };
  if (s.tick < 40) {
    const q = s.tick / 40;
    a = {
      x: mix(s.roots[s.attacker].x, a.x, q),
      y: mix(s.roots[s.attacker].y, a.y, q),
    };
    b = {
      x: mix(s.roots[s.victim].x, b.x, q),
      y: mix(s.roots[s.victim].y, b.y, q),
    };
  }
  if (s.tick >= 548) {
    const q = (s.tick - 548) / 52;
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
export function yutaDomainPose(s: YutaScene): { clip: string; tick: number } {
  const t = s.tick,
    p = yutaDomainPhase(t);
  if (p === "domain")
    return {
      clip: t < 35 ? "yutaDomainSeal" : "yutaDomainDraw",
      tick: t < 35 ? Math.min(33, t) : t - 35,
    };
  if (p === "assault")
    return {
      clip:
        t < 90 ? "yutaCursedRush" : t < 105 ? "yutaManifestCross" : "yutaVault",
      tick: t < 90 ? (t - 56) * 0.7 : t < 105 ? (t - 90) * 2 : (t - 105) * 2.3,
    };
  if (p === "rika")
    return {
      clip:
        t < 140
          ? "yutaAcroFinish"
          : t < 175
            ? "yutaLaunchAcrobatics"
            : t < 195
              ? "yutaVault"
              : "yutaManifestCross",
      tick:
        t < 140
          ? (t - 119) * 1.5
          : t < 175
            ? (t - 140) * 1.4
            : t < 195
              ? (t - 175) * 2
              : (t - 195) * 1.6,
    };
  if (p === "duo")
    return {
      clip:
        t < 244
          ? "yutaVault"
          : t < 260
            ? "yutaLaunchAcrobatics"
            : t < 280
              ? "yutaManifestAirCross"
              : "yutaAcroFinish",
      tick:
        t < 244
          ? (t - 213) * 1.7
          : t < 260
            ? (t - 244) * 2
            : t < 280
              ? (t - 260) * 1.5
              : (t - 280) * 1.5,
    };
  if (p === "onslaught")
    return {
      clip:
        t < 360
          ? "yutaDomainDraw"
          : t < 383
            ? "yutaManifestCross"
            : t < 406
              ? "yutaRushReturn"
              : "yutaAcroFinish",
      tick:
        t < 360
          ? (t - 309) % 36
          : t < 383
            ? (t - 360) * 1.7
            : t < 406
              ? (t - 383) * 1.7
              : (t - 406) * 2,
    };
  if (p === "restraint" || p === "jacob")
    return {
      clip: "yutaJacob",
      tick:
        p === "restraint" ? Math.min(23, t - 424) : Math.min(58, 24 + t - 468),
    };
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
  const height =
    p === "onslaught"
      ? 350
      : p === "rika"
        ? 315
        : p === "duo"
          ? 285
          : p === "restraint"
            ? 330
            : p === "jacob"
              ? 310
              : 255;
  let row = 0,
    frame = 0,
    x = b.x - side * 130,
    y = Math.max(b.y + 24, height + 210);
  if (p === "domain") {
    x = a.x - side * 105;
    y = a.y - 20;
    frame = t < 25 ? 0 : 1;
  }
  if (p === "assault") {
    frame = t < 72 ? 1 : t < 80 ? 3 : t < 88 ? 4 : 5;
  }
  if (p === "rika") {
    row = t < 175 ? 1 : 0;
    frame =
      t < 145 ? 0 : t < 155 ? 1 : t < 169 ? 3 : t < 175 ? 4 : t < 198 ? 1 : 4;
  }
  if (p === "duo") {
    x = b.x + side * 145;
    row = t < 260 ? 0 : 2;
    frame =
      t < 230 ? 1 : t < 240 ? 4 : t < 260 ? 5 : t < 278 ? 1 : t < 290 ? 2 : 3;
  }
  if (p === "onslaught") {
    row = t < 342 ? 1 : 2;
    frame =
      t < 325
        ? 0
        : t < 337
          ? 2
          : t < 342
            ? 3
            : t < 350
              ? 1
              : t < 362
                ? 2
                : t < 405
                  ? 4
                  : 3;
  }
  if (p === "restraint") {
    row = 1;
    frame = t < 438 ? 1 : 2;
  }
  if (p === "jacob") {
    row = 2;
    frame = 5;
    x = b.x - side * 165;
  }
  if (p === "return") {
    row = 0;
    frame = 0;
    x = a.x - side * 100;
    y = a.y - 30;
  }
  return {
    sheet: "rika-queen-v9",
    row,
    frame,
    x,
    y,
    height,
    alpha:
      p === "return"
        ? Math.max(0, 1 - (t - 548) / 45)
        : s.manifested
          ? 1
          : Math.min(1, (t + 5) / 22),
  };
}
