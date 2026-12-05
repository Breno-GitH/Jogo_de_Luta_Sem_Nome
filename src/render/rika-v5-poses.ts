import { sixFrame, type RikaV5Pose } from "./rika-v5-art";
/** Contact cels are selected by the authoritative choreography clock, not render callbacks. */
export function rikaRelayV5Pose(
  action: string,
  t: number,
  duration: number,
): RikaV5Pose {
  let id = "life",
    frame = Math.floor(t / 7) % 6;
  const contact = (at: number) =>
    t < at - 8
      ? 0
      : t < at - 3
        ? 1
        : t < at
          ? 2
          : t < at + 4
            ? 3
            : t < at + 10
              ? 4
              : 5;
  if (action === "clawFrenzy") {
    if (t < 25) {
      id = "claws";
      frame = contact(16);
    } else if (t < 37) {
      id = "claws";
      frame = 6 + contact(30);
    } else if (t < 48) {
      id = "strikes";
      frame = 6 + contact(43);
    } else {
      id = "heavy";
      frame = contact(54);
    }
  } else if (action === "doublePredator") {
    id = t < 33 ? "claws" : "heavy";
    frame = contact(t < 33 ? 18 : 54);
  } else if (action === "boost" || action === "catapultLaunch") {
    id = "relay";
    frame = contact(30);
  } else if (action === "catchThrow" || action === "carousel") {
    id = "throw";
    frame = 6 + sixFrame(t, duration);
  } else if (action === "fallingExecution") {
    id = "relay";
    frame = 6 + sixFrame(t, duration);
  } else if (action === "uppercut") {
    id = "strikes";
    frame = 6 + contact(22);
  } else if (action === "grip") {
    id = "grab";
    frame = 6 + sixFrame(t, duration);
  } else if (action === "joint" || action === "rikaSlam") {
    id = "relay";
    frame = 6 + contact(action === "joint" ? 46 : 27);
  } else if (
    ["cycloneSword", "airDouble", "airSpin", "directional", "vault"].includes(
      action,
    )
  ) {
    id = "heavy";
    frame = 6 + sixFrame(t, duration);
  }
  return { sheet: "rika-normal-" + id + "-v5", frame, height: 210 };
}
