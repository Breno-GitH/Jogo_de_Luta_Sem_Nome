import type { CombatHit, Match } from "./combat";

/** A hit stays eligible while its recoil is still moving the victim. */
export interface AccessImpact {
  serial: number;
  attacker: number;
  victim: number;
  direction: -1 | 1;
  origin: number;
  ticks: number;
  damage?:number;
}
export interface ArenaAccess {
  impacts: AccessImpact[];
  seen: number[];
}
export interface ImpactRoute {
  x: number;
  direction: -1 | 0 | 1;
  radius?: number;
}
export function observeArenaAccess(m: Match, hits: readonly CombatHit[]) {
  const a = m.arena;
  if (!["dojo", "anteiku", "undertown", "godvalley", "cairo"].includes(a.id))
    return;
  const access = (a.access ??= { impacts: [], seen: [] });
  if (a.mode === "classico" || m.phase !== "fight") {
    access.impacts = [];
    return;
  }
  const paused =
    m.cinematicActive || !!m.capture || m.hitstop > 0 || m.temporal.active;
  if (!paused)
    access.impacts = access.impacts.filter((h) => {
      const f = m.fighters[h.victim];
      return (
        --h.ticks > 0 &&
        f?.health > 0 &&
        (f.stun > 0 ||
          f.hitLaunch ||
          f.state === "hitstun" ||
          Math.abs(f.vx) > 1)
      );
    });
  for (const hit of hits) {
    if (access.seen.includes(hit.serial)) continue;
    access.seen = [...access.seen.slice(-63), hit.serial];
    const f = m.fighters[hit.victim],
      attacker = m.fighters[hit.attacker];
    if (hit.blocked || hit.damage <= 0 || !f || !attacker || f.health <= 0)
      continue;
    if (hit.damage < 28 && Math.abs(f.vx) < 1 && !f.hitLaunch) continue;
    const direction = Math.sign(Math.abs(f.vx) > 0.5 ? f.vx : f.x - attacker.x);
    if (!direction) continue;
    access.impacts = access.impacts.filter((h) => h.victim !== hit.victim);
    access.impacts.push({
      serial: hit.serial,
      attacker: hit.attacker,
      victim: hit.victim,
      direction: direction as -1 | 1,
      origin: f.x,
      ticks: 90,
      damage:hit.damage,
    });
  }
}
export function accessImpact<R extends ImpactRoute>(
  m: Match,
  routes: readonly R[],
) {
  if (
    m.arena.mode === "classico" ||
    m.phase !== "fight" ||
    m.cinematicActive ||
    m.capture ||
    m.temporal.active ||
    m.hitstop ||
    m.fighters.some((f) => f.health <= 0)
  )
    return;
  for (const impact of m.arena.access?.impacts ?? []) {
    const f = m.fighters[impact.victim];
    if (!f || f.y < 420 || (f.x - impact.origin) * impact.direction < -4)
      continue;
    for (const route of routes) {
      if (Math.abs(f.x - route.x) > (route.radius ?? 130)) continue;
      const direction = route.direction || Math.sign(route.x - impact.origin);
      if (direction && direction !== impact.direction) continue;
      return { route, impact };
    }
  }
}
export function clearArenaAccess(m: Match) {
  if (m.arena.access) m.arena.access.impacts = [];
}
