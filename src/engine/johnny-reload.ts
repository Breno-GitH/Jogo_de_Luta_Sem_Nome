import { inputJohnnyTeaSupport } from "./johnny-network";
import type { Fighter } from "./combat";
import type { InputFrame } from "./types";
export const reloadTiming = {
  prepare: 6,
  interval: 8,
  ingest: 54,
  recover: 8,
  max: 6,
};
export interface JohnnyReload {
  phase: "off" | "prepare" | "drink" | "recover";
  tick: number;
  loaded: number;
  progress: number;
  recovery: number;
}
export const newJohnnyReload = (): JohnnyReload => ({
  phase: "off",
  tick: 0,
  loaded: 0,
  progress: 0,
  recovery: 0,
});
export function beginJohnnyReload(f: Fighter) {
  f.johnny!.reload = {
    phase: "prepare",
    tick: 0,
    loaded: 0,
    progress: 0,
    recovery: 0,
  };
}
/** Fixed-step posture. A partial sip grants exactly zero; controls cancel into a vulnerable recovery. */
export function inputJohnnyReload(f: Fighter, input: InputFrame) {
  const s = f.johnny,
    r = s?.reload;
  if (!s || !r || r.phase === "off") return false;
  if (f.state !== "attack" || f.moveId !== "johnnyTea") {
    r.phase = "off";
    r.progress = 0;
    return false;
  }
  if (s.horse.fall > 0 && r.phase === "prepare") {
    // The physical dismount must not consume the subsequent sip/recovery budget.
    // Damage reactions are handled above and never rewound here.
    f.stateFrame=0;return true;
  }
  if (inputJohnnyTeaSupport(f, input))
    input = { ...input, direction: 0, pressed: [] };
  f.vx = 0;
  r.tick++;
  const recover = () => {
    r.phase = "recover";
    r.recovery = reloadTiming.recover;
    r.progress = 0;
    f.buffer.clear();
  };
  if (r.phase === "recover") {
    if (--r.recovery <= 0) {
      r.phase = "off";
      f.setState("idle");
    }
    return true;
  }
  if (r.tick >= reloadTiming.prepare) {
    r.phase = "drink";
    if (
      input.direction ||
      input.pressed.some((x) =>
        [
          "light",
          "medium",
          "heavy",
          "jump",
          "dash",
          "taunt",
          "ultimate",
        ].includes(x),
      )
    ) {
      recover();
      return true;
    }
    r.progress = (r.tick - reloadTiming.prepare) % reloadTiming.interval;
    if (
      r.tick > reloadTiming.prepare &&
      r.progress === 0 &&
      r.loaded < reloadTiming.max
    ) {
      s.nails = Math.min(10, s.nails + 1);
      r.loaded++;
    }
  }
  if(r.loaded>0 && !input.nailHeld){recover();return true;}
  if (r.tick >= reloadTiming.ingest) {
    if (!s.teaCooldown) {
      const heal = Math.max(
        0,
        Math.min(
          Math.round(f.data.health * 0.04),
          Math.round(f.data.health * 0.12) - s.healedThisRound,
          f.data.health - f.health,
        ),
      );
      f.health += heal;
      s.healedThisRound += heal;
      s.teaCooldown = 1080;
    }
    recover();
  }
  return true;
}
