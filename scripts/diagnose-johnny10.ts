import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
const root=resolve(args.engine==='current'?'.':'deployment/msfd-work/j10-baseline');
const {Match}=await import(pathToFileURL(resolve(root,'src/engine/combat.ts')).href);
const {characters}=await import(pathToFileURL(resolve(root,'src/engine/characters.ts')).href);
const ids=['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'];
const cases=['ki-pressure','beam-light','beam-medium','beam-heavy','beam-corner','teleport-melee','air-pressure','empty-ammo'] as const;
const neutral=()=>({direction:0,down:false,pressed:[] as string[],up:false,nailHeld:false});
const free=(f:any)=>['idle','walk','crouch','air','landing','dash'].includes(f.state);
const results:any[]=[];
for(const name of cases)for(const side of [1,-1])for(let index=0;index<ids.length;index++){
 const m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';
 const [a,b]=m.fighters;a.x=side===1?(name==='beam-corner'?55:270):(name==='beam-corner'?1225:1010);b.x=a.x+side*(name==='teleport-melee'?290:name==='beam-corner'?370:590);a.facing=side;b.facing=-side;a.meter=100;
 if(name==='empty-ammo')a.johnny.nails=0;
 const r:any={name,side,requested:ids[index],requests:[],starts:[],opponentStarts:[],hits:[],firstFreeAfterBlock:null,frames:{actionable:0,hitstun:0,blockstun:0,recovery:0,empty:0,gyroReady:0},samples:[]};
 const motion=(t:number,input:any)=>{const at=[8,70,135,205].find(x=>t>=x&&t<=x+3);if(at===undefined)return;const n=t-at,family=Math.floor(index/3);input.direction=0;input.down=false;if(n===0)input.down=true;if(n===1){if(family<2){input.down=true;input.direction=side*(family===0?1:-1);}}if(n===2||n===3){input.down=family===2&&n===3;input.direction=family===2?0:side*(family===0?1:-1);}if(n===3){input.pressed=[['light','medium','heavy'][index%3]];input.nailHeld=index===6;r.requests.push({t,state:a.state,stun:a.stun,move:a.moveId,nails:a.johnny.nails,gyro:a.johnny.assist.phase,cooldown:a.johnny.assist.cooldown});}};
 let priorCast=-1,priorBCast=-1,sawBlock=false;
 for(let t=0;t<300;t++){
  const i=neutral(),j=neutral();i.direction=-a.facing;motion(t,i);
  if(index===6&&a.moveId==='johnnyTea'&&a.state==='attack'){i.nailHeld=t%65<45;if(!i.pressed.length){i.direction=0;i.down=false;}}
  if(free(b)){
   if(name==='teleport-melee'||name==='empty-ammo'){
    const gap=Math.abs(a.x-b.x);if(gap>150&&b.gokuTeleportLock===0)b.attack('teleport_medium');else if(gap>80)j.direction=Math.sign(a.x-b.x);else b.attack(t%2?'stand_medium':'stand_light');
   }else if(name==='air-pressure'){
    if(!b.airborne&&t%90<6)j.pressed=['jump'];else if(b.airborne)b.attack('air_medium');else b.attack('ki_medium');
   }else b.attack(name==='ki-pressure'||name==='empty-ammo'?'ki_medium':name==='beam-light'?'kamehameha_light':name==='beam-medium'?'kamehameha_medium':'kamehameha_heavy');
  }
  const before=a.state;m.step([i,j]);
  if(a.johnny.cast!==priorCast){priorCast=a.johnny.cast;if(a.state==='attack')r.starts.push({t,move:a.moveId,nails:a.johnny.nails});}
  if(b.gokuCastSerial!==priorBCast&&b.state==='attack'){priorBCast=b.gokuCastSerial;r.opponentStarts.push({t,move:b.moveId});}
  if(a.state==='blockstun')sawBlock=true;
  if(sawBlock&&free(a)&&r.firstFreeAfterBlock===null)r.firstFreeAfterBlock=t;
  if(free(a))r.frames.actionable++;if(a.state==='hitstun')r.frames.hitstun++;if(a.state==='blockstun')r.frames.blockstun++;
  if(a.state==='attack'&&a.attackPhase==='recovery')r.frames.recovery++;if(a.johnny.nails===0)r.frames.empty++;
  if(a.johnny.assist.phase==='absent'&&!a.johnny.assist.cooldown)r.frames.gyroReady++;
  for(const h of m.hits)r.hits.push({t,move:h.move,attacker:h.attacker,damage:h.damage,blocked:h.blocked});
  if(t%15===0||before!==a.state)r.samples.push({t,state:a.state,move:a.moveId,stun:a.stun,x:a.x,otherX:b.x,otherState:b.state,otherMove:b.moveId,beams:m.beams.map((q:any)=>({id:q.id,age:q.age,length:q.length})),hurt:a.hurtboxes()});
 }
 r.accepted=r.requests.filter((q:any)=>r.starts.some((s:any)=>s.move===r.requested&&s.t>=q.t&&s.t<=q.t+9)).length;
 r.damageTaken=r.hits.filter((h:any)=>h.attacker===1).reduce((n:number,h:any)=>n+h.damage,0);r.damageDealt=r.hits.filter((h:any)=>h.attacker===0).reduce((n:number,h:any)=>n+h.damage,0);r.spent=a.johnny.ammo.spent;results.push(r);
}
const out=args.out??'docs/characters/johnny/evidence/rework-v10/pressure-baseline.json';mkdirSync(dirname(out),{recursive:true});
writeFileSync(out,JSON.stringify({engineRoot:root,code:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),policy:'Actual command-buffer inputs, mirrored sides, visible-state pressure policy, unmodified collision/stun/damage, 300 ticks per trial. Set positions/meter are controlled initial conditions; no damage/winner is imposed.',results},null,2)+'\n');
console.log(JSON.stringify({out,trials:results.length,summary:cases.map(name=>{const rows=results.filter(r=>r.name===name);return{name,requests:rows.reduce((n,r)=>n+r.requests.length,0),accepted:rows.reduce((n,r)=>n+r.accepted,0),damageTaken:rows.reduce((n,r)=>n+r.damageTaken,0),damageDealt:rows.reduce((n,r)=>n+r.damageDealt,0),frames:rows.reduce((n,r)=>(Object.keys(n).forEach(k=>n[k]+=r.frames[k]),n),{actionable:0,hitstun:0,blockstun:0,recovery:0,empty:0,gyroReady:0})}})},null,2));
