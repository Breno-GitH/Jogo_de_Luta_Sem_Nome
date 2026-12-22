import {Match} from './engine/combat';
import {characters} from './engine/characters';
import {neutral,type InputFrame} from './engine/types';
import {Renderer} from './render/renderer';
import {johnnyAct3BodyCel} from './engine/johnny-act3';
import {johnnyGyroSpinPose} from './engine/johnny-spin-poses';
import {johnnyMountedShotPose} from './engine/johnny-mounted-shots';

const canvas=document.querySelector<HTMLCanvasElement>('#fight')!,renderer=new Renderer(canvas);
const scenario=document.querySelector<HTMLSelectElement>('#scenario')!,side=document.querySelector<HTMLSelectElement>('#side')!,status=document.querySelector<HTMLElement>('#status')!;
let m:Match,tick=0,running=false,accepted=false,contacts=0,last=0;
function render(){renderer.tick(m);renderer.draw(m);const a=m.fighters[0],s=a.johnny!;status.textContent=`Quadro ${tick} · unhas ${s.nails}/10 · dano ${m.fighters[1].data.health-m.fighters[1].health} · contatos ${contacts} · ${a.state}`;canvas.dataset.tick=String(tick);canvas.dataset.nails=String(s.nails);canvas.dataset.accepted=String(accepted);canvas.dataset.contacts=String(contacts);canvas.dataset.damage=String(m.fighters[1].data.health-m.fighters[1].health);canvas.dataset.surface=s.arsenal.mortars[0]?.phase??'absent';
 canvas.dataset.bodyCel=String(johnnyAct3BodyCel(a)??'normal');canvas.dataset.flesh=String(a.hurtboxes().length);canvas.dataset.spent=String(s.ammo.spent);
 canvas.dataset.remotes=JSON.stringify(s.arsenal.spatial.remotes);canvas.dataset.exits=JSON.stringify(s.field.exits);canvas.dataset.state=a.state;
 canvas.dataset.gyro=JSON.stringify({phase:s.assist.phase,visit:s.arsenal.gyro.visit,skin:s.arsenal.gyro.skin,pose:johnnyGyroSpinPose(a),balls:s.powers.balls,banks:s.field.banks,fakes:s.arsenal.gyro.fakes});
 canvas.dataset.mounted=JSON.stringify({horse:s.horse,pose:johnnyMountedShotPose(a),plan:s.arsenal.plan,shots:s.shots,mortars:s.arsenal.mortars,spatial:s.arsenal.spatial});
}
function reset(){
 running=false;document.querySelector('#play')!.textContent='Reproduzir';
 m=new Match(characters.johnny,{training:true,arenaId:'dojo',arenaMode:'classico'},characters.goku);m.phase='fight';m.message='';
 const [a,b]=m.fighters,d=+side.value,claw=scenario.value.startsWith('claw'),act3=['upper','upperRear','evade','shell','omni'].includes(scenario.value);a.x=d===1?220:1060;b.x=a.x+d*(claw?scenario.value==='claw'?95:320:act3?520:scenario.value==='contact'?480:850);b.x=Math.max(60,Math.min(1220,b.x));a.facing=d;b.facing=-d;a.meter=100;
 const mounted=scenario.value.startsWith('mounted');if(mounted&&scenario.value!=='mountedEntry')Object.assign(a.johnny!.horse,{phase:'mounted',remaining:300,x:a.x,y:a.y,facing:d,spin:120});
 if(['mountedCross','mountedWinds','mountedDouble'].includes(scenario.value))b.x=a.x+d*300;
 const gyro=scenario.value.startsWith('gyro');if(gyro)b.x=Math.max(60,Math.min(1220,a.x+d*(scenario.value==='gyroPunch'?90:700)));
 tick=0;contacts=0;const move=gyro?scenario.value==='gyroSkin'?'johnnyTea':'johnnyGoldenTandem':{nail:'johnnyNailBullet',claw:'johnnyNailBullet',clawWhiff:'johnnyNailBullet',gold:'johnnyGoldenDrill',hole:'johnnyNailBarrage',contact:'johnnyNailBarrage',upper:'johnnyTrackingHole',upperRear:'johnnyTrackingHole',evade:'johnnyWormhole',shell:'johnnyWormhole',omni:'johnnyCrossfire'}[scenario.value]!;
 const mountedMoves:Record<string,string>={mountedTrail:'johnnyNailBarrage',mountedRemote:'johnnyTrackingHole',mountedDismount:'johnnyWormhole',mountedPursuit:'johnnyCrossfire',mountedCross:'johnnyGoldenTandem',mountedWinds:'johnnyGoldenTandem',mountedDouble:'johnnyGoldenTandem'};
 a.input={...neutral(),nailHeld:claw,up:scenario.value==='gyroSkin'};if(claw)a.johnny!.nails=0;accepted=a.attack(mounted?mountedMoves[scenario.value]??(scenario.value==='mountedEntry'?'johnnySlowDancer':scenario.value==='mountedGold'?'johnnyGoldenDrill':'johnnyNailBullet'):move);renderer.resetAnimations();render();
}
function step(){
 const i:InputFrame=neutral(),s=scenario.value,d=+side.value as 1|-1;
 if(s.startsWith('claw'))i.nailHeld=true;
 if(['hole','contact'].includes(s)&&tick<10)i.direction=-d as 1|-1;
 if(s==='gold'&&tick>=4&&tick<=12)i.down=true;
 if(s==='nail'&&tick===11){i.up=true;i.pressed=['light'];}
 if(s==='shell'&&tick===12)i.pressed=['heavy'];
 if(s==='upper'&&tick===9)i.pressed=['light'];
 if(s==='upperRear'&&tick===9)i.pressed=['heavy'];
 if(s==='omni'&&(tick===32||tick===52)){i.up=true;i.pressed=[tick===32?'medium':'heavy'];}
 if(s==='gyroSkin')i.nailHeld=true;
 if(s==='gyroRolling'&&(tick===2||tick===35)){i.tauntHeld=true;i.pressed=['medium'];}
 if(s==='gyroScan'&&(tick===2||tick===35)){i.tauntHeld=true;i.pressed=['heavy'];}
 if(s==='gyroLow'&&tick===2){i.direction=-d as 1|-1;i.pressed=['light'];}
 if(s==='gyroUp'&&tick===2){i.direction=d;i.pressed=['light'];}
 if(s==='gyroFake'&&tick===4){i.tauntHeld=true;i.pressed=['dash'];}
 if(s==='gyroDelay'&&tick<29){i.tauntHeld=true;i.nailHeld=true;}
 if(s==='mountedRear'&&tick<6)i.direction=-d as 1|-1;
 if(s==='mountedUp'&&tick<6)i.up=true;
 if(s==='mountedDown'&&tick<6)i.down=true;
 if(s==='mountedRemote'&&tick===9)i.pressed=['light'];
 if(s==='mountedPursuit'&&[32,52].includes(tick)){i.up=true;i.pressed=[tick===32?'medium':'heavy'];}
 if(['mountedRemote','mountedPursuit'].includes(s)&&tick>=8&&tick<30)i.direction=d;
 if(['mountedWinds','mountedDouble'].includes(s)&&tick===2)i.pressed=[s==='mountedDouble'?'heavy':'medium'];
 if(['mountedCross','mountedDouble'].includes(s)){
  if(tick===20)i.down=true;
  if(tick===22){i.down=true;i.direction=d;}
  if(tick===24){i.direction=d;i.pressed=[s==='mountedDouble'?'heavy':'light'];}
 }
 m.step([i,neutral()]);tick++;contacts+=m.hits.filter(h=>h.attacker===0).length;render();
}
function gallery(){
 const c=document.querySelector<HTMLCanvasElement>('#gallery')!.getContext('2d')!;c.imageSmoothingEnabled=false;c.clearRect(0,0,1280,420);
 for(const [name,y,k]of [['nails-canon-v10',40,4],['holes-canon-v10',200,2]] as const){
  const im=renderer.johnnyEffectSheet(name);if(!im)continue;
  const pixels=im.getContext('2d')!.getImageData(0,0,im.width,im.height).data;let partial=0,matte=0,opaque=0;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]&&pixels[i+3]!==255)partial++;if(pixels[i+3]===255){opaque++;if(pixels[i]>210&&pixels[i+1]<65&&pixels[i+2]<75)matte++;}}
  c.canvas.dataset[name.startsWith('nails')?'nails':'holes']=JSON.stringify({partial,matte,opaque,width:im.width,height:im.height});
  const gap=name==='nails-canon-v10'?60:140,half=name==='nails-canon-v10'?40:75;
  for(let row=0;row<2;row++)for(let col=0;col<6;col++){c.save();c.beginPath();c.rect(col*210,y-half+row*gap,210,half*2);c.clip();c.translate(col*210+100,y+row*gap);c.drawImage(im,col*256,row*256,256,256,-128*k,-128*k,256*k,256*k);c.restore();}
 }
 const body=renderer.johnnyEffectSheet('spatial-body-v10');
 if(body){const p=body.getContext('2d')!.getImageData(0,0,body.width,body.height).data;let partial=0,matte=0,opaque=0;
  for(let i=0;i<p.length;i+=4){if(p[i+3]&&p[i+3]!==255)partial++;if(p[i+3]===255){opaque++;if(p[i]>210&&p[i+1]<65&&p[i+2]<75)matte++;}}
  c.canvas.dataset.body=JSON.stringify({partial,matte,opaque,width:body.width,height:body.height});
 }
 const gyro=renderer.johnnyEffectSheet('gyro-spin-v10'),gc=document.querySelector<HTMLCanvasElement>('#gyro-gallery')?.getContext('2d');
 if(gyro&&gc){const p=gyro.getContext('2d')!.getImageData(0,0,gyro.width,gyro.height).data;let partial=0,matte=0;for(let i=0;i<p.length;i+=4){if(p[i+3]&&p[i+3]!==255)partial++;if(p[i+3]===255&&p[i]>210&&p[i+1]<65&&p[i+2]<75)matte++;}
  gc.canvas.dataset.audit=JSON.stringify({partial,matte,width:gyro.width,height:gyro.height});gc.imageSmoothingEnabled=false;
  for(let row=0;row<3;row++)for(let col=0;col<6;col++)gc.drawImage(gyro,col*256,row*256,256,256,col*210,row*170-40,256,256);
 }
 const mounted=renderer.johnnyEffectSheet('mounted-aim-v10'),mc=document.querySelector<HTMLCanvasElement>('#mounted-gallery')?.getContext('2d');
 if(mounted&&mc){const p=mounted.getContext('2d')!.getImageData(0,0,mounted.width,mounted.height).data;let partial=0,matte=0;for(let i=0;i<p.length;i+=4){if(p[i+3]&&p[i+3]!==255)partial++;if(p[i+3]===255&&p[i]>210&&p[i+1]<65&&p[i+2]<75)matte++;}
  mc.canvas.dataset.audit=JSON.stringify({partial,matte,width:mounted.width,height:mounted.height});mc.imageSmoothingEnabled=false;
  for(let row=0;row<4;row++)for(let col=0;col<6;col++)mc.drawImage(mounted,col*384,row*320,384,320,col*210-87,row*230-68,384,320);
 }
 const act3=renderer.johnnyEffectSheet('mounted-act3-v10'),ac=document.querySelector<HTMLCanvasElement>('#mounted-act3-gallery')?.getContext('2d');
 if(act3&&ac){const p=act3.getContext('2d')!.getImageData(0,0,act3.width,act3.height).data;let partial=0,matte=0;for(let i=0;i<p.length;i+=4){if(p[i+3]&&p[i+3]!==255)partial++;if(p[i+3]===255&&p[i]>210&&p[i+1]<65&&p[i+2]<75)matte++;}
  ac.canvas.dataset.audit=JSON.stringify({partial,matte,width:act3.width,height:act3.height});ac.imageSmoothingEnabled=false;
  for(let row=0;row<3;row++)for(let col=0;col<6;col++)ac.drawImage(act3,col*384,row*320,384,320,col*210-87,row*230-68,384,320);
 }
}
document.querySelector('#reset')!.addEventListener('click',reset);scenario.onchange=side.onchange=reset;
for(const [id,n]of [['one',1],['five',5]] as const)document.querySelector('#'+id)!.addEventListener('click',()=>{running=false;document.querySelector('#play')!.textContent='Reproduzir';for(let t=0;t<n;t++)step();});
document.querySelector('#play')!.addEventListener('click',e=>{running=!running;(e.target as HTMLElement).textContent=running?'Pausar':'Reproduzir';});
renderer.preparePalette('cyan').then(()=>{reset();gallery();canvas.dataset.ready='true';document.querySelector('#controls')!.removeAttribute('inert');}).catch(error=>{status.textContent='Falha ao carregar os recursos: '+String(error);});
function animate(t:number){if(running&&t-last>=1000/60){step();last=t;}requestAnimationFrame(animate);}requestAnimationFrame(animate);
