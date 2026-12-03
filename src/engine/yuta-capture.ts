import type { Fighter, Match } from "./combat";
export interface YutaCapturedTarget {
  victim: number;
  started: number;
  age: number;
  serial: number;
  impacts: string[];
}
export function rememberRikaCapture(f: Fighter, target: Fighter) {
  const r = f.yuta!.rika;
  r.capture = {
    victim: target.id,
    started: f.match?.combatFrame ?? 0,
    age: 0,
    serial: r.serial,
    impacts: [],
  };
  r.holding = true;
}
/** Idempotent release of this owner's confirmed capture, independent of hitbox or animation. */
export function releaseRikaCapture(
  f: Fighter,
  reason: string,
  keepReaction = false,
) {
  const r = f.yuta?.rika;
  if (!r) return;
  const owned = !!r.capture || r.holding,
    target =
      r.capture && f.match ? f.match.fighters[r.capture.victim] : f.opponent;
  r.capture = null;
  r.holding = false;
  if (owned && r.full && f.moveId === "yutaRikaGrab" && f.state === "attack") {
    f.setState("throwRecover");
    f.buffer.clear();
  }
  if (owned && target?.state === "grabbed") {
    target.setState(target.health > 0 ? "hitstun" : "ko");
    target.stun = 12;
    target.vx = 0;
    target.vy = 0;
    target.actionClip = "";
    target.buffer.clear();
    target.knockedDown = false;
  } else if (
    owned &&
    !keepReaction &&
    target &&
    target.health <= 0 &&
    target.state !== "ko"
  )
    target.setState("ko");
}
export function cleanupYutaCapture(match: Match, f: Fighter, reason: string) {
  releaseRikaCapture(f, reason);
  const c = match.capture;
  const lost =
    !!f.yuta?.grabWatch &&
    !c &&
    !match.cinematicActive &&
    f.state === "grabbing";
  if ((c?.attacker === f.id || lost) && f.yuta) {
    const target = c ? match.fighters[c.victim] : f.opponent!;
    match.capture = undefined;
    for (const p of [f, target]) {
      if (!p) continue;
      if (["grabbed", "grabbing", "cinematic"].includes(p.state)) {
        p.setState(p.health > 0 ? "hitstun" : "ko");
        p.stun = 12;
        p.vx = p.vy = 0;
        p.actionClip = "";
      }
      p.buffer.clear();
    }
  }
}
export function auditYutaCaptures(match: Match) {
  for (const f of match.fighters) {
    const r = f.yuta?.rika;
    if (!r) continue;
    const active = !match.hitstop && !match.temporal.isFrozen(f.id);
    if (r.capture) {
      const target = match.fighters[r.capture.victim];
      if (active) r.capture.age++;
      if (
        match.phase !== "fight" ||
        f.health <= 0 ||
        !target ||
        target.health <= 0 ||
        !r.holding ||
        r.phase !== "grabbing" ||
        target.state !== "grabbed" ||
        r.capture.age > 60
      ) {
        releaseRikaCapture(f, "invariant");
        r.phase = "returning";
        r.tick = 0;
      }
    }
    const c = match.capture;
    if (c?.attacker === f.id) {
      f.yuta!.grabWatch ??= { started: match.frame, age: 0 };
      if (active) f.yuta!.grabWatch!.age++;
      if (
        match.phase !== "fight" ||
        f.health <= 0 ||
        f.yuta!.grabWatch!.age > (f.grabSequence?.duration ?? 38) + 50 ||
        c.tick > Math.max(90, (f.grabSequence?.duration ?? 38) + 20)
      )
        cleanupYutaCapture(match, f, "timeout");
    } else {
      if (f.yuta!.grabWatch && !c && !match.cinematicActive)
        cleanupYutaCapture(match, f, "lost-capture");
      f.yuta!.grabWatch = null;
    }
  }
}
