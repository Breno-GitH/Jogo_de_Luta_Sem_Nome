import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {execFileSync} from "node:child_process";

const args=Object.fromEntries(process.argv.slice(2).map(a=>{const [k,...v]=a.replace(/^--/,"").split("=");return [k,v.join("=")];}));
const baseline=resolve(args['baseline-root']??"deployment/msfd-work/j9-baseline"),current=resolve("."),baselineRef=args['baseline-ref']??'16d7df2',baselineLabel=args['baseline-label']??'8.1';
if(!existsSync(resolve(baseline,"src/engine/combat.ts"))){mkdirSync(baseline,{recursive:true});const archive=resolve(baseline,"../j9-baseline-source.tar");execFileSync("git",["archive","--format=tar","-o",archive,baselineRef,"src"]);execFileSync("tar",["-xf",archive,"-C",baseline]);}
const load=(root:string,file:string)=>import(pathToFileURL(resolve(root,"src",file)).href);
const engineRoot=args.engine==="baseline"?baseline:current;
const {Match}=await load(engineRoot,"engine/combat.ts"),{characters}=await load(engineRoot,"engine/characters.ts");
const {Bot:OldBot}=await load(baseline,"engine/bot.ts");
const {Bot:JohnnyBot}=await load(args["johnny-bot"]==="current"?current:baseline,"engine/bot.ts");
const opponents=(args.opponents??"goku,asta,xebec,yuta,dio,ben,sasuke,luffy").split(',');
const grids=[{seed:731,arena:"dojo"},{seed:1731,arena:"budokai"},{seed:2731,arena:"cairo"}];
const output=args.out??"deployment/msfd-work/j9-benchmark.json",label=args.label??`${args.engine}-${args["johnny-bot"]}`;
const specialIds=["johnnyNailBullet","johnnyNailBarrage","johnnyGoldenDrill","johnnyTrackingHole","johnnyWormhole","johnnyCrossfire","johnnyTea","johnnySlowDancer","johnnyGoldenTandem"];
const results:any[]=[];
for(const grid of grids)for(const mode of ["classico","interativo"])for(const seat of [0,1])for(const opponent of opponents){
  if(results.length>=Number(args.limit??96))break;
  const selected=seat===0?[characters.johnny,characters[opponent]]:[characters[opponent],characters.johnny];
  const m=new Match(selected[0],{arenaId:grid.arena,arenaMode:mode},selected[1]);
  const bots=[seat===0?new JohnnyBot("hard",grid.seed,0):new OldBot("hard",grid.seed,0),seat===1?new JohnnyBot("hard",grid.seed+1,1):new OldBot("hard",grid.seed+1,1)];
  const casts=new Map<string,any>(),provenance=new Map<number,any>(),visits=new Map<string,number>();
  const d={directNails:0,traps:0,gyro:0,horses:0,resonance:0,normals:0,super:0,other:0};
  let actionable=0,hitstun=0,blockstun=0,emptyAmmo=0,gyroReady=0; let frames=0,active=0,nails=0,reloaded=0,reloadFrames=0,preparation=0,recovery=0,coverage=0,gyroAction=0,gyroVisible=0,airThreat=0,airContacts=0,approaches=0,approachHits=0,spaceRecovered=0,corner=0,damageTaken=0;
  let approach=false,closeAt=-1,castToken="",lastComboOwner:any=null;
  const original=m.applyCompanionContact.bind(m);
  m.applyCompanionContact=(f:any,move:any,id:string,volume:any,...rest:any[])=>{
    const s=f.johnny;let category="other",sourceCast:number|undefined,air=false,rushing=false;
    if(f.id===seat&&s){
      air=!!f.opponent.airborne;rushing=(f.opponent.x-f.x)*f.opponent.vx<0&&Math.abs(f.opponent.vx)>=3;
      if(/^johnny(FieldHole|Trap|Residual|Hunt|PhantomMine|Mortar|SurfaceSeed|SurfaceHole)/.test(id)){category="traps";const h=s.powers.holes.find((h:any)=>id.split(":").includes(String(h.id)));sourceCast=h?.sourceCast??h?.nail?.cast??s.arsenal?.mortars.find((h:any)=>id.split(":").includes(String(h.id)))?.cast;}
      else if(/^johnny(Resonance|BallBreaker)/.test(id)){category="resonance";sourceCast=s.powers.resonance?.sourceCast;}
      else if(/^johnny(Horse|Cavalry)/.test(id)){category="horses";sourceCast=s.cast;}
      else if(/^johnny(SteelBall|Whirl|SpinRecoil|SpinBall|SpinPunch|Gyro|Assist|ArsenalBall|Reversal)/.test(id)){category="gyro";const ball=s.powers.balls.find((b:any)=>id.includes(`:${b.slot}:${b.cast}`));sourceCast=ball?.sourceCast??s.assist.originCast??visits.get(`${m.round}:${s.assist.cast}`);}
      else if(move.kind==="johnnyNail"||specialIds.slice(0,6).includes(id)||id.startsWith("johnnyNail:")){category="directNails";const p=id.startsWith("johnnyNail:")?s.shots.find((p:any)=>p.id===Number(id.split(":")[1])):null;sourceCast=p?.cast??s.cast;}
      else if(s.horse.phase==="mounted"&&/^(stand|crouch|air)_/.test(id)&&id!=="crouch_light")category="horses";
      else category="normals";
    }
    const hit=original(f,move,id,volume,...rest);
    if(hit&&f.id===seat)provenance.set(hit.serial,{category,sourceCast,air,rushing});
    return hit;
  };
  const positions=[new Set<number>(),new Set<number>()];
  while(m.phase!=="finished"&&frames<60000){
    const a=m.fighters[seat],b=m.fighters[1-seat],s=a.johnny,round=m.round;
    if(a!==lastComboOwner){lastComboOwner=a;castToken="";closeAt=-1;approach=false;}
    const spent=s.ammo.spent,ammo=s.nails;
    m.step(bots.map((bot:any)=>bot.sample(m)));frames++;
    if(m.fighters[seat]!==a)continue;
    const token=`${round}:${s.cast}`;
    if(token!==castToken&&a.state==="attack"){
      castToken=token;casts.set(token,{move:a.moveId,cast:s.cast,round,contacts:0,damage:0,nails:0});
    }
    nails+=Math.max(0,s.ammo.spent-spent);reloaded+=Math.max(0,s.nails-ammo+Math.max(0,s.ammo.spent-spent));
    const cast=casts.get(token);if(cast)cast.nails+=Math.max(0,s.ammo.spent-spent);
    if(s.assist.phase!=="absent"&&!visits.has(`${round}:${s.assist.cast}`))visits.set(`${round}:${s.assist.cast}`,s.cast);
    if(m.phase==="fight"&&!m.cinematicActive&&!m.hitstop&&!m.capture&&!m.temporal.isFrozen(a.id)){
      active++;if(['idle','walk','crouch','air','landing','dash'].includes(a.state))actionable++;if(a.state==='hitstun')hitstun++;if(a.state==='blockstun')blockstun++;if(s.nails===0)emptyAmmo++;if(s.assist.phase==='absent'&&!s.assist.cooldown)gyroReady++;positions.forEach((set,i)=>set.add(Math.round(m.fighters[i].x/10)));
      if(s.reload.phase!=="off")reloadFrames++;
      if(a.attackPhase==="startup")preparation++;if(a.attackPhase==="recovery")recovery++;
      if(s.assist.phase!=="absent")gyroVisible++;if(s.assist.phase==="action")gyroAction++;
      if(s.assist.phase==="action"||s.powers.balls.some((p:any)=>["flight","ricochet","orbit"].includes(p.phase))||s.powers.resonance||s.arsenal?.gyro.visit||s.powers.balls.some((b:any)=>b.arsenal))coverage++;
      const gap=Math.abs(b.x-a.x),closing=(b.x-a.x)*b.vx<0&&Math.abs(b.vx)>=3&&gap<300;
      if(closing&&!approach)approaches++;approach=closing;
      if(b.airborne&&gap<600)airThreat++;
      if(gap<130&&closeAt<0)closeAt=frames;
      if(closeAt>=0&&gap>300&&frames-closeAt<=120){spaceRecovered++;closeAt=-1;}
      if(closeAt>=0&&frames-closeAt>120)closeAt=-1;
      if(a.x<130||a.x>1150)corner++;
    }
    for(const hit of m.hits){
      if(hit.attacker===seat){
        const p=provenance.get(hit.serial);
        const category=hit.move.startsWith("johnnySuper:")?"super":p?.category??(s.horse.phase==="mounted"&&/^(stand|crouch|air)_/.test(hit.move)?"horses":"normals");
        d[category as keyof typeof d]+=hit.damage;
        if(!hit.blocked&&hit.damage){
          if(p?.air)airContacts++;if(p?.rushing)approachHits++;
          const origin=casts.get(`${round}:${p?.sourceCast??s.cast}`);if(origin){origin.contacts++;origin.damage+=hit.damage;}
        }
      }else if(hit.victim===seat)damageTaken+=hit.damage;
    }
  }
  if(m.phase!=="finished")throw Error(`Unfinished match ${label}/${opponent}/${mode}/P${seat+1}/${grid.seed}`);
  const usage=Object.fromEntries(specialIds.map(id=>{const c=[...casts.values()].filter(c=>c.move===id);return[id,{opportunities:c.length,successful:c.filter(c=>c.contacts>0).length,damage:c.reduce((n,c)=>n+c.damage,0),nails:c.reduce((n,c)=>n+c.nails,0)}];}));
  const opportunities=Object.values(usage).reduce((n:any,c:any)=>n+c.opportunities,0) as number;
  const ordinaryDamage=Object.entries(d).filter(([k])=>k!=="super").reduce((n,[,v])=>n+v,0);
  const row={label,opponent,mode,seat,seed:grid.seed,arena:grid.arena,frames,wins:m.wins,johnnyRounds:m.wins[seat],opponentRounds:m.wins[1-seat],phase:m.phase,activeFrames:active,actionableFrames:actionable,hitstunFrames:hitstun,blockstunFrames:blockstun,emptyAmmoFrames:emptyAmmo,gyroReadyFrames:gyroReady,damage:d,ordinaryDamage,damageTaken,nailsSpent:nails,nailsReloaded:reloaded,directNailDamagePerUnit:nails?d.directNails/nails:0,territorialDamagePerUnit:nails?(d.directNails+d.traps)/nails:0,ordinaryDamagePerOpportunity:opportunities?ordinaryDamage/opportunities:0,reloadFrames,preparationFrames:preparation,recoveryFrames:recovery,gyroCoverageFrames:coverage,gyroCoverageRatio:active?coverage/active:0,gyroActionFrames:gyroAction,gyroVisibleFrames:gyroVisible,airThreatFrames:airThreat,antiAirContacts:airContacts,approachEpisodes:approaches,contactsAgainstApproach:approachHits,spaceRecoveredEpisodes:spaceRecovered,cornerFrames:corner,usage,positions:positions.map(p=>p.size)};
  results.push(row);console.log(JSON.stringify({label,n:results.length,opponent,seat,mode,seed:grid.seed,wins:row.wins,nails,nailDamage:d.directNails,gyro:d.gyro,horse:d.horses,frames}));
}
const digest=(root:string)=>{const dir=resolve(root,"src/engine"),hash=createHash("sha256");for(const file of readdirSync(dir).filter(x=>x.endsWith(".ts")).sort())hash.update(file+"\n"+readFileSync(resolve(dir,file),"utf8").replaceAll("\r\n","\n"));return hash.digest("hex")};
const sourceState={engineSha256:digest(engineRoot),opponentBotSha256:createHash("sha256").update(readFileSync(resolve(baseline,"src/engine/bot.ts"),"utf8").replaceAll("\r\n","\n")).digest("hex"),sourceDiff:execFileSync("git",["diff","--stat","--","src"],{encoding:"utf8"}).trim(),seedMeaning:"BOT seeds as listed, with the same default deterministic arena state in corresponding cases"};
const report={label,sourceState,code:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),engine:args.engine,johnnyBot:args["johnny-bot"],opponentBot:"frozen 8.1",baseline:"16d7df2",date:new Date().toISOString(),setup:{opponents,grids,modes:["classico","interativo"],seats:[0,1],difficulty:"hard",normalRounds:true,modifiedHealth:false,forcedWinner:false},definitions:{damage:"Actual recorded contact damage, separated by contact origin; Super excluded from ordinary damage.",opportunity:"A committed ordinary special cast, not every button attempted; success requires an unblocked damaging contact attributed to that cast.",ammoEfficiency:"Direct nail damage / every actual nail debit. Trap damage and team damage are reported separately.",coverage:"Legacy plus 9.0 active assistance/flight/orbit/ricochet coverage plus an actual Golden Resonance entity.",space:"Close range under 130 to spacing above 300 within 120 frames; diagnostic geometry, not proof of causal escape.",antiAir:"Unblocked companion/projectile contacts with an airborne target at contact; public-state observation only."},limitations:["BOT win rates are diagnostic, not proof of competitive balance.","The opponent controller is frozen across cohorts. Compare current engine + old Johnny BOT before current engine + updated BOT.","Delayed contacts without identifiable source-cast metadata cannot be attributed precisely to per-special success; aggregate damage remains exact.","A cast may spend nails after another action starts; total ammo is authoritative, per-cast debit is diagnostic."],frameData:Object.fromEntries(specialIds.map(id=>[id,characters.johnny.specialMoves[id]])),results};
report.opponentBot='frozen '+baselineLabel;report.baseline=baselineRef;
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+"\n");console.log(`Report ${output}`);
