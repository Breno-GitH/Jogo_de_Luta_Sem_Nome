import type { Fighter, Match } from './combat';
import type { InputFrame, Rect } from './types';
import { overlaps } from './types';
import type { JohnnyShot } from './johnny-team';
import { emitJohnnyNail } from './johnny-ammo';
import { addSpatialExit, preparedPoint } from './johnny-field';
import { johnnyCommand } from './johnny-specials';
import { johnnySolid } from './johnny-powers';
import { mainFloorHeight } from './arena-terrain';
import { hasMainFloor } from './arena-layouts';
import { johnnyAimVector } from './johnny-combos';
import { johnnyMounted,dismountJohnnyHorse } from './johnny-horse';
import {johnnyAct3Mask,johnnyRemoteBox,type JohnnyBodyCast} from './johnny-act3';

export type MineFunction = 'pursuit' | 'ambush' | 'vertical' | 'relay';
export interface PhantomMine {
  id: number; seed: JohnnyShot; type: MineFunction;
  x: number; y: number; targetX: number; origin: number; direction: number;
  phase: 'flight' | 'formation' | 'ready' | 'warning' | 'active' | 'spent';
  age: number; life: number; activations: number; contacted: boolean; infused: boolean;
  relayUses: number; travel: number;
}
export interface RemoteAction {
  id: number; exit: number; x: number; y: number; direction: number; aim: number;
  age: number; fired: boolean; resolved?:boolean; feint: boolean; part: 'hand' | 'torso'; cast: number;
  move: 'johnnyTrackingHole' | 'johnnyWormhole' | 'johnnyCrossfire';
}
export interface JohnnySpatialArsenal {
  serial: number;
  minePlan: null | { cast: number; age: number; type: MineFunction; targetX: number; reuse: boolean; done: boolean; mounted:boolean; laid:number };
  mines: PhantomMine[];
  chain: { id: number; at: number; remaining?:number }[];
  upper?:JohnnyBodyCast|null;
  shell: null | ({ cast: number; age: number; prepared: boolean; selfShot: number | null; orders: number; shot: boolean } & Partial<JohnnyBodyCast>);
  omni: null | { age: number; life: number; cast: number; exits: number[]; selected: number; orders: number;
    lastOrder: number; entryX: number; entryY: number; stored: JohnnyShot | null; releaseAt: number;
    recursions: number; recursiveId: number | null; formed: boolean; first: boolean; moving?:true; selfShot?:number|null; prepared?:boolean; bodyReturn?:number;mounted?:true;storedExit?:number;releaseDirection?:number };
  remotes: RemoteAction[];
  transports: number; feints: number;
}
export const newJohnnySpatialArsenal = (): JohnnySpatialArsenal => ({
  serial: 0, minePlan: null, mines: [], chain: [], upper:null, shell: null, omni: null, remotes: [], transports: 0, feints: 0,
});
export const spatialArsenalMoves = new Set(['johnnyTrackingHole', 'johnnyWormhole', 'johnnyCrossfire']);
const state = (f: Fighter) => f.johnny!.arsenal.spatial;
const clamp = (x: number) => Math.max(55, Math.min(1225, x));
const floor = (f: Fighter, x: number) => mainFloorHeight(f.match!.arena, x);
const locked = (f: Fighter) => f.health <= 0 || !!f.match?.capture || !!f.match?.cinematicActive ||
  ['hitstun', 'blockstun', 'grabbed', 'grabbing', 'ko', 'getup', 'entrance', 'victory', 'defeat'].includes(f.state);
const casting = (f: Fighter, move: string, cast: number) => !locked(f) && f.state === 'attack' && f.moveId === move && f.johnny!.cast === cast;
function consume(f: Fighter, i: InputFrame) {
  for (const b of i.pressed) f.buffer.consume(b);
  f.buffer.consume('jump');
}
export function preparedArsenalPoint(f: Fighter) {
  const a=f.johnny?.arsenal.mortars.find(h=>h.surface&&!h.hit&&['waiting','warning','active'].includes(h.phase)&&h.life>25&&Math.abs(h.x-f.x)<=520&&hasMainFloor(f.match!.arena,h.x));
  if(a)return {x:a.x,y:a.y-48,source:'hole' as const};
  const h = f.johnny?.arsenal.spatial?.mines.find(h => ['ready', 'warning'].includes(h.phase) && h.life > 25 && !h.contacted && Math.abs(h.x-f.x)<=520 && hasMainFloor(f.match!.arena,h.x));
  return h ? { x: h.x, y: h.y - 48, source: 'hole' as const } : undefined;
}
export function beginJohnnySpatialArsenal(f: Fighter, move: string) {
  const q = state(f), s = f.johnny!;
  q.minePlan = null; q.shell = null; q.upper=null;
  q.remotes=[];
  if (move === 'johnnyTrackingHole') {
    q.upper={cast:s.cast,age:0,prepared:preparedPoint(f).source!=='hand',selfShot:null,orders:0,shot:false,lastOrder:-20,returnAt:johnnyMounted(f)?32:44,v10:true,...(johnnyMounted(f)?{mounted:true}:{})};
  }
  if (move === 'johnnyWormhole') {
    q.shell = { cast: s.cast, age: 0, prepared: preparedPoint(f).source !== 'hand', selfShot: null, orders: 0, shot: false,lastOrder:-20,returnAt:22,v10:true,...(johnnyMounted(f)?{mounted:true}:{}) };
    s.powers.wormholeCooldown = 85;
    s.powers.portal = null;
  }
  if (move === 'johnnyCrossfire') {
    // Recasting never extends the lifetime of a stored paid nail.
    q.omni = { age: 0, life: 240, cast: s.cast, exits: [], selected: 0, orders: 0, lastOrder: -30,
      entryX: f.x + f.facing * 65, entryY: f.y - (johnnyMounted(f) ? 145 : 51), stored: null,
      releaseAt: 0, recursions: 0, recursiveId: null, formed: false, first: false,moving:true,prepared:preparedPoint(f).source!=='hand',...(johnnyMounted(f)?{mounted:true}:{}) };
    s.powers.crossfire = null;
  }
}
function armMine(h: PhantomMine) {
  if (h.contacted || h.activations >= 2 || !['ready', 'active'].includes(h.phase)) return false;
  h.phase = 'warning'; h.age = 0; h.activations++;
  return true;
}
function mineOrder(f: Fighter, type?: MineFunction, chain = false, reverse = false) {
  const q = state(f), list = q.mines.filter(h => !h.contacted && ['ready', 'active'].includes(h.phase) && h.activations < 2);
  if (reverse) list.reverse();
  if (!list.length) {
    const legacy=f.johnny!.powers.holes.filter(h=>(h.ready||h.armed)&&!h.contacts?.length&&(h.turns??0)<2);
    if(reverse)legacy.reverse();
    const h=legacy[0];if(!h)return false;
    h.turns=(h.turns??0)+1;
    h.ready=false;h.armed=true;h.mode=type==='pursuit'?'advance':'park';h.landing=type==='vertical';
    h.warning=12;h.age=Math.max(12,h.age);return true;
  }
  const chosen = chain ? list : list.slice(0, 1);
  chosen.forEach((h, i) => { if (type) h.type = type; h.phase = 'ready';
    if (!i) armMine(h); else q.chain.push({ id: h.id, at: f.match!.combatFrame + 22 * i,remaining:22*i+1 }); });
  return true;
}
function pickExit(f: Fighter, b: string, i: InputFrame) {
  const o = state(f).omni!;
  const role = b === 'light' ? 'front' : b === 'medium' ? o.moving?'low':'sky' : i.down ? 'low' : 'reverse';
  const index = o.exits.findIndex(id => f.johnny!.field.exits.find(e => e.id === id)?.role === role);
  return index < 0 ? Math.min(o.selected, o.exits.length - 1) : index;
}
function queueRemote(f: Fighter, move: RemoteAction['move'], exit: number, feint = false) {
  const q = state(f), e = f.johnny!.field.exits.find(e => e.id === exit && e.life > 25);
  if (!e || q.remotes.some(r => !(r.resolved??r.fired) && !r.feint) || !feint && f.johnny!.nails < 1) return false;
  e.signal = 'warning'; e.signalTick = 0;
  const mounted=!!(q.upper?.mounted||q.omni?.mounted&&move==='johnnyCrossfire');
  q.remotes.push({ id: ++q.serial, exit, x: e.x, y: e.y, direction: mounted||e.motion?Math.sign(f.opponent!.x-e.x)||e.direction:e.direction,
    aim: e.role === 'sky'&&!e.motion&&move==='johnnyWormhole'&&!q.shell?.v10 ? 1 : 0, age: 0, fired: false, resolved:false, feint, part: e.role === 'reverse'&&!mounted ? 'torso' : 'hand', cast: f.johnny!.cast, move });
  return true;
}
/** Exits are chosen once and warned before flesh/emission. They never chase the target. */
function bodyExit(f:Fighter,b:string,i:InputFrame,move:RemoteAction['move']) {
 const prepared=preparedArsenalPoint(f)??preparedPoint(f),rear=b==='heavy'&&!i.down;
 let x=rear?f.opponent!.x+f.facing*100:prepared.x,role:NonNullable<import('./johnny-field').SpatialExit['role']>=rear?'reverse':i.down?'low':'front';
 x=clamp(x);
 let y=floor(f,x)-(i.down?24:rear&&!state(f).upper?.mounted?20:51);
 if(i.up){
  // A high manifestation is tied to an existing supported opening, never a free sky ring.
  if(prepared.source==='hand')return false;
  x=clamp(prepared.x);y=prepared.y-70;role='sky';
 }
 if(Math.abs(x-f.x)>820||!hasMainFloor(f.match!.arena,x))return false;
 const e=addSpatialExit(f,x,y,prepared.source,rear?-f.facing:f.facing,820);
 if(!e)return false;e.role=role;e.life=50;
 if(queueRemote(f,move,e.id))return true;
 f.johnny!.field.exits=f.johnny!.field.exits.filter(p=>p.id!==e.id);return false;
}
/** Manual contextual inputs precede legacy assist controls; complete special motions retain priority. */
export function inputJohnnySpatialArsenal(f: Fighter, i: InputFrame) {
  if (locked(f)) return false;
  const q = state(f), s = f.johnny!, b = i.pressed.find(b => ['light', 'medium', 'heavy'].includes(b));
  if (b && ['idle', 'walk', 'crouch', 'landing'].includes(f.state) && johnnyCommand(f.buffer, b)) return false;
  const body=q.upper??(q.shell?.v10?q.shell as JohnnyBodyCast:null);
  if(body&&casting(f,q.upper?'johnnyTrackingHole':'johnnyWormhole',body.cast)&&body.age>=8&&body.age<body.returnAt){
   if(b&&body.orders<(q.upper?body.mounted?2:3:1)&&body.age-body.lastOrder>=12&&(body.prepared||body.shot)){
    if(!q.upper&&i.down&&b==='medium'){
     const p=preparedPoint(f);if(p.source!=='hand'&&Math.abs(p.x-f.x)>=60&&!johnnySolid(f.match!,{x:p.x-38,y:floor(f,p.x)-74,w:76,h:74})){
      body.escape={x:p.x,y:floor(f,p.x)};body.orders++;consume(f,i);return true;
     }
    }else if(!q.upper&&b==='heavy'&&i.down){
     if(!body.delay){body.delay=4;body.returnAt+=4;consume(f,i);return true;}
    }else if(bodyExit(f,b,i,q.upper?'johnnyTrackingHole':'johnnyWormhole')){
     body.orders++;body.lastOrder=body.age;
     if(body.mounted&&q.upper)body.returnAt=Math.min(50,Math.max(body.returnAt,body.age+18));
     consume(f,i);return true;
    }
   }
   if(i.pressed.includes('dash')){body.returnAt=Math.min(body.returnAt,body.age+2);consume(f,i);return true;}
  }
  const p = q.minePlan;
  if(p&&p.mounted&&p.done&&casting(f,'johnnyTrackingHole',p.cast)&&p.age>=18&&p.age<=28&&p.laid<2&&b==='light'&&s.nails>0&&q.mines.length<3){
    emitMine(f,p);consume(f,i);return true;
  }
  if (p && casting(f, 'johnnyTrackingHole', p.cast) && p.age <= 10) {
    if (i.up) p.type = 'vertical'; else if (i.down) p.type = 'ambush';
    p.targetX = clamp(f.x + f.facing * (i.direction === -f.facing ? 110 : i.direction===f.facing?520:300));
    if (b) {
      p.type = b === 'light' ? 'pursuit' : b === 'medium' ? 'ambush' : 'relay';
      if (p.reuse && b === 'medium') { p.done = mineOrder(f, undefined, true, i.direction === -f.facing); }
      consume(f, i); return true;
    }
  }
  if (i.up && b === 'light' && !q.omni && mineOrder(f, i.down ? 'vertical' : undefined, i.direction === f.facing, i.direction === -f.facing)) {
    consume(f, i); return true;
  }
  const shell = q.shell;
  if (shell && !shell.v10 && casting(f, 'johnnyWormhole', shell.cast) && shell.age >= 9 && shell.age <= 25 && b && shell.orders < 2) {
    const prepared = preparedArsenalPoint(f) ?? preparedPoint(f, b === 'medium');
    const x = b === 'light' ? prepared.x : clamp(f.x + f.facing * (b === 'medium' ? 350 : 500));
    const y = floor(f, x) - (b === 'medium' ? 165 : 51);
    const e = addSpatialExit(f, x, y, prepared.source, b === 'heavy' ? -f.facing : f.facing);
    if (e) { e.role = b === 'medium' ? 'sky' : b === 'heavy' ? 'reverse' : 'front';
      if (queueRemote(f, 'johnnyWormhole', e.id)) { shell.orders++; consume(f, i); return true; } }
  }
  const o = q.omni;
  if (o && o.formed && b && (i.up || casting(f, 'johnnyCrossfire', o.cast))&&
     (!o.moving||f.state!=='attack'||f.moveId==='johnnyCrossfire')) {
    o.selected = pickExit(f, b, i);
    if (!o.moving && !o.first && o.age < 16) { consume(f, i); return true; }
    if (o.orders < 3 && o.age - o.lastOrder >= 16) {
      const e = s.field.exits.find(e => e.id === o.exits[o.selected]);
      if (e && (i.down || i.direction===-f.facing)) {
        const mortar = s.arsenal.mortars.find(a => a.phase === 'waiting' && Math.abs(a.x - e.x) < 120);
        const mine = q.mines.find(h => h.phase === 'ready' && Math.abs(h.x - e.x) < 120);
        if (mortar || mine) {
          if (mortar) { mortar.phase = 'warning'; mortar.age = 0; } else armMine(mine!);
          o.orders++; o.lastOrder = o.age; consume(f, i); return true;
        }
      } else if (e && queueRemote(f, 'johnnyCrossfire', e.id)) {
        o.orders++; o.lastOrder = o.age; consume(f, i); return true;
      }
    }
  }
  if (i.pressed.includes('dash')) {
    const r = q.remotes.find(r => !r.fired && !r.feint && r.age < 8);
    if (r) { r.feint = true; q.feints++; const e = s.field.exits.find(e => e.id === r.exit); if (e) { e.signal = 'feint'; e.signalTick = 0; }
      consume(f, i); return true; }
    if (i.up && o && o.formed && o.recursions < 2 && !o.stored && f.meter >= 4) {
      const nail = s.shots.find(p => p.life > 20 && !p.pierced && !['infinite', 'self', 'holeSeed', 'mortarSeed'].includes(p.kind ?? '') && (p.networkPasses ?? 0) < 3);
      if (nail) { const x=nail.x+nail.vx*3,y=nail.y+nail.vy*3;
        if(x<55||x>1225||y<80||y>floor(f,x)-4||!hasMainFloor(f.match!.arena,x)||johnnySolid(f.match!,{x:x-14,y:y-22,w:28,h:44}))return false;
        o.entryX=x;o.entryY=y;o.recursiveId = nail.id;
        o.recursions++; f.meter -= 4; consume(f, i); return true; }
    }
  }
  return false;
}
function formOmni(f: Fighter) {
  const q = state(f), o = q.omni!, s = f.johnny!;
  const prepared = preparedArsenalPoint(f) ?? preparedPoint(f);
  if(o.moving){
   if(!o.prepared){
    const x=f.x+(o.mounted?28:18)*f.facing,y=f.y-(o.mounted?150:48);
    if(!emitJohnnyNail(f,{move:'johnnyCrossfire',cast:o.cast,kind:'self',x,y,previousX:x,previousY:y,vx:-6*f.facing,vy:0,direction:-f.facing,life:5}))return;
    o.selfShot=s.ammo.serial;
   }
   const choices=[{offset:150,role:'front' as const},{offset:320,role:'low' as const},{offset:500,role:'reverse' as const}];
   // One finite moving formation, three supported origins, no off-screen or floating circles.
   s.field.exits=[];
   for(const p of choices){
    const x=clamp(f.x+f.facing*p.offset);if(o.exits.some(id=>Math.abs(s.field.exits.find(e=>e.id===id)!.x-x)<60)||!hasMainFloor(f.match!.arena,x))continue;
    const e=addSpatialExit(f,x,floor(f,x)-(p.role==='reverse'?20:35),'crossfire',p.role==='reverse'?-f.facing:f.facing);
    if(e){e.role=p.role;e.life=o.life;e.motion={surface:'ground',direction:p.role==='reverse'?-f.facing:f.facing,speed:1.6,travel:0,originX:x,stopped:false};o.exits.push(e.id);}
   }
   o.formed=true;return;
  }
  const choices = [
    { x: prepared.x, y: prepared.y, role: 'front' as const, direction: f.facing },
    { x: f.x + f.facing * 350, y: floor(f, clamp(f.x + f.facing * 350)) - 170, role: 'sky' as const, direction: f.facing },
    { x: f.x + f.facing * 500, y: floor(f, clamp(f.x + f.facing * 500)) - 51, role: 'reverse' as const, direction: -f.facing },
    { x: f.x + f.facing * 420, y: floor(f, clamp(f.x + f.facing * 420)) - 24, role: 'low' as const, direction: -f.facing },
  ];
  s.field.exits = [];
  for (const c of choices) {
    if (c.x < 55 || c.x > 1225) continue;
    const e = addSpatialExit(f, c.x, c.y, 'crossfire', c.direction);
    if (e) { e.role = c.role; e.signal = 'idle'; e.signalTick = 0; e.life = o.life; o.exits.push(e.id); }
  }
  o.formed = true;
}
function emitMine(f: Fighter, p: NonNullable<JohnnySpatialArsenal['minePlan']>) {
  const q = state(f), s = f.johnny!, x = p.mounted?clamp(f.x+f.facing*60):p.targetX;
  if (q.mines.length+s.powers.holes.length >= 3 || !hasMainFloor(f.match!.arena, x) || johnnySolid(f.match!, { x: x - 15, y: floor(f, x) - 20, w: 30, h: 20 })) return;
  const origin = { x: f.x + 36 * f.facing, y: f.y - (johnnyMounted(f) ? 145 : 51) };
  if (!emitJohnnyNail(f, { move: 'johnnyTrackingHole', cast: p.cast, kind: 'holeSeed', ...origin, previousX: origin.x, previousY: origin.y, vx: 0, vy: 0, direction: f.facing, life: 420 })) return;
  const seed = s.shots.pop()!;
  p.laid++;
  q.mines.push({ id: ++q.serial, seed, type: p.type, ...origin, targetX: x, origin: x, direction: f.facing,
    phase: 'flight', age: 0, life: 420, activations: 0, contacted: false, infused: false, relayUses: 0, travel: 0 });
}
export function phantomMineBox(h: PhantomMine): Rect {
  return { x: h.x - (h.type === 'vertical' ? 28 : 24), y: h.y - (h.type === 'vertical' ? 162 : 32), w: h.type === 'vertical' ? 56 : 48, h: h.type === 'vertical' ? 165 : 35 };
}
export function stepJohnnySpatialArsenal(f: Fighter, m: Match) {
  const q = state(f), s = f.johnny!;
  if(q.omni?.mounted&&!johnnyMounted(f)){
   const exits=q.omni.exits;s.field.exits=s.field.exits.filter(e=>!exits.includes(e.id));q.remotes=q.remotes.filter(r=>r.move!=='johnnyCrossfire');q.omni=null;
  }
  for(const key of ['upper','shell'] as const){
   const body=q[key];if(!body?.v10)continue;
   const p=body as JohnnyBodyCast,move=key==='upper'?'johnnyTrackingHole':'johnnyWormhole';
   if(!casting(f,move,p.cast)){q[key]=null;s.shots=s.shots.filter(n=>n.id!==p.selfShot);continue;}
   if(s.horse.fall>0){f.stateFrame=0;continue;}
   p.age++;
   if(p.age===(p.guardCancel?2:4)&&!p.prepared){
    const mounted=p.mounted&&johnnyMounted(f),x=f.x+(mounted?28:18)*f.facing,y=f.y-(mounted?150:48);
    p.shot=emitJohnnyNail(f,{move,cast:p.cast,kind:'self',x,y,previousX:x,previousY:y,vx:-6*f.facing,vy:0,direction:-f.facing,life:5});
    p.selfShot=p.shot?s.ammo.serial:null;
   }
   if(p.age===(p.guardCancel?4:6))s.shots=s.shots.filter(n=>n.id!==p.selfShot);
   if(p.mounted&&move==='johnnyWormhole'&&p.age===6&&johnnyMounted(f)){dismountJohnnyHorse(f,8);f.stateFrame=0;continue;}
   if(p.age>=p.returnAt&&!p.escaped&&p.escape){
    // The exit was visibly prepared in advance. Revalidate terrain before committing.
    const e=p.escape;if(hasMainFloor(m.arena,e.x)&&!johnnySolid(m,{x:e.x-38,y:e.y-74,w:76,h:74})){
     f.x=e.x;f.y=e.y;f.vx=0;f.vy=0;
    }p.escaped=true;
   }
   f.stateFrame=p.age<6?p.age:p.age<p.returnAt?6:7+p.age-p.returnAt;
   if(p.age>=p.returnAt+13){q[key]=null;f.setState('idle');}
  }
  const p = q.minePlan;
  if (p) {
    if (!casting(f, 'johnnyTrackingHole', p.cast)) q.minePlan = null;
    else {p.age++;
      if(!p.done&&p.age<=12){p.reuse=(q.mines.some(h=>!h.contacted&&h.phase!=='spent')||s.powers.holes.some(h=>!h.contacts?.length))&&
        !(f.input.nailHeld&&s.nails>0&&q.mines.length+s.powers.holes.length<3);}
      if(p.age>=12&&!p.done){p.done = true;
      if (p.reuse) mineOrder(f, p.type, false, f.input.direction === -f.facing); else emitMine(f, p); }
    }
  }
  const shell = q.shell;
  if (shell && !shell.v10) {
    if (!casting(f, 'johnnyWormhole', shell.cast)) { q.shell = null; s.shots = s.shots.filter(p => p.id !== shell.selfShot); }
    else if(s.horse.fall>0){f.stateFrame=0;}
    else {
      shell.age++;
      if (shell.age === 6 && !shell.prepared) {
        const x = f.x + 18 * f.facing, y = f.y - 48;
        shell.shot = emitJohnnyNail(f, { move: 'johnnyWormhole', cast: shell.cast, kind: 'self', x, y, previousX: x, previousY: y, vx: -6 * f.facing, vy: 0, direction: -f.facing, life: 8 });
        shell.selfShot = shell.shot ? s.ammo.serial : null;
      }
      if (shell.age === 8) s.shots = s.shots.filter(p => p.id !== shell.selfShot);
    }
  }
  const o = q.omni;
  if(o&&s.horse.fall>0){f.stateFrame=0;}
  else if (o) {
    o.age++; o.life--;
    if(o.mounted&&johnnyMounted(f)){o.entryX=f.x+28*f.facing;o.entryY=f.y-150;}
    if(o.bodyReturn){o.bodyReturn++;if(o.bodyReturn>12)o.bodyReturn=0;}
    if (!o.formed && casting(f, 'johnnyCrossfire', o.cast) && o.age >= 8) formOmni(f);
    if (!o.moving && !o.first && o.formed && o.age >= 16 && !locked(f)) {
      o.first = true;
      if (queueRemote(f, 'johnnyCrossfire', o.exits[o.selected])) { o.orders++; o.lastOrder = o.age; }
    }
    if(o.moving){
     if(o.selfShot&&o.age>=10)s.shots=s.shots.filter(p=>p.id!==o.selfShot);
     if(locked(f)){s.field.exits=s.field.exits.filter(e=>!o.exits.includes(e.id));o.stored=null;q.omni=null;q.remotes=[];}
     else for(const id of o.exits){
      const e=s.field.exits.find(e=>e.id===id),h=e?.motion;if(!e||!h||h.stopped)continue;
      // A visible limb pins its source until retraction; movement cannot drag its hurtbox away.
      if(q.remotes.some(r=>r.exit===id))continue;
      const dx=h.direction*h.speed,x=e.x+dx,y=floor(f,x)-(e.role==='reverse'?20:35);
      if(x<55||x>1225||h.travel>=240||!hasMainFloor(m.arena,x)||Math.abs(y-e.y)>12||johnnySolid(m,{x:Math.min(x,e.x)-12,y:y-10,w:Math.abs(dx)+24,h:22})){h.stopped=true;continue;}
      e.x=x;e.y=y;h.travel+=Math.abs(dx);
     }
    }
    if (o.stored) {
      if (--o.stored.life <= 0) o.stored = null;
      else if (o.age >= o.releaseAt && !locked(f)) {
        const e = s.field.exits.find(e => e.id === (o.storedExit??o.exits[o.selected]) && e.life > 15);
        if (e) {
          const nail = o.stored,d=o.releaseDirection??e.direction, v = johnnyAimVector(d, Math.max(10, Math.min(30, Math.hypot(nail.vx, nail.vy))), e.role === 'sky' ? 1 : 0);
          s.shots.push({ ...nail, x: e.x + 26 * d, y: e.y, previousX: e.x + 26 * d, previousY: e.y, ...v,
            arsenal:nail.arsenal?{...nail.arsenal,holdVx:0}:undefined,
            direction: d, redirected: true, low: e.role === 'low', networkPasses: (nail.networkPasses ?? 0) + 1, spinInteractions: (nail.spinInteractions ?? 0) + 1 });
          e.signal = 'firing'; e.signalTick = 0; q.transports++;
        }
        o.stored = null;
      }
    }
    if (o.life <= 0 || !o.formed && !casting(f, 'johnnyCrossfire', o.cast)) q.omni = null;
  }
  if(locked(f))q.remotes=[];
  const hadRemote=q.remotes.length>0;
  q.remotes = q.remotes.filter(r => {
    if (locked(f) && !r.fired) return false;
    r.age++;
    r.resolved??=r.fired;
    if (!r.feint && !r.resolved && r.age >= 12) {
      r.resolved = true;
      const e = s.field.exits.find(e => e.id === r.exit && e.life > 0);
      if (e) { const v = johnnyAimVector(r.direction, 24, r.aim), x=r.x+65*r.direction,y=r.y-(r.part==='torso'?36:0);
        r.fired=emitJohnnyNail(f, { move: r.move, cast: r.cast, kind: 'wormhole', x, y,
          previousX: x, previousY: y, ...v, direction: r.direction, low: e.role === 'low', life: 48 });
        e.signal = r.fired?'firing':'idle'; e.signalTick = 0; }
    }
    return r.age < (r.feint ? 16 : 18);
  });
  if(hadRemote&&!q.remotes.length&&q.omni?.moving)q.omni.bodyReturn=1;
  q.chain = q.chain.filter(pending => {
    // Owner-local active ticks: Time Stop and hitstop must not consume the gap.
    // Read older snapshots with their original absolute deadline once.
    pending.remaining??=Math.max(1,pending.at-m.combatFrame);
    if (--pending.remaining>0) return true;
    const h = q.mines.find(h => h.id === pending.id); if (h) armMine(h); return false;
  });
  q.mines = q.mines.filter(h => {
    h.age++; if (--h.life <= 0 || !hasMainFloor(m.arena, h.targetX)) return false;
    if (h.phase === 'flight') {
      const targetY = floor(f, h.targetX) - 2, dx = h.targetX - h.x, dy = targetY - h.y, d = Math.hypot(dx, dy), ratio = Math.min(1, 28 / Math.max(1, d));
      const x = h.x + dx * ratio, y = h.y + dy * ratio;
      if (johnnySolid(m, { x: Math.min(x, h.x) - 4, y: Math.min(y, h.y) - 4, w: Math.abs(x - h.x) + 8, h: Math.abs(y - h.y) + 8 })) return false;
      h.x = x; h.y = y;
      if (d <= 28) { h.phase = 'formation'; h.age = 0; }
    } else if (h.phase === 'formation' && h.age >= 10) {
      h.phase = 'ready'; h.age = 0;
      if (h.type === 'pursuit') armMine(h);
    } else if (h.phase === 'warning' && h.age >= 12) { h.phase = 'active'; h.age = 0; }
    else if (h.phase === 'active') {
      if (h.type === 'pursuit' && h.travel < 300) {
        const dx = h.direction * (h.infused ? 4.8 : 3.4), x = h.x + dx, y = floor(f, x);
        if (hasMainFloor(m.arena, x) && Math.abs(y - h.y) < 14 && !johnnySolid(m, { x: Math.min(x, h.x) - 18, y: y - 24, w: Math.abs(dx) + 36, h: 24 })) { h.x = x; h.y = y; h.travel += Math.abs(dx); }
      }
      const box = phantomMineBox(h);
      if (h.type !== 'relay' && !h.contacted && m.applyCompanionContact(f, { startup: 0, active: 1, recovery: 0, damage: h.type === 'vertical' ? 65 : h.type === 'ambush' ? 58 : 49,
        stun: 22, blockstun: 12, push: 8, launch: h.type === 'vertical' ? -6 : 0, rank: 3, level: h.type === 'vertical' ? 'mid' : 'low', box, cancels: [], hitstop: 4, kind: 'johnnyNail' },
      `johnnyPhantomMine:${h.seed.cast}:${h.id}`, box, h.direction)) { h.contacted = true; h.phase = 'spent'; h.age = 0; }
      if (h.phase === 'active' && h.age >= (h.type === 'pursuit' ? 90 : 14)) { h.phase = 'ready'; h.age = 0; }
    } else if (h.phase === 'spent' && h.age > 20) return false;
    if (!h.infused && ['ready', 'formation'].includes(h.phase) && s.powers.balls.some(b => ['flight', 'return', 'ricochet'].includes(b.phase) && Math.hypot(b.x - h.x, b.y - (h.y - 20)) < 44)) {
      h.infused = true; if (h.type !== 'relay') { h.phase = 'ready'; armMine(h); }
      s.impacts.push({ x: h.x, y: h.y - 20, kind: 'ricochet', life: 12 });
    }
    return true;
  });
}
/** The same rectangle removes rendered flesh and physical hurtboxes, leaving legs exposed. */
export function johnnyShellMask(f: Fighter): Rect | undefined {
  const body=johnnyAct3Mask(f);if(body)return body;
  const shell = f.johnny?.arsenal.spatial?.shell;
  if(shell?.v10||f.johnny?.arsenal.spatial?.upper)return;
  if (!shell || !casting(f, 'johnnyWormhole', shell.cast) || shell.age < 8 || shell.age >= 27 || !shell.prepared && !shell.shot) return;
  return { x: f.x - 48, y: f.y - 82, w: 96, h: 57 };
}
export function johnnyArsenalRemoteHurtboxes(f: Fighter): Rect[] {
  if (!f.johnny || locked(f) || f.opponent?.move?.kind === 'grab') return [];
  return state(f).remotes.filter(r => !r.feint && r.age >= 6 && r.age < 16).map(johnnyRemoteBox);
}
/** Capturing an existing physical nail preserves its paid ID, life and finite interaction budget. */
export function transportArsenalNail(f: Fighter, p: JohnnyShot, volume: Rect) {
  const q = state(f), o = q.omni;
  if (p.pierced || ['infinite', 'self', 'holeSeed', 'mortarSeed'].includes(p.kind ?? '') || (p.spinInteractions ?? 0) >= 4) return false;
  if (o && o.formed && !o.stored && o.life > 20 && (p.networkPasses ?? 0) < (o.recursiveId === p.id ? 3 : 1) &&
      overlaps(volume, { x: o.entryX - 14, y: o.entryY - 22, w: 28, h: 44 })) {
    const e = f.johnny!.field.exits.find(e => e.id === o.exits[o.selected]&&e.life>25);if(!e)return false;
    o.stored = { ...p }; o.releaseAt = o.age + 10;
    o.storedExit=e.id;o.releaseDirection=o.moving?Math.sign(f.opponent!.x-e.x)||e.direction:e.direction;
    // A recursive request authorizes exactly one crossing, not every later pass
    // through the same entrance after the moving exit has returned the nail.
    if(o.recursiveId===p.id)o.recursiveId=null;
    e.signal = 'warning'; e.signalTick = 0;
    return true;
  }
  const relay = q.mines.find(h => h.type === 'relay' && h.phase === 'ready' && h.relayUses < 2 && overlaps(volume, { x: h.x - 22, y: h.y - 64, w: 44, h: 65 }));
  if (relay && !(p.redirected && Math.abs(p.previousX - relay.x) < 40)) {
    relay.relayUses++; p.redirected = true; p.spinInteractions = (p.spinInteractions ?? 0) + 1;
    Object.assign(p, johnnyAimVector(relay.direction, Math.hypot(p.vx, p.vy), -1));
    p.direction = relay.direction; f.johnny!.impacts.push({ x: relay.x, y: p.y, kind: 'ricochet', life: 12 });
  }
  return false;
}
