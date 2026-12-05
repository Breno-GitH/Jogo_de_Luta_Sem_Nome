import type { Fighter } from "../engine/combat";
import { rikaStageBusy } from "../engine/yuta-rika";
import {
  drawRikaV5Pose,
  rikaV5Sheet,
  sixFrame,
  type RikaV5Pose,
} from "./rika-v5-art";
export function drawYutaEntrance(
  c: CanvasRenderingContext2D,
  f: Fighter,
  images: Map<string, HTMLImageElement>,
) {
  if (
    f.data.id !== "yuta" ||
    f.match?.phase !== "intro" ||
    f.state !== "entrance"
  )
    return;
  const age = f.stateFrame - 55;
  if (age < 0 || age > 78) return;
  drawRikaV5Pose(
    c,
    images,
    {
      sheet: "rika-normal-life-v5",
      frame: age < 36 ? sixFrame(age, 36, 6) : Math.floor(age / 7) % 6,
      height: 210,
      alpha: Math.max(0, Math.min(1, age / 16, (78 - age) / 20)),
    },
    f.x - f.facing * 65,
    f.y - 20,
    f.facing,
  );
}
/** Pose clocks come only from serialized combat state, including pauses and snapshots. */
export function rikaGameplayPose(f: Fighter): RikaV5Pose | undefined {
  const s = f.yuta,
    r = s?.rika;
  if (
    !r ||
    !s ||
    r.phase === "hidden" ||
    r.phase === "beam" ||
    s.beam.active ||
    f.match?.phase !== "fight" ||
    rikaStageBusy(f.match)
  )
    return;
  const full = !!s.manifest.remaining,
    height = full ? 270 : 210,
    t = r.tick,
    duo = s.manifest.duo;
  let sheet = rikaV5Sheet(full, "life"),
    frame = Math.floor(t / 7) % 6,
    alpha = 1;
  const contact = (age: number, at: number) =>
    age < at - 6
      ? 0
      : age < at - 2
        ? 1
        : age < at
          ? 2
          : age < at + 4
            ? 3
            : age < at + 9
              ? 4
              : 5;
  if (r.phase === "duo" && duo) {
    const heavy = ["heavy", "overhead", "aerial", "twin"].includes(duo.kind);
    sheet = rikaV5Sheet(
      true,
      heavy ? "coordination" : duo.kind === "sweep" ? "aerial" : "claws",
    );
    const at =
      duo.at.find((at) => at >= duo.age - 9) ?? duo.at[duo.at.length - 1];
    frame =
      contact(duo.age, at) +
      (heavy || (!heavy && duo.at.indexOf(at) % 2 === 1) ? 6 : 0);
  } else if (r.phase === "emerging") {
    sheet = rikaV5Sheet(full, "life");
    frame = sixFrame(t, r.emergeTicks, full ? 0 : 6);
    alpha = full ? 1 : Math.min(1, t / 5);
  } else if (r.phase === "preparing") {
    sheet = rikaV5Sheet(
      full,
      r.command === "grab" ? "capture" : r.uppercut ? "aerial" : "coordination",
    );
    if (!full)
      sheet = rikaV5Sheet(false, r.command === "grab" ? "grab" : "strikes");
    frame =
      Math.min(2, Math.floor((t / Math.max(1, r.prepareTicks)) * 3)) +
      (r.uppercut && !full ? 6 : 0);
  } else if (r.phase === "grabbing") {
    const releaseAt = r.full ? 36 : s.relay.offer?.type === "capture" ? 28 : 12;
    sheet = rikaV5Sheet(
      full,
      full
        ? t < releaseAt - 6
          ? "capture"
          : "aerial"
        : t < releaseAt - 6
          ? "grab"
          : "throw",
    );
    frame = r.holding
      ? t < releaseAt - 6
        ? full
          ? 3 + (Math.floor(t / 6) % 3)
          : 6 + (Math.floor(t / 4) % 6)
        : sixFrame(
            t - (releaseAt - 6),
            10,
            full ? 6 : r.throwDirection === "back" ? 6 : 0,
          )
      : Math.min(3, t);
  } else if (r.phase === "attacking" || r.phase === "intercepting") {
    sheet = rikaV5Sheet(
      full,
      full
        ? t >= 9 && t < 17
          ? "claws"
          : "coordination"
        : r.uppercut
          ? "strikes"
          : r.intercept
            ? "heavy"
            : "strikes",
    );
    frame = full
      ? contact(t, t < 9 ? 1 : t < 17 ? 9 : 17) + (t >= 9 ? 6 : 0)
      : sixFrame(t, 12, r.uppercut || r.intercept ? 6 : 0);
  } else if (r.phase === "boostReady" || r.phase === "boosting") {
    sheet = rikaV5Sheet(full, full ? "capture" : "relay");
    frame = (full ? 6 : 0) + (r.phase === "boostReady" ? 0 : sixFrame(t, 18));
  } else if (r.phase === "recovering" || r.phase === "returning") {
    sheet = rikaV5Sheet(full, full ? "life" : "travel");
    frame = sixFrame(t, 20, 6);
    alpha = full ? 1 : Math.max(0, 1 - t / 20);
    if (r.command === "grab" && r.phase === "recovering" && r.struck && t < 8) {
      sheet = rikaV5Sheet(full, full ? "aerial" : "throw");
      frame =
        (full || r.throwDirection === "back" ? 6 : 0) +
        Math.min(5, 4 + Math.floor(t / 4));
      alpha = 1;
    }
  } else if (r.phase === "following") {
    sheet = rikaV5Sheet(
      full,
      full ? "life" : Math.abs(f.vx) > 0.3 ? "travel" : "life",
    );
    frame = (Math.floor(t / 7) % 6) + (full && Math.abs(f.vx) > 0.3 ? 6 : 0);
    alpha = full ? 1 : Math.max(0, 0.4 - t * 0.05);
  }
  return { sheet, frame, height, alpha };
}
export function drawRika(
  c: CanvasRenderingContext2D,
  f: Fighter,
  images: Map<string, HTMLImageElement>,
) {
  const r = f.yuta?.rika,
    pose = rikaGameplayPose(f);
  if (!r || !pose) return;
  drawRikaV5Pose(
    c,
    images,
    pose,
    r.x,
    r.y + (r.phase === "following" ? Math.sin(r.tick / 12) * 3 : 0),
    r.facing,
  );
}
