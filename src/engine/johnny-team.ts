import { newJohnnyRelay, type JohnnyRelay } from "./johnny-scenes";
import { johnnySuperId } from "./johnny-scene-data";
import type { Fighter, Match } from "./combat";
import type { CommandBuffer } from "./input";
import type { Button } from "./types";
import {
  newJohnnyHorse,
  beginJohnnyHorse,
  stepJohnnyHorse,
  canJohnnyMount,
  cleanupJohnnyHorse,
  johnnyStageMoving,
  johnnyMounted,
  johnnyHorseNailCost,
  mountedNailVector,
  type JohnnyHorse,
} from "./johnny-horse";
import { johnnyNailCosts } from "./johnny";
import {
  johnnyCommand,
  johnnyTechniques,
  isJohnnySpecial,
} from "./johnny-specials";
import {
  newJohnnyPowers,
  beginJohnnyPower,
  stepJohnnyPowers,
  stepJohnnyNails,
  type JohnnyPowers,
} from "./johnny-powers";

export interface JohnnyShot {
  variant?: "mounted";
  cast?: number;
  kind?: "nail" | "drill" | "holeSeed" | "crossfire";
  pierced?: boolean;
  id: number;
  move: string;
  x: number;
  y: number;
  previousX: number;
  previousY?: number;
  vx: number;
  vy: number;
  life: number;
  direction: number;
}
export interface JohnnyTeam {
  relay: JohnnyRelay;
  horse: JohnnyHorse;
  powers: JohnnyPowers;
  nails: number;
  cast: number;
  released: boolean;
  teaCooldown: number;
  healedThisRound: number;
  gyro: {
    x: number;
    y: number;
    facing: number;
    mode: "idle" | "forward" | "backward" | "throw" | "cover";
    tick: number;
  };
  shots: JohnnyShot[];
}
export function newJohnny(x: number, facing: number): JohnnyTeam {
  return {
    relay: newJohnnyRelay(),
    horse: newJohnnyHorse(),
    powers: newJohnnyPowers(),
    nails: 10,
    cast: 0,
    released: false,
    teaCooldown: 0,
    healedThisRound: 0,
    gyro: { x: x - facing * 82, y: 580, facing, mode: "idle", tick: 0 },
    shots: [],
  };
}
export function canStartJohnny(f: Fighter, id: string) {
  const s = f.johnny;
  if (!f.data.specialMoves?.[id]) return false;
  if (!s || s.nails < (johnnyNailCosts[id] ?? 0)) return false;
  if (isJohnnySpecial(id) && !johnnyTechniques[id].air && f.airborne)
    return false;
  if (
    f.meter <
    (id === "johnnySlowDancer" && johnnyMounted(f)
      ? 0
      : (f.data.specialMoves[id].cost ?? 0))
  )
    return false;
  const p = s.powers;
  if (s.horse.fall > 0) return false;
  if (
    johnnyMounted(f) &&
    [
      "johnnyTea",
      "johnnyWormhole",
      "johnnyCrossfire",
      "johnnyTrackingHole",
    ].includes(id)
  )
    return false;
  if (id === "johnnyWormhole" && p.wormholeCooldown > 0) return false;
  if (id === "johnnyTrackingHole" && p.holes.length >= 2) return false;
  if (
    id === "johnnyGoldenTandem" &&
    (p.tandem.remaining > 0 ||
      p.tandemCooldown > 0 ||
      !p.balls.some((b) => b.phase === "available"))
  )
    return false;
  if (id === "johnnySlowDancer" && !canJohnnyMount(f)) return false;
  if (id === "johnnyTea" && p.balls.some((b) => b.phase !== "available"))
    return false;
  if (id === "johnnyTea" && (s.teaCooldown > 0 || f.airborne)) return false;
  return (
    ![
      "hitstun",
      "blockstun",
      "grabbed",
      "grabbing",
      "ko",
      "getup",
      "cinematic",
      "entrance",
      "victory",
      "defeat",
    ].includes(f.state) &&
    (f.state !== "attack" || f.canSpecialCancel()) &&
    !f.match?.cinematicActive
  );
}
export function johnnySpecialCommand(buffer: CommandBuffer, b: Button) {
  return johnnyCommand(buffer, b);
}
export function beginJohnny(f: Fighter, id: string) {
  const s = f.johnny!;
  s.nails -=
    id === johnnySuperId
      ? 1
      : (johnnyHorseNailCost(f, id) ?? johnnyNailCosts[id] ?? 0);
  s.cast++;
  s.released = false;
  beginJohnnyHorse(f, id);
  beginJohnnyPower(f, id);
  if (id === "johnnyTea") s.teaCooldown = 18 * 60;
}
const clamp = (x: number) => Math.max(45, Math.min(1235, x));
export function auditJohnnyTeam(match: Match) {
  for (const f of match.fighters)
    if (f.johnny) {
      f.johnny.powers ??= newJohnnyPowers();
      f.johnny.horse ??= newJohnnyHorse();
    }
  if (
    match.phase !== "fight" ||
    match.capture ||
    match.cinematicActive ||
    johnnyStageMoving(match)
  )
    for (const f of match.fighters)
      if (f.johnny && !f.johnny.relay?.scene) {
        cleanupJohnnyHorse(f);
        const p = f.johnny.powers;
        f.johnny.shots = [];
        p.holes = [];
        p.portal = null;
        p.crossfire = null;
        p.tusk = null;
        for (const ball of p.balls)
          if (ball.phase === "flight" || ball.phase === "windup") {
            ball.phase = "return";
            ball.age = 0;
          }
      }
  for (const f of match.fighters)
    if (f.johnny && f.health <= 0) {
      cleanupJohnnyHorse(f);
      f.johnny.shots = [];
      f.johnny.gyro.mode = "cover";
      const p = f.johnny.powers;
      p.holes = [];
      p.portal = null;
      p.crossfire = null;
      p.tusk = null;
      p.tandem.remaining = 0;
      for (const ball of p.balls) {
        ball.phase = "available";
        ball.age = 0;
        ball.x =
          f.johnny.gyro.x + f.johnny.gyro.facing * (ball.slot === 0 ? -7 : 20);
        ball.y = f.johnny.gyro.y - 58;
      }
    }
}
/** Fixed simulation tick, also serialized. Presentation never advances these resources. */
export function stepJohnny(f: Fighter, match: Match) {
  const s = f.johnny;
  if (!s || match.temporal.isFrozen(f.id)) return;
  stepJohnnyHorse(f, match);
  if (s.teaCooldown > 0) s.teaCooldown--;
  const g = s.gyro,
    oldX = g.x;
  const desired = clamp(
    f.x -
      f.facing *
        ((f.moveId === "johnnyTea" && f.state === "attack") ||
        s.horse.phase === "mounting"
          ? 48
          : 82),
  );
  g.x =
    Math.round((g.x + Math.max(-5.6, Math.min(5.6, desired - g.x))) * 256) /
    256;
  g.y = Number.isFinite(f.groundY) ? f.groundY : f.y;
  g.facing = f.facing;
  const mode =
    ["hitstun", "blockstun", "grabbing", "grabbed"].includes(f.state) ||
    f.guardIntent ||
    s.horse.phase === "mounting"
      ? "cover"
      : f.state === "attack"
        ? "throw"
        : Math.abs(g.x - oldX) > 0.2
          ? (g.x - oldX) * f.facing > 0
            ? "forward"
            : "backward"
          : "idle";
  g.tick = g.mode === mode ? g.tick + 1 : 0;
  g.mode = mode;
  if (
    mode === "throw" &&
    s.powers.balls.some((b) => b.phase === "windup" && b.cast === s.cast)
  )
    g.tick = Math.max(0, f.stateFrame - ((f.move?.startup ?? 0) + 4 - 13));
  if (f.health <= 0) {
    s.shots = [];
    return;
  }
  if (
    f.state === "attack" &&
    !s.released &&
    f.stateFrame >= (f.move?.startup ?? Infinity)
  ) {
    s.released = true;
    if (f.moveId === johnnySuperId) {
      const x = f.x + (johnnyMounted(f) ? 50 : 36) * f.facing,
        y = f.y - (johnnyMounted(f) ? 145 : 51);
      s.shots.push({
        id: s.cast,
        move: johnnySuperId,
        x,
        y,
        previousX: x,
        previousY: y,
        ...(johnnyMounted(f)
          ? mountedNailVector(f, x, y, 16)
          : { vx: 16 * f.facing, vy: 0 }),
        life: 14,
        direction: f.facing,
      });
    } else if (f.moveId === "johnnyTea") {
      // Only the actual ingestion frame grants resources; interruptions get nothing.
      s.nails = Math.min(10, s.nails + 4);
      const heal = Math.min(
        Math.round(f.data.health * 0.04),
        Math.round(f.data.health * 0.12) - s.healedThisRound,
        f.data.health - f.health,
      );
      f.health += Math.max(0, heal);
      s.healedThisRound += Math.max(0, heal);
    } else if (
      johnnyNailCosts[f.moveId] &&
      (!s.horse.castMounted || f.moveId === "johnnyNailBullet") &&
      (!isJohnnySpecial(f.moveId) || f.moveId === "johnnyNailBullet")
    ) {
      const x = f.x + (johnnyMounted(f) ? 50 : 36) * f.facing,
        y =
          f.y -
          (johnnyMounted(f) ? 145 : f.moveId === "crouch_medium" ? 19 : 51);
      s.shots.push({
        id: s.cast,
        move: f.moveId,
        x,
        previousX: x,
        y,
        ...(johnnyMounted(f)
          ? mountedNailVector(f, x, y, 13)
          : { vx: 13 * f.facing, vy: f.moveId === "air_medium" ? 3.1 : 0 }),
        life: 38,
        direction: f.facing,
      });
    }
  }
  stepJohnnyPowers(f, match);
  stepJohnnyNails(f, match);
}
