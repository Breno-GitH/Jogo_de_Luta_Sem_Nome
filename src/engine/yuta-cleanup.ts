import type { Match } from "./combat";
import { finishYutaRelayScene } from "./yuta-relay-cinematic";
import { finishYutaScene } from "./yuta-super";
import { cleanupYutaCapture } from "./yuta-capture";
import { clearRika } from "./yuta-rika";
/** Match termination is explicit on server and clients, including disconnect and rematch disposal. */
export function cleanupYutaSequences(match: Match, reason: string) {
  finishYutaRelayScene(match, reason);
  finishYutaScene(match);
  for (const f of match.fighters)
    if (f.yuta) {
      cleanupYutaCapture(match, f, reason);
      clearRika(f);
      f.buffer.clear();
    }
}
