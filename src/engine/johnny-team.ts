import {stepJohnnyResonance} from "./johnny-resonance";
import {auditJohnnyDefense,stepJohnnyDefense} from './johnny-defense';
import {beginJohnnyGyroArsenal,newJohnnyGyroArsenal,stepJohnnyArsenalSkin} from './johnny-gyro-arsenal';
import {beginJohnnySpatialArsenal,stepJohnnySpatialArsenal,newJohnnySpatialArsenal} from './johnny-spatial-arsenal';
import {newJohnnyArsenal,beginJohnnyArsenal,stepJohnnyArsenal,clearJohnnyArsenal,type JohnnyArsenal} from './johnny-arsenal';
import {
  newJohnnyField,
  beginJohnnyField,
  clearJohnnyField,
  stepJohnnyFieldCast,
  stepJohnnyFieldObjects,
  type JohnnyField,
} from "./johnny-field";
import type { JohnnyScene } from "./johnny-scenes";
import { emitJohnnyNail, johnnyEntryNails } from "./johnny-ammo";
import {
  newJohnnyTactics,
  beginJohnnyTactics,
  stepJohnnyTactics,
  redirectableNail,
  type JohnnyTactics,
} from "./johnny-tactics";
import {
  newJohnnyAssist,
  stepJohnnyAssist,
  assistReady,
  cancelJohnnyAssist,
  type JohnnyAssist,
} from "./johnny-assist";
import {
  newJohnnyReload,
  beginJohnnyReload,
  type JohnnyReload,
} from "./johnny-reload";
import {
  newJohnnyCombo,
  stepJohnnyCombo,
  canJohnnyFollow,
  johnnyAimVector,
  type JohnnyCombo,
} from "./johnny-combos";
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
  arsenal?:{type:'deadEye'|'cannon';budget:number;power:number;radius:number;contest:number;lastPulse:string;holdVx:number;holdVy?:number;emergency?:boolean};
  curve?: { remaining: number; bend: number };
  clashes?: number;
  spinInteractions?: number;
  deflections?: number;
  networkPasses?: number;
  charged?: boolean;
  redirected?: boolean;
  low?: boolean;
  property?: import("./johnny-tactics").SpinProperty;
  propertySpent?: boolean;
  variant?: "mounted";
  cast?: number;
  kind?:
    | "nail"
    | "drill"
    | "holeSeed"
    | "crossfire"
    | "wormhole"
    | "infinite"
    | "self"
    | "mortarSeed";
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
  arsenal:JohnnyArsenal;
  field: JohnnyField;
  ammo: { serial: number; spent: number; emergency?: number; emergencyCast?: number };
  tactics: JohnnyTactics;
  cinema: JohnnyScene | null;
  impacts: { x: number; y: number; life: number; kind: string }[];
  lastSuper: null | {
    reason: string;
    damage: number;
    hits: number;
    clock: number;
    acts?: string[];
  };
  assist: JohnnyAssist;
  reload: JohnnyReload;
  combo: JohnnyCombo;
  prelude: null | {
    x: number;
    y: number;
    facing: number;
    tick: number;
    phase: "approach" | "exit";
  };
  horse: JohnnyHorse;
  powers: JohnnyPowers;
  nails: number;
  aim: number;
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
    arsenal:newJohnnyArsenal(),
    field: newJohnnyField(),
    ammo: { serial: 0, spent: 0 },
    tactics: newJohnnyTactics(),
    cinema: null,
    lastSuper: null,
    impacts: [],
    assist: newJohnnyAssist(),
    reload: newJohnnyReload(),
    combo: newJohnnyCombo(),
    prelude: null,
    horse: newJohnnyHorse(),
    powers: newJohnnyPowers(),
    nails: 10,
    aim: 0,
    cast: 0,
    released: false,
    teaCooldown: 0,
    healedThisRound: 0,
    gyro: {
      x: facing === 1 ? -100 : 1380,
      y: 580,
      facing,
      mode: "idle",
      tick: 0,
    },
    shots: [],
  };
}
export function canStartJohnny(f: Fighter, id: string) {
  const s = f.johnny;
  if (!f.data.specialMoves?.[id]) return false;
  if (!s || s.nails < johnnyEntryNails(f, id, !!redirectableNail(f)))
    return false;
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
  if(id==='johnnyNailBarrage'&&s.arsenal.mortars.length>=2)return false;
  if(id==='johnnyCrossfire'&&s.arsenal.spatial.omni&&s.arsenal.spatial.omni.life>30)return false;
  if (s.horse.fall > 0) return false;
  if (id === "johnnyWormhole" && p.wormholeCooldown > 0) return false;

  if (
    id === "johnnyGoldenTandem" &&
    (!assistReady(f, true) ||
      p.tandem.remaining > 0 ||
      p.tandemCooldown > 0)
  )
    return false;
  if (id === "johnnySlowDancer" && !canJohnnyMount(f)) return false;
  if (id === "johnnyTea" && (f.airborne || s.reload.phase !== "off"))
    return false;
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
    (f.state !== "attack" ||
      f.canSpecialCancel() ||
      canJohnnyFollow(f, "special")) &&
    !f.match?.cinematicActive
  );
}
export function johnnySpecialCommand(buffer: CommandBuffer, b: Button) {
  return johnnyCommand(buffer, b);
}
export function beginJohnny(f: Fighter, id: string) {
  const s = f.johnny!;
  s.aim = f.input.up
    ? f.input.direction===f.facing?-2:f.input.direction===-f.facing?-3:-1
    : f.input.down && (isJohnnySpecial(id) || f.airborne)
      ? 1
      : 0;
  s.cast++;
  s.released = false;
  beginJohnnyTactics(f, id);
  beginJohnnyField(f, id);
  beginJohnnyHorse(f, id);
  beginJohnnyPower(f, id);
  beginJohnnyArsenal(f,id);
  beginJohnnySpatialArsenal(f,id);
  beginJohnnyGyroArsenal(f,id);
  if (id === "johnnyTea") beginJohnnyReload(f);
  if (s.combo.window) {
    s.combo.window = 0;
    s.combo.used = true;
  }
  if (id === johnnySuperId && !johnnyMounted(f))
    s.prelude = {
      x: f.facing === 1 ? -145 : 1425,
      y: f.groundY,
      facing: f.facing,
      tick: 0,
      phase: "approach",
    };
}
const clamp = (x: number) => Math.max(45, Math.min(1235, x));
export function auditJohnnyTeam(match: Match) {
  for(const f of match.fighters)if(f.johnny)auditJohnnyDefense(match,f);
  for (const f of match.fighters)
    if (f.johnny) {
      f.johnny.powers ??= newJohnnyPowers();
      f.johnny.horse ??= newJohnnyHorse();
      f.johnny.arsenal ??= newJohnnyArsenal();
      f.johnny.arsenal.spatial ??= newJohnnySpatialArsenal();
      f.johnny.arsenal.gyro ??= newJohnnyGyroArsenal();
    }
  if (
    match.phase !== "fight" ||
    match.capture ||
    match.cinematicActive ||
    johnnyStageMoving(match)
  )
    for (const f of match.fighters)
      if (f.johnny && !f.johnny.cinema) {
        cleanupJohnnyHorse(f);
        cancelJohnnyAssist(f);
        f.johnny.reload.phase = "off";
        f.johnny.prelude = null;
        clearJohnnyField(f);
        clearJohnnyArsenal(f);
        f.johnny.tactics.echoes = [];
        f.johnny.tactics.glide.active = false;
        f.johnny.tactics.mark = null;
        f.johnny.tactics.transfer = null;
        f.johnny.tactics.muscle = null;
        f.johnny.tactics.recent = [];
        const p = f.johnny.powers;
        f.johnny.shots = [];
        p.holes = [];
        p.portal = null;
        p.crossfire = null;
        p.tusk = null;
        p.resonance=null;
        p.tandem.remaining = 0;
        for (const ball of p.balls)
          if (["flight", "windup", "orbit", "ricochet", "resonance"].includes(ball.phase)) {
            ball.phase = "return";
            ball.age = 0;
          }
      }
  for (const f of match.fighters)
    if (f.johnny && f.health <= 0) {
      cleanupJohnnyHorse(f);
      f.johnny.shots = [];
      f.johnny.gyro.mode = "cover";
      f.johnny.assist.phase = "absent";
      f.johnny.reload.phase = "off";
      f.johnny.prelude = null;
      clearJohnnyField(f);
      clearJohnnyArsenal(f);
      f.johnny.tactics.echoes = [];
      f.johnny.tactics.glide.active = false;
      f.johnny.tactics.mark = null;
      f.johnny.tactics.transfer = null;
      f.johnny.tactics.muscle = null;
      const p = f.johnny.powers;
      p.holes = [];
      p.portal = null;
      p.crossfire = null;
      p.tusk = null;
      p.resonance=null;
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
  stepJohnnyDefense(f,match);
  if (s.teaCooldown > 0) s.teaCooldown--;
  s.impacts = s.impacts.filter((x) => --x.life > 0);
  stepJohnnyCombo(f);
  stepJohnnyAssist(f, match);
  stepJohnnyArsenalSkin(f);
  stepJohnnyTactics(f, match);
  stepJohnnyArsenal(f, match);
  stepJohnnySpatialArsenal(f, match);
  stepJohnnyFieldCast(f, match);
  if (s.prelude) {
    const p = s.prelude;
    p.tick++;
    if (f.moveId !== johnnySuperId || f.state !== "attack" || p.tick >= 52)
      p.phase = "exit";
    if (p.phase === "approach") {
      const target = f.x - 90 * p.facing;
      p.x += Math.sign(target - p.x) * Math.min(24, Math.abs(target - p.x));
    } else p.x -= p.facing * 24;
    if (p.x < -160 || p.x > 1440 || p.tick > 125) s.prelude = null;
  }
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
      if (s.field.lesson) s.field.lesson.launched = true;
      emitJohnnyNail(f, {
        cast: s.cast,
        move: johnnySuperId,
        x,
        y,
        previousX: x,
        previousY: y,
        ...(johnnyMounted(f)
          ? mountedNailVector(f, x, y, 24)
          : { vx: 24 * f.facing, vy: 0 }),
        life: 65,
        kind: "infinite",
        direction: f.facing,
      });
    } else if (f.moveId === "johnnyTea") {
      // Reload posture owns each completed sip and the independent healing cooldown.
    } else if (
      johnnyNailCosts[f.moveId] &&
      (!s.horse.castMounted || f.moveId === "johnnyNailBullet") &&
      !isJohnnySpecial(f.moveId)
    ) {
      const x = f.x + (johnnyMounted(f) ? 50 : 36) * f.facing,
        y =
          f.y -
          (johnnyMounted(f) ? 145 : f.moveId === "crouch_medium" ? 19 : 51);
      emitJohnnyNail(f, {
        cast: s.cast,
        move: f.moveId,
        x,
        previousX: x,
        y,
        ...(johnnyMounted(f)
          ? mountedNailVector(f, x, y, 13)
          : johnnyAimVector(f.facing, 13, s.aim, f.moveId === "air_medium")),
        life: 38,
        direction: f.facing,
      });
    }
  }
  stepJohnnyResonance(f,match);
  stepJohnnyPowers(f, match);
  stepJohnnyNails(f, match);
  stepJohnnyFieldObjects(f, match);
}
