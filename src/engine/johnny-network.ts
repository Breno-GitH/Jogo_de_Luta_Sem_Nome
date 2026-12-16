import type { Fighter } from "./combat";
import type { InputFrame, Rect } from "./types";
import { overlaps } from "./types";
import type { JohnnyShot } from "./johnny-team";
import { emitJohnnyNail } from "./johnny-ammo";
import { addSpatialExit, preparedPoint } from "./johnny-field";
import { johnnyInterrupted, validJohnnyPortal } from "./johnny-tactics";
import { johnnyMounted } from "./johnny-horse";
import { johnnySolid, spawnTrackingHole } from "./johnny-powers";
import { hasMainFloor } from "./arena-layouts";
import { mainFloorHeight } from "./arena-terrain";
import {
  continueJohnnyAssist,
  requestJohnnyAssist,
  type AssistKind,
} from "./johnny-assist";
import { johnnyAimVector } from "./johnny-combos";
import { johnnyCommand } from "./johnny-specials";
import type { SteelBall } from "./johnny-powers";

type BodyMode = "finger" | "upper" | "transfer" | "feint";
export interface JohnnyNetwork {
  self: null | {
    cast: number;
    age: number;
    mode: BodyMode;
    phase:
      | "prepare"
      | "selfShot"
      | "enter"
      | "remote"
      | "transfer"
      | "feint"
      | "recover";
    fromX: number;
    fromY: number;
    prepared: boolean;
    shotId: number | null;
    fired: boolean;
    transported: boolean;
    exit: number | null;
    secondAt?: number;
    secondFired?: boolean;
  };
  maze: null | {
    cast: number;
    age: number;
    entryX: number;
    entryY: number;
    exits: number[];
    selected: number;
    warningAt: number;
    stored: JohnnyShot | null;
    emitted: number;
    nextAt: number;
    lastRelease: number;
    releaseCount: number;
    mounted: boolean;
    recursiveId?: number;
    recursiveUsed?: boolean;
  };
  crossing: null | {
    cast: number;
    choice: "parallel" | "ricochet" | "short";
    count: number;
    feint: boolean;
  };
  transports: number;
  bodyTransfers: number;
  feints: number;
  feintLife: number;
  lastExit: number | null;
}
export const newJohnnyNetwork = (): JohnnyNetwork => ({
  self: null,
  maze: null,
  crossing: null,
  transports: 0,
  bodyTransfers: 0,
  feints: 0,
  feintLife: 0,
  lastExit: null,
});
export const networkOf = (f: Fighter) => f.johnny!.field.network;
export function preparedJohnnyBody(f: Fighter) {
  const s = f.johnny!;
  return !!(
    (s.tactics.mark &&
      validJohnnyPortal(f, s.tactics.mark.x, s.tactics.mark.y)) ||
    s.powers.holes.some((h) => h.ready && validJohnnyPortal(f, h.x, h.y - 45))
  );
}
export function beginJohnnyNetwork(f: Fighter, id: string) {
  const n = networkOf(f),
    s = f.johnny!;
  n.self = null;
  // A launched network remains alive while Johnny recovers or starts another action.
  if (!n.maze?.exits.length) n.maze = null;
  n.crossing = null;
  if (id === "johnnyWormhole" && !johnnyMounted(f))
    n.self = {
      cast: s.cast,
      age: 0,
      mode: "finger",
      phase: "prepare",
      fromX: f.x,
      fromY: f.y,
      prepared: preparedJohnnyBody(f),
      shotId: null,
      fired: false,
      transported: false,
      exit: null,
    };
  if (id === "johnnyCrossfire")
    n.maze = {
      cast: s.cast,
      age: 0,
      entryX: f.x + 88 * f.facing,
      entryY: f.y - (johnnyMounted(f) ? 145 : 51),
      exits: [],
      selected: 0,
      warningAt: 24,
      stored: null,
      emitted: 0,
      nextAt: 20,
      lastRelease: -100,
      releaseCount: 0,
      mounted: johnnyMounted(f),
    };
  if (id === "johnnyNailBarrage")
    n.crossing = { cast: s.cast, choice: "parallel", count: 2, feint: false };
}
export function clearJohnnyNetwork(f: Fighter) {
  const n = networkOf(f);
  n.self = null;
  n.maze = null;
  n.crossing = null;
  n.feintLife = 0;
  n.lastExit = null;
}
function consume(f: Fighter, input: InputFrame) {
  for (const b of input.pressed) f.buffer.consume(b);
}
/** A command is a decision; no prompt, random input, captured target or partner AI. */
export function inputJohnnyNetwork(f: Fighter, input: InputFrame) {
  const s = f.johnny!,
    n = networkOf(f),
    a = s.assist;
  if (johnnyInterrupted(f) || f.match?.capture || f.match?.cinematicActive)
    return false;
  const button = input.pressed.find((b) =>
    ["light", "medium", "heavy"].includes(b),
  );
  if (button && ["idle","walk","crouch","landing"].includes(f.state) &&
      johnnyCommand(f.buffer,button)) return false;
  const self = n.self;
  if (self && f.moveId === "johnnyWormhole" && f.state === "attack") {
    if (button && !input.down && self.fired && !self.secondAt && self.age >= 36 &&
        self.age <= 48 && s.nails > 0 && f.meter >= 6 && self.mode !== "transfer") {
      const old = s.field.exits.find(e => e.id === self.exit);
      const x = (old?.x ?? f.x) + f.facing * (button === "heavy" ? 110 : -90);
      const e = addSpatialExit(f, x, mainFloorHeight(f.match!.arena, x) - (button === "medium" ? 165 : 51), "hand");
      if (e) {
        e.signal = "warning"; e.signalTick = 0;
        self.exit = e.id; self.secondAt = self.age + 8;
        s.field.remote = null;
        f.meter -= 6; f.stateFrame = 28;
        consume(f, input); return true;
      }
    }
    if (
      input.pressed.includes("dash") &&
      self.age >= 10 &&
      self.age <= 26 &&
      !self.transported
    ) {
      self.mode = "feint";
      self.phase = "feint";
      s.field.remote = null;
      s.powers.portal = null;
      n.feints++;
      n.feintLife = 22;
      consume(f, input);
      return true;
    }
    if (button && input.down && self.age >= 4 && self.age <= 16)
      return orderJohnnyNetwork(
        f,
        button === "light" ? "mark" : "spiral",
        input,
      );
  }
  const maze = n.maze;
  if (
    maze &&
    ((f.state === "attack" && f.moveId === "johnnyCrossfire") ||
      (["idle", "walk", "crouch"].includes(f.state) && input.up)) &&
    button &&
    maze.age >= 12
  ) {
    if (input.down)
      return orderJohnnyNetwork(
        f,
        button === "heavy"
          ? "double"
          : button === "medium"
            ? "spiral"
            : "ground",
        input,
      );
    const pick = button === "light" ? 0 : button === "medium" ? 1 : input.up ? 3 : 2;
    if (maze.releaseCount === 0 && maze.age <= 36) {
      const old = s.field.exits.find((e) => e.id === maze.exits[maze.selected]);
      if (old && maze.selected !== pick) {
        old.signal = "feint";
        old.signalTick = 0;
        n.feints++;
      }
      maze.selected = Math.min(pick, Math.max(0, maze.exits.length - 1));
      maze.warningAt = Math.max(24, maze.age);
      consume(f, input);
      return true;
    }
    if (
      maze.releaseCount === 1 &&
      maze.emitted === 1 &&
      maze.age - maze.lastRelease >= 20 &&
      maze.age <= 120 &&
      s.nails > 0 &&
      f.meter >= 8
    ) {
      maze.selected = Math.min(pick, Math.max(0, maze.exits.length - 1));
      maze.warningAt = maze.age + 8;
      maze.nextAt = maze.age + 4;
      consume(f, input);
      return true;
    }
  }
  if (maze && maze.releaseCount === 1 && !maze.recursiveUsed && input.up &&
      input.pressed.includes("dash") && f.meter >= 8) {
    const nail = s.shots.find(p => p.cast === maze.cast && p.move === "johnnyCrossfire" &&
      !p.pierced && (p.networkPasses ?? 0) === 1 && p.life > 18);
    if (nail) {
      maze.recursiveUsed = true; maze.recursiveId = nail.id;
      maze.entryX = nail.x + nail.vx * 3; maze.entryY = nail.y + nail.vy * 3;
      maze.selected = (maze.selected + 1) % maze.exits.length;
      maze.warningAt = maze.age; f.meter -= 8;
      consume(f, input); return true;
    }
  }
  if (
    n.crossing &&
    n.crossing.cast === s.cast &&
    f.moveId === "johnnyNailBarrage" &&
    f.state === "attack" &&
    f.stateFrame >= 4 &&
    f.stateFrame <= 12 &&
    button
  ) {
    n.crossing.choice =
      button === "light"
        ? "short"
        : button === "medium"
          ? "ricochet"
          : "parallel";
    n.crossing.count = button === "heavy" ? 2 : 1;
    if (button === "medium") orderJohnnyNetwork(f, "ricochet", input);
    else if (button === "light") orderJohnnyNetwork(f, "ground", input);
    consume(f, input);
    return true;
  }
  // Only a manual modifier issues a second order after Johnny regains his own normals.
  if (
    input.down &&
    button &&
    a.context === "tandem" &&
    ["action", "recover"].includes(a.phase) &&
    (f.moveId !== "johnnyGoldenTandem" || f.stateFrame > 16)
  )
    return orderJohnnyNetwork(
      f,
      button === "light"
        ? "recoil"
        : button === "medium"
          ? "spiral"
          : "double",
      input,
    );
  if (
    s.tactics.glide.active &&
    s.tactics.glide.age >= 8 &&
    s.tactics.glide.age <= 18 &&
    button === "medium" &&
    preparedJohnnyBody(f)
  ) {
    f.setState("idle");
    if (f.attack("johnnyWormhole")) {
      networkOf(f).self!.mode = "transfer";
      s.tactics.glide.active = false;
      consume(f, input);
      return true;
    }
  }
  if (
    input.pressed.includes("dash") &&
    a.context === "tandem" &&
    !a.launched &&
    ["enter", "action"].includes(a.phase) &&
    a.tick < 10
  ) {
    for (const b of s.powers.balls)
      if (b.phase === "windup" && a.slots.includes(b.slot))
        b.phase = "available";
    a.phase = "recover";
    a.tick = 0;
    a.cooldown = Math.max(a.cooldown, 110);
    n.feints++;
    n.feintLife = 22;
    if (f.state === "attack" && f.moveId === "johnnyNailBarrage" && f.stateFrame >= 13)
      f.setState("throwRecover");
    consume(f, input);
    return true;
  }
  return false;
}
export function orderJohnnyNetwork(
  f: Fighter,
  kind: AssistKind,
  input: InputFrame,
) {
  const s = f.johnny!,
    a = s.assist;
  const selecting =
    !["tea", "mount", "coach"].includes(a.kind) &&
    !a.launched &&
    !a.releases.length &&
    (a.phase === "enter" || (a.phase === "action" && a.tick < 10));
  if (!selecting && f.meter < 8) return false;
  const point = input.up ? preparedPoint(f) : null;
  s.field.coverage =
    input.direction === -f.facing
      ? 110
      : input.direction === f.facing
        ? 300
        : 200;
  const ok =
    a.phase === "absent"
      ? requestJohnnyAssist(f, kind)
      : continueJohnnyAssist(f, kind);
  if (!ok) return false;
  if (point && validJohnnyPortal(f, point.x, point.y)) {
    const x = point.x - f.facing * 55;
    if (
      hasMainFloor(f.match!.arena, x) &&
      !johnnySolid(f.match!, { x: x - 25, y: f.groundY - 130, w: 50, h: 125 })
    )
      a.target = x;
  }
  a.context = "tandem";
  if (!selecting) f.meter -= 8;
  consume(f, input);
  return true;
}
export function inputJohnnyTeaSupport(f: Fighter, input: InputFrame) {
  if (f.johnny!.reload.phase !== "prepare" || f.johnny!.reload.tick > 15)
    return false;
  const b = input.pressed.find((b) => ["light", "medium", "heavy"].includes(b));
  return (
    !!b &&
    orderJohnnyNetwork(
      f,
      b === "light" ? "ground" : b === "medium" ? "spiral" : "spinRicochet",
      input,
    )
  );
}
function createMazeExits(f: Fighter) {
  const s = f.johnny!,
    q = s.field,
    n = q.network,
    maze = n.maze!;
  q.exits = [];
  const point = preparedPoint(f),
    floor = (x: number) => mainFloorHeight(f.match!.arena, x);
  const choices = [
    { x: point.x, y: point.y, role: "front" as const },
    {
      x: f.x + f.facing * 280,
      y: floor(f.x + f.facing * 280) - 170,
      role: "sky" as const,
    },
    {
      x:
        Math.abs(f.opponent!.x - f.x) < 390
          ? f.opponent!.x + f.facing * 100
          : f.x + f.facing * 450,
      y: floor(f.x + f.facing * 450) - 55,
      role: "reverse" as const,
    },
    {
      x: f.x + f.facing * 340,
      y: floor(f.x + f.facing * 340) - 24,
      role: "low" as const,
    },
  ];
  for (const point of choices) {
    const e = addSpatialExit(f, point.x, point.y, "crossfire");
    if (e) {
      e.role = point.role;
      e.signal = "idle";
      e.signalTick = 0;
      maze.exits.push(e.id);
    }
  }
  maze.selected = Math.min(maze.selected, Math.max(0, maze.exits.length - 1));
}
function live(f: Fighter, cast: number, move: string) {
  return (
    f.state === "attack" &&
    f.moveId === move &&
    f.johnny!.cast === cast &&
    !johnnyInterrupted(f)
  );
}
/** Runs on simulation ticks, including the input decision and every portal warning. */
export function stepJohnnyNetwork(f: Fighter) {
  const s = f.johnny!,
    q = s.field,
    n = q.network;
  if (n.feintLife > 0) n.feintLife--;
  for (const e of q.exits) {
    e.signalTick = (e.signalTick ?? 0) + 1;
    if (e.signal === "firing" && e.signalTick > 8) e.signal = "idle";
  }
  const self = n.self;
  if (self) {
    if (!live(f, self.cast, "johnnyWormhole")) {
      n.self = null;
      q.remote = null;
    } else {
      self.age++;
      const t = f.stateFrame;
      if (t === 8 && self.mode !== "transfer")
        self.mode =
          s.tactics.variant === "back" || s.tactics.variant === "forward"
            ? "transfer"
            : s.tactics.variant === "up"
              ? "upper"
              : "finger";
      if (t === 12 && self.mode !== "feint") {
        if (!self.prepared) {
          const x = f.x + 20 * f.facing,
            y = f.y - 48;
          if (
            emitJohnnyNail(f, {
              move: f.moveId,
              cast: s.cast,
              kind: "self",
              x,
              y,
              previousX: x,
              previousY: y,
              vx: -7 * f.facing,
              vy: 0,
              direction: -f.facing,
              life: 4,
            })
          ) {
            self.shotId = s.ammo.serial;
            self.phase = "selfShot";
          } else self.mode = "feint";
        } else self.phase = "enter";
      }
      if (t === 16 && self.mode !== "feint") {
        self.phase = "enter";
        if (self.shotId !== null) {
          s.shots = s.shots.filter((p) => p.id !== self.shotId);
          spawnTrackingHole(f, f.x, undefined, true);
        }
        const backwards = s.tactics.variant === "back";
        const prepared = self.prepared
          ? preparedPoint(f, self.mode === "upper")
          : null;
        const usePrepared =
          prepared &&
          (self.mode !== "transfer" ||
            !backwards ||
            (prepared.x - f.x) * f.facing < 0);
        const point = usePrepared
          ? prepared
          : {
              x:
                f.x +
                f.facing *
                  (self.mode === "transfer" ? (backwards ? -175 : 140) : 230),
              y: f.y - (self.mode === "upper" ? 165 : 51),
              source: "hand" as const,
            };
        const e = addSpatialExit(f, point.x, point.y, point.source);
        if (e) {
          self.exit = e.id;
          e.signal = "warning";
          e.signalTick = 0;
        }
      }
      const exit = q.exits.find((e) => e.id === self.exit);
      if (
        t >= 20 &&
        t < 48 &&
        exit &&
        self.mode !== "feint" &&
        self.mode !== "transfer"
      ) {
        self.phase = "remote";
        q.remote ??= {
          exit: exit.id,
          x: exit.x,
          y: exit.y,
          direction: exit.direction,
          aim: self.mode === "upper" ? 1 : 0,
          part: self.mode === "upper" ? "torso" : "hand",
          age: 0,
          fired: false,
        };
        q.remote.age++;
        if (t < 31) {
          if (f.input.up) q.remote.aim = 1;
          else if (f.input.down) q.remote.aim = -1;
        }
        if ((t >= 34 && !self.fired) ||
            (self.secondAt && self.age >= self.secondAt && !self.secondFired)) {
          if (self.fired) self.secondFired = true;
          self.fired = true;
          const r = q.remote,
            v = johnnyAimVector(r.direction, 13, r.aim);
          r.fired = emitJohnnyNail(f, {
            move: f.moveId,
            cast: s.cast,
            kind: "wormhole",
            x: r.x + 26 * r.direction,
            y: r.y,
            previousX: r.x + 26 * r.direction,
            previousY: r.y,
            ...v,
            direction: r.direction,
            life: 55,
          });
          if (r.fired) {
            exit.signal = "firing";
            exit.signalTick = 0;
          }
        }
      }
      if (t >= 28 && self.mode === "transfer" && !self.transported && exit) {
        self.transported = true;
        self.phase = "transfer";
        const x = exit.x,
          y = mainFloorHeight(f.match!.arena, x);
        const body = { x: x - 37, y: y - 70, w: 74, h: 70 };
        if (
          hasMainFloor(f.match!.arena, x - 37) &&
          hasMainFloor(f.match!.arena, x + 37) &&
          validJohnnyPortal(f, x, y - 45) &&
          !johnnySolid(f.match!, body) &&
          !overlaps(body, f.opponent!.pushbox())
        ) {
          f.x = x;
          f.y = y;
          f.vx = 0;
          f.vy = 0;
          n.bodyTransfers++;
          n.lastExit = exit.id;
        }
      }
      if (t >= 48) {
        self.phase = "recover";
        q.remote = null;
      }
    }
  }
  const maze = n.maze;
  if (maze) {
    if (johnnyInterrupted(f) || maze.age > 145 || !maze.exits.length && !live(f, maze.cast, "johnnyCrossfire")) {
      n.maze = null;
    } else {
      maze.age++;
      if (maze.age === 10) createMazeExits(f);
      const exit = q.exits.find((e) => e.id === maze.exits[maze.selected]);
      if (
        exit &&
        maze.age >= maze.warningAt &&
        maze.age < maze.warningAt + 12
      ) {
        if (exit.signal !== "warning") {
          exit.signal = "warning";
          exit.signalTick = 0;
        }
      }
      if (
        maze.age >= maze.nextAt &&
        maze.emitted < 2 &&
        maze.emitted === maze.releaseCount &&
        maze.exits.length &&
        (maze.emitted === 0 || maze.nextAt > 20)
      ) {
        const x = f.x + f.facing * (maze.mounted ? 50 : 36),
          y = f.y - (maze.mounted ? 145 : 51);
        if (
          emitJohnnyNail(f, {
            move: "johnnyCrossfire",
            cast: maze.cast,
            kind: "crossfire",
            x,
            y,
            previousX: x,
            previousY: y,
            vx: 13 * f.facing,
            vy: 0,
            direction: f.facing,
            life: 65,
            networkPasses: 0,
          })
        ) {
          if (maze.emitted) f.meter -= 8;
          maze.emitted++;
          maze.entryX = x + 52 * f.facing;
          maze.entryY = y;
        } else maze.nextAt = 9999;
      }
      if (
        maze.stored &&
        exit &&
        maze.age >= maze.warningAt + 12 &&
        maze.age - maze.lastRelease >= 20
      ) {
        const p = maze.stored;
        if (validJohnnyPortal(f, exit.x, exit.y)) {
          const v = johnnyAimVector(
            exit.direction,
            17,
            exit.role === "sky" ? 1 : 0,
          );
          s.shots.push({
            ...p,
            kind: "wormhole",
            x: exit.x + 20 * exit.direction,
            y: exit.y,
            previousX: exit.x + 20 * exit.direction,
            previousY: exit.y,
            ...v,
            direction: exit.direction,
            redirected: true,
            low: exit.role === "low",
            networkPasses: (p.networkPasses ?? 0) + 1,
            spinInteractions: (p.spinInteractions ?? 0) + 1,
          });
          n.transports++;
          n.lastExit = exit.id;
          exit.signal = "firing";
          exit.signalTick = 0;
        }
        maze.stored = null;
        maze.releaseCount++;
        maze.lastRelease = maze.age;
      }
      if (maze.stored && --maze.stored.life <= 0) maze.stored = null;
    }
  }
}
/** Actual swept contact with the entrance. A transported nail keeps its ID, life and debit. */
export function transportJohnnyNail(f: Fighter, p: JohnnyShot, volume: Rect) {
  const maze = networkOf(f).maze;
  if (
    !maze ||
    maze.stored ||
    p.kind === "infinite" ||
    p.kind === "self" ||
    p.pierced ||
    (p.spinInteractions ?? 0) >= 3 ||
    (p.networkPasses ?? 0) >= (maze.recursiveId === p.id ? 2 : 1) ||
    p.cast !== maze.cast ||
    p.move !== "johnnyCrossfire"
  )
    return false;
  if (
    !overlaps(volume, {
      x: maze.entryX - 13,
      y: maze.entryY - 21,
      w: 26,
      h: 42,
    })
  )
    return false;
  maze.stored = { ...p };
  return true;
}
/** The exact same mask is used by the renderer and physical body subtraction. */
export function johnnyOccludedBody(f: Fighter): Rect | undefined {
  const self = f.johnny?.field.network?.self;
  if (!self || f.state !== "attack" || f.stateFrame < 16 || f.stateFrame >= 48 ||
      self.mode === "feint" || self.mode === "transfer") return;
  return self.mode === "upper"
    ? {x:f.x-(f.facing>0?22:48), y:f.y-77, w:70, h:43}
    : {x:f.x+(f.facing>0?30:-90), y:f.y-65, w:60, h:30};
}
/** Keep exposed fragments vulnerable; remove only the flesh actually occluded by ACT3. */
export function johnnySpatialBodyHurtboxes(f: Fighter, boxes: Rect[]): Rect[] {
  const cut = johnnyOccludedBody(f);
  if (!cut) return boxes;
  return boxes.flatMap(b => {
    const left=Math.max(b.x,cut.x), right=Math.min(b.x+b.w,cut.x+cut.w);
    const top=Math.max(b.y,cut.y), bottom=Math.min(b.y+b.h,cut.y+cut.h);
    if (right<=left || bottom<=top) return [b];
    return [
      {x:b.x,y:b.y,w:b.w,h:top-b.y},
      {x:b.x,y:bottom,w:b.w,h:b.y+b.h-bottom},
      {x:b.x,y:top,w:left-b.x,h:bottom-top},
      {x:right,y:top,w:b.x+b.w-right,h:bottom-top},
    ].filter(r=>r.w>0&&r.h>0);
  });
}
/** Remote flesh remains punishable. The normal body is never made invulnerable. */
export function johnnyNetworkHurtboxes(f: Fighter): Rect[] {
  const self = f.johnny?.field.network?.self,
    r = f.johnny?.field.remote;
  if (
    !self ||
    !r ||
    self.phase !== "remote" ||
    f.state !== "attack" ||
    johnnyInterrupted(f) ||
    f.opponent?.move?.kind === "grab"
  )
    return [];
  if (r.part === "torso")
    return [
      { x: r.x - (r.direction > 0 ? 35 : 75), y: r.y - 42, w: 110, h: 54 },
    ];
  return [{ x: r.x + (r.direction > 0 ? 0 : -58), y: r.y - 18, w: 58, h: 35 }];
}

/** Manually requested moving Steel Balls can redirect one existing nail on real contact. */
export function deflectJohnnyNetworkNail(f: Fighter, ball: SteelBall) {
  const returning=ball.phase === "return" && ball.returnArmed && (ball.returnAge??0)>18;
  if (
    (!returning && ball.phase !== "flight") ||
    (!returning && ball.style !== "spinRicochet") ||
    ball.nailRedirected
  )
    return;
  const s = f.johnny!;
  const nail = s.shots.find((p) => {
    if ((p.deflections??0)>=2 || (p.spinInteractions??0)>=3 || p.pierced || p.kind === "self" || p.kind === "infinite" || returning && p.kind!=="drill")
      return false;
    const x = (p.previousX ?? p.x) - ball.previousX,
      y = (p.previousY ?? p.y) - ball.previousY;
    const dx = p.x - (p.previousX ?? p.x) - (ball.x - ball.previousX),
      dy = p.y - (p.previousY ?? p.y) - (ball.y - ball.previousY);
    const t = Math.max(
      0,
      Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)),
    );
    return (x + t * dx) ** 2 + (y + t * dy) ** 2 <= 14 ** 2;
  });
  if (!nail) return;
  nail.redirected = true;
  nail.deflections=(nail.deflections??0)+1;nail.spinInteractions=(nail.spinInteractions??0)+1;
  ball.nailRedirected = true;
  nail.vx = (Math.sign(returning?ball.x-ball.previousX:ball.vx) || f.facing) * (nail.kind==="drill"?20:14);
  if (nail.kind === "drill") {
    // A real Steel Ball contact starts a finite arc, never target tracking.
    nail.curve = { remaining: 12, bend: s.aim > 0 ? .055 : -.055 };
  } else nail.vy = s.aim > 0 ? 5.5 : -6.2;
  nail.direction = Math.sign(nail.vx);
  ball.vx *= 0.8;
  s.tactics.redirects++;
  s.impacts.push({ x: ball.x, y: ball.y, kind: "ricochet", life: 14 });
}
