import type { Button, InputFrame } from "./types";
export type QteDirection = "any" | "up" | "down" | "forward" | "back";
export type QteGrade = "PERFECT" | "GOOD" | "MISS";
export interface RelayQteStep {
  actor: string;
  action: string;
  button: Button;
  direction: QteDirection;
  label: string;
  duration: number;
  cost: number;
  finish?: boolean;
  options?: {
    actor: string;
    action: string;
    button: Button;
    direction: QteDirection;
    label: string;
  }[];
}
export interface RelayQteState {
  route: string;
  steps: RelayQteStep[];
  index: number;
  phase: "prompt" | "executing" | "success" | "miss" | "finished";
  age: number;
  clock: number;
  contact: boolean;
  result: QteGrade | null;
  resultAge: number;
  actor: string;
  serial: number;
  accepted: boolean;
  cancelReason: string;
  resolved: RelayQteStep | null;
}
export const currentQte = (q: RelayQteState) =>
  q.phase === "executing" && q.resolved ? q.resolved : q.steps[q.index];
export function createRelayQte(
  route: string,
  steps: RelayQteStep[],
  actor: RelayQteState["actor"],
  serial: number,
): RelayQteState {
  return {
    route,
    steps,
    index: 0,
    phase: "prompt",
    age: 0,
    clock: 0,
    contact: false,
    result: null,
    resultAge: 0,
    actor,
    serial,
    accepted: false,
    cancelReason: "",
    resolved: null,
  };
}
export function qteDirectionValid(
  direction: QteDirection,
  input: InputFrame,
  facing: number,
) {
  return (
    direction === "any" ||
    (direction === "up" && !!input.up) ||
    (direction === "down" && input.down) ||
    (direction === "forward" && input.direction === facing) ||
    (direction === "back" && input.direction === -facing)
  );
}
/** Timing and wrong-button decisions belong to the shared fixed-step simulation. */
export function evaluateRelayQte(
  q: RelayQteState,
  input: InputFrame,
  facing: number,
): QteGrade | undefined {
  if (q.phase !== "prompt") return;
  const step = currentQte(q),
    buttons = input.pressed.filter((b) =>
      ["light", "medium", "heavy"].includes(b),
    );
  if (!buttons.length) return;
  const option = (step.options ?? [step]).find(
    (o) =>
      o.button === buttons[0] && qteDirectionValid(o.direction, input, facing),
  );
  const valid =
    buttons.length === 1 && !!option && q.age >= 3 && q.age < step.duration;
  const grade: QteGrade = !valid
    ? "MISS"
    : Math.abs(q.age - step.duration * 0.5) <= 3
      ? "PERFECT"
      : "GOOD";
  q.result = grade;
  q.resultAge = 0;
  if (grade === "MISS") missRelayQte(q, "input");
  else {
    q.resolved = { ...step, ...option, options: undefined };
    q.phase = "executing";
    q.age = 0;
    q.contact = false;
    q.accepted = true;
  }
  return grade;
}
export function tickRelayQte(q: RelayQteState) {
  q.clock++;
  q.age++;
  if (q.result) q.resultAge++;
  if (q.phase === "prompt" && q.age >= currentQte(q).duration)
    missRelayQte(q, "timeout");
}
export function missRelayQte(q: RelayQteState, reason: string) {
  q.phase = "miss";
  q.result = "MISS";
  q.resultAge = 0;
  q.age = 0;
  q.cancelReason = reason;
}
export function nextRelayQte(q: RelayQteState) {
  if (q.index >= q.steps.length - 1) {
    q.phase = "finished";
    q.age = 0;
    return;
  }
  q.index++;
  q.phase = "prompt";
  q.age = 0;
  q.contact = false;
  q.accepted = false;
  q.resolved = null;
}
