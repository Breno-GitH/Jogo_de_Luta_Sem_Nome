import { registerArenaSheet } from "./arena-registration";
/** Use a whole-body turn for the release, never the rejected backward-shoulder cel. */
export function rikaCombatCel(
  image: HTMLImageElement,
  row: number,
  frame: number,
  facing: number,
) {
  const cells = registerArenaSheet(
    image,
    6,
    image.src.includes("rika-queen-v9") ? 3 : 4,
  );
  const reference = image.src.includes("rika-v3")
    ? cells[1][0].height
    : cells[0][0].height;
  if (image.src.includes("rika-combat-v7") && row === 1 && frame === 4)
    return { cel: cells[2][4], facing: -facing, reference };
  if (
    (image.src.includes("rika-duo-v8") ||
      image.src.includes("rika-extreme-v10")) &&
    row === 3 &&
    (frame === 3 || frame === 4)
  )
    return { cel: cells[row][frame], facing: -facing, reference };
  return { cel: cells[row][frame], facing, reference };
}
