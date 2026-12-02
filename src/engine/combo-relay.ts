/** Serializable, simulation-clocked partner offers. Character adapters validate geometry. */
import type { RelayQteState } from "./combo-relay-qte";
export type RelayChoice = "light" | "medium" | "heavy";
export interface RelayOffer {
  id: number;
  initiator: string;
  partner: string;
  type: "intercept" | "finish" | "boost" | "return" | "capture";
  remaining: number;
  duration: number;
  source: string;
  choices: { choice: RelayChoice; command: string; cost: number }[];
}
export interface ComboRelayState {
  resource: number;
  serial: number;
  cast: number;
  count: number;
  neutral: number;
  moves: Record<string, number>;
  credited: string[];
  offered: string[];
  offer: RelayOffer | null;
  speechUsed: boolean;
  airLiftUsed: boolean;
  pending: { button: string; tick: number } | null;
  qte: RelayQteState | null;
  cinematicUsed: boolean;
  lastCinematic: {
    route: string;
    reason: string;
    results: { index: number; grade: string; action: string }[];
    hits: number;
    damage: number;
  } | null;
}
export const newComboRelay = (): ComboRelayState => ({
  resource: 0,
  serial: 0,
  cast: 0,
  count: 0,
  neutral: 0,
  moves: {},
  credited: [],
  offered: [],
  offer: null,
  speechUsed: false,
  airLiftUsed: false,
  pending: null,
  qte: null,
  cinematicUsed: false,
  lastCinematic: null,
});
export function offerRelay(
  s: ComboRelayState,
  offer: Omit<RelayOffer, "id" | "remaining">,
) {
  if (
    s.qte ||
    s.cinematicUsed ||
    s.count >= 2 ||
    s.offered.includes(offer.source)
  )
    return false;
  const choices = offer.choices.filter((c) => s.resource >= c.cost);
  if (!choices.length) return false;
  s.offered.push(offer.source);
  s.pending = null;
  s.offer = { ...offer, choices, id: ++s.serial, remaining: offer.duration };
  return true;
}
export function acceptRelay(s: ComboRelayState, choice: RelayChoice) {
  const c = s.offer?.choices.find((c) => c.choice === choice);
  if (!c || !s.offer?.remaining || s.count >= 2 || s.resource < c.cost)
    return false;
  s.resource -= c.cost;
  s.count++;
  s.offer = null;
  s.pending = null;
  return true;
}
export function creditRelay(
  s: ComboRelayState,
  id: string,
  cast: string,
  amount: number,
) {
  if (s.credited.includes(cast)) return;
  s.credited.push(cast);
  const repeated = s.moves[id] ?? 0;
  s.moves[id] = repeated + 1;
  // An executed relay can never pay for itself through its own impact.
  s.resource = Math.min(
    100,
    s.resource + Math.max(1, Math.floor(amount / (1 + repeated * 3))),
  );
}
export function tickRelay(s: ComboRelayState, recovered: boolean) {
  if (s.offer && --s.offer.remaining <= 0) {
    s.offer = null;
    s.pending = null;
  }
  s.neutral = recovered && !s.qte ? s.neutral + 1 : 0;
  if (s.neutral === 12) {
    s.cinematicUsed = false;
    s.count = 0;
    s.moves = {};
    s.credited = [];
    s.offered = [];
    s.speechUsed = false;
    s.airLiftUsed = false;
    s.offer = null;
    s.pending = null;
  }
}
