import type { Match } from "../engine/combat";
import { currentQte } from "../engine/combo-relay-qte";
import { rikaCombatCel } from "./rika-art";
import { yutaEffectCel } from "./yuta-sprite-fx";
import {
  relayActions,
  type RelayAction,
} from "../engine/yuta-relay-cinematic-data";
import { drawBeamRika, drawLoveEnergy } from "./yuta-beam-fx";
export function yutaRelayCamera(m: Match) {
  const s = m.yutaRelayScene;
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    q = a.yuta!.relay.qte!,
    profile = relayActions[currentQte(q).action as RelayAction],
    scale =
      s.phase === "entry"
        ? 1.04
        : s.phase === "prompt"
          ? 1.1
          : s.phase === "release"
            ? 1.03
            : (profile?.camera?.scale ?? 1.16),
    half = 640 / scale;
  return {
    x: Math.max(half, Math.min(1280 - half, (a.x + b.x) / 2)),
    y: s.phase === "action" ? (profile?.camera?.y ?? 360) : 360,
    scale,
    shakeX: s.hold ? Math.sin(s.clock * 2) * 2 : 0,
    shakeY: s.hold ? 1 : 0,
  };
}
export function drawYutaRelayCompanion(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Map<string, HTMLImageElement>,
) {
  const s = m.yutaRelayScene;
  if (!s) return;
  const a = m.fighters[s.owner],
    r = a.yuta!.rika,
    q = a.yuta!.relay.qte!,
    step = currentQte(q),
    t = s.age;
  if (s.phase === "action" && step.action === "loveBurst") {
    drawBeamRika(
      c,
      images.get("yuta/rika-beam-v10.png"),
      { x: r.x + s.facing * 108, y: s.floor - 92 },
      s.facing,
      false,
      t,
      36,
      24,
      16,
    );
    return;
  }
  const profile = relayActions[step.action as RelayAction],
    pose = profile?.rika;
  if (s.phase === "action" && pose) {
    const img = images.get("yuta/rika-extreme-v10.png");
    if (!img?.complete || !img.naturalWidth) return;
    let age = t,
      index = 0;
    for (; index < pose.holds.length - 1 && age >= pose.holds[index]; index++)
      age -= pose.holds[index];
    const selected = rikaCombatCel(img, pose.row, pose.frames[index], r.facing),
      cel = selected.cel,
      scale = pose.height / selected.reference;
    c.save();
    c.imageSmoothingEnabled = false;
    c.translate(r.x, r.y);
    c.scale(selected.facing, 1);
    c.drawImage(
      cel.image,
      -cel.pivot * scale,
      -cel.height * scale,
      cel.width * scale,
      cel.height * scale,
    );
    c.restore();
    return;
  }
  let sheet = "rika-v3",
    row = 1,
    frame = 0;
  if (s.phase === "entry") {
    row = 0;
    frame = Math.min(5, Math.floor(t / 4));
  } else if (s.phase === "release") {
    row = 0;
    frame = Math.max(0, 5 - Math.floor(t / 3));
  } else if (s.phase === "action") {
    if (step.action === "boost") {
      sheet = "rika-relay-v5";
      row = 3;
      frame = Math.min(5, Math.floor(t / 7));
    } else if (step.action === "catchThrow") {
      sheet = "rika-combat-v7";
      row = 1;
      frame = Math.min(5, Math.floor(t / 8));
    } else if (step.action === "uppercut" && step.actor === "rika") {
      sheet = "rika-combat-v7";
      row = 0;
      frame = Math.min(5, Math.floor(t / 7));
    } else if (step.action === "grip" || step.action === "joint") {
      sheet = "rika-combat-v7";
      row = 3;
      frame = Math.min(5, Math.floor(t / 10));
    } else if (step.action === "rikaSlam") {
      sheet = "rika-relay-v5";
      row = 2;
      frame = Math.min(5, Math.floor(t / 8));
    } else {
      sheet = "rika-relay-v5";
      row = 1;
      frame = 1;
    }
  }
  if (s.route.startsWith("manifest") && s.phase === "action") {
    sheet = "rika-duo-v8";
    row =
      step.action === "boost"
        ? 1
        : step.action === "carousel" || step.action === "grip"
          ? 3
          : step.action === "rikaSlam" || step.action === "joint"
            ? 2
            : 0;
    frame = Math.min(5, Math.floor(t / (step.action === "carousel" ? 10 : 8)));
  }
  const img = images.get(`yuta/${sheet}.png`);
  if (!img?.complete || !img.naturalWidth) return;
  const selected = rikaCombatCel(img, row, frame, r.facing),
    cel = selected.cel,
    scale = 195 / selected.reference;
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(r.x), Math.round(r.y));
  c.scale(selected.facing, 1);
  c.globalAlpha =
    s.phase === "entry"
      ? Math.min(1, t / 10)
      : s.phase === "release"
        ? Math.max(0, 1 - t / 18)
        : 1;
  c.drawImage(
    cel.image,
    -cel.pivot * scale,
    -cel.height * scale,
    cel.width * scale,
    cel.height * scale,
  );
  c.restore();
}
export function drawYutaRelayEffects(
  c: CanvasRenderingContext2D,
  m: Match,
  images: Map<string, HTMLImageElement>,
) {
  const s = m.yutaRelayScene;
  if (!s) return;
  const a = m.fighters[s.owner],
    b = m.fighters[s.victim],
    q = a.yuta!.relay.qte!,
    step = currentQte(q),
    t = s.age;
  if (s.phase !== "action") return;
  if (step.action === "loveBurst")
    drawLoveEnergy(
      c,
      { x: a.yuta!.rika.x + s.facing * 108, y: s.floor - 92 },
      s.facing,
      t,
      36,
      24,
      16,
      480,
      22,
      false,
      s.id,
    );
  const profile = relayActions[step.action as RelayAction];
  if (profile?.yutaClip) {
    for (const [i, beat] of profile.beats.entries()) {
      const age = t - beat.at;
      if (age < 0 || age > 11) continue;
      if (step.action === "clawFrenzy" || step.action === "doublePredator") {
        c.save();
        c.strokeStyle = "#d7b5ef";
        c.lineWidth = 2;
        c.globalAlpha = (1 - age / 12) * 0.8;
        for (let claw = 0; claw < 3; claw++) {
          const offset = claw * 12;
          c.beginPath();
          c.moveTo(b.x - a.facing * (64 + offset), b.y - 140 + offset);
          c.quadraticCurveTo(
            b.x,
            b.y - 205 + offset,
            b.x + a.facing * (55 + offset),
            b.y - 30 + offset,
          );
          c.stroke();
        }
        c.restore();
      } else if (step.action !== "loveBurst" && step.action !== "toolBreaker")
        yutaEffectCel(
          c,
          images.get("yuta/slashes-v4.png"),
          step.action === "fallingExecution" ? 2 : i % 2,
          Math.min(5, Math.floor(age / 2)),
          b.x,
          b.y - 65,
          step.action === "cycloneSword" ? 235 : 210,
          180,
          a.facing,
          1,
          6,
        );
    }
  }
  if (step.action === "speech") {
    yutaEffectCel(
      c,
      images.get("yuta/copied-body-v4.png"),
      3,
      3,
      a.x - s.facing * 90,
      a.y - 230,
      190,
      130,
      s.facing,
      Math.min(1, t / 8) * Math.max(0, (42 - t) / 12),
      4,
    );
    yutaEffectCel(
      c,
      images.get("yuta/copied-fx-v4.png"),
      0,
      Math.min(5, Math.floor(t / 7)),
      b.x,
      b.y - 90,
      200,
      120,
      s.facing,
      1,
      3,
    );
    c.save();
    c.font = "bold 19px monospace";
    c.textAlign = "center";
    c.fillStyle = "#e9e3ff";
    c.fillText("DON’T MOVE!", (a.x + b.x) / 2, b.y - 200);
    c.restore();
  } else if (
    [
      "doubleCut",
      "bladeLift",
      "vault",
      "twinCross",
      "airDouble",
      "airSpin",
      "directional",
      "downFinal",
      "joint",
    ].includes(step.action)
  ) {
    const intervals =
      step.action === "doubleCut" || step.action === "airDouble"
        ? [15, 28]
        : step.action === "joint"
          ? [23, 43]
          : [20, 31];
    for (let i = 0; i < intervals.length; i++) {
      const age = t - intervals[i];
      if (age < 0 || age >= 12) continue;
      yutaEffectCel(
        c,
        images.get("yuta/slashes-v4.png"),
        step.action === "downFinal" ? 2 : i % 2,
        Math.min(5, Math.floor(age / 2)),
        b.x,
        b.y - 65,
        210,
        165,
        s.facing,
        1,
        6,
      );
    }
  }
  if (s.hold) {
    c.save();
    c.globalAlpha = 0.2;
    c.fillStyle = step.actor === "rika" ? "#c8a4ee" : "#edfaff";
    c.beginPath();
    c.ellipse(b.x, b.y - 85, 45, 55, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
