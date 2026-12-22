import {io,type Socket} from 'socket.io-client';
import {writeFileSync} from 'node:fs';
import {snapshot,restore,hashState} from '../src/engine/state';
import {neutral,type InputFrame} from '../src/engine/types';
import {ENGINE_VERSION} from '../src/net/version';
import {INPUT_DELAY,type StartPacket,type StepPacket} from '../src/net/protocol';
const base=new URL(process.argv[3]??'http://localhost/2025/Jogo_de_Luta_Sem_Nome/');
const clients:Socket[]=[],copies:ReturnType<typeof restore>[]=[],counts=[0,0],fight=[0,0],hashes=[new Map<number,string>(),new Map<number,string>()],trace:object[]=[];
const seen=new Set<string>();let maxBalls=0,partial=false,remote=false,trail=false,rear=false,up=false,double=false;
let resolveDone!:()=>void,rejectDone!:(e:unknown)=>void;
const done=new Promise<void>((resolve,reject)=>{resolveDone=resolve;rejectDone=reject}),timer=setTimeout(()=>rejectDone(Error('Mounted LAN timeout')),110000);
function motion(t:number,start:number,family:number,button:'light'|'medium'|'heavy',side:number,input:InputFrame){
 const age=t-start,finish=family===2?3:2;if(age<0||age>finish)return;
 input.down=family===2?age===0||age===3:age<2;input.direction=family<2&&age>0?(side*(family===0?1:-1)) as 1|-1:0;if(age===finish)input.pressed=[button];
}
try{
 const health=await(await fetch(new URL(base.pathname==='/'?'health':'api/health',base))).json();if(health.version!==ENGINE_VERSION)throw Error('Backend/source version mismatch');
 for(let seat=0;seat<2;seat++){
  const socket=io(base.origin,{path:base.pathname+'socket.io/',transports:['websocket'],forceNew:true});clients.push(socket);
  socket.on('match:start',(p:StartPacket)=>{if(p.version!==ENGINE_VERSION)return rejectDone(Error('Start version mismatch'));copies[seat]=restore(p.state)});
  socket.on('match:step',(p:StepPacket)=>{try{
   const m=copies[seat];if(!m)return;m.step(p.inputs);const hash=hashState(snapshot(m));if(hash!==p.hash)throw Error(`Client ${seat} diverged at ${p.tick}`);hashes[seat].set(p.tick,hash);counts[seat]++;
   const input=neutral();if(m.phase==='fight'){
    const t=++fight[seat],a=m.fighters[0],s=a.johnny!,v=s.arsenal.gyro.visit,side=a.facing;
    maxBalls=Math.max(maxBalls,s.powers.balls.length);if(maxBalls!==2)throw Error('Third physical Steel Ball');
    if(s.horse.phase==='mounted')seen.add('mounted');if(s.horse.fall)seen.add('descent');if(v?.order){seen.add(v.order.kind);double ||=v.order.kind==='doubleSpin'&&v.order.releases?.length===2;}
    remote ||=s.arsenal.spatial.remotes.some(r=>r.fired);partial ||=!!s.arsenal.spatial.upper?.mounted;trail ||=s.arsenal.mortars.some(h=>h.mounted&&h.phase==='flight');
    rear ||=s.horse.phase==='mounted'&&s.shots.some(n=>n.move==='johnnyNailBullet'&&n.vx*a.facing<0);up ||=s.horse.phase==='mounted'&&s.shots.some(n=>n.move==='johnnyNailBullet'&&n.vy<0);
    if(seat===0){
     if(t%10===0)trace.push({t,state:a.state,move:a.moveId,meter:a.meter,horse:{phase:s.horse.phase,remaining:s.horse.remaining,fall:s.horse.fall,cooldown:s.horse.cooldown},nails:s.nails,spent:s.ammo.spent,assist:{phase:s.assist.phase,cooldown:s.assist.cooldown},visit:v?{orders:v.orders,kind:v.order?.kind,releases:v.order?.releases}:null,upper:s.arsenal.spatial.upper,remote:s.arsenal.spatial.remotes.length,balls:s.powers.balls.map(b=>({slot:b.slot,cast:b.cast,phase:b.phase}))});
     // The real LAN round starts at zero meter: earn the mount cost with paid confirmed shots.
     for(const start of [70,110,150,190,230])motion(t,start,0,'light',side,input);
     motion(t,280,2,'light',side,input);if(t>=283&&t<335)input.nailHeld=true;
     motion(t,400,2,'medium',side,input);
     for(const start of [470,510])motion(t,start,0,'light',side,input);
     if(t>=473&&t<480)input.direction=-side as 1|-1;if(t>=513&&t<520)input.up=true;
     motion(t,550,0,'medium',side,input);motion(t,590,1,'light',side,input);if(t===605)input.pressed=['light'];
     motion(t,650,1,'heavy',side,input);if(t===670){input.up=true;input.pressed=['light'];}
     motion(t,700,1,'medium',side,input);
     // The mount's existing coaching visit also has a real 90-tick cooldown.
     motion(t,1380,2,'medium',side,input);motion(t,1485,2,'heavy',side,input);if(t===1491)input.pressed=['heavy'];
     motion(t,1535,0,'heavy',side,input);
     motion(t,1680,2,'heavy',side,input);if(t===1686)input.pressed=['medium'];
    }
   }
   socket.emit('match:input',{matchId:p.matchId,tick:p.tick+INPUT_DELAY,input});if(fight.every(t=>t>=1790))resolveDone();
  }catch(e){rejectDone(e)}});
  await new Promise<void>((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject)});
 }
 const ack=async(s:Socket,event:string,payload:object)=>{const r=await s.timeout(2500).emitWithAck(event,payload);if(!r.ok)throw Error(event+': '+JSON.stringify(r));return r};
 const room=await ack(clients[0],'room:create',{version:ENGINE_VERSION});await ack(clients[1],'room:join',{code:room.data.room.code,version:ENGINE_VERSION});await ack(clients[0],'room:arena',{id:'dojo',mode:'classico'});
 for(let i=0;i<2;i++){await ack(clients[i],'room:select',{character:i?'samurai':'johnny'});await ack(clients[i],'room:confirm',{});await ack(clients[i],'room:ready',{ready:true})}await ack(clients[0],'room:start',{});await done;
 const common=[...hashes[0]].filter(([tick])=>hashes[1].has(tick));if(!common.every(([tick,h])=>hashes[1].get(tick)===h))throw Error('Client hashes differ');
 const exercised={partial,remote,trail,rear,up,double,maxBalls,seen:[...seen]};if(!partial||!remote||!trail||!rear||!up||!double||!seen.has('winds')||!seen.has('mounted')||!seen.has('descent'))throw Error('Missing mounted exercise: '+JSON.stringify(exercised));
 const report={version:ENGINE_VERSION,url:base.href,counts,fightFrames:fight,matchingStepHashes:common.length,divergences:0,...exercised,topology:'Two actual Socket.IO clients on this computer; every authoritative step replayed and hashed. Only real command-buffer inputs, no imposed damage or mid-match state changes.',trace};
 writeFileSync(process.argv[2]??'deployment/msfd-work/j10-mounted-published-lan.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,trace:undefined}));
}catch(error){writeFileSync((process.argv[2]??'deployment/msfd-work/j10-mounted-published-lan.json').replace(/\.json$/,'.failed.json'),JSON.stringify({passed:false,error:String(error),counts,fight,seen:[...seen],partial,remote,trail,rear,up,double,trace},null,2));throw error;}
finally{clearTimeout(timer);clients.forEach(s=>s.disconnect())}
