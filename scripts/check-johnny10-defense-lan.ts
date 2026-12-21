import {io,type Socket} from 'socket.io-client';
import {writeFileSync} from 'node:fs';
import {snapshot,restore,hashState} from '../src/engine/state';
import {neutral,type InputFrame} from '../src/engine/types';
import {ENGINE_VERSION} from '../src/net/version';
import {INPUT_DELAY,type StartPacket,type StepPacket} from '../src/net/protocol';
const base=new URL(process.argv[3]??'http://localhost/2025/Jogo_de_Luta_Sem_Nome/');
const clients:Socket[]=[],copies:ReturnType<typeof restore>[]=[],counts=[0,0],fight=[0,0],hashes=[new Map<number,string>(),new Map<number,string>()],trace:object[]=[];
let pushes=0,cancels=0,hidden=false,released=false,requestedPush=false,requestedCancel=false,blocked=0,sourceHealth=0;
let resolveDone!:()=>void,rejectDone!:(e:unknown)=>void;
const done=new Promise<void>((resolve,reject)=>{resolveDone=resolve;rejectDone=reject}),timer=setTimeout(()=>rejectDone(Error('Defense LAN timeout')),100000);
function shot(t:number,start:number,side:number,i:InputFrame){const age=t-start;if(age<0||age>2)return;i.down=age<2;i.direction=age?side as 1|-1:0;if(age===2)i.pressed=['light'];}
function tea(t:number,i:InputFrame){const age=t-480;if(age>=0&&age<=3){i.down=age===0||age===3;if(age===3)i.pressed=['light'];}if(t>=483&&t<535)i.nailHeld=true;}
try{
 const health=await(await fetch(new URL(base.pathname==='/'?'health':'api/health',base))).json();if(health.version!==ENGINE_VERSION)throw Error('Backend/source version mismatch');
 for(let seat=0;seat<2;seat++){
  const socket=io(base.origin,{path:base.pathname+'socket.io/',transports:['websocket'],forceNew:true});clients.push(socket);
  socket.on('match:start',(p:StartPacket)=>{if(p.version!==ENGINE_VERSION)return rejectDone(Error('Start version mismatch'));copies[seat]=restore(p.state)});
  socket.on('match:step',(p:StepPacket)=>{try{
   const m=copies[seat];if(!m)return;m.step(p.inputs);const hash=hashState(snapshot(m));if(hash!==p.hash)throw Error(`Client ${seat} diverged at ${p.tick}`);hashes[seat].set(p.tick,hash);counts[seat]++;
   const input=neutral();if(m.phase==='fight'){
    const t=++fight[seat],a=m.fighters[0],b=m.fighters[1],s=a.johnny!,d=s.tactics.defense,side=a.facing;
    pushes=Math.max(pushes,d?.pushes??0);cancels=Math.max(cancels,d?.cancels??0);hidden ||=a.state==='attack'&&a.moveId==='johnnyWormhole'&&!a.hurtboxes().length;released ||=hidden&&a.state==='idle'&&a.hurtboxes().length>0;
    if(seat===0){
     blocked+=m.hits.filter(h=>h.victim===0&&h.blocked).length;sourceHealth=Math.max(sourceHealth,b.data.health-b.health);
     for(const start of [70,110,150,190,230,270,310,350,390,430])shot(t,start,side,input);tea(t,input);
     if(t>=600){input.direction=-side as 1|-1;input.down=true;}
     if(t>630&&!m.hitstop&&a.state==='blockstun'&&d?.permit&&!d.cooldown){
      if(!requestedPush&&a.meter>=15){input.pressed=['light','medium'];requestedPush=true;}
      else if(pushes&&!requestedCancel&&a.meter>=25){input.pressed=['medium','heavy'];requestedCancel=true;}
     }
     if(t%10===0)trace.push({t,state:a.state,move:a.moveId,meter:a.meter,health:a.health,x:a.x,otherX:b.x,nails:s.nails,defense:d,shell:s.arsenal.spatial.shell,blocked});
    }else if(t>=630){
     const gap=Math.abs(a.x-b.x);if(gap>88)input.direction=Math.sign(a.x-b.x) as 1|-1;
     else{input.down=true;if(t%48===0)input.pressed=['medium'];}
    }
   }
   socket.emit('match:input',{matchId:p.matchId,tick:p.tick+INPUT_DELAY,input});if(fight.every(t=>t>=1450))resolveDone();
  }catch(e){rejectDone(e)}});
  await new Promise<void>((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject)});
 }
 const ack=async(s:Socket,event:string,payload:object)=>{const r=await s.timeout(2500).emitWithAck(event,payload);if(!r.ok)throw Error(event+': '+JSON.stringify(r));return r};
 const room=await ack(clients[0],'room:create',{version:ENGINE_VERSION});await ack(clients[1],'room:join',{code:room.data.room.code,version:ENGINE_VERSION});await ack(clients[0],'room:arena',{id:'dojo',mode:'classico'});
 for(let i=0;i<2;i++){await ack(clients[i],'room:select',{character:i?'goku':'johnny'});await ack(clients[i],'room:confirm',{});await ack(clients[i],'room:ready',{ready:true})}await ack(clients[0],'room:start',{});await done;
 const common=[...hashes[0]].filter(([tick])=>hashes[1].has(tick));if(!common.every(([tick,h])=>hashes[1].get(tick)===h))throw Error('Client hashes differ');
 if(!pushes||!cancels||!hidden||!released||!blocked||sourceHealth<=0)throw Error('Missing paid real defense: '+JSON.stringify({pushes,cancels,hidden,released,blocked,sourceHealth}));
 const report={version:ENGINE_VERSION,url:base.href,counts,fightFrames:fight,matchingStepHashes:common.length,divergences:0,pushes,cancels,hidden,released,blocked,damageToEarnMeter:sourceHealth,topology:'Two actual Socket.IO clients on this computer. Johnny earns meter through paid shots; Goku approaches and uses actual low kicks. Every authoritative state is replayed and hashed; no health, meter, stun or positions are changed mid-match.',trace};
 writeFileSync(process.argv[2]??'deployment/msfd-work/j10-defense-published-lan.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,trace:undefined}));
}catch(error){writeFileSync((process.argv[2]??'deployment/msfd-work/j10-defense-published-lan.json').replace(/\.json$/,'.failed.json'),JSON.stringify({passed:false,error:String(error),counts,fight,pushes,cancels,hidden,released,blocked,requestedPush,requestedCancel,trace},null,2));throw error;}
finally{clearTimeout(timer);clients.forEach(s=>s.disconnect())}
