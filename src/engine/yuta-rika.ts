import type { Fighter, Match } from "./combat";
import type { Move, Rect, Button } from "./types";
import type { CommandBuffer } from "./input";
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
  | "recovering"
  | "returning";
export interface RikaState {
  phase: RikaPhase;
  tick: number;
  cooldown: number;
  serial: number;
  command: "punch" | "grab";
  intercept: boolean;
  struck: boolean;
  holding: boolean;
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
}
export interface YutaState {
  rika: RikaState;
  copy: YutaCopyState;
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
    copy: newYutaCopy(),
    rika: {
      phase: "hidden",
      tick: 0,
      cooldown: 0,
      serial: 0,
      command: "punch",
      intercept: false,
      struck: false,
      holding: false,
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
    isYutaAssist(id) &&
    !r.cooldown &&
    r.phase === "hidden" &&
    f.health > 0 &&
    !f.match?.capture &&
    !f.match?.cinematicActive &&
    (!f.match || !rikaStageBusy(f.match)) &&
    !f.match?.temporal.isFrozen(f.id) &&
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
export function beginRika(f: Fighter, id: string) {
  if (!isYutaAssist(id) || !f.yuta || !f.opponent) return;
  const r = f.yuta.rika,
    target = f.opponent;
  r.serial++;
  r.context = id === "yutaRikaPunch" ? consumeMemory(f) : null;
  r.emergeTicks = r.context ? 8 : 12;
  r.prepareTicks = r.context ? 8 : 10;
  r.command = id === "yutaRikaGrab" ? "grab" : "punch";
  r.intercept =
    r.command === "punch" &&
    target.airborne &&
    target.combo > 0 &&
    (target.hitLaunch || r.context === "sky") &&
    Math.abs(f.x - target.x) <= 260;
  r.struck = r.holding = false;
  r.facing = f.facing;
  r.originX = r.x = f.x - f.facing * 36;
  r.originY = r.y = f.y - 10;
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
    60,
    1220,
  );
  r.targetY = r.intercept
    ? clamp(predictedY - 10, f.y - 220, f.y - 10)
    : f.y - 10;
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
  r.cooldown = r.command === "grab" ? 210 : 150;
  phase(r, "emerging");
}
export function clearRika(f: Fighter) {
  const r = f.yuta?.rika;
  if (!r) return;
  if (f.yuta) {
    f.yuta.copy.routes = [];
    f.yuta.copy.ready = 0;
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
    width = r.command === "grab" ? 68 : 92;
  return {
    x: r.x + (r.facing > 0 ? left : -left - width),
    y: r.y - 108,
    w: width,
    h: 65,
  };
}
const punch = (r: RikaState): Move => ({
  startup: 0,
  active: 1,
  recovery: 0,
  damage: (r.intercept ? 62 : 70) + (r.context ? 10 : 0),
  stun: r.intercept ? 23 : 26,
  blockstun: 11,
  push: r.intercept ? 3.8 : 5,
  launch: r.intercept ? -4 : 0,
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
      if (target.state !== "grabbed") {
        r.holding = false;
        phase(r, "recovering");
        return;
      }
      target.x = clamp(r.x + r.facing * 76, 35, 1245);
      target.y = r.y + 10 - Math.min(25, r.tick * 2.5);
      target.vx = target.vy = 0;
      if (r.tick >= 12) {
        r.holding = false;
        match.applyYutaContact(
          f,
          throwMove,
          "yutaRikaThrow",
          { x: target.x - 20, y: target.y - 100, w: 40, h: 90 },
          Math.sign(f.x - target.x) || -r.facing,
        );
        phase(r, "recovering");
      }
    } else {
      const volume = rikaVolume(r);
      if (volume && match.yutaContactAllowed(f, volume, r.command === "grab")) {
        r.struck = true;
        if (r.command === "grab") {
          target.setState("grabbed");
          target.actionClip = "grabbed";
          target.buffer.clear();
          target.vx = target.vy = 0;
          r.holding = true;
          r.tick = 0;
        } else
          match.applyYutaContact(
            f,
            punch(r),
            "yutaRikaImpact",
            volume,
            r.intercept ? Math.sign(f.x - target.x) || -r.facing : r.facing,
          );
      }
      if (!r.holding && r.tick >= 6) phase(r, "recovering");
    }
  } else if (r.phase === "recovering") {
    if (r.tick >= 16) phase(r, "returning");
  } else if (r.phase === "returning") {
    r.x += (f.x - f.facing * 40 - r.x) * 0.22;
    r.y += (f.y - 10 - r.y) * 0.22;
    if (r.tick >= 12) phase(r, "following");
  } else if (r.phase === "following") {
    r.x += (f.x - f.facing * 40 - r.x) * 0.22;
    r.y += (f.y - 10 - r.y) * 0.22;
    if (r.tick >= 8) phase(r, "hidden");
  }
  r.x = Math.round(r.x * 256) / 256;
  r.y = Math.round(r.y * 256) / 256;
}
