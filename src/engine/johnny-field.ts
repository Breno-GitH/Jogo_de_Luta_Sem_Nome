import type { Fighter, Match } from "./combat";
import type { InputFrame, Move } from "./types";
import { emitJohnnyNail } from "./johnny-ammo";
import { mainFloorHeight } from "./arena-terrain";
import { hasMainFloor } from "./arena-layouts";
import { johnnySolid, spawnTrackingHole } from "./johnny-powers";
import {
  validJohnnyPortal,
  johnnyInterrupted,
  redirectableNail,
} from "./johnny-tactics";
import { johnnyMounted, mountedNailVector } from "./johnny-horse";
import { johnnyAimVector } from "./johnny-combos";
import { johnnyCommand } from "./johnny-specials";
import { continueJohnnyAssist } from "./johnny-assist";

export interface SpatialExit {
  id: number;
  x: number;
  y: number;
  direction: number;
  age: number;
  life: number;
  source: "hand" | "crossfire" | "hole" | "mark";
}
export interface JohnnyField {
  serial: number;
  plan: null | {
    cast: number;
    move: string;
    age: number;
    delay: number;
    selected: boolean;
    mode: string;
    fired: number[];
  };
  exits: SpatialExit[];
  remote: null | {
    exit: number;
    x: number;
    y: number;
    direction: number;
    aim: number;
    age: number;
    fired: boolean;
  };
  residual: null | { x: number; y: number; life: number };
  coverage: number;
  ballBank: boolean;
  banks: number;
  lesson: null | {
    cast: number;
    mounted: boolean;
    launched: boolean;
    age: number;
  };
}
export const newJohnnyField = (): JohnnyField => ({
  serial: 0,
  plan: null,
  exits: [],
  remote: null,
  residual: null,
  coverage: 200,
  ballBank: false,
  banks: 0,
  lesson: null,
});
export const fieldSpecials = new Set([
  "johnnyNailBullet",
  "johnnyNailBarrage",
  "johnnyGoldenDrill",
  "johnnyTrackingHole",
  "johnnyWormhole",
  "johnnyCrossfire",
]);
export const johnnyBarrageTimes = (mode: string): readonly number[] =>
  mode === "stagger"
    ? [17, 32, 50]
    : mode === "spread"
      ? [17, 26, 35]
      : [17, 24, 34];
export function beginJohnnyField(f: Fighter, move: string) {
  const s = f.johnny!,
    q = s.field;
  q.plan = {
    cast: s.cast,
    move,
    age: 0,
    delay: 0,
    selected: false,
    mode: "focus",
    fired: [],
  };
  q.remote = null;
  if (move === "johnnyGoldenTandem") {
    q.coverage = 200;
    q.ballBank = false;
  }
  if (move === "johnnyInfiniteRotation")
    q.lesson = {
      cast: s.cast,
      mounted: johnnyMounted(f),
      launched: false,
      age: 0,
    };
}
export function clearJohnnyField(f: Fighter) {
  const q = f.johnny!.field;
  q.plan = null;
  q.remote = null;
  q.exits = [];
  q.residual = null;
  q.lesson = null;
  q.ballBank = false;
}
export function addSpatialExit(
  f: Fighter,
  x: number,
  y: number,
  source: SpatialExit["source"],
  direction?: number,
) {
  const q = f.johnny!.field;
  if (!validJohnnyPortal(f, x, y)) return;
  const e: SpatialExit = {
    id: ++q.serial,
    x,
    y,
    direction: direction ?? (x > f.opponent!.x ? -1 : 1),
    age: 0,
    life: 100,
    source,
  };
  if (q.exits.length >= 2) q.exits.shift();
  q.exits.push(e);
  return e;
}
function preparedPoint(f: Fighter, high = false) {
  const s = f.johnny!,
    q = s.field;
  const mark = s.tactics.mark;
  if (mark && validJohnnyPortal(f, mark.x, mark.y))
    return { ...mark, source: "mark" as const };
  const hole = s.powers.holes.find(
    (h) => h.ready && validJohnnyPortal(f, h.x, h.y - 45),
  );
  if (hole)
    return {
      x: hole.x,
      y: hole.y - (high ? 160 : 45),
      source: "hole" as const,
    };
  const x = Math.max(55, Math.min(1225, f.x + f.facing * 230));
  return {
    x,
    y: mainFloorHeight(f.match!.arena, x) - (high ? 160 : 55),
    source: "hand" as const,
  };
}
function fire(
  f: Fighter,
  move: string,
  x: number,
  y: number,
  direction: number,
  aim: number,
  speed: number,
  kind: "nail" | "drill" | "holeSeed" | "crossfire" | "wormhole" = "nail",
) {
  const s = f.johnny!,
    property = kind === "drill" ? s.tactics.transfer?.property : undefined;
  const v = johnnyAimVector(direction, speed, aim);
  const ok = emitJohnnyNail(f, {
    move,
    cast: s.cast,
    kind,
    property,
    x,
    y,
    previousX: x,
    previousY: y,
    ...v,
    direction,
    life: kind === "drill" ? 60 : 65,
    low: false,
  });
  if (ok && property) s.tactics.transfer = null;
  return ok;
}
/** Only choices inside an already requested action. No prompt and no partner AI. */
export function inputJohnnyField(f: Fighter, input: InputFrame) {
  const s = f.johnny!,
    q = s.field,
    a = s.assist;
  if (johnnyInterrupted(f) || f.match?.cinematicActive || f.match?.capture)
    return false;
  if (
    f.state === "attack" &&
    [
      "johnnyNailBullet",
      "johnnyNailBarrage",
      "johnnyGoldenDrill",
      "johnnyTrackingHole",
      "johnnyCrossfire",
    ].includes(f.moveId)
  )
    return false;
  const edge = input.pressed.find((b) =>
    ["light", "medium", "heavy"].includes(b),
  );
  const selectingOrder =
    f.state === "attack" &&
    f.moveId === "johnnyGoldenTandem" &&
    f.stateFrame <= 16;
  if (edge && !selectingOrder && johnnyCommand(f.buffer, edge)) return false;
  // Manually arm a legible return attack; it has its own single contact and warning.
  if (
    input.direction === -f.facing &&
    input.pressed.includes("light") &&
    a.phase === "recover" &&
    f.meter >= 8
  ) {
    const b = s.powers.balls.find(
      (b) =>
        ["flight", "return"].includes(b.phase) && b.age >= 12 && !b.returnArmed,
    );
    if (b) {
      b.returnArmed = true;
      b.returnAge = 0;
      f.meter -= 8;
      f.buffer.consume("light");
      return true;
    }
  }
  if (a.context === "tandem" && a.phase !== "absent" && a.phase !== "exit") {
    if (input.pressed.includes("dash") && !a.launched && a.tick < 10) {
      // Still held in Gyro's hand: no flight was cancelled or resource refunded.
      for (const b of s.powers.balls)
        if (b.phase === "windup" && a.slots.includes(b.slot))
          b.phase = "available";
      a.phase = "recover";
      a.tick = 0;
      a.actions = 3;
      a.cooldown = Math.max(a.cooldown, 170);
      f.buffer.clear();
      return true;
    }
    const button = input.pressed.find((b) =>
      ["light", "medium", "heavy"].includes(b),
    );
    if (button && f.stateFrame >= 3) {
      q.coverage =
        input.direction === -f.facing
          ? 110
          : input.direction === f.facing
            ? 300
            : 200;
      const kind =
        button === "heavy"
          ? "double"
          : button === "medium"
            ? input.down
              ? "guard"
              : "spiral"
            : input.up
              ? "mark"
              : input.direction === -f.facing
                ? "recoil"
                : input.down
                  ? "muscle"
                  : "ground";
      q.ballBank = kind === "double" && !!input.up;
      const selecting =
        !a.launched &&
        !a.releases.length &&
        (a.phase === "enter" || a.tick < 10);
      if ((selecting || f.meter >= 8) && continueJohnnyAssist(f, kind)) {
        if (!selecting) f.meter -= 8;
        f.buffer.clear();
        return true;
      }
    }
  }
  return false;
}
export function stepJohnnyFieldCast(f: Fighter, m: Match) {
  const s = f.johnny!,
    q = s.field,
    p = q.plan;
  if (q.lesson) {
    if (f.state !== "attack" || f.moveId !== "johnnyInfiniteRotation")
      q.lesson = null;
    else q.lesson.age++;
  }
  if (q.residual && --q.residual.life <= 0) q.residual = null;
  if (johnnyInterrupted(f)) {
    q.plan = null;
    q.remote = null;
    q.lesson = null;
    return;
  }
  if (!p || f.state !== "attack" || p.cast !== s.cast || p.move !== f.moveId) {
    q.remote = null;
    return;
  }
  p.age++;
  const mounted = johnnyMounted(f),
    tick = f.stateFrame,
    variant = s.tactics.variant;
  if (tick <= 10) {
    if (f.input.up) s.aim = -1;
    else if (f.input.down) s.aim = 1;
  }
  if (
    p.move === "johnnyNailBullet" &&
    tick === 11 &&
    f.input.nailHeld &&
    p.delay < 12
  ) {
    p.delay++;
    f.stateFrame = 10;
    return;
  }
  if (!p.selected && tick >= 8) {
    p.selected = true;
    if (p.move === "johnnyNailBarrage")
      p.mode =
        variant === "up" ? "spread" : variant === "back" ? "stagger" : "focus";
    if (p.move === "johnnyTrackingHole" && s.powers.holes.length) {
      const h = s.powers.holes.at(-1)!;
      h.mode =
        variant === "down"
          ? "park"
          : variant === "back"
            ? "retreat"
            : "advance";
      h.ready = variant === "up";
      h.armed = !h.ready && variant !== "down";
      h.direction = variant === "back" ? -f.facing : f.facing;
      h.turns = 0;
      h.age = Math.max(h.age, 12);
      p.mode = "reactivate";
    }
    if (p.move === "johnnyWormhole" && !mounted) {
      if (variant === "back" || variant === "forward") p.mode = "travel";
      else {
        p.mode = "remote";
        const point = preparedPoint(f, variant === "up");
        const e = addSpatialExit(f, point.x, point.y, point.source);
        if (e)
          q.remote = {
            exit: e.id,
            x: e.x,
            y: e.y,
            direction: e.direction,
            aim: variant === "up" ? 1 : variant === "down" ? -1 : 0,
            age: 0,
            fired: false,
          };
      }
    }
    if (p.move === "johnnyCrossfire" && !mounted) {
      p.mode =
        variant === "up"
          ? "delayed"
          : variant === "forward"
            ? "direct"
            : variant === "back"
              ? "opposed"
              : "portal";
      const point = preparedPoint(f, variant === "up");
      addSpatialExit(f, point.x, point.y, "crossfire");
      if (p.mode === "opposed") {
        const behind = (point.x - f.opponent!.x) * f.facing > 0;
        const x = Math.max(
          55,
          Math.min(
            1225,
            behind ? f.x + 110 * f.facing : point.x + 140 * f.facing,
          ),
        );
        addSpatialExit(f, x, mainFloorHeight(m.arena, x) - 55, "crossfire");
      }
    }
  }
  const released = (index: number, at: number, cb: () => void) => {
    if (tick >= at && !p.fired.includes(index)) {
      p.fired.push(index);
      cb();
    }
  };
  const origin = {
    x: f.x + f.facing * (mounted ? 50 : 36),
    y: f.y - (mounted ? 145 : 51),
  };
  if (p.move === "johnnyNailBullet")
    released(0, 12, () => {
      if (mounted)
        emitJohnnyNail(f, {
          move: p.move,
          cast: s.cast,
          ...origin,
          previousX: origin.x,
          previousY: origin.y,
          ...mountedNailVector(f, origin.x, origin.y, 13),
          direction: f.facing,
          life: 65,
        });
      else fire(f, p.move, origin.x, origin.y, f.facing, s.aim, 13);
    });
  if (p.move === "johnnyNailBarrage") {
    const times = johnnyBarrageTimes(p.mode);
    times.forEach((at, i) =>
      released(i, at, () => {
        if (mounted)
          emitJohnnyNail(f, {
            move: p.move,
            cast: s.cast,
            ...origin,
            previousX: origin.x,
            previousY: origin.y,
            ...mountedNailVector(
              f,
              origin.x,
              origin.y,
              p.mode === "stagger" && i === 1 ? 8 : 13,
            ),
            direction: f.facing,
            life: 65,
          });
        else
          fire(
            f,
            p.move,
            origin.x,
            origin.y,
            f.facing,
            p.mode === "spread" ? i - 1 : s.aim,
            p.mode === "stagger" && i === 1 ? 8 : 13,
          );
      }),
    );
  }
  if (p.move === "johnnyGoldenDrill")
    released(0, 27, () => {
      if (mounted)
        emitJohnnyNail(f, {
          move: p.move,
          cast: s.cast,
          kind: "drill",
          ...origin,
          previousX: origin.x,
          previousY: origin.y,
          ...mountedNailVector(f, origin.x, origin.y, 18),
          direction: f.facing,
          life: 65,
        });
      else
        fire(
          f,
          p.move,
          origin.x,
          origin.y,
          f.facing,
          s.tactics.transfer?.property === "angle" ? -1 : 0,
          18,
          "drill",
        );
    });
  if (p.move === "johnnyTrackingHole" && p.mode !== "reactivate")
    released(0, 22, () => {
      const nail = redirectableNail(f);
      if (nail) {
        s.shots = s.shots.filter((n) => n.id !== nail.id);
        s.tactics.recent = s.tactics.recent.filter(
          (n) => n.nail.id !== nail.id,
        );
        const v = johnnyAimVector(f.facing, 11, 1);
        s.shots.push({
          ...nail,
          cast: s.cast,
          move: p.move,
          kind: "holeSeed",
          redirected: true,
          pierced: false,
          x: origin.x,
          y: origin.y,
          previousX: origin.x,
          previousY: origin.y,
          ...v,
          direction: f.facing,
          life: 65,
        });
        s.tactics.redirects++;
      } else fire(f, p.move, origin.x, origin.y, f.facing, 1, 11, "holeSeed");
    });
  if (q.remote) {
    const r = q.remote;
    r.age++;
    if (tick < 24) r.aim = f.input.up ? 1 : f.input.down ? -1 : r.aim;
    released(0, 28, () => {
      r.fired = fire(
        f,
        p.move,
        r.x + 26 * r.direction,
        r.y,
        r.direction,
        r.aim,
        13,
        "wormhole",
      );
    });
  }
  if (p.move === "johnnyCrossfire" && !mounted) {
    const exits = q.exits.filter((e) => e.source === "crossfire"),
      e = exits[0];
    const remote = (i: number) => {
      const out = exits[i] ?? e;
      if (out)
        fire(
          f,
          p.move,
          out.x,
          out.y,
          out.direction,
          out.y < f.y - 100 ? 1 : 0,
          13,
          "crossfire",
        );
    };
    if (p.mode === "direct") {
      released(0, 25, () =>
        fire(f, p.move, origin.x, origin.y, f.facing, 0, 13),
      );
      released(1, 45, () => remote(0));
    } else if (p.mode === "delayed") released(0, 43, () => remote(0));
    else {
      released(0, 25, () => remote(0));
      if (p.mode === "opposed") released(1, 47, () => remote(1));
    }
  }
}
/** Holes are physical, finite surface hazards. Residual Golden Rectangle holes must be armed manually. */
export function stepJohnnyFieldObjects(f: Fighter, m: Match) {
  const s = f.johnny!,
    q = s.field;
  q.exits = q.exits.filter((e) => {
    e.age++;
    return (
      --e.life > 0 &&
      hasMainFloor(m.arena, e.x) &&
      !johnnySolid(m, { x: e.x - 12, y: e.y - 20, w: 24, h: 40 })
    );
  });
  s.powers.holes = s.powers.holes.filter((h) => {
    h.age++;
    h.life--;
    if (h.life <= 0 || !hasMainFloor(m.arena, h.x)) return false;
    h.mode ??= "advance";
    h.armed ??= true;
    h.ready ??= false;
    h.turns ??= 0;
    h.contacts ??= [];
    const old = h.x;
    if (h.age >= 18 && h.life > 18 && h.mode !== "park" && !h.ready) {
      // At most one coarse correction; jumping and crossing the hole remain useful.
      if (
        h.mode === "advance" &&
        h.age === 42 &&
        h.turns < 1 &&
        Math.abs(f.opponent!.x - h.x) < 160
      ) {
        h.direction = Math.sign(f.opponent!.x - h.x) || h.direction;
        h.turns++;
      }
      const next = h.x + h.direction * 2.4;
      const floor = mainFloorHeight(m.arena, next);
      if (
        next < 45 ||
        next > 1235 ||
        Math.abs(next - h.origin) > 260 ||
        !hasMainFloor(m.arena, next) ||
        Math.abs(floor - h.y) > 14 ||
        johnnySolid(m, {
          x: Math.min(old, next) - 12,
          y: floor - 24,
          w: Math.abs(next - old) + 24,
          h: 25,
        })
      )
        h.mode = "park";
      else {
        h.x = Math.round(next * 256) / 256;
        h.y = floor;
      }
    }
    if (
      h.armed &&
      h.age >= 24 &&
      h.life > 18 &&
      !h.contacts.length &&
      !h.ready
    ) {
      const box = {
        x: Math.min(old, h.x) - 19,
        y: h.y - 24,
        w: Math.abs(h.x - old) + 38,
        h: 26,
      };
      const move: Move = {
        startup: 0,
        active: 1,
        recovery: 0,
        damage: 20,
        stun: 15,
        blockstun: 10,
        push: 5,
        launch: 0,
        rank: 2,
        level: "mid",
        box,
        cancels: [],
        hitstop: 3,
        kind: "johnnyNail",
      };
      if (
        m.applyCompanionContact(
          f,
          move,
          `johnnyFieldHole:${h.id}`,
          box,
          h.direction,
        )
      )
        h.contacts.push(f.opponent!.id);
    }
    return !johnnySolid(m, { x: h.x - 10, y: h.y - 18, w: 20, h: 20 });
  });
}
export function residualJohnnySpin(f: Fighter, x: number, y: number) {
  f.johnny!.field.residual = { x, y, life: 100 };
  spawnTrackingHole(f, x, undefined, true);
}
