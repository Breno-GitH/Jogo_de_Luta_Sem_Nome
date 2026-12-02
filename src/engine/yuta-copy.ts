import type { Fighter, Match } from "./combat";
import type { Move, Point, Rect } from "./types";

export type CopyTechnique = "speech" | "sky" | "dhruv";
export interface DhruvRoute {
  serial: number;
  cast: number;
  age: number;
  branch: number;
  x: number;
  y: number;
  facing: number;
  hit: boolean;
}
export interface YutaCopyState {
  clock: number;
  cast: number;
  activeMove: string;
  released: boolean;
  last: CopyTechnique | null;
  ready: number;
  spent: boolean;
  cooldowns: Record<CopyTechnique, number>;
  strain: number;
  quiet: number;
  routes: DhruvRoute[];
  routeSerial: number;
  speechMark:number;
}
export const copiedIds: Record<string, CopyTechnique> = {
  yutaCursedSpeech: "speech",
  yutaThinIce: "sky",
  yutaDhruv: "dhruv",
};
export function newYutaCopy(): YutaCopyState {
  return {
    clock: 0,
    cast: 0,
    activeMove: "",
    released: false,
    last: null,
    ready: 0,
    spent: false,
    cooldowns: { speech: 0, sky: 0, dhruv: 0 },
    strain: 0,
    quiet: 0,
    routes: [],
    routeSerial: 0,
    speechMark:0,
  };
}
export function memoryReady(f: Fighter) {
  const s = f.yuta?.copy;
  return !!s && !!s.last && s.ready > 0 && !s.spent;
}
export function consumeMemory(f: Fighter): CopyTechnique | null {
  const s = f.yuta?.copy;
  if (!s || !memoryReady(f)) return null;
  s.spent = true;
  s.ready = 0;
  f.meter -= 6;
  return s.last;
}
export function canYutaCooperate(f: Fighter, id: string) {
  if (
    id !== "yutaRikaPunch" ||
    f.state !== "attack" ||
    !f.hitConfirmed ||
    !f.move
  )
    return false;
  const launch = f.moveId === "yutaRisingCut";
  return (
    (launch || (!!copiedIds[f.moveId] && memoryReady(f))) &&
    f.stateFrame >= f.move.startup &&
    f.stateFrame <= f.move.startup + f.move.active + 12
  );
}
export function beginYutaCopy(f: Fighter, id: string) {
  const s = f.yuta?.copy,
    technique = copiedIds[id];
  if (!s || !technique) return;
  s.cast++;
  s.activeMove = id;
  s.released = false;
  s.cooldowns[technique] =
    technique === "speech" ? 480 : technique === "dhruv" ? 240 : 105;
}
export function releaseYutaCopy(match: Match, f: Fighter) {
  const s = f.yuta?.copy,
    technique = copiedIds[f.moveId];
  if (
    !s ||
    !technique ||
    s.released ||
    s.activeMove !== f.moveId ||
    f.stateFrame !== f.move?.startup
  )
    return;
  s.released = true;
  s.last = technique;
  s.spent = false;
  s.ready = technique === "dhruv" ? 180 : 0;
  if (technique === "speech") {
    s.strain = Math.min(3, s.strain + 1);
    s.quiet = 0;
    f.health = Math.max(1, f.health - 6 * s.strain);
  }
  if (technique === "dhruv")
    for (let branch = 0; branch < 2; branch++)
      s.routes.push({
        serial: ++s.routeSerial,
        cast: s.cast,
        age: -branch * 9,
        branch,
        x: f.x + f.facing * 62,
        y: f.y - 88,
        facing: f.facing,
        hit: false,
      });
}
export function confirmYutaCopy(f: Fighter, id: string, cast?: number) {
  const s = f.yuta?.copy;
  if (!s) return;
  const technique =
    copiedIds[id] ?? (id === "yutaDhruvPath" ? "dhruv" : undefined);
  if (
    !technique ||
    s.last !== technique ||
    s.spent ||
    (cast !== undefined && cast !== s.cast)
  )
    return;
  s.ready = Math.max(s.ready, 180);
  if(technique==="speech")s.speechMark=26;
}
const quantize = (n: number) => Math.round(n * 256) / 256;
/** Two arcing shikigami routes leave short-lived hazardous trails instead of straight shots. */
export function dhruvPoint(route: DhruvRoute, age = route.age): Point {
  const p = Math.max(0, Math.min(1, age / 70));
  return {
    x: quantize(route.x + route.facing * (360 * p)),
    y: quantize(
      route.y -
        Math.sin(p * Math.PI) * 70 +
        Math.sin(p * Math.PI * 2) * (route.branch ? 38 : -38),
    ),
  };
}
export function dhruvVolumes(route: DhruvRoute): Rect[] {
  if (route.age < 0 || route.age > 90 || route.hit) return [];
  const end = Math.min(70, route.age),
    out: Rect[] = [];
  for (let t = Math.max(0, end - 12); t <= end; t += 3) {
    const p = dhruvPoint(route, t);
    out.push({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 });
  }
  return out;
}
export function stepYutaCopies(match: Match, f: Fighter) {
  const s = f.yuta?.copy;
  if (!s) return;
  if (match.phase !== "fight" || f.health <= 0) {
    s.routes = [];
    s.ready = 0;
    return;
  }
  s.clock++;
  if(s.speechMark>0)s.speechMark--;
  if (s.ready > 0) s.ready--;
  for (const key of ["speech", "sky", "dhruv"] as const)
    if (s.cooldowns[key] > 0) s.cooldowns[key]--;
  if (++s.quiet >= 1200) s.strain = 0;
  for (const route of s.routes) {
    route.age++;
    const volume = dhruvVolumes(route).find((box) =>
      match.yutaContactAllowed(f, box),
    );
    if (volume) {
      route.hit = true;
      const move: Move = {
        startup: 0,
        active: 1,
        recovery: 0,
        damage: 42,
        stun: 20,
        blockstun: 8,
        push: 2,
        launch: 0,
        rank: 2,
        level: "mid",
        kind: "yutaDhruv",
        special: "yuta",
        box: volume,
        cancels: [],
        hitstop: 4,
        meterGain: 3,
      };
      const hit = match.applyYutaContact(
        f,
        move,
        "yutaDhruvPath",
        volume,
        route.facing,
      );
      if (hit && !hit.blocked) confirmYutaCopy(f, "yutaDhruvPath", route.cast);
    }
  }
  s.routes = s.routes.filter(
    (r) => r.age <= 94 && dhruvPoint(r).x >= 12 && dhruvPoint(r).x <= 1268,
  );
}
