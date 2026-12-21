import { inputJohnnyResonance } from "./johnny-resonance";
import {inputJohnnyDefense,type JohnnyDefense} from './johnny-defense';
import { inputJohnnyArsenal } from './johnny-arsenal';
import {johnnySpinningClawBox} from './johnny-act1';
import {johnnyBodyCast} from './johnny-act3';
import {inputJohnnySpatialArsenal} from './johnny-spatial-arsenal';
import {inputJohnnyGyroArsenal,johnnyArsenalSkin} from './johnny-gyro-arsenal';
import { johnnyCommand } from "./johnny-specials";
import { inputJohnnyField } from "./johnny-field";
import type { Fighter, Match } from "./combat";
import type { InputFrame, Rect } from "./types";
import type { Move } from "./types";
import { overlaps } from "./types";
import type { JohnnyShot } from "./johnny-team";
import { requestJohnnyAssist, continueJohnnyAssist } from "./johnny-assist";
import { johnnySolid, safeJohnnyExit } from "./johnny-powers";
import { mainFloorHeight } from "./arena-terrain";
import { hasMainFloor } from "./arena-layouts";
import { canJohnnyFollow } from "./johnny-combos";
import { johnnyMounted } from "./johnny-horse";

export type SpinProperty = "angle" | "guard" | "pierce" | "confirm" | "stabilize";
export interface JohnnyTactics {
  defense?:JohnnyDefense;
  cast: number;
  hold: number;
  direction: number;
  variant: "neutral" | "up" | "down" | "back" | "forward";
  reuse: boolean;
  recent: { nail: JohnnyShot; life: number }[];
  echoes: {
    nail: JohnnyShot;
    x: number;
    y: number;
    age: number;
    aim: number;
    direction: number;
  }[];
  mark: { x: number; y: number; life: number } | null;
  transfer: { property: SpinProperty; life: number } | null;
  muscle: { victim: number; remaining: number; direction: number } | null;
  glide: { age: number; direction: number; cooldown: number; active: boolean };
  redirects: number;
  guards: number;
}
export const newJohnnyTactics = (): JohnnyTactics => ({
  cast: 0,
  hold: 0,
  direction: 0,
  variant: "neutral",
  reuse: false,
  recent: [],
  echoes: [],
  mark: null,
  transfer: null,
  muscle: null,
  glide: { age: 0, direction: 1, cooldown: 0, active: false },
  redirects: 0,
  guards: 0,
});
const free = (f: Fighter) =>
  ["idle", "walk", "crouch", "dash", "landing"].includes(f.state);
export const johnnyInterrupted = (f: Fighter) =>
  f.health <= 0 ||
  [
    "hitstun",
    "blockstun",
    "grabbed",
    "grabbing",
    "cinematic",
    "ko",
    "getup",
    "defeat",
    "victory",
  ].includes(f.state);
const eligible = (p: JohnnyShot) =>
  p.life>0 &&
  !p.redirected &&
  !p.pierced &&
  !p.move.includes("InfiniteRotation") &&
  p.kind !== "holeSeed" &&
  p.kind !== "wormhole" &&
  p.kind !== "drill";
export function redirectableNail(f: Fighter) {
  const s = f.johnny;
  if (!s || !f.match || !f.opponent || s.tactics.echoes.length >= 2) return;
  const gap = Math.abs(f.opponent.x - f.x),
    x =
      s.tactics.mark?.x ??
      Math.max(
        45,
        Math.min(1235, f.x + Math.min(180, Math.max(85, gap - 60)) * f.facing),
      ),
    y = mainFloorHeight(f.match.arena, x) - (f.input.up ? 150 : 23);
  if (!validJohnnyPortal(f, x, y)) return;
  return (
    s.shots.find(eligible)
  );
}
export function rememberJohnnyMiss(f: Fighter, p: JohnnyShot) {
  if (!eligible(p)) return;
  const t = f.johnny!.tactics;
  if (t.recent.some((x) => x.nail.id === p.id)) return;
  t.recent.push({ nail: { ...p }, life: 70 });
  if (t.recent.length > 3) t.recent.shift();
}
export function validJohnnyPortal(f: Fighter, x: number, y: number, range=520) {
  const m = f.match!;
  if (
    x < 45 ||
    x > 1235 ||
    Math.abs(x - f.x) > range ||
    !hasMainFloor(m.arena, x)
  )
    return false;
  if (johnnySolid(m, { x: x - 14, y: y - 24, w: 28, h: 48 })) return false;
  const steps = Math.ceil(Math.abs(x - f.x) / 10);
  for (let i = 1; i <= steps; i++) {
    const px = f.x + ((x - f.x) * i) / steps;
    if (
      !hasMainFloor(m.arena, px) ||
      johnnySolid(m, {
        x: px - 5,
        y: mainFloorHeight(m.arena, px) - 65,
        w: 10,
        h: 60,
      })
    )
      return false;
  }
  return true;
}
export function queueWormholeNail(
  f: Fighter,
  nail: JohnnyShot,
  x?: number,
  y?: number,
) {
  const s = f.johnny!,
    t = s.tactics,
    m = f.match!,
    gap = Math.abs(f.opponent!.x - f.x);
  const px =
    x ??
    t.mark?.x ??
    Math.max(
      45,
      Math.min(1235, f.x + Math.min(180, Math.max(85, gap - 60)) * f.facing),
    );
  const py =
    y ??
    (t.variant === "up"
      ? mainFloorHeight(m.arena, px) - 150
      : mainFloorHeight(m.arena, px) - 23);
  if (t.echoes.length >= 2 || !validJohnnyPortal(f, px, py)) return false;
  t.echoes.push({
    nail: { ...nail, redirected: true },
    x: px,
    y: py,
    age: 0,
    aim: t.variant === "up" ? 1 : t.variant === "down" ? 0 : -1,
    direction: f.facing,
  });
  if (x === undefined) t.mark = null;
  return true;
}
export function beginJohnnyTactics(f: Fighter, id: string) {
  const s = f.johnny!,
    t = s.tactics;
  t.cast = s.cast;
  t.hold = 0;
  t.direction = 0;
  t.reuse = false;
  t.variant = f.input.up ? "up" : f.input.down ? "down" : "neutral";
}
/** Contextual manual calls use the existing combat buttons; no prompt, capture or second player. */
export function inputJohnnyTactics(f: Fighter, input: InputFrame) {
  const s = f.johnny!,
    t = s.tactics;
  if(inputJohnnyDefense(f,input))return 'partner' as const;
  if(s.arsenal.gyro.visit?.v10&&inputJohnnyGyroArsenal(f,input))return 'partner' as const;
  if(inputJohnnyArsenal(f,input))return true;
  if(inputJohnnyResonance(f,input))return true;
  if(inputJohnnySpatialArsenal(f,input))return true;
  if(!s.arsenal.gyro.visit?.v10&&inputJohnnyGyroArsenal(f,input))return true;
  const independent=input.pressed.find(b=>b==="light"||b==="medium"||b==="heavy");
  if(!s.arsenal.gyro.visit && independent && input.down && f.state==="attack" && f.stateFrame>=10 &&
      !["johnnyGoldenTandem","johnnyTea"].includes(f.moveId) && !johnnyInterrupted(f) &&
      !f.match?.capture && !f.match?.cinematicActive && !johnnyCommand(f.buffer,independent)){
    const kind=independent==="light"?"recoil":independent==="medium"?(input.up?"launcher":"spiral"):"double";
    if(s.assist.phase==="absent"?requestJohnnyAssist(f,kind):continueJohnnyAssist(f,kind)){
      s.assist.context="tandem";f.buffer.consume(independent);return true;
    }
  }
  if (inputJohnnyField(f, input)) return true;
  if (johnnyInterrupted(f) || f.match?.capture || f.match?.cinematicActive)
    return false;
  if (
    input.down &&
    input.pressed.includes("dash") &&
    free(f) &&
    !f.airborne &&
    !johnnyMounted(f) &&
    !t.glide.cooldown &&
    f.meter >= 6
  ) {
    if (f.attack("johnnyNailGlide")) {
      t.glide = {
        age: 0,
        direction: input.direction || -f.facing,
        cooldown: 100,
        active: true,
      };
      f.buffer.clear();
      return true;
    }
  }
  if (
    f.state === "dash" &&
    input.pressed.includes("medium") &&
    s.assist.kind === "retreat" &&
    s.assist.phase === "enter"
  ) {
    const ball = s.powers.balls.find((b) => b.phase === "available");
    if (ball) {
      s.assist.kind = "guard";
      s.assist.slot = ball.slot;
      s.assist.slots = [ball.slot];
      ball.x = s.gyro.x;
      ball.previousX = ball.x;
      ball.y = s.gyro.y - 70;
      ball.previousY = ball.y;
      ball.phase = "windup";
      ball.style = "guard";
      ball.cast = s.cast;
      ball.age = 0;
      f.buffer.consume("medium");
    }
  }
  if(s.arsenal.gyro.visit)return false;
  const pressed = (button: "light" | "medium" | "heavy") =>
    input.pressed.includes(button) ||
    f.buffer.actions.some(
      (a) => a.button === button && f.match!.combatFrame - a.frame <= 8,
    );
  const call = (
    button: "light" | "medium" | "heavy",
    kind: Parameters<typeof requestJohnnyAssist>[1],
  ) => {
    if (
      !pressed(button) ||
      !(s.assist.phase === "absent"
        ? requestJohnnyAssist(f, kind)
        : continueJohnnyAssist(f, kind))
    )
      return false;
    f.buffer.consume(button);
    return true;
  };
  if (f.state === "attack" && f.stateFrame >= 4 && f.stateFrame <= 16) {
    if (["johnnyNailBarrage", "johnnyNailBullet"].includes(f.moveId))
      call("medium", "ricochet");
    if (f.moveId === "johnnyGoldenDrill" && pressed("light")) {
      t.variant = input.up
        ? "up"
        : input.down
          ? "down"
          : input.direction === -f.facing
            ? "back"
            : "neutral";
      call("light", "transfer");
    }
    if (f.moveId === "johnnyTrackingHole") call("medium", "mark");
    if (f.moveId === "johnnyCrossfire") {
      if (
        s.powers.balls.every(
          (b) =>
            b.phase === "available" ||
            (b.phase === "windup" && s.assist.slots.includes(b.slot)),
        ) &&
        input.pressed.includes("heavy")
      )
        call("heavy", "double");
      else call("medium", "ambush");
    }
  }
  if (
    f.state === "attack" &&
    /^(stand|crouch)_/.test(f.moveId) &&
    f.hitConfirmed &&
    input.down &&
    pressed("medium")
  )
    call("medium", "launcher");
  if (
    t.glide.active &&
    t.glide.age >= 8 &&
    t.glide.age <= 18 &&
    input.pressed.includes("light") &&
    s.nails > 0
  ) {
    const direction = t.glide.direction;
    f.setState("idle");
    f.buffer.clear();
    if (f.attack("johnnyNailBullet")) {
      t.glide.active = true;
      t.glide.direction = direction;
      t.glide.age = 9;
    }
    return true;
  }
  // One explicitly selected Barrage cancel: only emitted nails have been spent.
  if (
    f.moveId === "johnnyNailBarrage" &&
    f.state === "attack" &&
    [17, 25, 33].some((n) => Math.abs(n - f.stateFrame) <= 1) &&
    input.pressed.includes("dash")
  ) {
    f.buffer.clear();
    f.setState("throwRecover");
    return true;
  }
  return false;
}
export function stepJohnnyTactics(f: Fighter, m: Match) {
  const s = f.johnny!,
    t = s.tactics;
  t.recent = t.recent.filter((x) => --x.life > 0);
  if (t.mark && --t.mark.life <= 0) t.mark = null;
  if (t.transfer && --t.transfer.life <= 0) t.transfer = null;
  if (t.muscle) {
    const v = m.fighters[t.muscle.victim];
    if (
      --t.muscle.remaining <= 0 ||
      !v ||
      v.state !== "hitstun" ||
      v.health <= 0 ||
      johnnyInterrupted(f)
    )
      t.muscle = null;
    else if (!v.airborne) v.vx = 1.6 * t.muscle.direction;
  }
  if (t.glide.cooldown) t.glide.cooldown--;
  if (t.glide.active) {
    t.glide.age++;
    if (
      f.state !== "attack" ||
      !["johnnyNailGlide", "johnnyNailBullet"].includes(f.moveId)
    )
      t.glide.active = false;
  }
  if (johnnyInterrupted(f)) {
    t.glide.active = false;
    // Already launched nails remain physical; unfinished portals do not produce a free shot.
    t.echoes = [];
  }
  if (f.state === "attack" && f.stateFrame <= 8 && s.cast === t.cast) {
    if (f.input.up) t.variant = "up";
    else if (f.input.down) t.variant = "down";
    const d = f.input.direction;
    t.hold = d && d === t.direction ? t.hold + 1 : d ? 1 : 0;
    t.direction = d;
    if (t.hold >= 4) t.variant = d === -f.facing ? "back" : "forward";
    if (f.moveId === "johnnyNailBullet" || f.moveId === "johnnyNailBarrage")
      s.aim = f.input.up ? f.input.direction===f.facing?-2:f.input.direction===-f.facing?-3:-1 : t.variant === "up" ? (s.aim<0?s.aim:-1) : t.variant === "down" ? 1 : 0;
  }
  t.echoes = t.echoes.filter((e) => {
    e.age++;
    if (e.age < 14) return true;
    if (!validJohnnyPortal(f, e.x, e.y)) return false;
    const vx = 12.4 * e.direction,
      vy = e.aim > 0 ? 5.5 : e.aim < 0 ? -4.2 : 0;
    s.shots.push({
      ...e.nail,
      cast: s.cast,
      move: "johnnyTrackingHole",
      kind: "wormhole",
      x: e.x,
      y: e.y,
      previousX: e.x,
      previousY: e.y,
      vx,
      vy,
      direction: e.direction,
      life: 35,
      redirected: true,
      low: e.aim === 0,
    });
    t.redirects++;
    return false;
  });
}
export function driveJohnnyGlide(f: Fighter) {
  const t = f.johnny?.tactics;
  if (!t?.glide.active) return;
  if (f.moveId === "johnnyNailBullet") {
    f.vx =
      f.stateFrame < 17
        ? safeJohnnyExit(f, f.x + 2.5 * t.glide.direction) - f.x
        : 0;
    return;
  }
  const a = f.stateFrame,
    speed = a >= 5 && a < 16 ? 6.5 : a >= 16 && a < 20 ? 2 : 0;
  f.vx = safeJohnnyExit(f, f.x + speed * t.glide.direction) - f.x;
  f.vy = 0;
}
/** Explicit allow-list. No beams, supers, grabs or giant waves can be cancelled by Golden Guard. */
export function absorbJohnnyProjectile(m: Match, f: Fighter, volume: Rect, power = 40, lightOnly=false) {
  const knife = m.projectiles.find(
    (p) =>
      p.owner !== f.id &&
      p.damage <= power &&
      !m.fighters[p.owner].data.superMoves?.[p.move]?.super &&
      overlaps(volume, {
        x: Math.min(p.x, p.x + p.vx) - 14,
        y: p.y - 4,
        w: Math.abs(p.vx) + 28,
        h: 8,
      }),
  );
  if (knife) {
    m.projectiles = m.projectiles.filter((x) => x !== knife);
    return true;
  }
  const ki = m.kiProjectiles.find(
    (p) =>
      p.owner !== f.id &&
      p.state === "flight" &&
      p.move.startsWith("ki") &&
      !p.wave &&
      (m.fighters[p.owner].data.specialMoves?.[p.move]?.damage??Infinity)<=power &&
      !m.fighters[p.owner].data.specialMoves?.[p.move]?.super &&
      overlaps(volume, {
        x: Math.min(p.x, p.x + p.vx) - p.radius,
        y: p.y - p.radius,
        w: Math.abs(p.vx) + 2 * p.radius,
        h: 2 * p.radius,
      }),
  );
  if (ki) {
    ki.state = "impact";
    ki.impactAge = 0;
    ki.vx = ki.vy = 0;
    return true;
  }
  for (const enemy of m.fighters) {
    if (enemy === f || !enemy.johnny) continue;
    const nail = enemy.johnny.shots.find(
      (p) =>
        eligible(p) && p.kind !== "infinite" &&
        (!lightOnly||!['drill','mortarSeed','holeSeed'].includes(p.kind??'')&&(p.arsenal?.power??enemy.data.specialMoves?.[p.move]?.damage??enemy.data.moves[p.move]?.damage??Infinity)<=power) &&
        overlaps(volume, {
          x: Math.min(p.x, p.x + p.vx) - 5,
          y: p.y - 5,
          w: Math.abs(p.vx) + 10,
          h: 10,
        }),
    );
    if (nail) {
      enemy.johnny.shots = enemy.johnny.shots.filter((x) => x !== nail);
      return true;
    }
  }
  return false;
}
export function interceptJohnnyProjectiles(m: Match) {
  for (const f of m.fighters) {
    const s = f.johnny;
    if (!s) continue;
    const a = s.assist,
      g = s.gyro;
    const claw=johnnySpinningClawBox(f),plan=s.arsenal.plan;
    const body=johnnyBodyCast(f);
    if(body&&f.moveId==='johnnyWormhole'&&body.age>=6&&body.age<20&&!body.cut&&!m.temporal.isFrozen(f.id)&&
      absorbJohnnyProjectile(m,f,{x:f.x-22,y:f.y-55,w:44,h:55},60,true)){
      body.cut=true;s.impacts.push({x:f.x,y:f.y-25,kind:'ricochet',life:10});
    }
    if(claw&&plan&&!plan.clawCut&&absorbJohnnyProjectile(m,f,claw,40,true)){
      plan.clawCut=true;s.impacts.push({x:claw.x+claw.w/2,y:claw.y+claw.h/2,kind:"ricochet",life:8});
    }
    if (
      !s.arsenal.gyro.visit && a.kind === "guard" &&
      !johnnyInterrupted(f) &&
      a.phase === "action" &&
      a.tick >= 8 &&
      a.tick <= 25 &&
      !a.launched &&
      absorbJohnnyProjectile(m, f, { x: g.x - 28, y: g.y - 125, w: 74, h: 120 })
    ) {
      a.launched = true;
      s.tactics.guards++;
      s.impacts.push({ x: g.x, y: g.y - 70, life: 16, kind: "guard" });
    }
    for (const ball of s.powers.balls)
      if (
        ball.phase === "orbit" &&
        (ball.projectilesStopped ?? 0) < 3 &&
        absorbJohnnyProjectile(m, f, {
          x: ball.x - 12,
          y: ball.y - 12,
          w: 24,
          h: 24,
        })
      )
        {ball.covered = true;ball.projectilesStopped=(ball.projectilesStopped??0)+1;}
    for (const nail of s.shots)
      if (
        (nail.kind === "drill" || nail.kind === "infinite" || nail.kind === "nail" || !nail.kind || nail.property === "pierce") &&
        (nail.arsenal?.type==='cannon'?nail.arsenal.budget>0:(nail.clashes ?? 0) < (nail.kind === "infinite" ? 4 : nail.kind === "drill" ? 3 : nail.property === "pierce" ? 2 : 1)) &&
        absorbJohnnyProjectile(m, f, {
          x: nail.x - (nail.arsenal?.radius??12),
          y: nail.y - (nail.arsenal?.radius??12),
          w: (nail.arsenal?.radius??12)*2,
          h: (nail.arsenal?.radius??12)*2,
        }, nail.arsenal?.type==='cannon'?90:nail.kind === "infinite" ? 90 : nail.kind === "drill" ? 60 : 40)
      )
        { nail.clashes = (nail.clashes ?? 0) + 1; nail.propertySpent = true;
          if(nail.arsenal?.type==='cannon'){nail.arsenal.budget-=2;nail.arsenal.power=Math.max(70,Math.round(nail.arsenal.power*.94));if(nail.arsenal.budget<=0)nail.life=0;}
          s.impacts.push({x:nail.x,y:nail.y,kind:"ricochet",life:10}); }
  }
}
/** Manual Golden Skin reduces one eligible hit; it never escapes a confirmed combo or removes stun. */
export function johnnyGoldenSkin(f: Fighter, move: Move) {
  const skin=johnnyArsenalSkin(f,move);if(skin<1)return skin;
  const s=f.johnny,a=s?.assist;
  if(s?.arsenal.gyro.visit)return 1;
  if (!s || !a || a.kind!=="guard" || a.phase!=="action" || a.tick<8 || a.tick>25 ||
      a.launched || f.combo || johnnyInterrupted(f) || move.super || move.kind==="grab" ||
      move.level==="throw" || move.beam || move.damage>90) return 1;
  a.launched=true; s.tactics.guards++;
  s.impacts.push({x:f.x,y:f.y-45,kind:"guard",life:14});
  return .4;
}
