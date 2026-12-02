import type { Match, Fighter } from "../engine/combat";
import { domainBeats } from "../engine/yuta-super";
import {
  yutaDomainPhase,
  yutaCinemaRika,
  yutaCinemaCopy,
} from "../engine/yuta-super-acts";
import { registerArenaSheet } from "./arena-registration";
import { rikaCombatCel } from "./rika-art";
import { yutaEffectCel } from "./yuta-sprite-fx";
import { drawYutaSpatialFold } from "./yuta-spatial-fold";
type Images = Map<string, HTMLImageElement>;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function yutaSceneCamera(m: Match) {
  const s = m.yutaScene;
  if (!s) {
    const a = m.fighters.find(
      (f) => f.yuta && f.state === "attack" && f.moveId === "yutaDomain",
    );
    return a
      ? { x: 640, y: 360, scale: 1.025, shakeX: 0, shakeY: 0 }
      : undefined;
  }
  const t = s.tick,
    phase = yutaDomainPhase(t),
    a = m.fighters[s.attacker],
    b = m.fighters[s.victim];
  const scale =
    s.kind === "manifest"
      ? 1.07
      : phase === "domain"
        ? 1.04
        : phase === "assault"
          ? 1.1
          : phase === "rika"
            ? 1.12
            : phase === "duo"
              ? t < 270
                ? 1.16
                : 1.08
              : phase === "restraint"
                ? 1.2
                : phase === "jacob"
                  ? 1
                  : 1.03;
  const focus = (a.x + b.x) / 2,
    half = 640 / scale;
  return {
    x: Math.max(half, Math.min(1280 - half, focus)),
    y: 360,
    scale,
    shakeX:
      s.kind === "domain" &&
      domainBeats.some((at) => t >= at.tick && t < at.tick + 3)
        ? Math.sin(t * 2) * 2.5
        : 0,
    shakeY: 0,
  };
}
export function drawYutaSceneBackground(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Images,
) {
  const s = m.yutaScene;
  if (!s) return;
  if (s.kind === "manifest") {
    c.fillStyle = "#08172eaa";
    c.fillRect(-100, -100, 1480, 920);
    return;
  }
  const image = images.get("yuta/domain-v5.png"),
    opacity = clamp((s.tick - 8) / 24) * clamp((600 - s.tick) / 45);
  if (!image?.complete || !image.naturalWidth) return;
  c.save();
  c.globalAlpha = opacity;
  c.imageSmoothingEnabled = false;
  c.drawImage(image, -40, -30, 1360, 780);
  const drift = Math.sin(s.tick / 140) * 6;
  c.drawImage(
    image,
    0,
    0,
    image.naturalWidth,
    image.naturalHeight * 0.35,
    -40 + drift * 0.2,
    -30,
    1360,
    780 * 0.35,
  );
  c.drawImage(
    image,
    0,
    image.naturalHeight * 0.77,
    image.naturalWidth,
    image.naturalHeight * 0.23,
    -40 - drift,
    780 * 0.77 - 30,
    1360,
    780 * 0.23,
  );
  c.restore();
}
export function drawYutaSceneCompanion(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Images,
) {
  const s = m.yutaScene;
  if (!s) return;
  const a = m.fighters[s.attacker],
    b = m.fighters[s.victim],
    pose = yutaCinemaRika(s, a, b);
  const image = images.get(`yuta/${pose.sheet}.png`);
  if (!image?.complete || !image.naturalWidth) return;
  const chosen = rikaCombatCel(
      image,
      pose.row,
      pose.frame,
      Math.sign(b.x - pose.x) || s.facing,
    ),
    cel = chosen.cel,
    scale = (s.kind === "manifest" ? 230 : 215) / chosen.reference;
  c.save();
  c.translate(pose.x, pose.y);
  c.scale(chosen.facing, 1);
  c.globalAlpha =
    s.kind === "manifest" ? clamp((s.tick - 12) / 12) : pose.alpha;
  if (s.tick >= 493 && s.tick < 501) c.filter = "brightness(.18)";
  c.drawImage(
    cel.image,
    -cel.pivot * scale,
    -cel.height * scale,
    cel.width * scale,
    cel.height * scale,
  );
  c.restore();
}
function drawCopied(
  c: CanvasRenderingContext2D,
  s: NonNullable<Match["yutaScene"]>,
  a: Fighter,
  b: Fighter,
  images: Images,
) {
  const copy = yutaCinemaCopy(s),
    age = copy.age,
    face = s.facing,
    art = images.get("yuta/copied-fx-v4.png");
  if (copy.technique === "sky") {
    drawYutaSpatialFold(
      c,
      b.x - face * 60,
      b.y - 150,
      160,
      145,
      clamp(age / 12),
      age,
      face,
    );
    yutaEffectCel(
      c,
      art,
      age < 14 ? 1 : 2,
      Math.min(5, Math.floor((age < 14 ? age : age - 14) / 2.4)),
      b.x,
      b.y - 85,
      250,
      205,
      face,
      1,
      3,
    );
  } else if (copy.technique === "speech") {
    yutaEffectCel(
      c,
      images.get("yuta/copied-body-v4.png"),
      3,
      3,
      a.x - face * 100,
      a.y - 230,
      225,
      155,
      face,
      clamp(age / 5) * clamp((27 - age) / 5),
      4,
    );
    if (age >= 10)
      yutaEffectCel(
        c,
        art,
        0,
        Math.min(5, Math.floor((age - 10) / 3)),
        (a.x + b.x) / 2,
        b.y - 90,
        290,
        140,
        face,
        1,
        3,
      );
  } else {
    const image = images.get("yuta/dhruv-v4.png");
    if (!image?.complete || !image.naturalWidth) return;
    const cells = registerArenaSheet(image, 6, 2);
    for (let i = 0; i < 3; i++) {
      const p = clamp((age - i * 3) / 19),
        cel = cells[i % 2][Math.floor(age / 3) % 6],
        scale = 48 / cells[0][0].height;
      c.save();
      c.translate(
        a.x + (b.x - a.x) * p,
        a.y - 85 - Math.sin(p * Math.PI) * (80 + i * 15),
      );
      c.scale(face, 1);
      c.drawImage(
        cel.image,
        -cel.pivot * scale,
        -cel.height * scale,
        cel.width * scale,
        cel.height * scale,
      );
      c.restore();
    }
  }
}
export function drawYutaSceneEffects(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Images,
) {
  const s = m.yutaScene;
  if (!s) {
    for (const f of m.fighters)
      if (f.yuta && f.moveId === "yutaDomain" && f.state === "attack") {
        const t = f.stateFrame,
          progress = clamp(t / 42),
          fade = t < 45 ? 1 : clamp((90 - t) / 30);
        c.save();
        c.globalAlpha = fade;
        c.strokeStyle = "#9cc3eb";
        c.lineWidth = 2;
        c.setLineDash([9, 6]);
        c.beginPath();
        c.ellipse(f.x, f.y + 3, 280, 30, 0, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = "#b4d2ff";
        c.globalAlpha = 0.2 * progress * fade;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(f.x, f.y - 90, progress * 280, Math.PI, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    return;
  }
  const a = m.fighters[s.attacker],
    b = m.fighters[s.victim],
    t = s.tick,
    slash = images.get("yuta/slashes-v4.png");
  if (s.kind === "manifest") {
    yutaEffectCel(
      c,
      slash,
      4,
      Math.min(5, Math.floor(t / 10)),
      a.x + a.facing * 15,
      a.y - 80,
      160,
      175,
      a.facing,
      clamp((t - 10) / 14) * clamp((60 - t) / 16),
    );
    return;
  }
  const phase = yutaDomainPhase(t);
  if (phase === "domain") {
    c.save();
    c.strokeStyle = "#b8d3ff";
    c.lineWidth = 3;
    c.globalAlpha = clamp((60 - t) / 22) * 0.5;
    c.beginPath();
    c.ellipse(
      640,
      420,
      Math.max(12, 650 - t * 8),
      Math.max(10, 340 - t * 4),
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
    c.restore();
  }
  const beat = [...domainBeats]
    .reverse()
    .find((at) => t >= at.tick && t < at.tick + 12);
  if (beat && beat.kind !== "light")
    yutaEffectCel(
      c,
      slash,
      beat.kind === "slash" ? Math.floor(t / 14) % 3 : 4,
      Math.min(5, Math.floor((t - beat.tick) / 2)),
      b.x,
      b.y - 75,
      beat.kind === "slash" ? 230 : 170,
      200,
      s.facing,
    );
  if (phase === "duo" && t >= 306 && t < 326)
    drawYutaSpatialFold(
      c,
      b.x - 70,
      b.y - 145,
      170,
      145,
      clamp((t - 306) / 12),
      t - 306,
      s.facing,
    );
  if (phase === "copies") drawCopied(c, s, a, b, images);
  if (phase === "jacob") {
    const age = t - 468,
      frame = age < 32 ? Math.min(3, Math.floor(age / 8)) : age < 66 ? 4 : 5;
    yutaEffectCel(
      c,
      images.get("yuta/ladder-v5.png"),
      0,
      frame,
      b.x,
      295,
      age < 20 ? 130 + age * 11 : 370,
      690,
      1,
      clamp(age / 8) * clamp((548 - t) / 10),
      2,
    );
    yutaEffectCel(
      c,
      images.get("yuta/ladder-v5.png"),
      1,
      Math.min(5, Math.floor(age / 14)),
      b.x,
      80,
      460,
      180,
      1,
      1,
      2,
    );
    c.save();
    const light = c.createRadialGradient(b.x, b.y, 5, b.x, b.y, 290);
    light.addColorStop(0, "#fff8d743");
    light.addColorStop(1, "#fff8d700");
    c.fillStyle = light;
    c.fillRect(b.x - 290, b.y - 290, 580, 580);
    c.restore();
  }
}
export function drawYutaSceneScreen(c: CanvasRenderingContext2D, m: Match) {
  const s = m.yutaScene;
  if (!s) return;
  const t = s.tick,
    phase = yutaDomainPhase(t);
  c.save();
  c.fillStyle = "#060a13";
  c.fillRect(0, 0, 1280, 26);
  c.fillRect(0, 694, 1280, 26);
  const copy =
    s.kind === "domain" && phase === "copies"
      ? yutaCinemaCopy(s).technique
      : undefined;
  const title =
    s.kind === "manifest"
      ? "RIKA — MANIFESTAÇÃO COMPLETA"
      : phase === "domain"
        ? "EXPANSÃO DE DOMÍNIO — AMOR MÚTUO AUTÊNTICO"
        : phase === "duo"
          ? "YUTA × RIKA"
          : copy === "sky"
            ? "THIN ICE BREAKER"
            : copy === "speech"
              ? "DON’T MOVE!"
              : copy === "dhruv"
                ? "SHIKIGAMIS DE DHRUV"
                : phase === "jacob"
                  ? "JACOB’S LADDER — ESCADA DE JACÓ"
                  : "";
  c.textAlign = "center";
  c.font = "bold 20px monospace";
  c.lineWidth = 4;
  c.strokeStyle = "#101525";
  c.strokeText(title, 640, 164);
  c.fillStyle = "#edf5ff";
  c.fillText(title, 640, 164);
  if (s.kind === "domain" && [493, 530].some((at) => t >= at && t < at + 5)) {
    c.fillStyle = "#fff4d12a";
    c.fillRect(0, 0, 1280, 720);
  }
  c.restore();
}
export function drawYutaCollaboration(
  c: CanvasRenderingContext2D,
  f: Fighter,
  x: number,
  keys: readonly string[],
) {
  const s = f.yuta;
  if (!s) return;
  c.save();
  c.font = "10px monospace";
  c.fillStyle = "#0b1428dd";
  c.fillRect(x - 3, 649, 312, 56);
  c.fillStyle = "#b6def8";
  c.fillText(
    `COLABORAÇÃO ${Math.floor(s.relay.resource)}%${s.manifest.remaining ? ` · RIKA ${(s.manifest.remaining / 60).toFixed(1)}s` : ""}`,
    x,
    660,
  );
  c.fillStyle = "#283650";
  c.fillRect(x, 666, 300, 6);
  c.fillStyle = s.manifest.remaining ? "#fcf4c0" : "#82b6f0";
  c.fillRect(x, 666, s.relay.resource * 3, 6);
  c.fillStyle = "#ddd8ec";
  c.fillText(
    s.rika.cooldown
      ? `RIKA · ${(s.rika.cooldown / 60).toFixed(1)}s`
      : `RIKA · ↓↓+${keys[0]} / ${keys[1]}`,
    x,
    685,
  );
  c.fillText(
    `MEMÓRIA · ${s.copy.last ?? "—"} · ↓↓+${keys[2]} ${s.manifest.remaining?'EXECUÇÃO EM DUPLA':'MANIFESTAÇÃO'}`,
    x,
    699,
  );
  c.restore();
}
