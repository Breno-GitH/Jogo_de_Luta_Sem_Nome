import type { ArenaState } from "../engine/arenas";
import type { EventImages } from "./arena-sprites";
import { drawNpcFrame, npcMotion } from "./npc-motion";

export const cloverExamSheets = ["clover-cast", "clover-judges", "clover-defenders", "clover-waiting"].map(id => `arenas/events/${id}.png`);
const px = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w = 3, h = 3) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
/** A separate team match and the waiting competitors are cosmetic, driven only by the arena clock. */
export function drawCloverExam(c: CanvasRenderingContext2D, a: ArenaState, images?: EventImages) {
  const t = a.tick % 480, duel = t > 85 && t < 300, clash = t >= 220 && t < 250;
  // The royal overlook is farther away than both the examination field and the main fighters.
  const overlookY = 180;
  for (const [column, x, h] of [[0, 1065, 44], [1, 1120, 43], [2, 1019, 40]]) {
    const motion = npcMotion(a, column + 30, 0, false);
    const frame = clash ? 5 + Math.min(2, Math.floor((t - 220) / 10)) : motion.frame;
    drawNpcFrame(c, images, "clover-judges-motion", column, frame, x, overlookY, h, false, 4, 60);
  }
  for (const [column, x] of [[2, 1175], [3, 1225]]) {
    const motion = npcMotion(a, column + 40, 4);
    drawNpcFrame(c, images, "clover-cast-motion", column, motion.frame, x + motion.dx, overlookY, 36);
  }
  // The waiting competitors share the distant viewing slab, never the active field.
  // Mimosa also gives the observation area a recognizable healing-magic participant.
  for (const [column, x] of [[0, 1048], [1, 1103], [2, 1162], [3, 1210]]) {
    const motion = npcMotion(a, column + 50, 4);
    drawNpcFrame(c, images, "clover-waiting-motion", column, motion.frame, x + motion.dx, 159, 32, false, 4, 34);
  }
  const approach = t < 85 ? t / 85 : t > 360 ? (480 - t) / 120 : 1;
  const rush = t >= 150 && t < 220 ? Math.sin((t - 150) / 70 * Math.PI) * 24 : t >= 250 && t < 300 ? -Math.sin((t - 250) / 50 * Math.PI) * 20 : 0;
  const yunoX = 490 + approach * 60 + rush, rillX = 790 - approach * 60 - rush, foot = 365;
  const yunoCasting = t >= 85 && t < 175 || clash, rillCasting = t >= 160 && t < 300;
  const leap = t >= 200 && t < 250 ? Math.sin((t - 200) / 50 * Math.PI) * 28 : 0;
  const gait = 1 + Math.floor(t / 6) % 4;
  const castFrame = (start: number, duration: number) => 5 + Math.min(2, Math.floor((t - start) / duration * 3));
  const yunoFrame = yunoCasting ? castFrame(clash ? 220 : 85, clash ? 30 : 90) : t < 85 || t > 360 || rush ? gait : 0;
  const rillFrame = rillCasting ? castFrame(160, 140) : t < 85 || t > 360 || rush ? gait : 0;
  drawNpcFrame(c, images, "clover-cast-motion", 0, yunoFrame, yunoX, foot - leap, 60, t > 360);
  drawNpcFrame(c, images, "clover-cast-motion", 1, rillFrame, rillX, foot - leap * .6, 60, t <= 360);
  // Each team has visible defenders between the duel and its own objective crystal.
  for (const [column, x, height] of [[0, 460, 51], [1, 395, 55], [2, 815, 53], [3, 885, 58]]) {
    const age = t - 100 - column * 22, frame = age >= 0 && age < 72 ? 5 + Math.min(2, Math.floor(age / 24)) : 0;
    drawNpcFrame(c, images, "clover-defenders-motion", column, frame, x, foot, height, column >= 2);
  }
  for (const [index, x] of [430, 850].entries()) {
    if (!duel) continue;
    // Water and ice shields stay confined to the background field; they cannot hit players.
    for (let n = 0; n < 32; n++) {
      const angle = n * Math.PI / 16, shimmer = (a.tick + n * 3) % 40;
      px(c, index ? "#94cee59a" : "#a0e5e6a0", x + Math.cos(angle) * 40, foot - 35 + Math.sin(angle) * 45, shimmer < 18 ? 4 : 2, 2);
    }
  }
  if (duel) {
    const wind = Math.max(0, Math.min(1, (t - 85) / 80));
    for (let ribbon = 0; ribbon < 3; ribbon++) for (let n = 0; n < 24; n++) {
      const p = n / 23, x = yunoX + 18 + p * (640 - yunoX - 18) * wind;
      const y = foot - 28 + Math.sin(p * Math.PI * 3 + t / 8 + ribbon * 2) * (6 + p * 13);
      px(c, ribbon === 1 ? "#b8e7b1b0" : "#529b7d9a", x, y, 5, 2);
    }
    if (rillCasting) for (let n = 0; n < 35; n++) {
      const p = (n / 35 + t / 105) % 1, angle = p * Math.PI * 5;
      const x = rillX - 18 - p * (rillX - 635), y = foot - 30 + Math.sin(angle) * 17;
      px(c, ["#8c9bd8b0", "#deae7eaa", "#b8b3d6aa", "#63b9b4bb"][n % 4], x, y, 4 + n % 3, 3);
    }
  }
  if (clash) {
    for (let n = 0; n < 18; n++) {
      const angle = n * Math.PI / 9, radius = (t - 220) * (n % 3 + 1);
      px(c, n % 2 ? "#d0e5c9" : "#929fd6", 640 + Math.cos(angle) * radius, foot - 30 + Math.sin(angle) * radius * .6, 3, 2);
    }
  }
  // Slow ripples belong to the marsh sector, distinct from the rear blue lake.
  for (let n = 0; n < 14; n++) {
    const angle = n * Math.PI / 7 + a.tick / 130, radius = 12 + n % 4 * 5;
    px(c, "#8ca88b80", 155 + Math.cos(angle) * radius, 440 + Math.sin(angle) * radius * .2, 3, 1);
  }
  // Small drifting leaves remain below the skyline and away from the fighting silhouettes.
  for (let n = 0; n < 18; n++) px(c, n % 2 ? "#72945780" : "#a4aa6980", (n * 109 + a.tick * .3) % 1280, 285 + n * 37 % 105, 3, 2);
}
