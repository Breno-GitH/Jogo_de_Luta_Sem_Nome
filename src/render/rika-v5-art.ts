import { registerArenaSheet } from "./arena-registration";
export const rikaNormalSheets = [
  "life",
  "travel",
  "strikes",
  "heavy",
  "claws",
  "grab",
  "throw",
  "relay",
] as const;
export const rikaManifestSheets = [
  "life",
  "claws",
  "coordination",
  "capture",
  "aerial",
] as const;
export const rikaColossalSheets = [
  "awakening",
  "lunge",
  "claws",
  "capture",
  "throw",
  "hammer",
  "joint",
  "climax",
] as const;
export const rikaV5Sheets = [
  ...rikaNormalSheets.map((id) => "yuta/rika-normal-" + id + "-v5.png"),
  ...rikaManifestSheets.map((id) => "yuta/rika-manifest-" + id + "-v5.png"),
  ...rikaColossalSheets.map((id) => "yuta/rika-colossal-" + id + "-v5.png"),
  "yuta/rika-normal-beam-v5.png",
  "yuta/rika-manifest-beam-v5.png",
];
export interface RikaV5Pose {
  sheet: string;
  frame: number;
  height: number;
  alpha?: number;
}
export const rikaV5Grid = (name: string) => ({
  columns: 3,
  rows: name.includes("rika-colossal-") ? 2 : 4,
});
export function rikaV5Cel(image: HTMLImageElement, index: number) {
  const grid = rikaV5Grid(image.src),
    cells = registerArenaSheet(image, grid.columns, grid.rows);
  const i = Math.max(0, Math.min(grid.rows * 3 - 1, Math.floor(index))),
    row = Math.floor(i / 3),
    col = i % 3,
    cel = cells[row][col];
  return {
    cel,
    reference: cells[0][0].height,
    pivotX: ((col + 0.5) * image.naturalWidth) / 3 - cel.source.x,
    pivotY: ((row + 0.94) * image.naturalHeight) / grid.rows - cel.source.y,
  };
}
export function drawRikaV5Pose(
  c: CanvasRenderingContext2D,
  images: Map<string, HTMLImageElement>,
  pose: RikaV5Pose,
  x: number,
  y: number,
  facing: number,
) {
  const image = images.get("yuta/" + pose.sheet + ".png");
  if (!image?.complete || !image.naturalWidth) return;
  const { cel, reference, pivotX, pivotY } = rikaV5Cel(image, pose.frame),
    scale = pose.height / reference;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha *= pose.alpha ?? 1;
  c.translate(Math.round(x), Math.round(y));
  c.scale(facing, 1);
  c.drawImage(
    cel.image,
    Math.round(-pivotX * scale),
    Math.round(-pivotY * scale),
    Math.round(cel.width * scale),
    Math.round(cel.height * scale),
  );
  c.restore();
}
export const sixFrame = (age: number, duration: number, offset = 0) =>
  offset +
  Math.max(0, Math.min(5, Math.floor((age / Math.max(1, duration)) * 6)));
export const rikaV5Sheet = (full: boolean, id: string) =>
  "rika-" + (full ? "manifest" : "normal") + "-" + id + "-v5";
