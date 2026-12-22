import {mkdirSync,writeFileSync,readFileSync,readdirSync} from "node:fs";
import {dirname} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {Match} from "../src/engine/combat";
import {characters,type CharacterId} from "../src/engine/characters";
import {Bot} from "../src/engine/bot";
import {ENGINE_VERSION} from "../src/net/version";

const output=process.argv[2]??"deployment/msfd-work/johnny-v8-before.json";
const label=process.argv[3]??"before";
const opponents:CharacterId[]=["goku","asta","xebec","yuta","dio","ben","luffy","samurai","sasuke","kaneki"];
const seed=731;
const results:object[]=[];
for(const mode of ["classico","interativo"] as const)for(const seat of [0,1] as const)for(const opponent of opponents){
  const selected=seat===0?[characters.johnny,characters[opponent]]:[characters[opponent],characters.johnny];
  const m=new Match(selected[0],{arenaId:"dojo",arenaMode:mode},selected[1]);
  const bots=[new Bot("hard",seed,0),new Bot("hard",seed+1,1)];
  let frames=0,fight=0,active=0,recovery=0,preparation=0,gyroVisible=0,gyroAction=0,gyroCoverage=0,gyroVisits=0,freeBallsOnCooldown=0;
  let spent=0,reloaded=0,damage=0,taken=0,nailDamage=0,blocked=0,corner=0,airThreat=0,airHits=0,superFrames=0,lowAmmo=0;
  const uses:Record<string,number>={},hits:Record<string,number>={},positions=[new Set<number>(),new Set<number>()];
  let lastActor=m.fighters[seat],lastMove="",lastCast=-1,lastAttack=false;
  while(m.phase!=="finished"&&frames<45000){
    const a=m.fighters[seat],b=m.fighters[1-seat],s=a.johnny!;
    if(a!==lastActor){lastActor=a;lastMove="";lastCast=-1;lastAttack=false;}
    const oldSpent=s.ammo.spent,oldNails=s.nails,oldAssist=s.assist.phase;
    const inputs=bots.map(bot=>bot.sample(m)) as Parameters<Match["step"]>[0];
    m.step(inputs);frames++;
    if(m.phase!=="fight")continue;
    fight++;positions[seat].add(Math.round(a.x/10));positions[1-seat].add(Math.round(b.x/10));
    const actual=m.fighters[seat];if(actual!==a)continue;
    const consumed=Math.max(0,s.ammo.spent-oldSpent);spent+=consumed;reloaded+=Math.max(0,s.nails-oldNails+consumed);
    const attacking=a.state==="attack";
    if(attacking&&(!lastAttack||lastMove!==a.moveId||lastCast!==s.cast))uses[a.moveId]=(uses[a.moveId]??0)+1;
    lastAttack=attacking;lastMove=a.moveId;lastCast=s.cast;
    if(s.cinema)superFrames++;
    if(!m.cinematicActive&&!m.hitstop&&!m.capture){
      active++;if(a.attackPhase==="recovery")recovery++;if(a.attackPhase==="startup")preparation++;
      if(s.assist.phase!=="absent")gyroVisible++;
      if(s.assist.phase==="action")gyroAction++;
      if(s.assist.phase==="action"||s.powers.balls.some(ball=>["flight","ricochet","orbit"].includes(ball.phase)))gyroCoverage++;
      if(s.assist.phase==="absent"&&s.assist.cooldown>0&&s.powers.balls.some(ball=>ball.phase==="available"))freeBallsOnCooldown++;
      if(s.nails<=2)lowAmmo++;if(a.x<120||a.x>1160)corner++;if(b.airborne&&Math.abs(b.x-a.x)<500)airThreat++;
    }
    if(oldAssist==="absent"&&s.assist.phase==="enter")gyroVisits++;
    for(const hit of m.hits){
      if(hit.attacker===seat){damage+=hit.damage;blocked+=Number(hit.blocked);hits[hit.move]=(hits[hit.move]??0)+1;
        if(/johnnyNail|johnnyTrackingHole|johnnyNailBullet|johnnyNailBarrage|johnnyGoldenDrill|johnnyWormhole|johnnyCrossfire/.test(hit.move))nailDamage+=hit.damage;
        if(b.airborne&&!hit.blocked)airHits++;
      }else if(hit.victim===seat)taken+=hit.damage;
    }
  }
  const result={opponent,mode,seat,seed,phase:m.phase,frames,rounds:m.round,wins:m.wins,johnnyRounds:m.wins[seat],opponentRounds:m.wins[1-seat],fightFrames:fight,activeFrames:active,preparationFrames:preparation,recoveryFrames:recovery,nailsSpent:spent,nailsReloaded:reloaded,teamDamage:damage,damageTaken:taken,nailAndFieldDamage:nailDamage,teamDamagePerNail:spent?damage/spent:null,blockedContacts:blocked,gyroVisibleFrames:gyroVisible,gyroActionFrames:gyroAction,gyroCoverageFrames:gyroCoverage,gyroCoverageRatio:active?gyroCoverage/active:0,gyroVisits,unusedFreeBallCooldownFrames:freeBallsOnCooldown,cornerFrames:corner,lowAmmoFrames:lowAmmo,nearbyAirThreatFrames:airThreat,airHits,superFrames,uses,hits,positions:positions.map(set=>set.size)};
  results.push(result);console.log(JSON.stringify({label,opponent,mode,seat,rounds:result.wins,damage,spent,coverage:+result.gyroCoverageRatio.toFixed(3),frames,phase:m.phase}));
}
const frames=Object.fromEntries(Object.entries(characters).map(([id,c])=>[id,Object.fromEntries(Object.entries({...c.moves,...c.specialMoves,...c.superMoves}).map(([name,m])=>[name,{startup:m.startup,active:m.active,recovery:m.recovery,damage:m.damage,stun:m.stun,blockstun:m.blockstun,cost:m.cost??0,rank:m.rank}]))]));
const approvedArt=readdirSync("public/sprites/johnny").filter(name=>name.endsWith(".png")).sort().map(name=>({file:`public/sprites/johnny/${name}`,sha256:createHash("sha256").update(readFileSync(`public/sprites/johnny/${name}`)).digest("hex")}));
const report={label,sourceCommit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),engine:ENGINE_VERSION,date:new Date().toISOString(),setup:{arena:"dojo",difficulties:["hard","hard"],seed,normalRounds:true,modifiedHealth:false,forcedWinner:false,rendered:false},limitations:["One seed per seat/mode/opponent; BOT comparison, not a competitive win rate.","Damage per nail includes team/physical damage; nail-and-field damage is reported separately.","No visual evidence implied by engine-only benchmark; browser recordings are separate."],results,frameData:frames,approvedArt};
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2));console.log(`Report: ${output}`);
