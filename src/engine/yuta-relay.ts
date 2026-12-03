import type { Fighter, Match } from "./combat";
import type { InputFrame } from "./types";
import { creditRelay, offerRelay, tickRelay } from "./combo-relay";
import { rikaStageBusy } from "./yuta-rika";
import { inputYutaQte } from "./yuta-relay-qte";
import { clearYutaDuo } from "./yuta-manifest";
import { releaseRikaCapture } from "./yuta-capture";

export function yutaRelayValid(f: Fighter) {
  const s = f.yuta,
    t = f.opponent;
  if (!s || !t || !s.relay.offer || s.manifest.remaining) return false;
  if (
    f.health <= 0 ||
    t.health <= 0 ||
    t.knockedDown ||
    f.match?.capture ||
    f.match?.cinematicActive ||
    (f.match && rikaStageBusy(f.match)) ||
    ["hitstun", "blockstun", "grabbed", "ko"].includes(f.state)
  )
    return false;
  const o = s.relay.offer;
  if (o.type === "capture")
    return (
      s.rika.holding && s.rika.capture?.victim === t.id && t.state === "grabbed"
    );
  return t.state === "hitstun" && Math.abs(f.x - t.x) <= 330;
}
export function yutaRelayContact(f: Fighter, id: string) {
  const s = f.yuta,
    t = f.opponent;
  if (!s || !t) return;
  const companion = id.startsWith("yutaRika") || id.startsWith("yutaDuo:");
  const beam = id.startsWith("yutaPureLoveBeam");
  creditRelay(
    s.relay,
    beam
      ? "yutaPureLoveBeam"
      : id.startsWith("yutaDuo:")
        ? `yutaDuo:${s.manifest.duo?.kind ?? "punch"}`
        : id,
    `${companion ? "r" + s.rika.serial : s.relay.cast}:${beam ? "beam" : id}`,
    beam
      ? 5
      : s.relay.qte
        ? 1
        : companion
          ? 5
          : id.startsWith("air_")
            ? 11
            : id.startsWith("yuta")
              ? 13
              : 9,
  );
  if (id === "yutaCursedSpeech") s.relay.speechUsed = true;
  if (id === "air_yutaLift") s.relay.airLiftUsed = true;
  if (s.manifest.remaining) {
    s.relay.offer = null;
    return;
  }
  if (s.relay.qte) return;
  if (
    companion ||
    s.rika.cooldown ||
    !["hidden", "following", ...(s.manifest.remaining ? ["duo"] : [])].includes(
      s.rika.phase,
    ) ||
    t.knockedDown
  )
    return;
  if (
    !t.airborne &&
    id !== "yutaCursedSpeech" &&
    id !== "yutaExecution" &&
    id !== "yutaCursedRush" &&
    !(
      s.manifest.remaining &&
      (id.endsWith("medium") ||
        id.endsWith("heavy") ||
        id === "yutaManifestStrike")
    )
  )
    return;
  const type = t.airborne ? "intercept" : "finish";
  offerRelay(s.relay, {
    initiator: "yuta",
    partner: "rika",
    type,
    duration: 36,
    source: `${s.relay.cast}:${id}`,
    choices: [
      {
        choice: "light",
        command: "J + K",
        cost: 20,
      },
      { choice: "medium", command: "K + L", cost: 25 },
      { choice: "heavy", command: "J + L", cost: 40 },
    ],
  });
}
/** QTE controls supersede the previous simultaneous-button continuation. */
export function inputYutaRelay(f: Fighter): boolean {
  return inputYutaQte(f);
}
export function stepYutaRelay(match: Match, f: Fighter) {
  const s = f.yuta,
    t = f.opponent;
  if (!s || !t) return;
  tickRelay(
    s.relay,
    t.combo === 0 && !["hitstun", "blockstun", "grabbed"].includes(t.state),
  );
  if (s.relay.offer && !yutaRelayValid(f)) s.relay.offer = null;
  if (s.manifest.remaining > 0) {
    if (--s.manifest.remaining === 0) {
      clearYutaDuo(f);
      s.manifest.exhaustion = 36;
      releaseRikaCapture(f, "manifest-ended");
      s.manifest.cooldown = 240;
      s.rika.cooldown = Math.max(s.rika.cooldown, 36);
      s.rika.phase = "returning";
      s.rika.tick = 0;
    }
  } else if (s.manifest.cooldown > 0) s.manifest.cooldown--;
}
/** Rika supports and launches Yuta through ordinary movement; no snap to the enemy. */
export function yutaPartnerMotion(f: Fighter, input: InputFrame) {
  const s = f.yuta;
  if (!s) return;
  const r = s.rika;
  if (s.manifest.exhaustion && ["walk", "dash"].includes(f.state)) f.vx *= 0.78;
  if (r.phase === "boosting") {
    const dx = r.x + r.facing * 28 - f.x;
    const at = s.relay.qte ? 16 : 10;
    if (r.tick < at) {
      f.vx = Math.max(-13, Math.min(13, dx));
      f.vy = 0;
    } else if (r.tick === at) {
      if (Math.abs(dx) > 25) {
        r.phase = "returning";
        r.tick = 0;
        f.setState("idle");
        return;
      }
      f.vx = r.facing * 4;
      f.vy = -20;
      f.setState("air");
      f.buffer.clear();
    }
  }
  if (
    f.moveId === "air_yutaAdvance" &&
    f.state === "attack" &&
    f.stateFrame < 15
  )
    f.vx = f.facing * 6;
  if (
    f.moveId === "air_yutaDive" &&
    f.state === "attack" &&
    f.stateFrame === f.move?.startup
  )
    f.vy = 10;
  if (r.holding) {
    r.throwDirection = input.up
      ? "up"
      : input.direction === -r.facing
        ? "back"
        : "forward";
  }
}
