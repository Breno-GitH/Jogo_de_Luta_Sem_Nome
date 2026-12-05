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
  [146, 40, 580, 200, 490],
  [164, -100, 580, 155, 470],
  [184, 80, 310, 145, 345],
  [205, 160, 390, 70, 400],
  [234, 20, 310, 95, 300],
  [250, -40, 350, -20, 430],
  [268, 70, 295, 130, 320],
  [286, 140, 430, 60, 570],
  [304, 30, 550, 100, 545],
  [333, -160, 580, 90, 480],
  [354, -80, 580, 155, 580],
  [374, 100, 580, 165, 560],
  [392, 220, 500, 145, 520],
  [414, -160, 580, 145, 570],
  [424, -175, 580, 155, 470],
  [446, -175, 580, 155, 470],
  [468, -175, 580, 155, 470],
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
    side = s.facing;
  if (s.kind === "manifest")
    return {
      sheet: "rika-manifest-life-v5",
      frame: Math.min(5, Math.floor(t / 10)),
      x: a.x - side * 76,
      y: a.y - 35,
      height: 270,
      alpha: Math.max(0, Math.min(1, (t - 12) / 12)),
    };
  const shots: [number, number, string, number, number][] = [
    [0, 56, "awakening", 520, -1],
    [56, 119, "lunge", 560, 84],
    [119, 155, "claws", 560, 146],
    [155, 180, "capture", 560, 164],
    [180, 213, "throw", 560, 205],
    [213, 260, "joint", 520, 250],
    [260, 309, "hammer", 560, 286],
    [309, 342, "capture", 600, 333],
    [342, 379, "hammer", 620, 354],
    [379, 424, "claws", 620, 414],
    [424, 468, "capture", 600, 446],
    [468, 548, "climax", 620, -1],
    [548, 601, "awakening", 520, -1],
  ];
  const [from, to, action, height, impact] =
    shots.find(([from, to]) => t >= from && t < to) ?? shots[shots.length - 1];
  const local = t - from,
    duration = to - from;
  const frame =
    impact < 0
      ? Math.min(5, Math.floor((local / duration) * 6))
      : t < impact
        ? Math.min(2, Math.floor((local / Math.max(1, impact - from)) * 3))
        : 3 +
          Math.min(
            2,
            Math.floor(((t - impact) / Math.max(1, to - impact)) * 3),
          );
  return {
    sheet: "rika-colossal-" + action + "-v5",
    frame: t >= 548 ? 5 - frame : frame,
    x:
      t < 56
        ? a.x + side * 35
        : Math.max(390, Math.min(890, b.x - side * height * 0.28)),
    y:
      Math.min(720, Math.max(620, height + 90)) -
      (action === "hammer"
        ? 170 *
          Math.min(1, Math.max(0, (t - impact + 12) / 12)) *
          Math.min(1, (to - t) / 10)
        : 0),
    height,
    alpha:
      t >= 548
        ? Math.max(0, 1 - (t - 548) / 45)
        : s.manifested
          ? 1
          : Math.min(1, (t + 5) / 22),
  };
}
