import { drawGoldenSpiral } from "./johnny-spin-fx";
import {drawJohnnyNail,drawJohnnyHole} from './johnny-canon-fx';
import {drawJohnnyArsenal} from './johnny-arsenal-fx';
import type { Fighter } from "../engine/combat";
import { Animator } from "./animator";
import { gyroAnimations, tuskAnimations } from "./johnny-animations";
import { ballHome } from "../engine/johnny-powers";
import { johnnyOccludedBody } from "../engine/johnny-network";
import {johnnyAct3BodyCel} from '../engine/johnny-act3';
import {johnnyGyroSpinPose} from '../engine/johnny-spin-poses';
import {
  slowDancerAnimations,
  valkyrieAnimations,
} from "./johnny-horse-animations";

const gyroAnim = new Animator(gyroAnimations);
const horseAnim = new Animator(slowDancerAnimations);
const valkyrieAnim = new Animator(valkyrieAnimations);
const tuskAnim = tuskAnimations.map((data) => new Animator(data));
type Sheets = Map<string, HTMLImageElement | HTMLCanvasElement>;
const bodySpinMasks=new WeakMap<Fighter,HTMLCanvasElement>();
/** Spin is painted inside the current body silhouette, never as a defensive bubble. */
export function drawJohnnyBodySpin(c:CanvasRenderingContext2D,f:Fighter,image:HTMLImageElement|HTMLCanvasElement,sprite:ReturnType<Animator['sprite']>,shift=0,depth=0){
 if(f.match?.cinematicActive)return;
 const skin=f.johnny?.arsenal.gyro.skin;
 const muscle=f.match?.fighters.some(a=>a.johnny?.tactics.muscle?.victim===f.id);
 if(!(skin?.bodyContact&&!skin.used&&skin.life>0)&&!muscle)return;
 let mask=bodySpinMasks.get(f);if(!mask){mask=document.createElement('canvas');bodySpinMasks.set(f,mask);}
 if(mask.width!==sprite.width)mask.width=sprite.width;if(mask.height!==sprite.height)mask.height=sprite.height;
 const m=mask.getContext('2d')!;m.globalCompositeOperation='source-over';m.clearRect(0,0,mask.width,mask.height);m.imageSmoothingEnabled=false;
 m.drawImage(image,sprite.x,sprite.y,sprite.width,sprite.height,0,0,sprite.width,sprite.height);
 m.globalCompositeOperation='source-in';m.fillStyle=muscle?'#d7b86b45':'#eee0b62b';m.fillRect(0,0,mask.width,mask.height);
 m.globalCompositeOperation='source-atop';m.strokeStyle=muscle?'#e1c46cb0':'#f6e8b9c0';m.lineWidth=1;
 const tick=f.match?.combatFrame??0;
 for(let y=0;y<mask.height;y+=9){m.beginPath();for(let x=0;x<mask.width;x+=2){const py=Math.round(y+Math.sin(x*.19-tick*.35)*2);x?m.lineTo(x,py):m.moveTo(x,py);}m.stroke();}
 m.globalCompositeOperation='source-over';c.drawImage(mask,-sprite.pivot.x+shift,-sprite.pivot.y+depth);
}
function body(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  a: Animator,
  x: number,
  y: number,
  direction: number,
) {
  const s = a.sprite(),
    image = sheets.get(s.sheet);
  if (!image) return;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(direction, 1);
  c.drawImage(
    image,
    s.x,
    s.y,
    s.width,
    s.height,
    -s.pivot.x,
    -s.pivot.y,
    s.width,
    s.height,
  );
  c.restore();
}
/** Pixel-authored primary effects. Timing comes only from the simulation. */
function pixelSpin(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  row: number,
  tick: number,
  x: number,
  y: number,
  size = 1,
  direction = 1,
  angle = 0,
) {
  const atlas = sheets.get("johnny/spin-fx-v5.png");
  if (!atlas) return;
  const frame = Math.min(5, Math.max(0, Math.floor(tick) % 6));
  const height = [40, 82, 22, 58][row];
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate(angle);
  c.scale(direction * size, size);
  c.drawImage(atlas, frame * 256, row * 256, 256, 256, -128, -128, 256, 256);
  c.restore();
}
function spinBall(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  x: number,
  y: number,
  tick: number,
  moving: boolean,
) {
  pixelSpin(c, sheets, 2, Math.floor(tick / 3), x, y, moving ? 1 : 0.8);
}
/** One serialized partner per owner; no render-side AI and no gameplay hit callbacks. */
export function drawJohnnyPartner(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Map<string, HTMLImageElement | HTMLCanvasElement>,
) {
  const s = f.johnny;
  if (!s) return;
  const h = s.horse;
  if (h && h.phase !== "absent" && h.phase !== "mounted") {
    const clip =
      h.phase === "panic"
        ? h.tick <= 10
          ? "rear"
          : "panic"
        : h.phase === "mounting"
          ? "trot"
          : "gallop";
    horseAnim.update(clip);
    horseAnim.seekTick(
      h.phase === "mounting"
        ? 0
        : h.phase === "panic" && h.tick > 10
          ? h.tick - 10
          : h.tick,
    );
    c.save();
    c.fillStyle = "#0005";
    c.beginPath();
    c.ellipse(h.x, h.y + 5, 70, 11, 0, 0, 7);
    c.fill();
    body(c, sheets, horseAnim, h.x, h.y, h.facing);
    c.restore();
  }
  const g = s.gyro;
  const p = s.powers;
  if (s.prelude && !s.cinema) {
    const q = s.prelude;
    horseAnim.update(q.tick >= 18 && q.tick < 33 ? "rear" : "gallop");
    horseAnim.seekTick(q.tick);
    body(
      c,
      sheets,
      horseAnim,
      q.x,
      q.y,
      q.phase === "exit" ? -q.facing : q.facing,
    );
  }
  const visible = s.assist.phase !== "absent";
  if (visible) {
    const a = s.assist,
      clip =
        a.phase === "enter"
          ? "gyroRelayDash"
          : a.phase === "exit"
            ? "backward"
            : a.phase === "action"
              ? ["retreat", "recoil"].includes(a.kind)
                ? "recoil"
                : ["transfer", "guard", "coach"].includes(a.kind)
                  ? "transfer"
                  : a.kind === "tea"
                    ? "tea"
                    : a.kind === "double"
                      ? "double"
                      : a.kind === "spiral"
                        ? "spiral"
                        : a.kind === "muscle" || a.kind === "guard"
                          ? "muscle"
                          : a.kind === "mark"
                            ? "mark"
                            : a.kind === "ricochet" || a.coordinated
                              ? "ricochet"
                              : a.kind === "launcher"
                                ? "gyroRelayUpper"
                                : ["predator", "ricochet", "retreat"].includes(
                                      a.kind,
                                    )
                                  ? "gyroRelayLow"
                                  : "gyroRelayCharge"
              : "cover";
    const animator = a.riding ? valkyrieAnim : gyroAnim;
    const visit=s.arsenal.gyro.visit,order=visit?.order;
    const spinPose=johnnyGyroSpinPose(f);
    const arsenalClip=spinPose&&a.phase==='action'?spinPose.clip:visit&&a.phase==='action'&&!a.riding
      ?visit.pose==='deception'?(order?.variant==='fake'?'arsenalFake':'arsenalDeception'):visit.pose==='puppeteer'?'arsenalPuppeteer':'arsenalInterception':null;
    animator.update(
      a.riding
        ? a.phase === "exit"
          ? "exit"
          : a.phase === "action"
            ? order?.kind==='doubleSpin'?'doubleThrow':a.kind === "cavalry"
              ? "cavalry"
              : "throw"
            : "gallop"
        : arsenalClip??clip,
    );
    const poseTick=order?.kind==='deception'&&order.variant==='delay'
      ?order.age<30?Math.min(10,order.age):12+order.age-30:visit?.poseTick??a.tick;
    animator.seekTick(spinPose&&a.phase==='action'?spinPose.tick:arsenalClip?poseTick:order&&a.riding&&a.phase==='action'?order.age:a.tick);
    if(a.riding&&order?.kind==='winds'&&a.phase==='action'&&order.age<12)drawGoldenSpiral(c,g.x+48*a.facing,g.y-30,order.age,12);
    c.save();if(a.riding&&a.phase==='exit'&&a.tick>=70)c.globalAlpha*=Math.max(0,(80-a.tick)/10);
    body(c, sheets, animator, g.x, g.y, g.facing);
    c.restore();
  }
  for (const ball of p.balls) {
    if (!visible && ball.phase === "available") continue;
    const at = ball.phase === "available" ? ballHome(f, ball.slot) : ball;
    spinBall(
      c,
      sheets,
      at.x,
      at.y,
      g.tick + ball.age,
      ["flight", "orbit", "ricochet"].includes(ball.phase),
    );
    if (ball.returnArmed && !ball.returnHit) {
      c.save();
      c.strokeStyle = "#e5b752";
      c.setLineDash([3, 4]);
      c.strokeRect(ball.x - 14, ball.y - 14, 28, 28);
      c.restore();
    }
    if (ball.phase === "orbit")
      drawGoldenSpiral(c, ball.zoneX, ball.zoneY, ball.zoneAge, 24);
  }
  const resonance=p.resonance;
  if(resonance){
    const im=sheets.get("johnny/ball-breaker-story-v8.png");
    if(im){const frame=Math.min(11,Math.floor(resonance.age/3));c.save();
      c.globalAlpha=Math.min(1,resonance.age/8,(38-resonance.age)/6);
      c.translate(Math.round(resonance.x),Math.round(resonance.y+65));c.scale(resonance.direction,1);
      c.imageSmoothingEnabled=false;c.drawImage(im,(frame%6)*256,Math.floor(frame/6)*256,256,256,-128,-224,256,256);c.restore();}
    drawGoldenSpiral(c,resonance.x,resonance.y,resonance.age,24);
  }
  const remote = s.field.remote;
  if (remote) drawRemoteHand(c, sheets, remote);
  if (s.tactics.glide.active) {
    const age = s.tactics.glide.age;
    for (let i = 0; i < 3; i++)
      drawGoldenSpiral(
        c,
        f.x - i * 14 * s.tactics.glide.direction,
        f.y - 8,
        age + i * 6,
        5 + i,
      );
  }
  if (p.tusk) {
    const t = p.tusk,
      a = tuskAnim[t.act - 1];
    const physical =
      f.state === "attack" &&
      /^(stand|crouch|air)_/.test(f.moveId) &&
      f.moveId !== "air_medium" &&
      t.act < 4;
    a.update(
      physical
        ? f.moveId === "air_heavy"
          ? "descending"
          : "physical"
        : t.mode,
    );
    let physicalTick=f.stateFrame;
    if(physical&&f.move){const anticipation=f.moveId==='air_heavy'?17:11,recovery=f.moveId==='air_heavy'?28:22,m=f.move;
      physicalTick=f.stateFrame<m.startup?f.stateFrame/Math.max(1,m.startup)*anticipation:
        f.stateFrame<m.startup+m.active?anticipation+(f.stateFrame-m.startup)/m.active*4:
        anticipation+4+(f.stateFrame-m.startup-m.active)/Math.max(1,m.recovery)*recovery;
    }
    a.seekTick(physical ? physicalTick : t.tick);
    c.save();
    c.globalAlpha =
      t.mode === "appear"
        ? Math.min(1, 0.3 + t.tick / 12)
        : t.mode === "withdraw"
          ? Math.max(0, 1 - t.tick / 18)
          : 0.94;
    body(
      c,
      sheets,
      a,
      physical ? f.x + f.facing * 42 : f.x - f.facing * (t.act === 1 ? 35 : 42),
      f.y - (h?.phase === "mounted" ? 115 : t.act === 1 ? 25 : 30),
      f.facing,
    );
    c.restore();
  }
}
function portal(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  x: number,
  y: number,
  tick: number,
  ground = false,
) {
  drawJohnnyHole(c,sheets,x,y,tick,ground);
}
/** Portals mask the intentionally occluded arm; remote cels never duplicate a visible forearm. */
export function drawJohnnyPortals(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Sheets,
  front = false,
) {
  const p = f.johnny?.powers;
  if (!p) return;
  const tactics = f.johnny!.tactics;
  if (!front) {
    for (const echo of tactics.echoes)
      portal(c, sheets, echo.x, echo.y, echo.age);
    if (tactics.mark) {
      const q = tactics.mark;
      drawGoldenSpiral(c, q.x, q.y, f.match?.combatFrame ?? 0, 13);
    }
  }
  if (p.portal) {
    const q = p.portal,
      t = f.stateFrame;
    if (!front) {
      portal(c, sheets, q.fromX, q.fromY - 24, t);
      portal(c, sheets, q.toX, q.toY - (q.up ? 42 : 0) - 24, t);
    }
  }
  if (p.crossfire && f.state === "attack" && f.moveId === "johnnyCrossfire") {
    const q = p.crossfire,
      t = f.stateFrame;
    if (t >= 12 && t <= 33) {
      if (!front) {
        portal(c, sheets, f.x + 25 * f.facing, f.y - 46, t);
        portal(c, sheets, q.x - 19 * f.facing, q.y, t);
        const image = sheets.get("johnny/portals-v2.png");
        if (image) {
          c.save();
          c.translate(q.x, q.y + 7);
          c.scale(q.direction, 1);
          c.drawImage(image, 0, 256, 256, 256, -128, -224, 256, 256);
          c.restore();
        }
      } else {
        c.save();
        c.strokeStyle = "#0a0b10";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(
          f.x + 25 * f.facing,
          f.y - 46,
          12,
          24,
          0,
          -Math.PI * 0.5,
          Math.PI * 0.5,
        );
        c.stroke();
        c.restore();
      }
    }
  }
  if (
    !front &&
    f.state === "attack" &&
    f.moveId === "johnnyInfiniteRotation" &&
    f.stateFrame < 30
  ) {
    const mounted = f.johnny?.horse.phase === "mounted",
      y = f.y - (mounted ? 145 : 51),
      x = f.x + f.facing * (mounted ? 50 : 36);
    c.save();
    c.strokeStyle = "#f4d790";
    c.globalAlpha = 0.3 + f.stateFrame / 60;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + f.facing * 200, f.y - 51);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.ellipse(
      x,
      y,
      8 + f.stateFrame * 0.25,
      12 + f.stateFrame * 0.25,
      f.stateFrame * 0.1,
      0,
      7,
    );
    c.stroke();
    c.restore();
  }
  if (front) return;
  const network = f.johnny!.field.network;
  const self = network.self;
  if (self && f.state === "attack" && self.age >= 12 && self.age < 50) {
    portal(
      c,
      sheets,
      self.transported ? f.x : self.fromX,
      f.y - 12,
      self.age,
      true,
    );
    if (self.phase === "remote")
      portal(c, sheets, f.x + 30 * f.facing, f.y - 48, self.age);
  }
  const maze = network.maze;
  if (maze && maze.age >= 8)
    portal(c, sheets, maze.entryX, maze.entryY, maze.age);
  const remoteArsenal=f.johnny!.arsenal.spatial.remotes;
  for(const r of remoteArsenal){
    c.save();c.globalAlpha=Math.min(1,r.age/6,((r.feint?16:18)-r.age)/6);
    drawRemoteHand(c,sheets,r);c.restore();
  }
  for (const e of f.johnny!.field.exits) {
    c.save();
    c.globalAlpha =
      Math.min(1, e.age / 8, e.life / 12) *
      (e.signal === "feint" ? Math.max(0.2, 1 - (e.signalTick ?? 0) / 15) : 1);
    if(e.motion&&!remoteArsenal.some(r=>r.exit===e.id))drawJohnnyHole(c,sheets,e.x,e.y+(e.role==='reverse'?17:32),e.age,true,e.life,1);
    else portal(c, sheets, e.x, e.y, e.age, false);
    if(e.signal==="feint" && (e.signalTick??0)<12 && !remoteArsenal.some(r=>r.exit===e.id))drawRemoteHand(c,sheets,{exit:e.id,x:e.x,y:e.y,direction:e.direction,age:8,aim:0,fired:false});
    if (e.signal === "warning" || e.signal === "firing") {
      drawGoldenSpiral(c,e.x,e.y,e.signalTick??0,7);
      if (
        !e.motion && !remoteArsenal.some(r=>r.exit===e.id) && ((e.source === "crossfire" && (e.signalTick ?? 0) >= 6) ||
        (e.source === "crossfire" && e.signal === "firing"))
      )
        drawRemoteHand(c, sheets, {
          exit: e.id,
          x: e.x,
          y: e.y,
          direction: e.direction,
          age: 12,
          aim: e.role === "sky" ? 1 : 0,
          fired: e.signal === "firing",
        });
    }
    c.restore();
  }

  for (const h of p.holes) {
    c.save();
    c.globalAlpha = h.age < 12 ? 0.5 + h.age / 24 : Math.min(1, h.life / 18);
    portal(c, sheets, h.x, h.y - 1, h.age, true);
    if(h.landing){
      if(h.warning){c.strokeStyle="#f4dc9a";c.setLineDash([3,4]);c.strokeRect(h.x-24,h.y-145,48,145);}
      else if(h.armed&&h.age<=36){for(let i=0;i<3;i++)pixelSpin(c,sheets,0,h.age+i,h.x,h.y-35-i*40,.35,1,-Math.PI/2);}
    }
    if (h.ready) {
      c.strokeStyle = "#d1e5ee";
      c.lineWidth = 1;
      c.beginPath();c.ellipse(Math.round(h.x),Math.round(h.y-2),23,6,0,Math.PI,Math.PI*2);c.stroke();
    }
    c.restore();
  }
  if (
    f.state === "attack" &&
    ["johnnyGoldenDrill", "johnnyGoldenTandem"].includes(f.moveId)
  ) {
    const t = f.stateFrame;
    if (t < 28) {
      c.save();
      c.translate(
        f.x + (f.johnny?.horse.phase === "mounted" ? 50 : 32) * f.facing,
        f.y - (f.johnny?.horse.phase === "mounted" ? 145 : 48),
      );
      c.rotate(t * 0.09);
      c.strokeStyle = "#e3c66d";
      c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++)
        c.strokeRect(-13 - i * 3, -8 - i * 2, 26 + i * 6, 16 + i * 4);
      c.restore();
    }
  }
}
export function drawJohnnyShots(
  c: CanvasRenderingContext2D,
  f: Fighter,
  sheets: Sheets,
) {
  if (!f.johnny) return;
  drawJohnnyArsenal(c,f,sheets);
  for (const impact of f.johnny.impacts) {
    c.save();
    c.globalAlpha = Math.min(1, impact.life / 6);
    pixelSpin(
      c,
      sheets,
      3,
      Math.floor((12 - impact.life) / 2),
      impact.x,
      impact.y,
      impact.kind === "drill" ? 1.3 : 0.8,
    );
    c.restore();
  }
  for (const nail of f.johnny.shots) {
    if(nail.arsenal?.type==='cannon')continue;
    if (nail.kind === "infinite")
      for (let i = 1; i <= 3; i++)
        drawGoldenSpiral(
          c,
          nail.x - nail.direction * i * 19,
          nail.y - nail.vy * i,
          f.match!.combatFrame + i * 7,
          18 - i * 3,
        );
    // The protected Super keeps its original presentation. Common shots use actual nail cels.
    if(nail.kind==='infinite')pixelSpin(c,sheets,0,Math.floor((f.match?.combatFrame??0)/2),nail.x,nail.y,1.15,1,Math.atan2(nail.vy,nail.vx));
    else drawJohnnyNail(c,sheets,nail,f.match?.combatFrame??0);
  }
}
export function drawJohnnyHud(
  c: CanvasRenderingContext2D,
  f: Fighter,
  x: number,
  light = "J",
  medium = "K",
  heavy = "L",
  partner = "T",
) {
  const s = f.johnny;
  if (!s) return;
  const tactic = s.tactics;
  const arsenalPlan=s.arsenal.plan;
  const execution=f.state==='attack'&&arsenalPlan?.move==='johnnyNailBullet'&&arsenalPlan.age>=9&&arsenalPlan.age<=22&&arsenalPlan.fired===1&&!arsenalPlan.followAt&&s.nails>0;
  const artillery=s.arsenal.mortars;
  const spatial=s.arsenal.spatial;
  const gyroVisit=s.arsenal.gyro.visit;
  const skin=s.arsenal.gyro.skin;
  const defense=s.tactics.defense;
  const detail = skin?.bodyContact&&!skin.used?`GOLDEN SKIN · 1 CONTATO · ${(skin.life/60).toFixed(1)}s`:spatial.upper?`ACT3 · ${spatial.upper.orders}/${spatial.upper.mounted?2:3} TIROS · ${light}/${medium} BRAÇO · ${heavy} ${spatial.upper.mounted?'BRAÇO TRASEIRO':'TORSO'}` : spatial.shell ? `ACT3 · ${johnnyAct3BodyCel(f)===-1?'OCULTO':spatial.shell.age<8?'ENTRADA':'RETORNO'} · ${spatial.shell.orders}/1 RESPOSTA` : execution ? `${light} · SEGUNDO DISPARO / NOVA MIRA` : artillery.length?`BURACOS ACT2 ${artillery.length}/2 · ${artillery.some(a=>a.phase==='waiting')?`W+${medium} ATIVAR`:artillery.some(a=>a.phase==='active')?'ATIVA':artillery.some(a=>a.phase==='warning')?'AVISO':'FORMAÇÃO'}` : spatial.omni?`BURACOS MÓVEIS · ${spatial.omni.orders}/3 ORDENS · ${s.field.exits.length}/3 SAÍDAS`: spatial.mines.length?`MINAS ${spatial.mines.length}/3 · ${spatial.mines.filter(h=>h.phase==='ready').length} PREPARADAS · W+${light}` : tactic.transfer
    ? `SPIN TRANSFER · ${{ angle: "ÂNGULO", guard: "GUARDA", pierce: "PERFURAÇÃO", confirm: "CONFIRMAÇÃO", stabilize: "ESTABILIZAR" }[tactic.transfer.property]}`
    : s.field.exits.length || s.powers.holes.length
      ? `SPIN NETWORK · ${s.powers.holes.length}/3 BURACOS · ${s.field.exits.length}/4 SAÍDAS`
      : tactic.mark
        ? "WORMHOLE MARK · POSIÇÃO PREPARADA"
        : tactic.echoes.length
          ? "WORMHOLE · SAÍDA PREPARADA"
          : tactic.glide.active
            ? "NAIL GLIDE"
            : tactic.glide.cooldown
              ? `NAIL GLIDE · ${Math.ceil(tactic.glide.cooldown / 60)}s`
              : "";
  c.save();
  c.fillStyle = "#14202de6";
  c.fillRect(
    x,
    646,
    320,
    s.reload.phase !== "off" ? 64 : s.horse.cooldown || detail ? 52 : 36,
  );
  c.font = "10px monospace";
  c.fillStyle = "#e5d8f6";
  c.fillText(`UNHAS ${s.nails}/10`, x + 5, 658);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i < s.nails ? "#cadff5" : "#344456";
    c.fillRect(x + 95 + i * 11, 650, 7, 11);
  }
  c.fillStyle = s.teaCooldown ? "#acb1c5" : "#e5daab";
  c.fillText(
    `CHÁ ↓↓${light} · ${s.teaCooldown ? "CURA " + Math.ceil(s.teaCooldown / 60) + "s" : "CURA OK"}`,
    x + 5,
    675,
  );
  if (s.reload.phase !== "off") {
    c.fillStyle = "#67849e";
    c.fillRect(x + 95, 665, 110, 5);
    c.fillStyle = "#fff0bc";
    c.fillRect(x + 95, 665, (110 * s.reload.progress) / 8, 5);
    c.fillStyle = "#eadba7";
    c.fillText(`RECARGA ${s.reload.loaded}/6`, x + 95, 682);
  }
  c.fillStyle =
    s.assist.phase === "absent" && !s.assist.cooldown ? "#d8e4ac" : "#aaa9bc";
  c.fillText(
    s.assist.phase !== "absent"
      ? gyroVisit ? `GYRO ${gyroVisit.orders}/3 ${gyroVisit.order?{spin:'SPIN',rolling:'RAAAUGH',scan:'SCAN',punch:'PUNHO',reversal:'RECUO',puppeteer:'SPIN',deception:'FINTA',interception:'DEFESA',shelter:'ABRIGO',screen:'COBRE',skin:'SKIN',return:'VOLTA',crossRide:'CROSS RIDERS',winds:'WINDS',doubleSpin:'DOUBLE SPIN'}[gyroVisit.order.kind]:s.assist.phase==='exit'?'SAI':'ESPERA'}`
      : `GYRO ${s.assist.phase === "action" ? { ground: "SOLO", spinRicochet: "RICOCHETE ATIVO", ricochet: "RICOCHETE", transfer: "TRANSFER", mark: "MARCA", guard: "GUARDA", recoil: "RECUO", double: "DUPLO", spiral: "ÓRBITA", launcher: "LANÇADOR", retreat: "COBERTURA", ambush: "PORTAL", horseback: "MONTADO", predator: "PRESSÃO", coach: "LIÇÃO", tea: "CHÁ", mount: "MONTARIA", muscle: "CONTROLE", cavalry: "CAVALARIA" }[s.assist.kind] : { enter: "ENTRANDO", recover: "RECUPERA", exit: "SAINDO", absent: "PRONTO" }[s.assist.phase]}`
      : s.assist.cooldown
        ? `GYRO ${Math.ceil(s.assist.cooldown / 60)}s`
        : "GYRO PRONTO",
    x + 210,
    675,
  );
  const p = s.powers;
  if (p) {
    c.fillStyle = "#d7dfb4";
    c.fillText(
      `STEEL BALLS ${p.balls.filter((b) => b.phase === "available").length}/2`,
      x + 214,
      658,
    );
  }
  if (s.horse.cooldown) {
    c.fillStyle = "#ddcba4";
    c.fillText(
      s.horse.phase === "mounted"
        ? `SLOW DANCER ${Math.ceil(s.horse.remaining / 60)}s · SPIN ${Math.min(100,Math.round((s.horse.spin??0)/1.2))}%`
        : `SLOW DANCER · ${Math.ceil(s.horse.cooldown / 60)}s`,
      x + 5,
      691,
    );
  } else if(defense?.permit&&f.state==='blockstun'&&!defense.cooldown){
    c.fillStyle='#ddcba4';c.fillText(`TRÁS + ${light}+${medium} 15 SPIN · ${medium}+${heavy} 25 SPIN`,x+5,691,310);
  } else if ((detail||gyroVisit) && s.reload.phase === "off") {
    c.fillStyle = "#ddcba4";
    c.fillText(detail||(s.assist.riding?`${partner} + ${light} CROSS · ${medium} WINDS · ${heavy} DUPLO`:`${partner} + ${light} SPIN · ${medium} RAAAUGH · ${heavy} SCAN`), x + 5, 691,310);
  }
  c.restore();
}

/** The shared mask removes exactly the same anatomy from visual and physical contact. */
export function clipJohnnySpatialBody(c: CanvasRenderingContext2D, f: Fighter) {
  const body=johnnyAct3BodyCel(f);
  if(body!==undefined){
    // Partial absorption is drawn, not a rectangle cut out of a complete body.
    if(body===-1){c.beginPath();c.rect(0,0,0,0);c.clip();}return;
  }
  const mask = johnnyOccludedBody(f);
  if (!mask) return;
  c.beginPath();
  c.rect(f.x - 160, f.y - 180, 320, 200);
  c.rect(mask.x,mask.y,mask.w,mask.h);
  c.clip("evenodd");
}

/** Register the approved hand and matching Self-Shot torso at their physical portal origins. */
function drawRemoteHand(
  c: CanvasRenderingContext2D,
  sheets: Sheets,
  r: NonNullable<Fighter["johnny"]>["field"]["remote"],
) {
  if (!r) return;
  const image = sheets.get("johnny/spatial-body-v10.png");
  if (!image || r.age < 6) return;
  c.save();
  c.translate(Math.round(r.x), Math.round(r.y));
  c.scale(r.direction, 1);
  const column=r.age<8?0:r.age<10?1:r.age<12?2:r.age<16?3:r.aim<0?4:5;
  const row=r.part==='torso'?3:2;
  c.drawImage(image,column*256,row*256,256,256,-128,row===3?-224:-128,256,256);
  c.restore();
}
