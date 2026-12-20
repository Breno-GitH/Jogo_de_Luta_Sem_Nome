import {
  newJohnnyNetwork,
  beginJohnnyNetwork,
  clearJohnnyNetwork,
  inputJohnnyNetwork,
  stepJohnnyNetwork,
  type JohnnyNetwork,
} from "./johnny-network";
import {arsenalMoves} from './johnny-arsenal';
import {preparedArsenalPoint} from './johnny-spatial-arsenal';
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
  role?: "front" | "sky" | "reverse" | "low";
  signal?: "idle" | "feint" | "warning" | "firing";
  signalTick?: number;
  motion?:{surface:'ground';direction:number;speed:number;travel:number;originX:number;stopped:boolean};
}
export interface JohnnyField {
  network: JohnnyNetwork;
  serial: number;
  plan: null | {
    cast: number;
    move: string;
    age: number;
    delay: number;
    selected: boolean;
    mode: string;
    fired: number[];
    followAt?: number;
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
    part?: "hand" | "torso";
  };
  residual: null | { x: number; y: number; life: number };
  hunt: null | { age:number; pending:{id:number;at:number}[] };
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
  network: newJohnnyNetwork(),
  serial: 0,
  plan: null,
  exits: [],
  remote: null,
  residual: null,
  hunt: null,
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
    ? [9, 21, 99]
    : mode === "spread"
      ? [9, 21, 99]
      : [9, 21, 99];
export function beginJohnnyField(f: Fighter, move: string) {
  const s = f.johnny!,
    q = s.field;
  if(arsenalMoves.has(move)){q.plan=null;q.remote=null;return;}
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
  beginJohnnyNetwork(f, move);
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
  clearJohnnyNetwork(f);
  q.plan = null;
  q.remote = null;
  q.exits = [];
  q.residual = null;
  q.lesson = null;
  q.hunt=null;
  q.ballBank = false;
}
export function addSpatialExit(
  f: Fighter,
  x: number,
  y: number,
  source: SpatialExit["source"],
  direction?: number,
  range=520,
) {
  const q = f.johnny!.field;
  if (!validJohnnyPortal(f, x, y, range)) return;
  const e: SpatialExit = {
    id: ++q.serial,
    x,
    y,
    direction: direction ?? (x > f.opponent!.x ? -1 : 1),
    age: 0,
    life: 160,
    source,
  };
  if (q.exits.length >= 4) q.exits.shift();
  q.exits.push(e);
  return e;
}
export function preparedPoint(f: Fighter, high = false) {
  const prepared=preparedArsenalPoint(f);
  if(prepared)return {...prepared,y:prepared.y-(high?115:0)};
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
  if (johnnyInterrupted(f)) {
    clearJohnnyNetwork(f); q.remote=null; return false;
  }
  if (f.match?.cinematicActive || f.match?.capture)
    return false;
  if (inputJohnnyNetwork(f, input)) return true;
  if (q.residual && input.down && input.pressed.includes("heavy")) {
    const h = s.powers.holes.find(h => h.ready && Math.abs(h.x-q.residual!.x)<2);
    if (h && !h.contacts?.length) {
      h.ready=false; h.armed=true; h.mode="park"; h.age=12;
      h.landing=true; h.warning=12;
      q.residual=null; f.buffer.consume("heavy"); return true;
    }
  }
  const plan = q.plan;
  if(plan?.move==="johnnyTrackingHole" && f.moveId===plan.move && f.state==="attack" && f.stateFrame>=4 && f.stateFrame<=15){
    if(input.pressed.includes("medium") && s.powers.holes.length>=2){
      q.hunt={age:0,pending:s.powers.holes.filter(h=>!h.contacts?.length).map((h,i)=>({id:h.id,at:12+i*20}))};
      for(const h of s.powers.holes){h.armed=false;h.ready=true;h.mode="park";}
      plan.mode="reactivate";plan.selected=true;f.buffer.consume("medium");return true;
    }
    if(input.pressed.includes("heavy") && s.powers.holes.length){
      const h=s.powers.holes[q.serial++%s.powers.holes.length];
      if(!h.contacts?.length){h.landing=true;h.warning=12;h.armed=true;h.ready=false;h.mode="park";h.age=12;
        plan.mode="reactivate";plan.selected=true;f.buffer.consume("heavy");return true;}
    }
  }
  if (plan?.move === "johnnyNailBullet" && f.moveId === plan.move && f.state === "attack" &&
      plan.fired.includes(0) && !plan.followAt && !plan.fired.includes(1) &&
      f.stateFrame >= 10 && f.stateFrame <= 18 && input.pressed.includes("light") && s.nails > 0) {
    // One fresh press buys a second aimed shot; holding J never repeats it.
    plan.followAt = f.stateFrame + 3;
    s.aim = input.up ? input.direction===f.facing?-2:input.direction===-f.facing?-3:-1 : input.down ? 1 : 0;
    f.buffer.consume("light");
    return true;
  }
  if (
    f.state === "attack" &&
    [
      "johnnyNailBullet",
      "johnnyNailBarrage",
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
      b.returnVia = {
        x: Math.max(50, Math.min(1230, b.x + f.facing * 95)),
        y: f.groundY - (input.up ? 170 : input.down ? 25 : 75),
      };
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
    if (
      button &&
      f.state === "attack" &&
      f.moveId === "johnnyGoldenTandem" &&
      f.stateFrame >= 3 &&
      f.stateFrame <= 16
    ) {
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
            ? input.up
              ? "launcher"
              : input.down
              ? "guard"
              : "spiral"
            : input.up
              ? "mark"
              : input.direction === -f.facing
                ? "recoil"
                : input.down
                  ? "muscle"
                  : "recoil";
      q.ballBank = kind === "double" && !!input.up;
      const selecting =
        !a.launched &&
        !a.releases.length &&
        (a.phase === "enter" || a.tick < 10);
      if ((kind!=="guard" || selecting || f.meter>=8) && continueJohnnyAssist(f, kind)) {
        if(kind==="guard"&&!selecting) f.meter-=8;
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
    clearJohnnyNetwork(f);
    q.plan = null;
    q.remote = null;
    q.lesson = null;
    return;
  }
  stepJohnnyNetwork(f);
  if (!p || f.state !== "attack" || p.cast !== s.cast || p.move !== f.moveId) {
    q.remote = null;
    return;
  }
  p.age++;
  if (
    p.move === "johnnyCrossfire" ||
    (p.move === "johnnyWormhole" && !johnnyMounted(f))
  )
    return;
  const mounted = johnnyMounted(f),
    tick = f.stateFrame,
    variant = s.tactics.variant;
  if (tick <= 10) {
    if (f.input.up) s.aim = f.input.direction===f.facing?-2:f.input.direction===-f.facing?-3:-1;
    else if (f.input.down) s.aim = 1;
  }
  if (!p.selected && tick >= 8) {
    p.selected = true;
    if (p.move === "johnnyNailBarrage")
      p.mode =
        variant === "up" ? "spread" : variant === "back" ? "stagger" : "focus";
    if (p.move === "johnnyNailBarrage" && s.assist.phase !== "absent")
      s.assist.delay = p.mode === "stagger" ? 14 : 0;
    if (p.move === "johnnyTrackingHole" && s.powers.holes.length &&
        !(f.input.nailHeld && s.nails > 0 && s.powers.holes.length < 3)) {
      // Repeated commands advance through the prepared network, never renew its life/contacts.
      const index = q.serial % s.powers.holes.length;
      const h = s.powers.holes[index];
      q.serial++;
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
      h.speed = variant === "forward" ? 4.8 : 3.1;
      h.age = Math.max(h.age, 12);
      p.mode = "reactivate";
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
    released(0, 7, () => {
      if (mounted)
        emitJohnnyNail(f, {
          move: p.move,
          cast: s.cast,
          ...origin,
          previousX: origin.x,
          previousY: origin.y,
          ...mountedNailVector(f, origin.x, origin.y, 17),
          direction: f.facing,
          life: 65,
        });
      else fire(f, p.move, origin.x, origin.y, f.facing, s.aim, 17);
    });
  if (p.move === "johnnyNailBullet" && p.followAt)
    released(1, p.followAt, () => {
      fire(f, p.move, origin.x, origin.y, f.facing, s.aim, 17);
      // The second release has its own visible recovery, never a free recovery cancel.
      f.stateFrame = 8;
    });
  if(p.move==="johnnyNailBarrage" && q.network.crossing?.count===1 && p.fired.includes(0) && tick===13) f.stateFrame=27;
  if (p.move === "johnnyNailBarrage") {
    const times = johnnyBarrageTimes(p.mode);
    times.forEach((at, i) =>
      released(i, at, () => {
        if (i >= (q.network.crossing?.count ?? 2)) return;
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
            p.mode === "spread" ? (i === 0 ? -1 : 0) : s.aim,
            p.mode === "stagger" && i === 1 ? 8 : 13,
          );
      }),
    );
  }
  if (p.move === "johnnyGoldenDrill")
    released(0, 17, () => {
      if (mounted)
        emitJohnnyNail(f, {
          move: p.move,
          cast: s.cast,
          kind: "drill",
          ...origin,
          previousX: origin.x,
          previousY: origin.y,
          ...mountedNailVector(f, origin.x, origin.y, 25),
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
          25,
          "drill",
        );
    });
  if (p.move === "johnnyTrackingHole" && p.mode !== "reactivate")
    released(0, 16, () => {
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
          life: Math.min(65,nail.life),
        });
        s.tactics.redirects++;
      } else fire(f, p.move, origin.x, origin.y, f.facing, 1, 11, "holeSeed");
    });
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
  if(q.hunt){q.hunt.age++;
    for(const pending of q.hunt.pending.filter(p=>p.at===q.hunt!.age)){
      const h=s.powers.holes.find(h=>h.id===pending.id);
      if(h&&!h.contacts?.length){h.ready=false;h.armed=true;h.mode="advance";h.age=12;h.warning=8;h.landing=false;}
    }
    if(q.hunt.age>70)q.hunt=null;
  }
  s.powers.holes = s.powers.holes.filter((h) => {
    h.age++;
    h.life--;
    if(h.warning && h.warning>0)h.warning--;
    if(h.landing && h.age>36){h.armed=false;h.ready=true;}
    if (h.life <= 0 || !hasMainFloor(m.arena, h.x)) return false;
    h.mode ??= "advance";
    h.armed ??= true;
    h.ready ??= false;
    h.turns ??= 0;
    h.contacts ??= [];
    const old = h.x;
    if (h.age >= 18 && h.life > 18 && h.mode !== "park" && !h.ready) {
      const next = h.x + h.direction * (h.speed ?? 2.4);
      const floor = mainFloorHeight(m.arena, next);
      if (
        next < 45 ||
        next > 1235 ||
        Math.abs(next - h.origin) > 380 ||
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
      h.armed && !h.warning &&
      h.age >= 24 &&
      h.life > 18 &&
      !h.contacts.length &&
      !h.ready
    ) {
      const box = {
        x: Math.min(old, h.x) - 19,
        y: h.y - (h.landing?145:24),
        w: Math.abs(h.x - old) + (h.landing?48:38),
        h: h.landing?147:26,
      };
      const move: Move = {
        startup: 0,
        active: 1,
        recovery: 0,
        damage: h.landing?45:39,
        stun: 22,
        blockstun: 10,
        push: 5,
        launch: h.landing?-6:0,
        rank: 2,
        level: h.landing?"mid":"low",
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
      ) {
        h.contacts.push(f.opponent!.id);
        h.life=Math.min(h.life,20);
      }
    }
    return !johnnySolid(m, { x: h.x - 10, y: h.y - 18, w: 20, h: 20 });
  });
}
export function residualJohnnySpin(
  f: Fighter,
  x: number,
  y: number,
  property?: string,
) {
  f.johnny!.field.residual = { x, y, life: 100 };
  const before = f.johnny!.powers.holes.length;
  spawnTrackingHole(f, x, undefined, true);
  if (property === "stabilize" && f.johnny!.powers.holes.length > before)
    f.johnny!.powers.holes.at(-1)!.life = 240;
}
