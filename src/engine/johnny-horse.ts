import type { Fighter, Match } from "./combat";
import type { CharacterData, Move, Rect } from "./types";
import { hasMainFloor } from "./arena-layouts";
import { mainFloorHeight } from "./arena-terrain";
import { johnnySolid } from "./johnny-powers";

export interface JohnnyHorse {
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
  castMounted: boolean;
  released: number[];
}
export function newJohnnyHorse(): JohnnyHorse {
  return {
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
    Math.abs(f.opponent!.x - f.x) < 175 ||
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
  h.fall = 0;
  h.castMounted = false;
  h.released = [];
  h.comboHits = 0;
}
function leaveJohnnyHorse(f: Fighter, panic: boolean) {
  const h = f.johnny!.horse;
  if (h.phase !== "mounted") return;
  Object.assign(h, {
    phase: panic ? "panic" : "leaving",
    x: f.x,
    y: f.groundY,
    facing: h.facing,
    tick: 0,
    remaining: 0,
    fall: 24,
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
const gun = (rank: 1 | 2): Move => ({
  startup: rank === 1 ? 10 : 18,
  active: rank === 1 ? 1 : 8,
  recovery: rank === 1 ? 18 : 27,
  damage: rank === 1 ? 32 : 27,
  stun: 18,
  blockstun: 11,
  push: 5,
  launch: 0,
  rank,
  level: "mid",
  cancels: [],
  box: { x: 0, y: 0, w: 0, h: 0 },
  hitstop: 4,
});
const mountedLight = gun(1),
  mountedMedium = gun(2);
const mountedHeavy: Move = {
  startup: 18,
  active: 8,
  recovery: 28,
  damage: 68,
  stun: 24,
  blockstun: 15,
  push: 9,
  launch: -4,
  rank: 3,
  level: "mid",
  cancels: [],
  box: { x: 38, y: -101, w: 72, h: 88 },
  drive: { from: 8, to: 26, speed: 7.2 },
  hitstop: 7,
};
const dismount: Move = {
  startup: 0,
  active: 1,
  recovery: 24,
  damage: 0,
  stun: 0,
  blockstun: 0,
  push: 0,
  launch: 0,
  rank: 1,
  level: "mid",
  cancels: [],
  box: { x: 0, y: 0, w: 0, h: 0 },
  special: "johnny",
  cost: 0,
};
export function mountedJohnnyAttack(id: string) {
  if (!/^(stand|crouch|air)_/.test(id)) return;
  return id.endsWith("light")
    ? mountedLight
    : id.endsWith("medium")
      ? mountedMedium
      : mountedHeavy;
}
export function johnnyHorseMove(f: Fighter, id: string) {
  if (
    id === "johnnySlowDancer" &&
    (johnnyMounted(f) ||
      (f.johnny?.horse.castMounted && f.state === "attack" && f.moveId === id))
  )
    return dismount;
  if (
    !johnnyMounted(f) &&
    !(f.johnny?.horse.castMounted && f.state === "attack")
  )
    return;
  return mountedJohnnyAttack(id);
}
export function johnnyHorseNailCost(f: Fighter, id: string) {
  return johnnyMounted(f) && mountedJohnnyAttack(id)
    ? id.endsWith("light")
      ? 1
      : id.endsWith("medium")
        ? 2
        : 0
    : undefined;
}
/** Aim once from the elevated fingertip; the nail never homes after release. */
export function mountedNailVector(
  f: Fighter,
  x: number,
  y: number,
  speed = 14,
) {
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
  if (h.phase === "mounted")
    return [
      { x: f.x - 65, y: f.y - 117, w: 130, h: 112 },
      { x: f.x - 30, y: f.y - 194, w: 60, h: 100 },
    ];
  if (h.fall)
    return [{ x: f.x - 35, y: f.y - 74 - (85 * h.fall) / 24, w: 70, h: 70 }];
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
      h.x += Math.max(-19, Math.min(19, f.x - h.x));
      if (Math.abs(h.x - f.x) < 1) {
        h.phase = "mounting";
        h.tick = 0;
      }
    } else if (h.tick >= 24) {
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
    h.x = f.x;
    h.y = f.y;
    h.facing = f.facing;
    if (
      f.combo === 0 ||
      (!["hitstun", "blockstun"].includes(f.state) && f.controlFrames > 2)
    ) {
      h.comboHits = 0;
      h.lastCombo = 0;
    }
    if (--h.remaining <= 0) {
      leaveJohnnyHorse(f, false);
      return;
    }
    if (
      f.state === "attack" &&
      h.castMounted &&
      mountedJohnnyAttack(f.moveId)
    ) {
      const release = f.moveId.endsWith("light")
        ? [10]
        : f.moveId.endsWith("medium")
          ? [18, 25]
          : [];
      release.forEach((at, i) => {
        if (f.stateFrame >= at && !h.released.includes(i)) {
          h.released.push(i);
          const x = f.x + 50 * f.facing,
            y = f.y - 145;
          s.shots.push({
            id: s.cast * 10 + i,
            cast: s.cast,
            move: f.moveId,
            variant: "mounted",
            x,
            y,
            previousX: x,
            ...mountedNailVector(f, x, y),
            life: 38,
            direction: f.facing,
          });
        }
      });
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
