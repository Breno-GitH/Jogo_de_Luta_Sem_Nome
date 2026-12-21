import { johnnyAimVector } from "./johnny-combos";
import type { Fighter, Match } from "./combat";
import type { CharacterData, Move, Rect } from "./types";
import { hasMainFloor } from "./arena-layouts";
import { mainFloorHeight } from "./arena-terrain";
import { johnnySolid, safeJohnnyExit } from "./johnny-powers";
import { emitJohnnyNail } from "./johnny-ammo";
import { cancelJohnnyAssist } from "./johnny-assist";
import {johnnyMountedShotPose} from './johnny-mounted-shots';

export type MountedAction =
  | "jab"
  | "frontKick"
  | "rearKick"
  | "charge"
  | "lowShot"
  | "lowHoof"
  | "stomp"
  | "shot"
  | "barrage"
  | "precision"
  | "pursuit"
  | "evasion"
  | "crossfire"
  | "cavalry"
  | "tea"
  | "dismount"
  | null;
export interface JohnnyHorse {
  spin?: number;
  action: MountedAction;
  direction: number;
  turn: number;
  fromFacing: number;
  phase: "absent" | "approach" | "mounting" | "mounted" | "panic" | "leaving";
  x: number;
  y: number;
  facing: number;
  tick: number;
  remaining: number;
  cooldown: number;
  serial: number;
  hit: boolean;
  comboHits: number;
  lastCombo: number;
  fall: number;
  fallTotal?:number;
  castMounted: boolean;
  released: number[];
}
export function newJohnnyHorse(): JohnnyHorse {
  return {
    action: null,
    direction: 1,
    turn: 0,
    fromFacing: 1,
    phase: "absent",
    x: 0,
    y: 580,
    facing: 1,
    tick: 0,
    remaining: 0,
    cooldown: 0,
    serial: 0,
    hit: false,
    comboHits: 0,
    lastCombo: 0,
    fall: 0,
    castMounted: false,
    released: [],
  };
}
export const johnnyMounted = (f: Fighter) =>
  f.johnny?.horse?.phase === "mounted";
export function johnnyStageMoving(m: Match) {
  const a = m.arena;
  return !!(
    a.transition ||
    a.god?.transition ||
    a.dojo?.transition ||
    a.cairo?.travel ||
    a.ben?.lift ||
    a.anteiku?.travel ||
    a.budokai?.sequence
  );
}
export function canJohnnyMount(f: Fighter) {
  const h = f.johnny!.horse,
    m = f.match!;
  if (!m) return false;
  if (johnnyMounted(f)) return true;
  if (
    h.phase !== "absent" ||
    h.cooldown ||
    h.fall ||
    f.airborne ||
    f.x < 110 ||
    f.x > 1170 ||
    johnnyStageMoving(m)
  )
    return false;
  const edge = f.facing === 1 ? 60 : 1220,
    steps = Math.ceil(Math.abs(f.x - edge) / 30);
  for (let i = 0; i <= steps; i++) {
    const x = edge + ((f.x - edge) * i) / Math.max(1, steps);
    if (
      !hasMainFloor(m.arena, x) ||
      johnnySolid(m, {
        x: x - 45,
        y: mainFloorHeight(m.arena, x) - 115,
        w: 90,
        h: 110,
      })
    )
      return false;
  }
  return true;
}
export function beginJohnnyHorse(f: Fighter, id: string) {
  const h = f.johnny!.horse;
  h.castMounted = johnnyMounted(f);
  h.released = [];
  h.action = h.castMounted
    ? mountedAction(id, f.input.direction === -f.facing && !f.input.down)
    : null;
  h.direction = f.input.direction || -f.facing;
  if (h.castMounted && id === "johnnyTea") {
    leaveJohnnyHorse(f, false);
    return;
  }
  if (id !== "johnnySlowDancer") return;
  if (h.phase === "mounted") {
    leaveJohnnyHorse(f, false);
    return;
  }
  Object.assign(h, {
    phase: "approach",
    x: f.facing === 1 ? -145 : 1425,
    y: f.groundY,
    facing: f.facing,
    tick: 0,
    remaining: 300,
    cooldown: 900,
    serial: h.serial + 1,
    hit: false,
    comboHits: 0,
    lastCombo: 0,
    fall: 0,
  });
}
/** Idempotent removal changes neither the victim's stun nor received velocity/health/combo. */
export function cleanupJohnnyHorse(f: Fighter) {
  const h = f.johnny?.horse;
  if (!h) return;
  h.phase = "absent";
  h.remaining = 0;
  h.spin=0;
  h.fall = 0;
  delete h.fallTotal;
  h.castMounted = false;
  h.released = [];
  h.comboHits = 0;
  h.action = null;
  h.turn = 0;
}
export function dismountJohnnyHorse(f:Fighter,duration=24){leaveJohnnyHorse(f,false,duration);}
function leaveJohnnyHorse(f: Fighter, panic: boolean,duration=24) {
  const h = f.johnny!.horse;
  if (h.phase !== "mounted") return;
  Object.assign(h, {
    phase: panic ? "panic" : "leaving",
    x: f.x,
    y: f.groundY,
    facing: h.facing,
    tick: 0,
    remaining: 0,
    fall: duration,
    fallTotal:duration,
    hit: false,
  });
}
/** Called only from confirmed damage records, never from animation callbacks. */
export function johnnyReceivedHit(
  m: Match,
  f: Fighter,
  damage: number,
  blocked: boolean,
) {
  const h = f.johnny?.horse;
  if (
    !h ||
    h.phase !== "mounted" ||
    blocked ||
    damage <= 0 ||
    f.health <= 0 ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m)
  )
    return;
  h.comboHits = f.combo <= h.lastCombo ? 1 : h.comboHits + 1;
  h.lastCombo = f.combo;
  if (h.comboHits >= 2) leaveJohnnyHorse(f, true);
}
const movementCache = new WeakMap<CharacterData, CharacterData>();
export function johnnyHorseMovement(data: CharacterData) {
  let result = movementCache.get(data);
  if (!result) {
    result = {
      ...data,
      speed: 5.1,
      locomotion: {
        ...data.locomotion!,
        backSpeed: 3.6,
        dashForward: Array(12).fill(9),
        backdash: Array(12).fill(6.2),
      },
    };
    movementCache.set(data, result);
  }
  return result;
}
const physical = (
  startup: number,
  active: number,
  recovery: number,
  damage: number,
  box: Rect,
  level = "mid",
  launch = 0,
): Move => ({
  startup,
  active,
  recovery,
  damage,
  box,
  level,
  launch,
  stun: damage > 50 ? 25 : 19,
  blockstun: damage > 50 ? 15 : 11,
  push: damage > 50 ? 9 : 4,
  rank: damage > 50 ? 3 : damage > 35 ? 2 : 1,
  cancels: ["special"],
  hitstop: damage > 50 ? 7 : 4,
});
const gun: Move = {
  ...physical(10, 1, 22, 32, { x: 0, y: 0, w: 0, h: 0 }),
  cancels: [],
};
const normals = {
  jab: physical(8, 4, 16, 26, { x: 42, y: -163, w: 72, h: 55 }),
  frontKick: physical(
    15,
    6,
    25,
    49,
    { x: 48, y: -124, w: 106, h: 108 },
    "mid",
    -4,
  ),
  rearKick: physical(
    17,
    5,
    27,
    55,
    { x: -147, y: -103, w: 108, h: 89 },
    "mid",
    -4,
  ),
  charge: {
    ...physical(18, 8, 28, 68, { x: 45, y: -108, w: 100, h: 99 }, "mid", -4),
    drive: { from: 10, to: 27, speed: 7.2 },
  },
  lowShot: gun,
  lowHoof: physical(13, 5, 22, 40, { x: 38, y: -39, w: 110, h: 34 }, "low"),
  stomp: physical(24, 6, 32, 64, { x: 28, y: -82, w: 128, h: 77 }, "mid", -5),
};
const dismount: Move = {
  ...physical(0, 1, 24, 0, { x: 0, y: 0, w: 0, h: 0 }),
  special: "johnny",
  cost: 0,
  cancels: [],
};
export function mountedAction(id: string, rear = false): MountedAction {
  if (/^(stand|crouch|air)_/.test(id))
    return id === "crouch_light"
      ? "lowShot"
      : id === "crouch_medium"
        ? "lowHoof"
        : id === "crouch_heavy"
          ? "stomp"
          : id.endsWith("light")
            ? "jab"
            : id.endsWith("medium")
              ? rear
                ? "rearKick"
                : "frontKick"
              : "charge";
  return (
    (
      {
        johnnyNailBullet: "shot",
        johnnyNailBarrage: "barrage",
        johnnyGoldenDrill: "precision",
        johnnyTrackingHole: "pursuit",
        johnnyWormhole: "evasion",
        johnnyCrossfire: "crossfire",
        johnnyGoldenTandem: "cavalry",
        johnnyTea: "tea",
        johnnySlowDancer: "dismount",
      } as Record<string, MountedAction>
    )[id] ?? null
  );
}
export function mountedJohnnyAttack(id: string, rear = false) {
  const action = mountedAction(id, rear);
  return action && action in normals
    ? normals[action as keyof typeof normals]
    : undefined;
}
export function johnnyHorseMove(f: Fighter, id: string) {
  const h = f.johnny?.horse;
  if (!h) return;
  if (
    id === "johnnySlowDancer" &&
    (johnnyMounted(f) ||
      (h.castMounted && f.state === "attack" && f.moveId === id))
  )
    return dismount;
  if (!johnnyMounted(f) && !(h.castMounted && f.state === "attack")) return;
  const rear =
    h.castMounted && f.state === "attack" && f.moveId === id
      ? h.action === "rearKick"
      : f.input.direction === -f.facing && !f.input.down;
  return mountedJohnnyAttack(id, rear);
}
export function johnnyHorseNailCost(f: Fighter, id: string) {
  return johnnyMounted(f) && mountedJohnnyAttack(id)
    ? id === "crouch_light"
      ? 1
      : 0
    : undefined;
}
/** Mounted motion remains physical; no invulnerability and no body or obstacle bypass. */
export function driveJohnnyHorse(f: Fighter) {
  if (!johnnyMounted(f) || f.state !== "attack") return;
  const h = f.johnny!.horse,
    t = f.johnny!.arsenal.spatial.upper?.mounted?f.johnny!.arsenal.spatial.upper.age:f.stateFrame;
  if (h.action === "evasion")
    f.vx =
      t >= 10 && t < 24 ? safeJohnnyExit(f, f.x + h.direction * 6) - f.x : 0;
  else if (
    ["shot", "barrage", "precision", "pursuit", "crossfire"].includes(
      h.action ?? "",
    )
  ) {
    const speed =
      t > 7 && t < 40
        ? f.input.direction * (h.action === "precision" ? 1.4 : 2.8)
        : 0;
    f.vx = safeJohnnyExit(f, f.x + speed) - f.x;
  } else if(h.action==='cavalry'){
    f.vx=safeJohnnyExit(f,f.x+f.input.direction*2.5)-f.x;
  } else if (h.action === "charge") {
    const speed =
      t >= f.move!.drive!.from && t < f.move!.drive!.to && !f.connected
        ? f.facing * f.move!.drive!.speed
        : 0;
    f.vx = safeJohnnyExit(f, f.x + speed) - f.x;
  }
}
/** Aim once from the elevated fingertip; the nail never homes after release. */
export function mountedNailVector(
  f: Fighter,
  x: number,
  y: number,
  speed = 14,
) {
  if(f.johnny?.aim) return johnnyAimVector(f.facing,speed,f.johnny.aim);
  const box = f.opponent!.hurtbox(),
    dx = Math.max(60, (box.x + box.w / 2 - x) * f.facing),
    dy = box.y + box.h / 2 - y,
    angle = Math.max(-0.4, Math.min(1.1, Math.atan2(dy, dx)));
  return {
    vx: Math.round(Math.cos(angle) * speed * f.facing * 256) / 256,
    vy: Math.round(Math.sin(angle) * speed * 256) / 256,
  };
}
export function johnnyHorseHurtboxes(f: Fighter): Rect[] | undefined {
  const h = f.johnny?.horse;
  if (!h) return;
  if (h.phase === "mounted"){
    const shot=johnnyMountedShotPose(f);
    return [
      { x: f.x - 65, y: f.y - 117, w: 130, h: 112 },
      { x: f.x - 30, y: f.y - 194, w: 60, h: 100 },
      ...(shot&&shot.frame>=2&&shot.frame<=3?[{x:Math.min(f.x,shot.hand.x)-8,y:Math.min(f.y-149,shot.hand.y)-8,w:Math.abs(f.x-shot.hand.x)+16,h:Math.abs(f.y-149-shot.hand.y)+16}]:[]),
    ];
  }
  if (h.fall)
    return [{ x: f.x - 35, y: f.y - 74 - (85 * h.fall) / (h.fallTotal??24), w: 70, h: 70 }];
}
export function stepJohnnyHorse(f: Fighter, m: Match) {
  const s = f.johnny!,
    h = s.horse;
  if (h.cooldown > 0) h.cooldown--;
  if (h.fall > 0) h.fall--;
  if (h.phase === "absent") return;
  if (
    f.health <= 0 ||
    m.phase !== "fight" ||
    m.capture ||
    m.cinematicActive ||
    johnnyStageMoving(m)
  ) {
    cleanupJohnnyHorse(f);
    return;
  }
  h.tick++;
  if (h.phase === "approach" || h.phase === "mounting") {
    if (f.state !== "attack" || f.moveId !== "johnnySlowDancer") {
      h.phase = "leaving";
      h.tick = 0;
      h.facing *= -1;
      return;
    }
    f.vx = 0;
    h.y = f.groundY;
    if (h.phase === "approach") {
      const previous=h.x;
      h.x += (f.x-h.x)/Math.max(1,27-h.tick);
      const volume={x:Math.min(previous,h.x)-62,y:h.y-110,w:Math.abs(h.x-previous)+124,h:106};
      if(!h.hit && h.tick>=12 && !johnnySolid(m,volume))
        h.hit=!!m.applyCompanionContact(f,{startup:0,active:1,recovery:0,damage:46,stun:20,blockstun:12,
          push:18,launch:-3,rank:2,level:"mid",box:volume,cancels:[],hitstop:5},
          `johnnyHorse:entry:${h.serial}`,volume,h.facing);
      if (Math.abs(h.x - f.x) < 1) {
        h.phase = "mounting";
        h.tick = 0;
      }
    } else if (h.tick >= 16) {
      h.phase = "mounted";
      h.tick = 0;
      h.x = f.x;
      h.y = f.y;
      f.setState("idle");
      f.vx = 0;
    }
    if (h.tick > 100) {
      h.phase = "leaving";
      h.tick = 0;
      h.facing *= -1;
    }
    return;
  }
  if (h.phase === "mounted") {
    h.spin=Math.min(180,(h.spin??0)+Math.min(12,Math.abs(f.x-h.x)));
    h.x = f.x;
    h.y = f.y;
    if (h.facing !== f.facing) {
      h.fromFacing = h.facing;
      h.turn = 10;
    }
    if (h.turn) h.turn--;
    h.facing = f.facing;
    if (
      f.combo === 0 ||
      (!["hitstun", "blockstun"].includes(f.state) && f.controlFrames > 2)
    ) {
      h.comboHits = 0;
      h.lastCombo = 0;
    }
    if (--h.remaining <= 0) {
      // A departing horse cannot leave a rider's active hoof/charge hitbox behind.
      if (
        f.state === "attack" &&
        !["johnnyTea", "johnnySlowDancer"].includes(f.moveId)
      ) {
        f.setState("throwRecover");
        f.vx = 0;
        f.buffer.clear();
        if (s.assist.riding && !s.assist.launched) cancelJohnnyAssist(f);
      }
      leaveJohnnyHorse(f, false);
      return;
    }
    if (
      f.state === "attack" &&
      h.castMounted &&
      mountedJohnnyAttack(f.moveId)
    ) {
      if (
        f.moveId === "crouch_light" &&
        f.stateFrame >= 10 &&
        !h.released.includes(0)
      ) {
        h.released.push(0);
        const x = f.x + 60 * f.facing,
          y = f.y - 140;
        emitJohnnyNail(f, {
          cast: s.cast,
          move: f.moveId,
          variant: "mounted",
          low: true,
          x,
          y,
          previousX: x,
          previousY: y,
          vx: 10.5 * f.facing,
          vy: 8.5,
          life: 38,
          direction: f.facing,
        });
      }
    }
    return;
  }
  // Panic visibly warns before movement/contact; the opponent can jump, block or move away.
  const panic = h.phase === "panic";
  if (panic && h.tick <= 10) return;
  const previous = h.x,
    speed = panic ? 12.5 : 9;
  h.x += h.facing * speed;
  h.y = mainFloorHeight(m.arena, Math.max(0, Math.min(1280, h.x)));
  const volume = {
    x: Math.min(previous, h.x) - 57,
    y: h.y - 97,
    w: Math.abs(h.x - previous) + 114,
    h: 92,
  };
  if (
    h.x > -120 &&
    h.x < 1400 &&
    (!hasMainFloor(m.arena, h.x) || johnnySolid(m, volume))
  ) {
    h.facing *= -1;
    h.x = previous;
    h.phase = "leaving";
  } else if (panic && !h.hit) {
    const hit = m.applyCompanionContact(
      f,
      {
        startup: 0,
        active: 1,
        recovery: 0,
        damage: 14,
        stun: 9,
        blockstun: 6,
        push: 3,
        launch: 0,
        level: "mid",
        rank: 1,
        cancels: [],
        box: volume,
        hitstop: 3,
      },
      `johnnyHorse:${h.serial}`,
      volume,
      h.facing,
    );
    if (hit) h.hit = true;
  }
  if (h.x < -160 || h.x > 1440 || h.tick > 180) {
    h.phase = "absent";
    h.remaining = 0;
  }
}

