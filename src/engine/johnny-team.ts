import type { Fighter, Match } from "./combat";
import type { CommandBuffer } from "./input";
import type { Button, Move } from "./types";
import { johnnyNailCosts } from "./johnny";

export interface JohnnyShot {
  id: number;
  move: string;
  x: number;
  y: number;
  previousX: number;
  vx: number;
  vy: number;
  life: number;
  direction: number;
}
export interface JohnnyTeam {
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
  const command = buffer.gokuSpecial(b, 24, 6, 24, 2);
  if (command === "ki" && b === "light") return "johnnyNailBullet";
  if (command === "teleport" && b === "light") return "johnnyTea";
  // A short neutral release after the second S is still the same double-tap.
  // Keep this allowance local; never change other characters' motion priorities.
  if (b !== "light") return;
  const action = buffer.actions.find((a) => a.button === b);
  if (!action) return;
  const history = buffer.directions.filter(
    (d) =>
      d.frame <= action.frame &&
      action.frame - d.frame <= 24 &&
      (d.serial ?? 0) <= (action.serial ?? Infinity),
  );
  if (history.at(-1)?.value === 5) history.pop();
  const tail = history.slice(-3);
  if (
    tail.length === 3 &&
    tail[0].value === 2 &&
    tail[1].value === 5 &&
    tail[2].value === 2 &&
    tail[2].frame - tail[0].frame <= 24 &&
    action.frame - tail[2].frame <= 6 &&
    (tail[2].serial ?? tail[2].frame) - (tail[1].serial ?? tail[1].frame) >= 2
  )
    return "johnnyTea";
}
export function beginJohnny(f: Fighter, id: string) {
  const s = f.johnny!;
  s.nails -= johnnyNailCosts[id] ?? 0;
  s.cast++;
  s.released = false;
  if (id === "johnnyTea") s.teaCooldown = 18 * 60;
}
const clamp = (x: number) => Math.max(45, Math.min(1235, x));
export function auditJohnnyTeam(match: Match) {
  if (
    match.phase !== "fight" ||
    match.capture ||
    match.cinematicActive ||
    match.arena.transition
  )
    for (const f of match.fighters) if (f.johnny) f.johnny.shots = [];
  for (const f of match.fighters)
    if (f.johnny && f.health <= 0) {
      f.johnny.shots = [];
      f.johnny.gyro.mode = "cover";
    }
}
/** Fixed simulation tick, also serialized. Presentation never advances these resources. */
export function stepJohnny(f: Fighter, match: Match) {
  const s = f.johnny;
  if (!s || match.temporal.isFrozen(f.id)) return;
  if (s.teaCooldown > 0) s.teaCooldown--;
  const g = s.gyro,
    oldX = g.x;
  const desired = clamp(
    f.x -
      f.facing * (f.moveId === "johnnyTea" && f.state === "attack" ? 48 : 82),
  );
  g.x =
    Math.round((g.x + Math.max(-5.6, Math.min(5.6, desired - g.x))) * 256) /
    256;
  g.y = Number.isFinite(f.groundY) ? f.groundY : f.y;
  g.facing = f.facing;
  const mode =
    ["hitstun", "blockstun", "grabbing", "grabbed"].includes(f.state) ||
    f.guardIntent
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
    if (f.moveId === "johnnyTea") {
      // Only the actual ingestion frame grants resources; interruptions get nothing.
      s.nails = Math.min(10, s.nails + 4);
      const heal = Math.min(
        Math.round(f.data.health * 0.04),
        Math.round(f.data.health * 0.12) - s.healedThisRound,
        f.data.health - f.health,
      );
      f.health += Math.max(0, heal);
      s.healedThisRound += Math.max(0, heal);
    } else if (johnnyNailCosts[f.moveId]) {
      s.shots.push({
        id: s.cast,
        move: f.moveId,
        x: f.x + 36 * f.facing,
        previousX: f.x + 36 * f.facing,
        y: f.y - (f.moveId === "crouch_medium" ? 19 : 51),
        vx: 13 * f.facing,
        vy: f.moveId === "air_medium" ? 3.1 : 0,
        life: 38,
        direction: f.facing,
      });
    }
  }
  s.shots = s.shots.filter((p) => {
    p.previousX = p.x;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    const move = f.data.moves[p.move] ?? f.data.specialMoves?.[p.move];
    if (!move || p.life <= 0 || p.x < 0 || p.x > 1280) return false;
    const volume = {
      x: Math.min(p.previousX, p.x) - 5,
      y: p.y - 5,
      w: Math.abs(p.x - p.previousX) + 10,
      h: 10,
    };
    const contact: Move = {
      ...move,
      kind: "johnnyNail",
      box: volume,
      cancels: [],
    };
    return !match.applyCompanionContact(
      f,
      contact,
      p.id === s.cast ? p.move : `johnnyNail:${p.id}`,
      volume,
      p.direction,
    );
  });
}
