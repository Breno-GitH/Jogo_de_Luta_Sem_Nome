import type { Fighter, Match } from "./combat";
import type { Move, Rect, Button } from "./types";
import type { CommandBuffer } from "./input";
import { newYutaBeam, finishYutaBeam, type YutaBeamState } from "./yuta-beam";
import {
  rememberRikaCapture,
  releaseRikaCapture,
  type YutaCapturedTarget,
} from "./yuta-capture";
import {
  newYutaManifest,
  clearYutaDuo,
  type YutaManifestState,
} from "./yuta-manifest";
import {
  newComboRelay,
  offerRelay,
  type ComboRelayState,
  type RelayChoice,
} from "./combo-relay";
import {
  newYutaCopy,
  memoryReady,
  consumeMemory,
  canYutaCooperate,
  dhruvPoint,
  type YutaCopyState,
  type CopyTechnique,
} from "./yuta-copy";

export type RikaPhase =
  | "hidden"
  | "emerging"
  | "following"
  | "preparing"
  | "attacking"
  | "intercepting"
  | "grabbing"
  | "boostReady"
  | "boosting"
  | "recovering"
  | "returning";
// The manifested partner action has its own finite simulation, never an AI.
export interface RikaState {
  phase: RikaPhase | "duo" | "beam";
  tick: number;
  cooldown: number;
  serial: number;
  command: "punch" | "grab";
  intercept: boolean;
  struck: boolean;
  holding: boolean;
  capture: YutaCapturedTarget | null;
  x: number;
  y: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  facing: number;
  context: CopyTechnique | null;
  emergeTicks: number;
  prepareTicks: number;
  relay?: RelayChoice;
  throwDirection: "forward" | "back" | "up";
  full: boolean;
  uppercut: boolean;
  forcedThrow?: "up" | "back" | "forward";
}
export interface YutaState {
  beam: YutaBeamState;
  grabWatch: { age: number; started: number } | null;
  rika: RikaState;
  copy: YutaCopyState;
  relay: ComboRelayState;
  manifest: YutaManifestState;
}
export const rikaStageBusy = (m: Match) =>
  Boolean(
    m.arena.transition ||
    m.arena.dojo?.transition ||
    m.arena.ben?.lift ||
    m.arena.anteiku?.travel ||
    m.arena.god?.transition ||
    m.arena.budokai?.sequence ||
    m.arena.cairo?.travel,
  );
export function newYuta(x: number): YutaState {
  return {
    beam: newYutaBeam(),
    copy: newYutaCopy(),
    grabWatch: null,
    relay: newComboRelay(),
    manifest: newYutaManifest(),
    rika: {
      phase: "hidden",
      tick: 0,
      cooldown: 0,
      serial: 0,
      command: "punch",
      intercept: false,
      struck: false,
      holding: false,
      capture: null,
      x,
      y: 570,
      originX: x,
      originY: 570,
      targetX: x,
      targetY: 570,
      facing: 1,
      context: null,
      emergeTicks: 12,
      prepareTicks: 10,
      throwDirection: "forward",
      full: false,
      uppercut: false,
    },
  };
}
export const yutaAssistIds = ["yutaRikaPunch", "yutaRikaGrab"] as const;
export const isYutaAssist = (id: string) =>
  (yutaAssistIds as readonly string[]).includes(id);
export const yutaAssistMoves: Record<string, Move> = Object.fromEntries(
  yutaAssistIds.map((id) => [
    id,
    {
      special: "yuta",
      startup: 14,
      active: 1,
      recovery: 20,
      damage: 0,
      stun: 0,
      blockstun: 0,
      push: 0,
      launch: 0,
      rank: 2,
      level: "mid",
      box: { x: 0, y: 0, w: 0, h: 0 },
      cancels: [],
      cost: id === "yutaRikaPunch" ? 8 : 14,
    } satisfies Move,
  ]),
);
export function yutaAssistCommand(buffer: CommandBuffer, button: Button) {
  if (buffer.gokuSpecial(button) !== "teleport") return;
  return button === "light"
    ? "yutaRikaPunch"
    : button === "medium"
      ? "yutaRikaGrab"
      : undefined;
}
export function canCallRika(f: Fighter, id: string) {
  const r = f.yuta?.rika;
  return (
    !!r &&
    !f.yuta!.manifest.exhaustion &&
    isYutaAssist(id) &&
    !r.cooldown &&
    ["hidden", "following"].includes(r.phase) &&
    f.health > 0 &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (!f.match || !rikaStageBusy(f.match)) &&
    !f.match?.temporal.isFrozen(f.id) &&
    (!f.opponent?.combo ||
      (f.yuta!.relay.resource >= 25 && f.yuta!.relay.count < 2)) &&
    (["idle", "walk", "air", "crouch", "dash", "landing", "jumpStart"].includes(
      f.state,
    ) ||
      f.canSpecialCancel() ||
      canYutaCooperate(f, id)) &&
    f.meter >=
      (yutaAssistMoves[id].cost ?? 0) +
        (id === "yutaRikaPunch" && memoryReady(f) ? 6 : 0)
  );
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
function phase(r: RikaState, next: RikaPhase) {
  r.phase = next;
  r.tick = 0;
}
export function beginRika(f: Fighter, id: string, relay?: RelayChoice) {
  if (!isYutaAssist(id) || !f.yuta || !f.opponent) return;
  const r = f.yuta.rika,
    target = f.opponent;
  r.serial++;
  r.full = !!f.yuta.manifest.remaining;
  r.relay = relay;
  r.throwDirection = "forward";
  r.forcedThrow = undefined;
  r.context = id === "yutaRikaPunch" ? consumeMemory(f) : null;
  r.emergeTicks = relay ? 5 : r.context ? 8 : 12;
  r.prepareTicks = relay
    ? 5
    : r.context
      ? 8
      : f.yuta.manifest.remaining
        ? 8
        : 10;
  r.command = id === "yutaRikaGrab" ? "grab" : "punch";
  r.uppercut =
    r.command === "punch" &&
    relay !== "heavy" &&
    (!!f.input.up || target.y < f.y - 100);
  r.intercept =
    (r.command === "punch" || !!relay) &&
    target.airborne &&
    target.combo > 0 &&
    (target.hitLaunch || !!relay) &&
    Math.abs(f.x - target.x) <= 260;
  r.struck = r.holding = false;
  r.facing = f.facing;
  r.originX = r.x =
    (relay || r.full) && r.phase !== "hidden"
      ? r.x
      : clamp(f.x - f.facing * 36, 140, 1140);
  r.originY = r.y = (relay || r.full) && r.phase !== "hidden" ? r.y : f.y - 10;
  // Commit one ballistic interception point at the command, then never home onto later movement.
  const lead = r.emergeTicks + r.prepareTicks,
    predictedX = target.x + target.vx * lead,
    predictedY =
      target.y +
      target.vy * lead +
      (target.data.gravity * lead * (lead + 1)) / 2;
  r.targetX = clamp(
    r.intercept
      ? clamp(predictedX - f.facing * 92, f.x - 210, f.x + 210)
      : f.x + f.facing * 65,
    160,
    1120,
  );
  r.targetY = r.intercept
    ? clamp(predictedY - 10, f.y - 220, f.y - 10)
    : f.y - 10;
  r.facing =
    Math.sign((r.intercept ? predictedX : target.x) - r.targetX) || f.facing;
  if (r.context === "dhruv") {
    const route = f.yuta.copy.routes.find(
      (route) => route.age >= 0 && route.age < 70,
    );
    if (route) {
      const p = dhruvPoint(route, route.age + lead);
      r.targetX = clamp(p.x - f.facing * 82, f.x - 230, f.x + 230);
      r.targetY = clamp(p.y + 85, f.y - 220, f.y - 10);
    }
  }
  r.cooldown = relay ? 42 : r.command === "grab" ? 210 : 150;
  phase(r, "emerging");
}
export function clearRika(f: Fighter) {
  finishYutaBeam(f);
  clearYutaDuo(f);
  const r = f.yuta?.rika;
  if (!r) return;
  releaseRikaCapture(f, "clear");
  if (f.yuta) {
    f.yuta.copy.routes = [];
    f.yuta.copy.ready = 0;
    f.yuta.relay.offer = null;
    f.yuta.relay.qte = null;
  }
  if (r.holding && f.opponent?.state === "grabbed") {
    const target = f.opponent;
    target.setState(target.health > 0 ? "hitstun" : "ko");
    target.stun = 10;
    target.vx = target.vy = 0;
    target.buffer.clear();
  }
  r.holding = false;
  phase(r, "hidden");
}
export function interruptRika(f: Fighter) {
  const r = f.yuta?.rika;
  if (!r) return;
  if (f.yuta?.beam.active && (f.state !== "attack" || f.health <= 0))
    finishYutaBeam(f);
  if (r.holding && ["hitstun", "blockstun", "grabbed"].includes(f.state)) {
    releaseRikaCapture(f, "owner-interrupted");
    phase(r, "recovering");
    return;
  }
  if (f.health <= 0 || ["ko", "defeat", "victory"].includes(f.state)) {
    clearRika(f);
    return;
  }
  if (
    ["hitstun", "grabbed"].includes(f.state) &&
    ["emerging", "preparing"].includes(r.phase)
  )
    phase(r, "returning");
}
/** Contact follows the extended fist or claws, never an invisible screen-wide box. */
export function rikaVolume(r: RikaState): Rect | undefined {
  if (
    !["attacking", "intercepting", "grabbing"].includes(r.phase) ||
    r.holding ||
    r.struck
  )
    return;
  const left = r.command === "grab" ? 32 : 38,
    width = (r.command === "grab" ? 68 : 92) + (r.full ? 18 : 0);
  return {
    x: r.x + (r.facing > 0 ? left : -left - width),
    y: r.y - (r.uppercut ? 165 : 108),
    w: width,
    h: r.uppercut ? 120 : 65,
  };
}
const punch = (r: RikaState): Move => ({
  startup: 0,
  active: 1,
  recovery: 0,
  damage:
    (r.full && !r.relay
      ? r.tick < 9
        ? 30
        : r.tick < 17
          ? 26
          : 34
      : r.relay === "heavy"
        ? 100
        : r.intercept
          ? 62
          : 70) +
    (r.context ? 10 : 0) +
    (r.full ? 8 : 0),
  stun: r.intercept ? 23 : 26,
  blockstun: 11,
  push: r.relay === "heavy" ? 11 : r.intercept ? 3.8 : 5,
  launch: r.relay === "heavy" ? -4 : r.uppercut ? -10 : r.intercept ? -7 : 0,
  knockdown: r.relay === "heavy",
  rank: 2,
  level: "mid",
  kind: "yutaRika",
  special: "yuta",
  box: { x: 0, y: 0, w: 0, h: 0 },
  cancels: [],
  hitstop: 7,
  meterGain: 3,
});
const throwMove: Move = {
  startup: 0,
  active: 1,
  recovery: 0,
  damage: 82,
  stun: 24,
  blockstun: 0,
  push: 5,
  launch: -6,
  rank: 2,
  level: "throw",
  kind: "yutaRika",
  special: "yuta",
  box: { x: 0, y: 0, w: 0, h: 0 },
  cancels: [],
  hitstop: 7,
  meterGain: 3,
};
export function stepRika(match: Match, f: Fighter) {
  const r = f.yuta?.rika,
    target = f.opponent;
  if (!r || !target) return;
  interruptRika(f);
  if (match.phase !== "fight" || f.health <= 0 || target.health <= 0) {
    clearRika(f);
    return;
  }
  if (r.cooldown > 0) r.cooldown--;
  if (r.phase === "beam") return;
  if (r.phase === "hidden") return;
  r.tick++;
  if (r.phase === "emerging") {
    const p = clamp(r.tick / r.emergeTicks, 0, 1);
    r.x = r.originX + (r.targetX - r.originX) * p;
    r.y = r.originY + (r.targetY - r.originY) * p;
    if (r.tick >= r.emergeTicks) phase(r, "preparing");
  } else if (r.phase === "preparing") {
    if (r.tick >= r.prepareTicks)
      phase(
        r,
        r.command === "grab"
          ? "grabbing"
          : r.intercept
            ? "intercepting"
            : "attacking",
      );
  } else if (["attacking", "intercepting", "grabbing"].includes(r.phase)) {
    if (r.holding) {
      r.throwDirection =
        r.forcedThrow ??
        (f.input.up
          ? "up"
          : f.input.direction === -r.facing
            ? "back"
            : "forward");
      if (target.state !== "grabbed") {
        releaseRikaCapture(f, "unexpected-state");
        phase(r, "recovering");
        return;
      }
      if (r.full) {
        f.vx = 0;
        f.stateFrame = Math.min(f.stateFrame, 24);
        f.x = clamp(r.x + r.facing * (r.tick < 20 ? -25 : 10), 35, 1245);
        if ([12, 22].includes(r.tick)) {
          match.applyYutaCapturedContact(
            f,
            { ...throwMove, damage: 18, stun: 16, launch: 0, push: 0 },
            `yutaFullCaptureCut:${r.tick}`,
            r.facing,
          );
          if (target.health <= 0) {
            releaseRikaCapture(f, "ko");
            phase(r, "recovering");
            return;
          }
          target.setState("grabbed");
        }
      }
      target.x = clamp(r.x + r.facing * 76, 35, 1245);
      target.y = r.y + 10 - Math.min(25, r.tick * 2.5);
      target.vx = target.vy = 0;
      if (
        r.tick >=
        (r.full ? 36 : f.yuta!.relay.offer?.type === "capture" ? 28 : 12)
      ) {
        const up = r.throwDirection === "up",
          back = r.throwDirection === "back";
        match.applyYutaCapturedContact(
          f,
          {
            ...throwMove,
            damage: r.full ? 50 : up ? 65 : 82,
            launch: up ? -18 : -7,
            stun: up ? 40 : 35,
            push: up ? 0 : back ? 18 : 6,
          },
          "yutaRikaThrow",
          back ? -r.facing : r.facing,
        );
        releaseRikaCapture(f, "throw-finished", true);
        if (up && !r.full) {
          phase(r, "boostReady");
          offerRelay(f.yuta!.relay, {
            initiator: "rika",
            partner: "yuta",
            type: "boost",
            duration: 27,
            source: `rika:${r.serial}`,
            choices: [{ choice: "heavy", command: "J + K", cost: 30 }],
          });
        } else {
          phase(r, "recovering");
          if (back && !r.full && !f.yuta!.relay.speechUsed)
            offerRelay(f.yuta!.relay, {
              initiator: "rika",
              partner: "yuta",
              type: "return",
              duration: 35,
              source: `return:${r.serial}`,
              choices: [{ choice: "light", command: "J + K", cost: 20 }],
            });
        }
      }
    } else {
      if (r.full && r.command === "punch" && [9, 17].includes(r.tick))
        r.struck = false;
      const volume = rikaVolume(r);
      if (
        volume &&
        match.yutaContactAllowed(f, volume, r.command === "grab" && !r.relay)
      ) {
        r.struck = true;
        if (r.command === "grab") {
          target.setState("grabbed");
          target.actionClip = "grabbed";
          target.buffer.clear();
          target.vx = target.vy = 0;
          rememberRikaCapture(f, target);
          if (!r.full)
            offerRelay(f.yuta!.relay, {
              initiator: "rika",
              partner: "yuta",
              type: "capture",
              duration: 28,
              source: `capture:${r.serial}`,
              choices: [{ choice: "light", command: "J + K", cost: 20 }],
            });
          r.tick = 0;
        } else
          match.applyYutaContact(
            f,
            punch(r),
            "yutaRikaImpact",
            volume,
            r.intercept && r.relay !== "heavy"
              ? Math.sign(f.x - target.x) || -r.facing
              : r.facing,
          );
      }
      if (!r.holding && r.tick >= (r.full && r.command === "punch" ? 23 : 6))
        phase(r, "recovering");
    }
  } else if (r.phase === "boostReady") {
    if (r.tick >= (f.yuta!.relay.qte ? 50 : 28)) phase(r, "recovering");
  } else if (r.phase === "boosting") {
    if (r.tick >= (f.yuta!.relay.qte ? 28 : 18)) phase(r, "recovering");
  } else if (r.phase === "recovering") {
    if (r.tick >= 16) phase(r, "returning");
  } else if (r.phase === "returning") {
    if (r.tick >= 6) r.facing = f.facing;
    r.x +=
      (clamp(
        f.x - f.facing * (f.yuta!.manifest.remaining ? 76 : 40),
        95,
        1185,
      ) -
        r.x) *
      0.22;
    r.y += (f.y - (f.yuta!.manifest.remaining ? 55 : 10) - r.y) * 0.22;
    if (r.tick >= 12) phase(r, "following");
  } else if (r.phase === "following") {
    r.facing = f.facing;
    r.x +=
      (clamp(
        f.x - f.facing * (f.yuta!.manifest.remaining ? 76 : 40),
        95,
        1185,
      ) -
        r.x) *
      0.22;
    r.y += (f.y - (f.yuta!.manifest.remaining ? 55 : 10) - r.y) * 0.22;
    if (r.tick >= 8 && !f.yuta!.manifest.remaining) phase(r, "hidden");
  }
  r.x = Math.round(r.x * 256) / 256;
  r.y = Math.round(r.y * 256) / 256;
}
