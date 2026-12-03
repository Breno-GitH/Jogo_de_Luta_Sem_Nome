import { describe, it, expect, vi } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import {
  createRelayQte,
  currentQte,
  evaluateRelayQte,
} from "../src/engine/combo-relay-qte";
import {
  cinematicSteps,
  relayActions,
  type RelayFamily,
} from "../src/engine/yuta-relay-cinematic-data";
import {
  beginYutaRelayScene,
  finishYutaRelayScene,
} from "../src/engine/yuta-relay-cinematic";
import { snapshot, restore, hashState } from "../src/engine/state";
import { yutaRelayValid } from "../src/engine/yuta-relay";
function setup(side = 1, x = 520) {
  const m = new Match(
    characters.yuta,
    { training: true, arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = x;
  b.x = x + side * 115;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  a.yuta!.relay.resource = 100;
  const hits: typeof m.hits = [];
  const step = (input: Partial<InputFrame> = {}) => {
    m.step([{ ...neutral(), ...input }, neutral()]);
    hits.push(...m.hits);
  };
  const wait = (condition: () => boolean, max = 130) => {
    for (let i = 0; i < max && !condition(); i++) step();
    expect(condition()).toBe(true);
  };
  return { m, a, b, hits, step, wait };
}
function correct(
  p: ReturnType<typeof setup>,
  at = "PERFECT",
  branch?: "light" | "medium" | "heavy",
): Partial<InputFrame> {
  const q = p.a.yuta!.relay.qte;
  if (p.m.yutaRelayScene?.phase !== "prompt" || !q) return {};
  const s = currentQte(q),
    age = at === "GOOD" ? 4 : Math.floor(s.duration / 2);
  if (q.age < age) return {};
  return {
    pressed: [s.options ? (branch ?? "heavy") : s.button],
    up: s.direction === "up",
    down: s.direction === "down",
    direction:
      s.direction === "forward"
        ? (p.a.facing as 1 | -1)
        : s.direction === "back"
          ? (-p.a.facing as 1 | -1)
          : 0,
  };
}
function start(p: ReturnType<typeof setup>, route: RelayFamily) {
  p.a.attack(
    route === "capture" || route === "catapult"
      ? "yutaRikaGrab"
      : route === "tool"
        ? "yutaCursedRush"
        : route === "speech"
          ? "yutaCursedSpeech"
          : "yutaRisingCut",
  );
  p.wait(() => !p.m.hitstop && yutaRelayValid(p.a));
  if (route === "capture" || route === "catapult")
    expect(p.a.yuta!.rika.capture?.victim).toBe(1);
  return beginYutaRelayScene(p.m, p.a, route);
}
function play(
  p: ReturnType<typeof setup>,
  grade = "PERFECT",
  branch?: "light" | "medium" | "heavy",
) {
  for (let t = 0; t < 750 && p.m.yutaRelayScene; t++)
    p.step(correct(p, grade, branch));
  expect(p.m.yutaRelayScene).toBeUndefined();
  return p.a.yuta!.relay.lastCinematic!;
}
describe("player timing is independent of presentation", () => {
  it.each([
    [13, "PERFECT"],
    [4, "GOOD"],
    [1, "MISS"],
    [26, "MISS"],
  ] as const)("%s = %s", (age, grade) => {
    const q = createRelayQte("dance", cinematicSteps("dance"), "yuta", 1);
    q.age = age;
    expect(evaluateRelayQte(q, { ...neutral(), pressed: ["light"] }, 1)).toBe(
      grade,
    );
  });
  it("only JKL and WASD are ever required; unrelated buttons cannot resolve a prompt", () => {
    for (const family of [
      "capture",
      "dance",
      "catapult",
      "speech",
      "tool",
      "total",
      "aerial",
      "loveBurst",
    ] as RelayFamily[])
      for (const s of cinematicSteps(family, true)) {
        expect(["light", "medium", "heavy"]).toContain(s.button);
        expect(["any", "up", "down", "forward", "back"]).toContain(s.direction);
      }
    const q = createRelayQte("dance", cinematicSteps("dance"), "yuta", 1);
    q.age = 12;
    expect(
      evaluateRelayQte(
        q,
        { ...neutral(), pressed: ["ultimate", "throw", "dash"] },
        1,
      ),
    ).toBeUndefined();
    expect(q.phase).toBe("prompt");
  });
  it.each([1, -1])(
    "J+K accepts a real starter facing %s; U does not",
    (side) => {
      const p = setup(side, side === 1 ? 520 : 740);
      p.a.attack("yutaRisingCut");
      p.wait(() => !p.m.hitstop && yutaRelayValid(p.a));
      p.step({ pressed: ["throw"] });
      expect(p.m.yutaRelayScene).toBeUndefined();
      p.step({ pressed: ["light", "medium"] });
      expect(p.m.yutaRelayScene).toBeDefined();
      play(p);
    },
  );
});
describe("confirmed cinematic actions", () => {
  it.each([
    "capture",
    "dance",
    "catapult",
    "speech",
    "tool",
    "total",
    "aerial",
    "loveBurst",
  ] as RelayFamily[])(
    "%s has distinct movement, approved impacts and safe release",
    (route) => {
      const p = setup();
      expect(start(p, route)).toBe(true);
      const poses = new Set<string>();
      for (let t = 0; t < 750 && p.m.yutaRelayScene; t++) {
        p.step(correct(p));
        poses.add(
          [
            Math.round(p.a.x),
            Math.round(p.a.y),
            Math.round(p.b.x),
            Math.round(p.b.y),
          ].join(","),
        );
      }
      const r = p.a.yuta!.relay.lastCinematic!;
      expect(r.reason).toBe("finished");
      expect(r.results.length).toBe(cinematicSteps(route).length);
      expect(r.results.every((x) => x.grade === "PERFECT")).toBe(true);
      expect(poses.size).toBeGreaterThan(75);
      expect(p.b.health).toBeLessThan(1000);
      expect(p.b.state).not.toBe("grabbed");
      expect(p.a.state).not.toBe("grabbing");
      expect(p.a.yuta!.relay.qte).toBeNull();
      expect(p.a.yuta!.rika.holding).toBe(false);
      expect(new Set(p.hits.map((h) => h.serial)).size).toBe(p.hits.length);
    },
  );
  it.each([
    [1, 60, "PERFECT"],
    [-1, 1220, "GOOD"],
    [1, 520, "GOOD"],
    [-1, 740, "PERFECT"],
  ] as const)("far Rika cannot change %s/%s/%s into MISS", (side, x, grade) => {
    const p = setup(side, x);
    expect(start(p, "aerial")).toBe(true);
    p.a.yuta!.rika.x = side > 0 ? -1500 : 2800;
    p.a.yuta!.rika.y = -1500;
    vi.spyOn(p.m, "yutaContactAllowed").mockReturnValue(false);
    const r = play(p, grade);
    expect(r.reason).toBe("finished");
    expect(r.results.every((x) => x.grade === grade)).toBe(true);
    expect(r.hits).toBeGreaterThan(2);
    expect(p.hits.filter((h) => h.move.startsWith("yutaRelay:"))).toHaveLength(
      r.hits,
    );
  });
  it.each(["light", "medium", "heavy"] as const)(
    "finisher choice %s changes action",
    (button) => {
      const p = setup();
      start(p, "capture");
      const r = play(p, "PERFECT", button);
      expect(r.results.at(-1)?.action).toBe(
        {
          light: "doublePredator",
          medium: "fallingExecution",
          heavy: "toolBreaker",
        }[button],
      );
    },
  );
  it("miss never deals the failed-stage damage or erases earlier hits", () => {
    const p = setup();
    start(p, "dance");
    for (
      let i = 0;
      i < 160 &&
      !(
        p.a.yuta!.relay.qte?.index === 1 &&
        p.m.yutaRelayScene?.phase === "prompt"
      );
      i++
    )
      p.step(correct(p));
    expect(p.a.yuta!.relay.qte?.index).toBe(1);
    const before = p.b.health;
    p.step({ pressed: ["heavy"] });
    p.wait(() => !p.m.yutaRelayScene);
    expect(p.b.health).toBe(before);
    expect(p.a.yuta!.relay.lastCinematic!.reason).toBe("miss");
    expect(p.a.yuta!.relay.lastCinematic!.results.at(-1)?.grade).toBe("MISS");
    expect(p.b.state).not.toBe("grabbed");
  });
  it.each(["round", "ko", "state", "timeout", "arena", "qte"])(
    "%s interruption cleans up idempotently without inventing a MISS",
    (kind) => {
      const p = setup();
      start(p, "capture");
      for (let i = 0; i < 70 && p.a.yuta!.relay.qte?.phase !== "executing"; i++)
        p.step(correct(p));
      expect(p.a.yuta!.relay.qte?.result).toBe("PERFECT");
      if (kind === "round") p.m.phase = "roundEnd";
      if (kind === "ko") p.a.health = 0;
      if (kind === "state") p.b.state = "idle";
      if (kind === "timeout") p.m.yutaRelayScene!.clock = 751;
      if (kind === "arena") p.m.arena.id = "cairo";
      if (kind === "qte") p.a.yuta!.relay.qte = null;
      p.step();
      finishYutaRelayScene(p.m);
      finishYutaRelayScene(p.m);
      expect(p.m.yutaRelayScene).toBeUndefined();
      expect(p.b.state).not.toBe("grabbed");
      expect(p.a.yuta!.relay.qte).toBeNull();
      expect(
        p.a.yuta!.relay.lastCinematic?.results.some((x) => x.grade === "MISS"),
      ).toBe(false);
    },
  );
  it("snapshot replay preserves QTE, choreography, ledger, damage and release", () => {
    const p = setup();
    start(p, "catapult");
    for (let i = 0; i < 55; i++) p.step(correct(p));
    const copy = new Match(
      characters.yuta,
      { training: true },
      characters.samurai,
    );
    restore(snapshot(p.m), copy);
    for (let i = 0; i < 650; i++) {
      const frame = { ...neutral(), ...correct(p) };
      p.step(frame);
      copy.step([frame, neutral()]);
      expect(hashState(snapshot(copy))).toBe(hashState(snapshot(p.m)));
    }
  });
  it("a failed normal starter cannot open a cinematic", () => {
    const p = setup();
    p.b.x = 1150;
    p.a.attack("yutaRikaGrab");
    for (let t = 0; t < 120; t++)
      p.step({ pressed: t === 45 ? ["light", "medium"] : [] });
    expect(p.m.yutaRelayScene).toBeUndefined();
    expect(p.a.yuta!.relay.qte).toBeNull();
    expect(p.b.health).toBe(1000);
  });
});

it("Rika capture accepted after Yuta recovered transfers ownership before ordinary movement runs", () => {
  const p = setup();
  p.a.attack("yutaRikaGrab");
  p.wait(() => p.a.yuta!.rika.holding);
  for (let i = 0; i < 8; i++) p.step();
  p.step({ pressed: ["light", "medium"] });
  expect(p.m.yutaRelayScene).toBeDefined();
  for (let i = 0; i < 25; i++) p.step();
  expect(p.m.yutaRelayScene?.phase).toBe("prompt");
  expect(play(p).reason).toBe("finished");
});
it("the hit budget is checked before asking for another QTE and a cinematic cannot restart in the same combo", () => {
  const p = setup();
  p.a.attack("yutaRisingCut");
  p.wait(() => !p.m.hitstop && yutaRelayValid(p.a));
  p.b.combo = 10;
  expect(beginYutaRelayScene(p.m, p.a, "dance")).toBe(true);
  const r = play(p);
  expect(r.reason).toBe("resource-limit");
  expect(r.results.every((x) => x.grade === "PERFECT")).toBe(true);
  expect(p.b.combo).toBeLessThanOrEqual(13);
  expect(p.a.yuta!.relay.cinematicUsed).toBe(true);
  expect(beginYutaRelayScene(p.m, p.a, "dance")).toBe(false);
});
it("Rika → Don’t Move → Yuta → Rika keeps all three distinct finishers legal", () => {
  const p = setup();
  p.a.attack("yutaRikaGrab");
  p.wait(() => p.a.yuta!.rika.holding);
  p.step({ direction: -1, pressed: ["light", "medium"] });
  expect(p.m.yutaRelayScene?.route).toBe("speech");
  const r = play(p);
  expect(r.reason).toBe("finished");
  expect(r.results).toHaveLength(4);
  expect(r.results.at(-1)?.action).toBe("toolBreaker");
  expect(p.a.yuta!.relay.count).toBe(3);
  expect(p.a.yuta!.copy.cooldowns.speech).toBeGreaterThan(0);
});

describe("Yuta 4.0 extreme routes", () => {
  it.each([1, -1])(
    "Love Burst reserves energy and guarantees its two authored impacts, facing %s",
    (side) => {
      const p = setup(side, side > 0 ? 80 : 1200);
      p.a.attack("yutaRisingCut");
      p.wait(() => !p.m.hitstop && yutaRelayValid(p.a));
      const meter = p.a.meter;
      p.step({ down: true, pressed: ["light", "medium"] });
      expect(p.m.yutaRelayScene?.route).toBe("loveBurst");
      expect(p.a.meter).toBeCloseTo(meter - 24);
      p.a.yuta!.rika.x = -2000;
      vi.spyOn(p.m, "yutaContactAllowed").mockReturnValue(false);
      const report = play(p, side > 0 ? "PERFECT" : "GOOD");
      expect(report.reason).toBe("finished");
      expect(report.results.at(-1)?.action).toBe("loveBurst");
      expect(report.hits).toBe(11);
      expect(
        p.hits.filter(
          (h) => h.move.startsWith("yutaRelay:") && h.move.includes(":3:"),
        ),
      ).toHaveLength(2);
      expect(p.a.meter).toBeCloseTo(meter - 24);
      finishYutaRelayScene(p.m);
      expect(p.a.meter).toBeCloseTo(meter - 24);
    },
  );
  it("a failed Love Burst prompt refunds the reservation without its final damage", () => {
    const p = setup();
    start(p, "loveBurst");
    const reserved = p.a.meter;
    for (
      let t = 0;
      t < 650 &&
      !(
        p.m.yutaRelayScene?.phase === "prompt" &&
        p.a.yuta!.relay.qte?.index === 3
      );
      t++
    )
      p.step(correct(p));
    expect(p.a.yuta!.relay.qte?.index).toBe(3);
    const before = p.b.health;
    p.step({ pressed: ["light"] });
    p.wait(() => !p.m.yutaRelayScene);
    expect(p.b.health).toBe(before);
    expect(p.a.yuta!.relay.lastCinematic?.reason).toBe("miss");
    expect(p.a.meter).toBeCloseTo(reserved + 24);
    expect(p.b.state).not.toBe("grabbed");
  });
  it("Love Burst cannot be entered without the reserved energy", () => {
    const p = setup();
    p.a.attack("yutaRisingCut");
    p.wait(() => !p.m.hitstop && yutaRelayValid(p.a));
    p.a.meter = 23;
    expect(beginYutaRelayScene(p.m, p.a, "loveBurst")).toBe(false);
    expect(p.b.state).not.toBe("grabbed");
  });
  it("new actions use independent trajectories, sprite clips and contact schedules", () => {
    const actions = [
      "cycloneSword",
      "clawFrenzy",
      "catapultLaunch",
      "doublePredator",
      "fallingExecution",
      "toolBreaker",
      "loveBurst",
    ] as const;
    expect(
      new Set(actions.map((a) => JSON.stringify(relayActions[a].keys))).size,
    ).toBe(actions.length);
    for (const action of actions) {
      const p = relayActions[action];
      expect(p.beats.every((b) => b.at > 0 && b.at < p.duration)).toBe(true);
      expect(p.rika).toBeDefined();
      expect(p.yutaClip).toBeDefined();
    }
    expect(relayActions.cycloneSword.beats).toHaveLength(3);
    expect(relayActions.clawFrenzy.beats).toHaveLength(4);
  });
  it("side crossings orient both combatants toward the victim, without changing an accepted input", () => {
    const p = setup();
    start(p, "dance");
    let crossed = false;
    for (let t = 0; t < 750 && p.m.yutaRelayScene; t++) {
      p.step(correct(p));
      const s = p.m.yutaRelayScene;
      if (s?.phase === "action" && Math.abs(p.b.x - p.a.x) > 1) {
        expect(p.a.facing).toBe(Math.sign(p.b.x - p.a.x));
        expect(p.a.yuta!.rika.facing).toBe(
          Math.sign(p.b.x - p.a.yuta!.rika.x) || s.facing,
        );
        crossed ||= p.a.facing !== s.facing;
      }
    }
    expect(crossed).toBe(true);
    expect(p.a.yuta!.relay.lastCinematic?.reason).toBe("finished");
  });
});
