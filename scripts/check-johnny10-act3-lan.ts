import {io,type Socket} from 'socket.io-client';
import {writeFileSync} from 'node:fs';
import {snapshot,restore,hashState} from '../src/engine/state';
import {neutral,type InputFrame} from '../src/engine/types';
import {ENGINE_VERSION} from '../src/net/version';
import {INPUT_DELAY,type StartPacket,type StepPacket} from '../src/net/protocol';
import {johnnyAct3BodyCel} from '../src/engine/johnny-act3';
const base=new URL(process.argv[3]??'http://localhost/2025/Jogo_de_Luta_Sem_Nome/');
const clients:Socket[]=[],copies:ReturnType<typeof restore>[]=[],counts=[0,0],fight=[0,0],hashes=[new Map<number,string>(),new Map<number,string>()],seen=new Set<string>();
let surface=false,compact=false,field=false,remote=false,omni=false,gyro=false,held=false,maxSpent=0,maxExits=0,manualRemote=false;
let hidden=false,bodyArm=false,bodyTorso=false,moving=false;
const trace:object[]=[];
let resolveDone!:()=>void,rejectDone!:(e:unknown)=>void;
const done=new Promise<void>((resolve,reject)=>{resolveDone=resolve;rejectDone=reject}),timeout=setTimeout(()=>rejectDone(Error('Published nail/portal revision LAN timeout: '+JSON.stringify({counts,fight,seen:[...seen]}))),45000);
function motion(t:number,start:number,family:number,button:'light'|'medium'|'heavy',side:number,input:InputFrame){
 const age=t-start,finish=family===2?3:2;if(age<0||age>finish)return;
 // Johnny's actual command parser requires two released ticks between down taps.
 input.down=family===2?age===0||age===3:age<2;input.direction=family<2&&age>0?(side*(family===0?1:-1)) as 1|-1:0;
 if(age===finish)input.pressed=[button];
}
try{
 const health=await(await fetch(new URL('api/health',base))).json();if(health.version!==ENGINE_VERSION)throw Error('Apache/backend/source engine versions differ');
 for(let seat=0;seat<2;seat++){
  const s=io(base.origin,{path:new URL('socket.io/',base).pathname,transports:['websocket'],forceNew:true});clients.push(s);
  s.on('match:start',(p:StartPacket)=>{if(p.version!==ENGINE_VERSION)return rejectDone(Error('Start version differs'));copies[seat]=restore(p.state)});
  s.on('match:step',(p:StepPacket)=>{try{
   const m=copies[seat];if(!m)return;m.step(p.inputs);const h=hashState(snapshot(m));if(h!==p.hash)throw Error(`Published state divergence at client ${seat}, tick ${p.tick}`);
   counts[seat]++;hashes[seat].set(p.tick,h);const input=neutral();
   if(m.phase==='fight'){
    const t=++fight[seat],a=m.fighters[0],s=a.johnny!,q=s.arsenal,side=a.facing;
    if(a.state==='attack')seen.add(a.moveId);field ||=!!q.spatial.upper;remote ||=q.spatial.remotes.length>0;omni ||=!!q.spatial.omni;
    hidden ||=johnnyAct3BodyCel(a)===-1;bodyArm ||=q.spatial.remotes.some(r=>r.part==='hand'&&r.fired);bodyTorso ||=q.spatial.remotes.some(r=>r.part==='torso'&&r.fired);
    moving ||=s.field.exits.some(e=>e.motion?.surface==='ground'&&e.motion.travel>8);
    surface ||=q.mortars.some(h=>h.phase==='active');compact ||=s.shots.some(p=>p.arsenal?.type==='cannon'&&p.arsenal.radius<=10);gyro ||=s.assist.phase==='action';held ||=p.inputs[0].nailHeld===true;maxSpent=Math.max(maxSpent,s.ammo.spent);maxExits=Math.max(maxExits,s.field.exits.length);
    if(s.powers.balls.length!==2)throw Error('Physical Steel Ball inventory changed');
    if(seat===0){
     if(t%10===0)trace.push({t,state:a.state,move:a.moveId,nails:s.nails,reload:s.reload.phase,assist:s.assist.phase,field:q.spatial.mines.length,remotes:q.spatial.remotes.length,omni:!!q.spatial.omni});
     motion(t,10,0,'light',side,input);motion(t,80,2,'light',side,input);if(t>=82&&t<145)input.nailHeld=true;
     motion(t,180,0,'medium',side,input);motion(t,255,0,'heavy',side,input);motion(t,300,1,'light',side,input);motion(t,390,1,'medium',side,input);
     if(t===320||t===333||t===346)input.pressed=[t===333?'heavy':'light'];
     if(t===408)input.pressed=['light'];motion(t,480,1,'heavy',side,input);
     if(t===520){input.up=true;input.pressed=['medium'];manualRemote=true;}
     if(t===550){input.up=true;input.pressed=['heavy'];}
     motion(t,580,2,'heavy',side,input);if(t===625){input.down=true;input.pressed=['medium'];}
    }
   }
   s.emit('match:input',{matchId:p.matchId,tick:p.tick+INPUT_DELAY,input});if(fight.every(t=>t>=680))resolveDone();
  }catch(e){rejectDone(e)}});
  await new Promise<void>((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject)});
 }
 const ack=async(s:Socket,event:string,payload:object)=>{const r=await s.timeout(2500).emitWithAck(event,payload);if(!r.ok)throw Error(event+': '+JSON.stringify(r));return r};
 const room=await ack(clients[0],'room:create',{version:ENGINE_VERSION});await ack(clients[1],'room:join',{code:room.data.room.code,version:ENGINE_VERSION});
 await ack(clients[0],'room:arena',{id:'dojo',mode:'classico'});
 for(let i=0;i<2;i++){await ack(clients[i],'room:select',{character:i?'samurai':'johnny'});await ack(clients[i],'room:confirm',{});await ack(clients[i],'room:ready',{ready:true})}
 await ack(clients[0],'room:start',{});await done;
 const common=[...hashes[0]].filter(([tick])=>hashes[1].has(tick));if(!common.every(([tick,h])=>hashes[1].get(tick)===h))throw Error('Published client hashes differ');
 for(const id of ['johnnyNailBullet','johnnyTea','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyGoldenTandem'])if(!seen.has(id))throw Error('Missing published command '+id);
 if(!surface||!compact||!field||!remote||!omni||!gyro||!held||!manualRemote||!hidden||!bodyArm||!bodyTorso||!moving||maxExits>3||maxSpent<5)throw Error('Published ACT3 states not exercised: '+JSON.stringify({surface,compact,field,remote,omni,gyro,held,hidden,bodyArm,bodyTorso,moving,maxExits,maxSpent}));
 const report={url:base.href,version:ENGINE_VERSION,counts,fightFrames:fight,matchingStepHashes:common.length,commands:[...seen],surface,compact,field,remote,omni,gyro,held,manualRemote,hidden,bodyArm,bodyTorso,moving,maxExits,maxSpent,divergences:0,trace,topology:'Two actual Socket.IO clients through the published Apache WebSocket proxy on this computer; authoritative input-only protocol, every received step replayed and compared.'};
 writeFileSync(process.argv[2]??'deployment/msfd-work/j10-act3-published-lan.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({matchingStepHashes:common.length,divergences:0,hidden,bodyArm,bodyTorso,moving,maxExits,maxSpent}));
}catch(error){
 const out=process.argv[2]??'deployment/msfd-work/j10-act3-published-lan.json';
 writeFileSync(out.replace(/\.json$/,'.failed.json'),JSON.stringify({passed:false,error:String(error),counts,fightFrames:fight,commands:[...seen],surface,compact,field,remote,omni,gyro,held,manualRemote,maxExits,maxSpent,trace},null,2)+'\n');throw error;
}finally{clearTimeout(timeout);clients.forEach(s=>s.disconnect())}
