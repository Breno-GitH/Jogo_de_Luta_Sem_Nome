import {newJohnnyNetwork} from "./johnny-network";
import {newJohnnyArsenal} from './johnny-arsenal';
import {newJohnnyField} from "./johnny-field";
import {newJohnnyAssist} from './johnny-assist';
import {newJohnnyTactics} from './johnny-tactics';
import {newJohnnyReload} from './johnny-reload';
import {newJohnnyCombo} from './johnny-combos';
import { Match, Fighter, character } from "./combat";
import type { CommandBuffer } from "./input";
import { characterById } from "./characters";
import type { StandState } from "./stand-combat";
import type { OmnitrixState } from "./ben-omnitrix";
import { createUchihaStructure } from "./uchiha-structure";
import { createGodValley, clearGodCannonResidue } from "./godvalley-areas";
import { normalizeArenaMode } from "./arenas";
import { clearOldTournamentHole, createBudokai, createBudokaiSeries } from "./budokai";
import { createArenaAssists } from "./arena-assists";
import { createCairo } from "./cairo-areas";
import {newYutaBeam} from './yuta-beam';
import {cleanupYutaSequences} from './yuta-cleanup';
import {newJohnnyPowers} from './johnny-powers';
import {newJohnnyHorse} from './johnny-horse';
const fighterKeys = [
  "x",
  "y",
  "vx",
  "vy",
  "facing",
  "health",
  "meter",
  "state",
  "stateFrame",
  "stun",
  "moveId",
  "connected",
  "kanekiCaptured",
  "kanekiThrowLink",
  "kanekiLimb",
  "kanekiBurrowX",
  "kanekiSpecialRecovery",
  "hitConfirmed",
  "reverseBeatUsed",
  "hitIds",
  "comboAge",
  "comboAirHits",
  "combo",
  "lightHitsInCombo",
  "blockLightsInSequence",
  "launchesInSequence",
  "lastLauncher",
  "lastLauncherCast",
  "controlFrames",
  "chainHits",
  "chainAirHits",
  "chainAge",
  "knockedDown",
  "dashDirection",
  "jumpDirection",
  "airChaseTicks",
  "chill",
  "gokuTeleportLock",
  "gokuAirTeleportUsed",
  "gokuAirTeleportsUsed",
  "gokuCastSerial",
  "sasukeCurse",
  "kirinCursed",
  "domination",
  "asta",
  "yuta",
  "johnny",
  "statusEffects",
  "hakiReaction",
  "homeX",
  "guardIntent",
  "blockCrouched",
  "hitCrouched",
  "reactionStrength",
  "hitLaunch",
  "reactionPhase",
  "reactionFrame",
  "actionClip",
  "input",
] as const;
const matchKeys = [
  "frame",
  "combatFrame",
  "timer",
  "hitstop",
  "phase",
  "phaseFrames",
  "intro",
  "wins",
  "round",
  "message",
  "events",
  "capture",
  "roadRoller",
  "fury",
  "jetGigant",
  "kirin",
  "centipede",
  "alienX",
  "pandemonium",
  "astaUnion",
  "yutaScene",
  "yutaRelayScene",
  "hits",
  "hitSerial",
  "arena",
  "budokaiSeries",
  "rules",
  "projectiles",
  "projectileSerial",
  "kiProjectiles",
  "sasukeStormUntil",
  "sasukeStormLevel",
  "beams",
] as const;
type FighterState = Pick<Fighter, (typeof fighterKeys)[number]> & {
  buffer: ReturnType<CommandBuffer["snapshot"]>;
  characterId: string;
  stand?: StandState;
  omnitrix?: OmnitrixState;
};
export type MatchState = Pick<Match, (typeof matchKeys)[number]> & {
  temporal: import("./temporal").TemporalState;
  fighters: FighterState[];
};
const clone = <T>(value: T): T => structuredClone(value);
export function snapshot(match: Match): MatchState {
  const state = Object.fromEntries(
    matchKeys.map((key) => [key, clone(match[key])]),
  ) as MatchState;
  state.fighters = match.fighters.map(
    (f) =>
      ({
        ...Object.fromEntries(fighterKeys.map((key) => [key, clone(f[key])])),
        buffer: f.buffer.snapshot(),
        characterId: f.data.id,
        ...(f.stand ? { stand: clone(f.stand.s) } : {}),
        ...(f.omnitrix ? { omnitrix: clone(f.omnitrix) } : {}),
      }) as FighterState,
  );
  state.temporal = clone(match.temporal.s);
  return state;
}
/** Restore only explicit simulation fields and rebuild prototypes; character
 * data/code never comes from a snapshot. The server never accepts this remotely. */
export function restore(state: MatchState, match = new Match()): Match {
  Object.assign(
    match,
    Object.fromEntries(matchKeys.map((key) => [key, clone(state[key])])),
  );
  if (state.temporal) match.temporal.s = clone(state.temporal);
  match.arena.mode = normalizeArenaMode(match.arena.mode);
  match.rules = { ...match.rules, arenaMode: match.arena.mode };
  if (["budokai", "cairo"].includes(match.arena.id)) match.arena.assists ??= createArenaAssists();
  if (match.arena.id === "cairo") match.arena.cairo ??= createCairo();
  if(match.arena.id === "budokai") { match.budokaiSeries ??= createBudokaiSeries(); match.arena.budokai ??= createBudokai(); clearOldTournamentHole(match.arena); }
  if (match.arena.id === "godvalley" && !match.arena.god) {
    match.arena.god = createGodValley();
    if (match.arena.level) match.arena.god.area = "port";
  }
  clearGodCannonResidue(match.arena);
  if (match.arena.id === "uchiha" && !match.arena.uchiha) {
    const structure = match.arena.uchiha = createUchihaStructure();
    if (match.arena.terrain.some(t => t.kind === "roof")) {
      structure.roofBroken = true;
      for (const object of structure.objects) { object.broken = true; object.health = 0; }
    }
  }
  match.fighters = state.fighters.map((saved, id) => {
    const fighter = new Fighter(
      characterById(saved.characterId ?? "samurai"),
      id,
      saved.homeX,
    );
    Object.assign(
      fighter,
      Object.fromEntries(fighterKeys.map((key) => [key, clone(saved[key])])),
    );
    fighter.buffer.restore(saved.buffer);
    if (fighter.johnny) {fighter.johnny.arsenal??=newJohnnyArsenal();fighter.johnny.arsenal.spatial??=newJohnnyArsenal().spatial;fighter.johnny.arsenal.gyro??=newJohnnyArsenal().gyro;fighter.johnny.field??=newJohnnyField();fighter.johnny.field.network??=newJohnnyNetwork();delete (fighter.johnny.tactics as unknown as Record<string,unknown>)?.upper;fighter.johnny.ammo??={serial:Math.max(fighter.johnny.cast*10,...fighter.johnny.shots.map(n=>n.id)),spent:0};fighter.johnny.tactics??=newJohnnyTactics();fighter.johnny.tactics.muscle??=null;fighter.johnny.aim??=0;fighter.johnny.assist??=newJohnnyAssist();fighter.johnny.assist.slots??=[];fighter.johnny.assist.releases??=[];fighter.johnny.assist.context??='other';fighter.johnny.assist.actions??=1;fighter.johnny.assist.sequence??=fighter.johnny.cast;fighter.johnny.reload??=newJohnnyReload();fighter.johnny.combo??=newJohnnyCombo();fighter.johnny.cinema??=null;fighter.johnny.lastSuper??=null;fighter.johnny.impacts??=[];fighter.johnny.prelude??=null;delete (fighter.johnny as unknown as Record<string,unknown>).relay;fighter.johnny.powers ??= newJohnnyPowers();for(const ball of fighter.johnny.powers.balls){ball.zoneAge??=0;ball.zoneX??=ball.x;ball.zoneY??=ball.y;ball.pulses??=[];ball.covered??=false;}for(const ball of fighter.johnny.powers.balls)if(ball.phase==="cinematic"){ball.phase="return";ball.age=0;}fighter.johnny.horse??=newJohnnyHorse();fighter.johnny.horse.action??=null;fighter.johnny.horse.direction??=fighter.facing;fighter.johnny.horse.turn??=0;fighter.johnny.horse.fromFacing??=fighter.facing;}
    if(fighter.yuta){
      fighter.yuta.beam??=newYutaBeam();
      const s=fighter.yuta;
      if(String(s.copy.last)==='sky'){s.copy.last=null;s.copy.ready=0;s.copy.spent=true;}
      delete (s.copy.cooldowns as Record<string,number>).sky;
      if(String(s.rika.context)==='sky')s.rika.context=null;
      if(s.copy.activeMove==='yutaThinIce'){s.copy.activeMove='';s.copy.released=true;}
      if(s.manifest.pending?.source==='yutaThinIce')s.manifest.pending=null;
    }
    if (fighter.stand && saved.stand) fighter.stand.s = clone(saved.stand);
    if (fighter.omnitrix && saved.omnitrix) fighter.omnitrix = { ...fighter.omnitrix, ...clone(saved.omnitrix) };
    return fighter;
  }) as [Fighter, Fighter];
  match.data = match.fighters[0].data;
  match.opponentData = match.fighters[1].data;
  match.linkOpponents();
  const legacyJohnny=state.fighters.some(f=>(f.johnny as unknown as {relay?:{scene?:unknown}})?.relay?.scene);
  if(legacyJohnny)for(const f of match.fighters)if(['cinematic','grabbed','grabbing'].includes(f.state)){f.setState(f.health>0?'idle':'ko');f.buffer.clear();f.vx=f.vy=0;f.y=f.groundY;}

  const legacy=match.fighters.some(f=>f.moveId==='yutaThinIce'||f.yuta?.relay.qte?.steps.some(s=>s.action==='fold'))||String(match.yutaRelayScene?.route)==='spatial';
  if(legacy){cleanupYutaSequences(match,'legacy-technique-removed');for(const f of match.fighters)if(f.moveId==='yutaThinIce')f.setState(f.health>0?'idle':'ko');}
  return match;
}
export function hashState(state: MatchState) {
  const text = JSON.stringify(state);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
