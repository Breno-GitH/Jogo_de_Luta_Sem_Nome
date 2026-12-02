import fxData from "../data/fx.json";
import type { HitEvent } from "../engine/combat";
import { combatPace } from "../engine/pace";

export function drawEffects(
  context: CanvasRenderingContext2D,
  events: HitEvent[],
  image: HTMLImageElement,
) {
  if (!image.complete || !image.naturalWidth) return;
  for (const event of events) {
    if (event.audioOnly || event.luffy || event.asta || event.yuta) continue;
    const kind = event.kind ?? (event.blocked ? "guard" : "hit"),
      data = fxData[kind as keyof typeof fxData];
    if (!data) continue;
    const frame = Math.min(
      data.frames - 1,
      Math.floor(((event.total ?? 16) - event.life) / data.ticks),
    );
    const size = Math.round(
      128 *
        (event.strength === 1
          ? combatPace.feedback.lightSparkScale
          : event.strength === 3
            ? combatPace.feedback.heavySparkScale
            : combatPace.feedback.mediumSparkScale),
    );
    context.drawImage(
      image,
      frame * 64,
      data.row * 64,
      64,
      64,
      Math.round(event.x) - size / 2,
      Math.round(event.y) - size / 2,
      size,
      size,
    );
  }
}
