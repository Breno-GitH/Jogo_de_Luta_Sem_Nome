import { describe, it, expect } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { currentQte } from "../src/engine/combo-relay-qte";
import { yutaRelayValid } from "../src/engine/yuta-relay";
import { FighterPresentation } from "../src/render/presentation";
import { yutaAnimations } from "../src/render/yuta-animations";
import { yutaCinemaRika, domainBeats } from "../src/engine/yuta-super-acts";
function setup(side = 1, gap = 115, full = true) {
  const m = new Match(
    characters.yuta,
    { training: true, arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 640 - (side * gap) / 2;
  b.x = 640 + (side * gap) / 2;
  a.facing = side;
  b.facing = -side;
  a.meter = 100;
  const s = a.yuta!,
    r = s.rika;
  s.relay.resource = 100;
  if (full) {
    s.manifest.remaining = 720;
    r.phase = "following";
    r.full = true;
    r.x = a.x - side * 76;
    r.y = a.y - 55;
  }
  const hits: typeof m.hits = [];
  const p = new FighterPresentation(yutaAnimations);
  const step = (i: Partial<InputFrame> = {}, j: Partial<InputFrame> = {}) => {
    const inputs: [InputFrame, InputFrame] = [
      { ...neutral(), ...i },
      { ...neutral(), ...j },
    ];
    m.step(inputs);
    p.tick(a);
    p.animator.sprite();
    hits.push(...m.hits);
    return inputs;
  };
  const wait = (condition: () => boolean, max = 150) => {
    for (let t = 0; t < max && !condition(); t++) step();
    expect(condition()).toBe(true);
  };
  return { m, a, b, s, r, hits, step, wait, p };
}
function auto(p: ReturnType<typeof setup>) {
  const q = p.s.relay.qte;
  if (p.m.yutaRelayScene?.phase !== "prompt" || !q) return {};
  const s = currentQte(q);
  if (q.age < Math.floor(s.duration / 2)) return {};
  return {
    pressed: [s.button],
    up: s.direction === "up",
    down: s.direction === "down",
    direction:
      s.direction === "forward"
        ? p.a.facing
        : s.direction === "back"
          ? -p.a.facing
          : 0,
  } as Partial<InputFrame>;
}
describe("manifestation is a finite simultaneous duo", () => {
  it("activates at full collaboration, follows a dash smoothly, pauses on hitstop and expires", () => {
    const p = setup(1, 550, false);
    expect(p.a.attack("yutaManifest")).toBe(true);
    for (let t = 0; t < 60; t++) p.step();
    expect(p.s.manifest.remaining).toBe(720);
    expect(p.s.relay.resource).toBe(0);
    const before = p.r.x;
    p.step({ direction: 1, pressed: ["dash"] });
    for (let t = 0; t < 20; t++) {
      const x = p.r.x;
      p.step({ direction: 1 });
      expect(Math.abs(p.r.x - x)).toBeLessThan(35);
    }
    expect(p.r.x).toBeGreaterThan(before);
    expect(p.r.phase).toBe("following");
    expect(p.r.full).toBe(true);
    const remaining = p.s.manifest.remaining;
    p.m.hitstop = 9;
    for (let t = 0; t < 9; t++) p.step();
    expect(p.s.manifest.remaining).toBe(remaining);
    for (let t = 0; t < remaining + 30; t++) p.step();
    expect(p.s.manifest.remaining).toBe(0);
    expect(p.r.phase).toBe("hidden");
    expect(p.s.manifest.duo).toBeNull();
  });
  it.each([
    "stand_light",
    "stand_medium",
    "stand_heavy",
    "crouch_light",
    "crouch_medium",
    "crouch_heavy",
    "air_light",
    "air_medium",
    "air_heavy",
  ])("%s commands a finite partner strike with its own contact", (id) => {
    const p = setup(1, 100);
    if (id.startsWith("air")) {
      p.a.y = p.b.y = FLOOR - 65;
      p.a.setState("air");
      p.b.setState("air");
      p.a.vy = p.b.vy = -1;
    }
    expect(p.a.attack(id)).toBe(true);
    expect(p.s.manifest.duo).not.toBeNull();
    const kind = p.s.manifest.duo!.kind;
    for (let t = 0; t < 120; t++) p.step();
    expect(p.hits.filter((h) => h.move.startsWith("yutaDuo:"))).toHaveLength(1);
    expect(p.r.phase).toBe("following");
    expect(p.s.manifest.duo).toBeNull();
    expect(p.m.capture).toBeUndefined();
    expect(kind).toBe(
      id.startsWith("air")
        ? "aerial"
        : id.startsWith("crouch")
          ? "overhead"
          : id.endsWith("heavy")
            ? "heavy"
            : id.endsWith("medium")
              ? "cross"
              : "jab",
    );
  });
  it.each([1, -1])(
    "light and partner have distinct impact moments and remain guardable facing %s",
    (side) => {
      const p = setup(side, 90);
      p.a.attack("stand_light");
      const frames: number[] = [];
      for (let t = 0; t < 100; t++) {
        p.step();
        if (p.m.hits.length) frames.push(t);
      }
      expect(p.hits.some((h) => h.move === "stand_light")).toBe(true);
      expect(p.hits.some((h) => h.move.startsWith("yutaDuo:"))).toBe(true);
      expect(new Set(frames).size).toBeGreaterThan(1);
      const guard = setup(side, 90);
      guard.a.attack("stand_light");
      for (let t = 0; t < 100; t++)
        guard.step({}, { down: true, direction: side as 1 | -1 });
      expect(guard.hits.filter((h) => h.blocked).length).toBeGreaterThanOrEqual(
        2,
      );
      expect(guard.b.health).toBe(1000);
    },
  );
  it("ordinary partner attacks can miss even after Yuta connects", () => {
    const p = setup(1, 70);
    p.a.attack("stand_light");
    p.wait(() => p.a.hitConfirmed);
    p.b.x = 1170;
    for (let t = 0; t < 100; t++) p.step();
    expect(p.hits.filter((h) => h.move.startsWith("yutaDuo:"))).toHaveLength(0);
    expect(p.b.health).toBeLessThan(1000);
    const far = setup(1, 600);
    far.a.attack("stand_medium");
    for (let t = 0; t < 100; t++) far.step();
    expect(far.hits).toHaveLength(0);
  });
  it("rising interception requires an unblocked starter, while normal Yuta never auto assists", () => {
    const miss = setup(1, 550);
    miss.a.attack("yutaRisingCut");
    for (let t = 0; t < 130; t++) miss.step();
    expect(miss.hits).toHaveLength(0);
    const p = setup(1, 110);
    p.a.attack("yutaRisingCut");
    p.wait(() => p.a.hitConfirmed);
    expect(p.s.manifest.duo?.confirmed).toBe(true);
    for (let t = 0; t < 130; t++) p.step();
    expect(p.hits.some((h) => h.move.startsWith("yutaDuo:"))).toBe(true);
    const base = setup(1, 90, false);
    base.a.attack("stand_light");
    for (let t = 0; t < 100; t++) base.step();
    expect(base.hits.map((h) => h.move)).toEqual(["stand_light"]);
    expect(base.r.phase).toBe("hidden");
  });
  it.each([
    "yutaCursedRush",
    "yutaRisingCut",
    "yutaExecution",
    "yutaCursedSpeech",
    "yutaPureLoveBeam",
    "yutaDhruv",
    "yutaRikaPunch",
    "yutaRikaGrab",
    "yutaManifest",
  ])("full special %s is usable and releases all participants", (id) => {
    const p = setup(1, 110);
    expect(p.a.attack(id)).toBe(true);
    for (let t = 0; t < 240; t++) p.step();
    expect(p.a.state).not.toBe("grabbing");
    expect(p.b.state).not.toBe("grabbed");
    expect(p.r.holding).toBe(false);
    expect(p.m.capture).toBeUndefined();
    expect(p.hits.length).toBeGreaterThan(0);
  });
  it("22L buys a coordinated attack, never renews the manifestation, and cannot be spammed", () => {
    const p = setup();
    expect(p.a.canStartSpecial("yutaManifest")).toBe(true);
    expect(p.a.attack("yutaManifest")).toBe(true);
    expect(p.a.moveId).toBe("yutaManifestStrike");
    expect(p.a.meter).toBe(82);
    expect(p.s.relay.resource).toBe(65);
    expect(p.s.manifest.remaining).toBe(720);
    expect(p.s.manifest.exclusiveCooldown).toBe(180);
    for (let t = 0; t < 110; t++) p.step();
    expect(p.hits.some((h) => h.move === "yutaManifestStrike")).toBe(true);
    expect(
      p.hits.filter((h) => h.move.startsWith("yutaDuo:")).length,
    ).toBeLessThanOrEqual(2);
    expect(p.a.attack("yutaManifest")).toBe(false);
    expect(p.s.manifest.remaining).toBeLessThan(720);
  });
  it("full 22J is three independently colliding punches with a finite recovery", () => {
    const p = setup(1, 130);
    p.a.attack("yutaRikaPunch");
    for (let t = 0; t < 200; t++) p.step();
    const hits = p.hits.filter((h) => h.move === "yutaRikaImpact");
    expect(hits.length).toBeGreaterThan(1);
    expect(hits.length).toBeLessThanOrEqual(3);
    expect(p.r.phase).toBe("following");
    expect(p.r.cooldown).toBe(0);
  });
  it.each(["hitstun", "ko", "expiry"] as const)(
    "clears active duo on %s",
    (reason) => {
      const p = setup();
      p.a.attack("stand_heavy");
      p.step();
      if (reason === "hitstun") {
        p.a.setState("hitstun");
        p.a.stun = 30;
      } else if (reason === "ko") p.a.health = 0;
      else p.s.manifest.remaining = 1;
      for (let t = 0; t < 50; t++) p.step();
      expect(p.s.manifest.duo).toBeNull();
      expect(p.hits.filter((h) => h.move.startsWith("yutaDuo:"))).toHaveLength(
        0,
      );
      expect(p.r.holding).toBe(false);
    },
  );
  it("manifestation keeps coordinated pressure independent of QTE and assist cooldown", () => {
    const p = setup(1, 90);
    p.a.attack("stand_light");
    p.wait(() => !p.m.hitstop && p.a.canCancel("medium"));
    expect(p.a.attack("stand_medium")).toBe(true);
    expect(p.s.manifest.pending?.source).toBe("stand_medium");
    let mirror = restore(snapshot(p.m));
    for (let t = 0; t < 130; t++) {
      const input = p.step();
      mirror.step(input);
      expect(hashState(snapshot(p.m))).toBe(hashState(snapshot(mirror)));
      expect(p.s.relay.offer).toBeNull();
    }
    expect(p.s.manifest.serial).toBeGreaterThanOrEqual(2);
    expect(
      p.hits.filter((h) => h.move.startsWith("yutaDuo:")).length,
    ).toBeGreaterThanOrEqual(2);
    expect(p.r.phase).toBe("following");
    p.a.x = 500;
    p.b.x = 620;
    p.a.setState("idle");
    p.b.setState("idle");
    p.a.meter = 100;
    p.a.attack("yutaRikaPunch");
    p.wait(() => p.r.phase === "following");
    expect(p.r.cooldown).toBeGreaterThan(0);
    expect(p.a.attack("stand_medium")).toBe(true);
    expect(p.s.manifest.duo).not.toBeNull();
  });
  it("manifested capture performs two Yuta cuts and one throw without a QTE", () => {
    const p = setup(1, 110);
    p.a.attack("yutaRikaGrab");
    let held = false;
    for (let t = 0; t < 170; t++) {
      p.step();
      held ||= p.r.holding;
      expect(yutaRelayValid(p.a)).toBe(false);
      expect(p.m.yutaRelayScene).toBeUndefined();
    }
    expect(held).toBe(true);
    expect(p.hits.map((h) => h.move)).toEqual([
      "yutaFullCaptureCut:12",
      "yutaFullCaptureCut:22",
      "yutaRikaThrow",
    ]);
    expect(p.b.state).not.toBe("grabbed");
    expect(p.a.state).toBe("idle");
    expect(p.r.phase).toBe("following");
  });
  it("expiry releases a manifested capture and leaves a finite exhaustion", () => {
    const p = setup();
    p.a.attack("yutaRikaGrab");
    p.wait(() => p.r.holding);
    p.s.manifest.remaining = 1;
    p.step();
    expect(p.r.holding).toBe(false);
    expect(p.b.state).not.toBe("grabbed");
    expect(p.s.manifest.exhaustion).toBe(36);
    for (let t = 0; t < 70; t++) p.step();
    expect(p.a.state).toBe("idle");
    expect(p.r.phase).toBe("hidden");
  });
  it("normal/full domain use alternate partner presentation with identical damage and impact counts", () => {
    const reports = [];
    for (const full of [false, true]) {
      const p = setup(1, 100, full);
      p.a.attack("yutaDomain");
      p.wait(() => !!p.m.yutaScene);
      expect(p.m.yutaScene!.manifested).toBe(full);
      const scene = p.m.yutaScene!,
        remaining = p.s.manifest.remaining;
      scene.tick = 85;
      const r = yutaCinemaRika(scene, { x: 500, y: 580 }, { x: 700, y: 580 });
      expect(r.sheet).toBe("rika-colossal-lunge-v5");
      expect(r.height / 130).toBeGreaterThanOrEqual(3.5);
      scene.tick = 0;
      for (let t = 0; t < 1000 && p.m.yutaScene; t++) p.step();
      expect(p.hits.filter((h) => h.move === "yutaDomain")).toHaveLength(
        domainBeats.length,
      );
      expect(p.s.manifest.remaining).toBe(remaining);
      reports.push(p.b.health);
    }
    expect(reports[0]).toBe(reports[1]);
  });
});
