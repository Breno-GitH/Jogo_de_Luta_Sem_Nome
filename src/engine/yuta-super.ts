import type { Fighter, Match } from "./combat";
import type { Move } from "./types";
import { rikaStageBusy } from "./yuta-rika";
import type { CopyTechnique } from "./yuta-copy";
import { clearYutaDuo } from "./yuta-manifest";
import {
  domainBeats,
  yutaDomainPhase,
  yutaDomainMotion,
  yutaDomainPose,
} from "./yuta-super-acts";
export const yutaDomainId = "yutaDomain";
export const yutaDomainMove: Move = {
  kind: yutaDomainId,
  super: true,
  cost: 100,
  rank: 4,
  startup: 42,
  active: 3,
  recovery: 45,
  damage: 0,
  stun: 15,
  blockstun: 16,
  push: 5,
  launch: 0,
  level: "mid",
  hitstop: 8,
  cancels: [],
  box: { x: -280, y: -240, w: 560, h: 260 },
};
export interface YutaScene {
  kind: "manifest" | "domain";
  tick: number;
  attacker: number;
  victim: number;
  facing: number;
  roots: [{ x: number; y: number }, { x: number; y: number }];
  scale: number;
  contacts: number[];
  hold: number;
  copyOrder: CopyTechnique[];
  manifested: boolean;
  victimState?: Pick<
    Fighter,
    | "state"
    | "stateFrame"
    | "moveId"
    | "stun"
    | "vx"
    | "vy"
    | "connected"
    | "hitConfirmed"
    | "hitIds"
    | "actionClip"
  >;
}
export { domainBeats, yutaDomainPhase };
export function canStartYutaDomain(f: Fighter) {
  return (
    !!f.yuta &&
    f.meter >= 100 &&
    !f.airborne &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (!f.match || !rikaStageBusy(f.match)) &&
    !f.yuta.rika.holding &&
    (["idle", "walk", "crouch", "dash", "landing", "jumpStart"].includes(
      f.state,
    ) ||
      (f.hitConfirmed && f.canSuperCancel()))
  );
}
export function canManifestYuta(f: Fighter) {
  const s = f.yuta;
  return (
    !!s &&
    s.relay.resource >= 100 &&
    !s.manifest.remaining &&
    !s.manifest.cooldown &&
    !f.airborne &&
    !s.rika.holding &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (!f.match || !rikaStageBusy(f.match)) &&
    ["idle", "walk", "crouch", "dash", "landing"].includes(f.state)
  );
}
export function beginYutaScene(
  match: Match,
  f: Fighter,
  kind: YutaScene["kind"],
) {
  if (!f.yuta) return;
  clearYutaDuo(f);
  const target = match.fighters[1 - f.id];
  match.yutaScene = {
    kind,
    manifested: !!f.yuta.manifest.remaining,
    tick: 0,
    attacker: f.id,
    victim: target.id,
    facing: f.facing,
    roots: match.fighters.map((p) => ({
      x: p.x,
      y: p.y,
    })) as YutaScene["roots"],
    scale: Math.max(0.55, 1 - target.combo * 0.075),
    contacts: [],
    hold: 0,
    copyOrder: [
      f.yuta.copy.last ?? "sky",
      ...(["sky", "speech", "dhruv"] as CopyTechnique[]).filter(
        (c) => c !== (f.yuta!.copy.last ?? "sky"),
      ),
    ],
  };
  if (kind === "manifest") {
    f.yuta.relay.resource -= 100;
    const {
      state,
      stateFrame,
      moveId,
      stun,
      vx,
      vy,
      connected,
      hitConfirmed,
      hitIds,
      actionClip,
    } = target;
    match.yutaScene.victimState = {
      state,
      stateFrame,
      moveId,
      stun,
      vx,
      vy,
      connected,
      hitConfirmed,
      hitIds: [...hitIds],
      actionClip,
    };
  }
  f.yuta.relay.offer = null;
  f.yuta.relay.qte = null;
  match.hitstop = 0;
  for (const p of match.fighters) {
    p.vx = p.vy = 0;
    p.buffer.clear();
    p.setState("cinematic");
  }
}
const mix = (a: number, b: number, p: number) =>
  a + (b - a) * Math.max(0, Math.min(1, p));
/** Presentation positions and damage beats share the same serialized simulation clock. */
export function stepYutaScene(
  match: Match,
  deal: (a: Fighter, b: Fighter, damage: number, final: boolean) => void,
) {
  const s = match.yutaScene;
  if (!s) return;
  const a = match.fighters[s.attacker],
    b = match.fighters[s.victim];
  if (s.hold > 0) {
    s.hold--;
    return;
  }
  const t = ++s.tick;
  if (!a.yuta || a.health <= 0 || match.phase !== "fight") {
    finishYutaScene(match);
    return;
  }
  if (s.kind === "manifest") {
    if (t >= 60) {
      a.yuta.manifest.remaining = 720;
      finishYutaScene(match);
    }
    return;
  }
  const side = s.facing,
    motion = yutaDomainMotion(s);
  Object.assign(a, motion.a);
  Object.assign(b, motion.b);
  a.facing = Math.sign(b.x - a.x) || side;
  b.facing = -side;
  for (const beat of domainBeats)
    if (t === beat.tick && !s.contacts.includes(t)) {
      s.contacts.push(t);
      deal(a, b, Math.round(beat.damage * s.scale), !!beat.final);
      s.hold = beat.hold;
    }
  if (t >= 600) finishYutaScene(match);
}
export function finishYutaScene(match: Match) {
  const s = match.yutaScene;
  if (!s) return;
  const a = match.fighters[s.attacker],
    b = match.fighters[s.victim];
  for (const f of match.fighters) {
    const root = s.roots[f.id];
    f.x = root.x;
    f.y = root.y;
    f.vx = f.vy = 0;
    f.buffer.clear();
    f.moveId = "";
    f.actionClip = "";
    f.setState(f.health > 0 ? "idle" : "ko");
  }
  if (s.kind === "manifest" && s.victimState) Object.assign(b, s.victimState);
  match.events = match.events.filter((e) => !e.yuta);
  if (a.yuta) {
    a.yuta.rika.holding = false;
    a.yuta.rika.phase = a.yuta.manifest.remaining ? "following" : "hidden";
    a.yuta.rika.tick = 0;
  }
  if (s.kind === "domain") {
    b.setState(b.health > 0 ? "hitstun" : "ko");
    b.stun = 34;
    b.vx = s.facing * 10;
    b.vy = -8;
    b.knockedDown = true;
    if (Math.abs(a.x - b.x) < 110)
      b.x = Math.max(35, Math.min(1245, a.x + s.facing * 150));
  }
  match.yutaScene = undefined;
}
export function yutaScenePose(s: YutaScene): { clip: string; tick: number } {
  const t = s.tick;
  if (s.kind === "manifest") return { clip: "yutaManifest", tick: t };
  return yutaDomainPose(s);
}
