import type { Fighter } from "./combat";
import { yutaRelayValid } from "./yuta-relay";
import { beginYutaRelayScene } from "./yuta-relay-cinematic";
import type { RelayFamily } from "./yuta-relay-cinematic-data";
/** J+K accepts an already confirmed starter. Scene simulation owns subsequent inputs. */
export function inputYutaQte(f: Fighter): boolean {
  const s = f.yuta;
  if (!s || !yutaRelayValid(f)) return false;
  const now = f.match!.combatFrame,
    edges = f.buffer.actions.filter((a) => now - a.frame <= 2);
  if (
    !edges.some((a) => a.button === "light") ||
    !edges.some((a) => a.button === "medium")
  )
    return false;
  const offer = s.relay.offer!,
    rika = offer.initiator === "rika",
    back = f.input.direction === -f.facing;
  let route: RelayFamily = "dance",
    needsSpeech = false;
  if (rika) {
    if (f.input.up || offer.type === "boost") route = "catapult";
    else if (back || offer.type === "return") {
      route = "speech";
      needsSpeech = !s.relay.speechUsed;
      if (needsSpeech && (s.copy.cooldowns.speech > 0 || f.meter < 28)) {
        route = "capture";
        needsSpeech = false;
      }
    } else route = "capture";
  } else if (offer.source.includes("yutaThinIce")) route = "spatial";
  else if (offer.source.includes("yutaCursedSpeech")) route = "speech";
  else if (back && s.relay.resource >= 100) route = "total";
  else if (f.opponent!.airborne && f.input.direction === f.facing)
    route = "aerial";
  if (s.manifest.remaining) {
    if (route === "catapult") route = "manifestLaunch";
    else if (route === "capture") route = "manifestCapture";
    else if (!["speech", "spatial"].includes(route)) route = "manifestCross";
  }
  const accepted = beginYutaRelayScene(f.match!, f, route, needsSpeech);
  if (accepted) {
    if (needsSpeech) f.meter -= 28;
    f.buffer.clear();
  }
  return accepted;
}
