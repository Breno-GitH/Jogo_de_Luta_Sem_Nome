import type {Fighter,Match} from './combat';
import type {Observation,BotProfile} from './bot';
import {neutral,type InputFrame} from './types';

interface TacticalInput {input:InputFrame;label:string}
const frame=(input:Partial<InputFrame>,label:string):TacticalInput=>({input:{...neutral(),...input},label});
const free=(f:Fighter)=>['idle','walk','crouch','attack','air','dash'].includes(f.state);
/** Only our own resources and the same delayed public observation used by other BOTs.
 * Never reads the opponent's input, command buffer, pending choice or future trajectory. */
export function johnnyBotTactic(m:Match,f:Fighter,e:Observation|undefined,profile:BotProfile):TacticalInput|undefined{
 const s=f.johnny;if(!s||!free(f)||f.health<=0||m.phase!=='fight'||m.capture||m.cinematicActive||m.hitstop||m.temporal.isFrozen(f.id))return;
 const q=s.arsenal,sp=q.spatial,g=q.gyro,v=g.visit,p=q.plan,d=e?Math.abs(e.x-f.x):Infinity;
 const beam=m.beams.some(b=>b.owner!==f.id&&b.state==='active'&&b.age>=profile.reaction);
 const available=s.powers.balls.some(b=>b.phase==='available');
 if(s.reload.phase!=='off'){
  if(e&&d<200&&s.reload.tick>=6)return frame({direction:-f.facing as 1|-1},'encerrar chá sob aproximação percebida');
  if(v&&v.orders<3&&v.age-v.lastOrder>=20&&beam&&available&&f.meter>=8&&!g.skin)
   return frame({tauntHeld:true,nailHeld:true,pressed:['dash']},'preparar Skin por contato durante chá');
  const safe=!!e&&d>380&&e.state!=='attack',heal=safe&&!s.teaCooldown&&f.health<f.data.health*.9;
  return frame({nailHeld:heal||s.reload.loaded<(safe?5:2)},'administrar ingestão e munição próprias');
 }
 if(!e)return;
 if(s.horse.phase==='mounted'&&(s.horse.spin??0)>=120&&f.meter>=25&&!s.powers.resonanceCooldown&&!s.powers.resonance&&available&&d<850&&!f.move?.super)
  return frame({up:true,pressed:['heavy']},'usar Golden Spin medido com bola reservada');
 if(p&&f.state==='attack'&&p.cast===s.cast){
  if(p.move==='johnnyNailBullet'){
   if(p.age===12&&p.fired===1&&!p.followAt&&s.nails>=3)return frame({up:e.airborne,down:!e.airborne&&e.state==='crouch',pressed:['light']},'escolher nova mira e pagar segundo Dead Eye');
   if(p.age<6)return frame({up:e.airborne,down:!e.airborne&&e.state==='crouch'},'mirar a pose percebida sem rastrear a unha');
  }
  if(p.move==='johnnyNailBarrage'&&p.age<10){
   const direction=(d>520?f.facing:d<250?-f.facing:0) as 1|-1|0;
   return frame({direction,down:Math.abs(e.vx)>4&&e.state!=='attack',up:e.airborne&&s.field.exits.some(x=>x.y<f.y-110)},'escolher região e timing do Mortar');
  }
  if(p.move==='johnnyGoldenDrill'&&p.age>=4&&p.age<=12&&d>470&&e.state!=='attack'&&f.meter>=12)
   return frame({down:true},'carregar Cannon em uma janela percebida');
 }
 if(sp.minePlan&&f.state==='attack'&&sp.minePlan.age<12){
  const direction=(d<210?-f.facing:d>470?f.facing:0) as 1|-1|0;
  return frame({direction,up:e.airborne,nailHeld:s.nails>=4&&sp.mines.length+s.powers.holes.length<3},'preparar terreno sem criar crédito de unha');
 }
 if(sp.upper&&sp.upper.age>=9+sp.upper.orders*13&&sp.upper.age<sp.upper.returnAt&&sp.upper.orders<3&&s.nails>0){
  return frame({down:!e.airborne&&e.state==='crouch',pressed:[d>260?'heavy':'light']},'escolher manifestação ACT3 com unha paga');
 }
 if(sp.shell&&sp.shell.age>=10&&sp.shell.age<=20&&sp.shell.orders===0&&s.nails>0){
  const button=e.airborne?'medium':d<480&&d>260?'heavy':'light';
  return frame({pressed:[button]},'solicitar resposta manual de Shell por outra origem');
 }
 const waiting=q.mortars.find(a=>a.phase==='waiting'&&Math.abs(a.x-e.x)<90);
 if(waiting)return frame({up:true,direction:sp.omni?-f.facing as 1|-1:0,pressed:['medium']},'ativar artilharia preparada na região observada');
 const mine=sp.mines.find(h=>h.phase==='ready'&&h.type!=='relay'&&Math.abs(h.x-e.x)<(h.type==='vertical'?90:65));
 if(mine&&!sp.omni)return frame({up:true,pressed:['light']},'ativar mina após aproximação visível');
 const o=sp.omni;
 if(o?.formed&&o.orders<3&&o.age-o.lastOrder>=18&&s.nails>0&&
  (!o.moving||f.state!=='attack'||f.moveId==='johnnyCrossfire')&&!sp.remotes.some(r=>!(r.resolved??r.fired)&&!r.feint)){
  const button=e.airborne?'medium':d<470&&d>260?'heavy':'light';
  return frame({up:true,pressed:[button]},'escolher uma saída independente do arsenal');
 }
 if(v?.v10){
  if(f.state==='attack'&&f.moveId==='johnnyGoldenTandem'&&f.stateFrame===5)
   return frame({up:e.airborne,pressed:[e.airborne||d<155?'light':d>430?'heavy':'medium']},'escolher primeira ordem física de Gyro');
  if(v.age-v.lastOrder>=20&&v.orders<3&&s.assist.phase!=='exit'){
   const roller=s.powers.balls.find(b=>b.arsenal?.mode==='rolling'&&b.arsenal.settled);
   if(roller&&Math.abs(roller.x-e.x)<130)return frame({tauntHeld:true,pressed:['medium']},'liberar rotação ascendente na posição observada');
   const beacon=s.powers.balls.find(b=>b.arsenal?.mode==='scanFloat'&&b.arsenal.settled);
   if(beacon&&available)return frame({tauntHeld:true,pressed:['heavy']},'enviar segunda bola à primeira posição física');
   if(d<140)return frame({tauntHeld:true,pressed:['light']},'solicitar Spin Punch sem cancelar Johnny');
   if(available&&v.age%20===0)return frame({tauntHeld:true,direction:e.airborne?f.facing as 1|-1:0,pressed:[e.airborne?'light':'medium']},'combinar ataque próprio com lançamento físico');
  }
 }
 if(v&&!v.v10){
  const order=v.order;
  if(order?.kind==='deception'&&!order.launched&&order.age<10){
   if(order.age===4&&(s.cast+v.orders)%4===0)return frame({pressed:['dash']},'fingir lançamento antes da decisão final');
   if(d<140)return frame({pressed:['light']},'trocar preparação por repulsão próxima');
   return frame({direction:e.state==='attack'?-f.facing as 1|-1:e.airborne?f.facing as 1|-1:0},'escolher timing defensável da Deception');
  }
  if(f.state==='attack'&&f.moveId==='johnnyGoldenTandem'&&f.stateFrame===5){
   return frame({up:e.airborne,pressed:[d<155?'light':d>430?'heavy':'medium']},'escolher primeira ordem de Gyro');
  }
  if(v.age-v.lastOrder>=20&&v.orders<3&&s.assist.phase!=='exit'){
   if(beam&&available&&f.meter>=8)return frame({down:true,pressed:['dash']},'pedir Interception contra ameaça visível');
   if(d<140)return frame({down:true,pressed:['light']},'pedir Reversal sem cancelar o normal de Johnny');
   const returning=s.powers.balls.find(b=>b.arsenal&&b.arsenal.life<25);
   if(returning)return frame({down:true,direction:-f.facing as 1|-1,pressed:['medium']},'ordenar retorno de uma bola já lançada');
   if(available&&v.age%20===0)return frame({down:true,pressed:[e.airborne?'medium':'heavy']},'combinar pressão própria com ordem independente');
  }
 }
 if(s.tactics.glide.active)return s.tactics.glide.age===11&&(sp.mines.some(h=>h.phase==='ready')||s.powers.holes.some(h=>h.ready))
  ?frame({pressed:['medium']},'converter Glide em Shell preparado'):frame({},'concluir deslize físico');
 if(['idle','walk','crouch'].includes(f.state)&&!f.airborne&&!s.tactics.glide.cooldown&&f.meter>=6&&s.nails<3&&d<120)
  return frame({direction:-f.facing as 1|-1,down:true,pressed:['dash']},'recuperar espaço sem munição');
}
