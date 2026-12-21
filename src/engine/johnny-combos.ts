import type { Fighter, Match } from "./combat";
import type { AssistKind } from "./johnny-assist";
export interface JohnnyCombo {
  route: AssistKind | null;
  window: number;
  used: boolean;
  last: string;
}
export const newJohnnyCombo = (): JohnnyCombo => ({
  route: null,
  window: 0,
  used: false,
  last: "",
});
export function stepJohnnyCombo(f: Fighter) {
  const c = f.johnny!.combo;
  if (c.window) c.window--;
  if (!f.opponent!.combo) {
    c.used = false;
    c.window = 0;
    c.route = null;
  }
  if (["hitstun", "blockstun", "grabbed", "ko"].includes(f.state)) c.window = 0;
}
export function confirmJohnnyRoute(
  m: Match,
  a: Fighter,
  b: Fighter,
  move: string,
  damage: number,
  blocked: boolean,
) {
  const s = a.johnny;
  if (s && damage && !blocked) {
    s.impacts.push({
      x: b.x,
      y: b.y - 55,
      life: 12,
      kind: move.includes("SteelBall")
        ? "ball"
        : move.includes("Hole")
          ? "hole"
          : move === "johnnyGoldenDrill"
            ? "drill"
            : move === "johnnyCrossfire"
              ? "space"
              : "nail",
    });
    if (s.impacts.length > 12) s.impacts.shift();
  }
  if (
    !s ||
    blocked ||
    !damage ||
    m.cinematicActive ||
    s.combo.used ||
    b.combo >= 10
  )
    return;
  const ball = s.powers.balls.find(
    (x) => move === `johnnySteelBall:${x.slot}:${x.cast}` || move === `johnnyArsenalBall:${x.slot}:${x.cast}` || move.startsWith(`johnnySpinBall:${x.slot}:${x.cast}:`),
  );
  const route =
    (s.shots.some(
      (n) =>
        n.property === "confirm" &&
        (move === n.move || move === `johnnyNail:${n.id}`),
    )
      ? "spiral"
      : null) ??
    (ball?.arsenal?.mode==='rollingLift'?'launcher':ball?.style) ??
    (move.startsWith("johnnyWhirl:") || move.startsWith("johnnyMortar:") ? "spiral" : null) ??
    (move.startsWith("johnnyReversal:") || move.startsWith('johnnySpinPunch:') ? "recoil" : null) ??
    (move.startsWith("johnnyPhantomMine:") ? "predator" : null) ??
    (move === "johnnyCrossfire"
      ? "ambush"
      : move === "johnnyTrackingHole"
        ? "predator"
        : null);
  if (!route) return;
  s.combo = {
    route,
    window: route === "launcher" ? 24 : 18,
    used: false,
    last: move,
  };
}
export function canJohnnyFollow(f: Fighter, name: string) {
  const s = f.johnny,
    c = s?.combo;
  if (
    !s ||
    !c ||
    !c.window ||
    c.used ||
    f.opponent?.state !== "hitstun" ||
    f.opponent.combo >= 10 ||
    ["hitstun", "blockstun", "grabbed", "grabbing", "getup", "ko"].includes(
      f.state,
    )
  )
    return false;
  return [
    "special",
    "light",
    "medium",
    "heavy",
    ...(c.route === "launcher" ? ["jump"] : []),
  ].includes(name);
}

/** Chosen by the player at cast start, never homing after release. */
export function johnnyAimVector(
  facing: number,
  speed: number,
  aim: number,
  airDown = false,
) {
  const angle = aim === -2 ? -.32 : aim === -3 ? -1.02 : aim < 0 ? -0.65 : aim > 0 ? 0.45 : airDown ? 0.23 : 0;
  return { vx: Math.cos(angle) * speed * facing, vy: Math.sin(angle) * speed };
}
