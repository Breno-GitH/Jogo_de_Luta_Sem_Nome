import {io,type Socket} from 'socket.io-client';
import {writeFileSync} from 'node:fs';
import {snapshot,restore,hashState} from '../src/engine/state';
import {neutral,type InputFrame} from '../src/engine/types';
import {ENGINE_VERSION} from '../src/net/version';
import {INPUT_DELAY,type StartPacket,type StepPacket} from '../src/net/protocol';
const base=new URL(process.argv[3]??'http://localhost/2025/Jogo_de_Luta_Sem_Nome/');
const clients:Socket[]=[],copies:ReturnType<typeof restore>[]=[],counts=[0,0],fight=[0,0],hashes=[new Map<number,string>(),new Map<number,string>()];
const seen=new Set<string>(),trace:object[]=[];let held=false,scan=false,lift=false,skin=false,independent=false,maxOrders=0;
let resolveDone!:()=>void,rejectDone!:(e:unknown)=>void;
const done=new Promise<void>((resolve,reject)=>{resolveDone=resolve;rejectDone=reject}),timer=setTimeout(()=>rejectDone(Error('Published Gyro LAN timeout')),60000);
function motion(t:number,start:number,family:number,button:'light'|'medium'|'heavy',side:number,input:InputFrame){
 const age=t-start,finish=family===2?3:2;if(age<0||age>finish)return;
 input.down=family===2?age===0||age===3:age<2;input.direction=family<2&&age>0?(side*(family===0?1:-1)) as 1|-1:0;
 if(age===finish)input.pressed=[button];
}
try{
 const health=await(await fetch(new URL(base.pathname==='/'?'health':'api/health',base))).json();if(health.version!==ENGINE_VERSION)throw Error('Backend/source version mismatch');
 for(let seat=0;seat<2;seat++){
  const socket=io(base.origin,{path:base.pathname+'socket.io/',transports:['websocket'],forceNew:true});clients.push(socket);
  socket.on('match:start',(p:StartPacket)=>{if(p.version!==ENGINE_VERSION)return rejectDone(Error('Start version mismatch'));copies[seat]=restore(p.state)});
  socket.on('match:step',(p:StepPacket)=>{try{
   const m=copies[seat];if(!m)return;const before={move:m.fighters[0].moveId,frame:m.fighters[0].stateFrame};m.step(p.inputs);
   const hash=hashState(snapshot(m));if(hash!==p.hash)throw Error(`Client ${seat} diverged at ${p.tick}`);hashes[seat].set(p.tick,hash);counts[seat]++;
   const input=neutral();if(m.phase==='fight'){
    const t=++fight[seat],a=m.fighters[0],s=a.johnny!,v=s.arsenal.gyro.visit,side=a.facing;
    if(s.powers.balls.length!==2)throw Error('Third physical Steel Ball');
    if(v?.order)seen.add(v.order.kind);maxOrders=Math.max(maxOrders,v?.orders??0);held ||=p.inputs[0].tauntHeld===true;
    scan ||=s.field.banks>0;lift ||=s.powers.balls.some(b=>b.arsenal?.mode==='rollingLift');skin ||=s.arsenal.gyro.skin?.bodyContact===true;
    independent ||=!!(p.inputs[0].tauntHeld&&p.inputs[0].pressed.length&&before.move==='johnnyNailBullet'&&a.moveId===before.move&&a.stateFrame>before.frame&&v?.order?.kind==='rolling');
    if(seat===0){
     if(t%5===0)trace.push({t,state:a.state,move:a.moveId,frame:a.stateFrame,meter:a.meter,visit:v?{orders:v.orders,kind:v.order?.kind}:null,balls:s.powers.balls.map(b=>({slot:b.slot,cast:b.cast,phase:b.phase,mode:b.arsenal?.mode,x:b.x,y:b.y,budget:b.spinBudget})),skin:!!s.arsenal.gyro.skin});
     motion(t,10,2,'heavy',side,input);if(t===15)input.pressed=['heavy'];if(t===45){input.tauntHeld=true;input.pressed=['heavy'];}
     motion(t,200,2,'heavy',side,input);if(t===205)input.pressed=['medium'];if(t===240){input.tauntHeld=true;input.pressed=['medium'];}
     for(const start of [360,410,460])motion(t,start,0,'light',side,input);
     motion(t,530,2,'light',side,input);if(t===533)input.up=true;if(t>=532&&t<600)input.nailHeld=true;
     motion(t,680,2,'heavy',side,input);motion(t,720,0,'light',side,input);if(t===736){input.tauntHeld=true;input.pressed=['medium'];}
    }
   }
   socket.emit('match:input',{matchId:p.matchId,tick:p.tick+INPUT_DELAY,input});if(fight.every(t=>t>=850))resolveDone();
  }catch(e){rejectDone(e)}});
  await new Promise<void>((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject)});
 }
 const ack=async(s:Socket,event:string,payload:object)=>{const r=await s.timeout(2500).emitWithAck(event,payload);if(!r.ok)throw Error(event+': '+JSON.stringify(r));return r};
 const room=await ack(clients[0],'room:create',{version:ENGINE_VERSION});await ack(clients[1],'room:join',{code:room.data.room.code,version:ENGINE_VERSION});await ack(clients[0],'room:arena',{id:'dojo',mode:'classico'});
 for(let i=0;i<2;i++){await ack(clients[i],'room:select',{character:i?'samurai':'johnny'});await ack(clients[i],'room:confirm',{});await ack(clients[i],'room:ready',{ready:true})}await ack(clients[0],'room:start',{});await done;
 const common=[...hashes[0]].filter(([tick])=>hashes[1].has(tick));if(!common.every(([tick,h])=>hashes[1].get(tick)===h))throw Error('Client hashes differ');
 if(!held||!scan||!lift||!skin||!independent||maxOrders>3)throw Error('Missing real Gyro exercise: '+JSON.stringify({held,scan,lift,skin,independent,maxOrders,seen:[...seen]}));
 const report={version:ENGINE_VERSION,url:base.href,counts,fightFrames:fight,matchingStepHashes:common.length,divergences:0,held,scan,lift,skin,independent,maxOrders,orders:[...seen],topology:`Two actual Socket.IO clients on this computer ${base.pathname==='/'?'connected directly to the temporary backend':'through the published Apache proxy'}; every authoritative step replayed and hashed.`,trace};
 writeFileSync(process.argv[2]??'deployment/msfd-work/j10-gyro-published-lan.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,trace:undefined}));
}catch(error){writeFileSync((process.argv[2]??'deployment/msfd-work/j10-gyro-published-lan.json').replace(/\.json$/,'.failed.json'),JSON.stringify({passed:false,error:String(error),counts,fight,held,scan,lift,skin,independent,maxOrders,trace},null,2));throw error;}
finally{clearTimeout(timer);clients.forEach(s=>s.disconnect())}
