import type { Fighter } from "../engine/combat";
import { registerArenaSheet } from "./arena-registration";
import { rikaStageBusy } from "../engine/yuta-rika";
import { rikaCombatCel } from "./rika-art";

/** Intro uses the same faithful companion body, independently of combat commands. */
export function drawYutaEntrance(
  c: CanvasRenderingContext2D,
  f: Fighter,
  image?: HTMLImageElement,
) {
  if (
    f.data.id !== "yuta" ||
    f.match?.phase !== "intro" ||
    f.state !== "entrance" ||
    !image?.complete ||
    !image.naturalWidth
  )
    return;
  const age = f.stateFrame - 55;
  if (age < 0 || age > 78) return;
  const opacity = Math.min(1, age / 16, (78 - age) / 20),
    cells = registerArenaSheet(image, 6, 4),
    frame = Math.min(5, Math.floor(age / 6)),
    cel = cells[age < 36 ? 0 : 1][age < 36 ? frame : Math.floor(age / 9) % 6],
    scale = 185 / cells[1][0].height;
  c.save();
  c.globalAlpha = opacity;
  c.translate(Math.round(f.x - f.facing * 65), Math.round(f.y - 20));
  c.scale(f.facing, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(
    cel.image,
    -cel.pivot * scale,
    -cel.height * scale,
    cel.width * scale,
    cel.height * scale,
  );
  c.restore();
}

export function drawRika(
  c: CanvasRenderingContext2D,
  f: Fighter,
  image?: HTMLImageElement,
  relayImage?: HTMLImageElement,
  combatImage?: HTMLImageElement,
) {
  const r = f.yuta?.rika;
  if (
    !r ||
    r.phase === "hidden" ||
    f.match?.phase !== "fight" ||
    rikaStageBusy(f.match) ||
    !image?.complete ||
    !image.naturalWidth
  )
    return;
  let row = 1,
    frame = 0,
    opacity = 1;
  if (r.phase === "emerging") {
    row = 0;
    frame = Math.min(5, Math.floor((r.tick / r.emergeTicks) * 6));
    opacity = Math.min(1, r.tick / 5);
  } else if (r.phase === "preparing") {
    row = r.command === "grab" ? 3 : 2;
    frame = r.tick < 5 ? 0 : 1;
  } else if (r.phase === "attacking" || r.phase === "intercepting") {
    row = 2;
    frame = r.tick < 4 ? 3 : 4;
  } else if (r.phase === "grabbing") {
    row = 3;
    frame = r.holding ? (r.tick < 6 ? 2 : 3) : 1;
  } else if (r.phase === "recovering") {
    row = r.command === "grab" ? 3 : 2;
    frame = r.tick < 8 ? 4 : 5;
  } else if (r.phase === "returning") {
    row = 0;
    frame = Math.max(0, 5 - Math.floor(r.tick / 2));
    opacity = 1 - r.tick / 20;
  } else {
    frame = Math.floor(r.tick / 3) % 6;
    opacity = Math.max(0, 0.4 - r.tick * 0.05);
  }
  if (
    relayImage?.complete &&
    (r.relay || r.phase === "boostReady" || r.phase === "boosting")
  ) {
    image = relayImage;
    row =
      r.phase === "boostReady" || r.phase === "boosting"
        ? 3
        : r.relay === "medium"
          ? 1
          : r.relay === "heavy"
            ? 2
            : 0;
    frame =
      r.phase === "boostReady"
        ? 0
        : r.phase === "boosting"
          ? Math.min(5, Math.floor(r.tick / 3))
          : r.phase === "emerging"
            ? 0
            : r.phase === "preparing"
              ? 1
              : ["attacking", "intercepting", "grabbing"].includes(r.phase)
                ? r.holding
                  ? 3
                  : 3
                : 5;
  }
  if (r.phase === "following" && f.yuta!.manifest.remaining) opacity = 0.86;
  if(combatImage?.complete&&combatImage.naturalWidth&&r.uppercut&&!["following","returning","hidden"].includes(r.phase)){
    const frame=r.phase==="emerging"?0:r.phase==="preparing"?(r.tick<4?1:2):r.phase==="recovering"?5:3;
    const chosen=rikaCombatCel(combatImage,0,frame,r.facing),cel=chosen.cel,scale=(f.yuta!.manifest.remaining?210:165)/chosen.reference;
    c.save();c.translate(Math.round(r.x),Math.round(r.y));c.scale(chosen.facing,1);c.globalAlpha=opacity;c.imageSmoothingEnabled=false;c.drawImage(cel.image,-Math.round(cel.pivot*scale),-Math.round(cel.height*scale),Math.round(cel.width*scale),Math.round(cel.height*scale));c.restore();return;
  }
  if (
    combatImage?.complete &&
    combatImage.naturalWidth &&
    r.command === "grab" &&
    ((r.holding && r.tick >= 4) || r.phase === "recovering") &&
    r.throwDirection !== "up"
  ) {
    const frame =
      r.phase === "recovering" ? 5 : r.tick < 7 ? 2 : r.tick < 10 ? 3 : 4;
    const chosen = rikaCombatCel(
        combatImage,
        r.throwDirection === "back" ? 1 : 2,
        frame,
        r.facing,
      ),
      cel = chosen.cel,
      scale = (f.yuta!.manifest.remaining ? 210 : 165) / chosen.reference;
    c.save();
    c.translate(Math.round(r.x), Math.round(r.y));
    c.scale(chosen.facing, 1);
    c.imageSmoothingEnabled = false;
    c.drawImage(
      cel.image,
      -Math.round(cel.pivot * scale),
      -Math.round(cel.height * scale),
      Math.round(cel.width * scale),
      Math.round(cel.height * scale),
    );
    c.restore();
    return;
  }
  const cells = registerArenaSheet(image, 6, 4),
    cel = cells[row][frame],
    scale = (f.yuta!.manifest.remaining ? 210 : 165) / cells[1][0].height;
  c.save();
  c.translate(Math.round(r.x), Math.round(r.y));
  c.scale(r.facing, 1);
  c.globalAlpha = opacity;
  c.imageSmoothingEnabled = false;
  c.drawImage(
    cel.image,
    -Math.round(cel.pivot * scale),
    -Math.round(cel.height * scale),
    Math.round(cel.width * scale),
    Math.round(cel.height * scale),
  );
  c.restore();
}
