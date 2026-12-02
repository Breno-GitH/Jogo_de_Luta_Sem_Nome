import { describe, it, expect } from "vitest";
import { Match, FLOOR } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral, type InputFrame } from "../src/engine/types";
import { yutaNormals, type YutaNormalId } from "../src/engine/yuta-normals";
import { yutaAnimations } from "../src/render/yuta-animations";
import { FighterPresentation } from "../src/render/presentation";
import { snapshot, restore, hashState } from "../src/engine/state";
import { ONLINE_CHARACTERS } from "../src/net/protocol";
import { roster } from "../src/ui/catalog";
import { Rooms } from "../server/rooms";

function setup(side: 1 | -1 = 1, gap = 65) {
  const m = new Match(characters.yuta, { training: true }, characters.samurai);
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 640 - (side * gap) / 2;
  b.x = 640 + (side * gap) / 2;
  a.facing = side;
  b.facing = -side;
  const hits: typeof m.hits = [];
  const step = (
    input: Partial<InputFrame> = {},
    other: Partial<InputFrame> = {},
  ) => {
    const pair: [InputFrame, InputFrame] = [
      { ...neutral(), ...input },
      { ...neutral(), ...other },
    ];
    m.step(pair);
    hits.push(...m.hits);
    return pair;
  };
  return { m, a, b, hits, step };
}
describe("Yuta original katana base", () => {
  it("registers a playable fighter on the local and server rosters", () => {
    expect(ONLINE_CHARACTERS).toContain("yuta");
    expect(roster.find((f) => f.id === "yuta")?.prototype).toBeFalsy();
    expect(characters.yuta.hurtboxes?.standing?.[0].y).toBe(-130);
  });
  it.each(
    (Object.keys(yutaNormals) as YutaNormalId[])
      .filter((id) => !id.includes("yuta"))
      .flatMap((id) => [1, -1].map((side) => ({ id, side: side as 1 | -1 }))),
  )("$id makes one contact and fully recovers, side $side", ({ id, side }) => {
    const p = setup(side, id.startsWith("air") ? 60 : 65);
    if (id.startsWith("air")) {
      p.a.y = p.b.y = FLOOR - 90;
      p.a.setState("air");
      p.b.setState("air");
    }
    expect(p.a.attack(id)).toBe(true);
    const director = new FighterPresentation(yutaAnimations);
    director.tick(p.a);
    expect(director.animator.clipName).toBe(id);
    const m = p.a.move!,
      clip = yutaAnimations.clips[id];
    expect(clip.durations!.reduce((a, b) => a + b, 0)).toBe(
      m.startup + m.active + m.recovery,
    );
    for (let i = 0; i < 100; i++) {
      p.step();
      director.tick(p.a);
    }
    expect(p.hits.map((h) => h.move)).toEqual([id]);
    expect(p.b.health).toBeLessThan(1000);
    expect(p.a.attackShapes()).toHaveLength(0);
    expect(p.a.state).toBe("idle");
  });
  it("confirms a manual J K L chain but cannot reverse into light or cancel a whiff", () => {
    const p = setup();
    p.step({ pressed: ["light"] });
    let stage = 0,
      peak = 0;
    for (let t = 0; t < 150; t++) {
      const i: Partial<InputFrame> = {};
      if (!stage && p.a.canCancel("medium")) {
        i.pressed = ["medium"];
        stage++;
      } else if (stage === 1 && p.a.canCancel("heavy")) {
        i.pressed = ["heavy"];
        stage++;
      }
      expect(p.a.canCancel("light")).toBe(false);
      p.step(i);
      peak = Math.max(peak, p.b.combo);
    }
    expect(p.hits.map((h) => h.move)).toEqual([
      "stand_light",
      "stand_medium",
      "stand_heavy",
    ]);
    expect(peak).toBe(3);
    const miss = setup(1, 500);
    miss.a.attack("stand_light");
    miss.a.stateFrame = 9;
    expect(miss.a.canCancel("medium")).toBe(false);
  });
  it("keeps high/low guard rules and a punishable grounded grab", () => {
    const p = setup();
    p.a.attack("crouch_light");
    for (let t = 0; t < 45; t++)
      p.step({}, { direction: -p.b.facing as 1, down: true });
    expect(p.hits[0]?.blocked).toBe(true);
    const grab = setup(1, 55);
    grab.a.attack("throw");
    for (let t = 0; t < 110; t++)
      grab.step({}, { direction: -grab.b.facing as 1, down: true });
    expect(grab.b.health).toBeLessThan(1000);
    expect(grab.m.capture).toBeUndefined();
    expect(grab.a.state).toBe("idle");
    const miss = setup(1, 300);
    miss.a.attack("throw");
    for (let t = 0; t < 45; t++) miss.step();
    expect(miss.b.health).toBe(1000);
  });
  it("uses existing movement, dash, jump, taunt and finite lifecycle clips", () => {
    const p = setup(1, 500),
      d = new FighterPresentation(yutaAnimations),
      start = p.a.x;
    for (let t = 0; t < 12; t++) p.step({ direction: 1 });
    expect(p.a.x).toBeGreaterThan(start);
    d.tick(p.a);
    expect(d.animator.clipName).toBe("walkForward");
    p.step({ direction: 1, pressed: ["dash"] });
    expect(p.a.state).toBe("dash");
    for (let t = 0; t < 25; t++) p.step();
    p.step({ pressed: ["jump"] });
    expect(p.a.state).toBe("jumpStart");
    for (let t = 0; t < 90; t++) {
      p.step();
      d.tick(p.a);
    }
    expect(p.a.y).toBe(FLOOR);
    expect(p.a.state).toBe("idle");
    p.step({ pressed: ["taunt"] });
    expect(p.a.state).toBe("taunt");
    for (const state of ["ko", "defeat", "getup", "victory"] as const) {
      p.a.setState(state);
      d.tick(p.a);
      expect(d.animator.hasClip(d.animator.clipName)).toBe(true);
    }
  });
  it("replays movement, all nine normals and interruptions without hash divergence", () => {
    const p = setup(),
      mirror = restore(snapshot(p.m));
    for (let t = 0; t < 700; t++) {
      const i: Partial<InputFrame> =
        t % 70 === 0
          ? {
              pressed: [
                t % 210 === 0 ? "light" : t % 210 === 70 ? "medium" : "heavy",
              ],
              down: Math.floor(t / 210) % 2 === 1,
            }
          : {};
      if (t === 300) i.pressed = ["jump"];
      const pair = p.step(i);
      mirror.step(pair);
      expect(hashState(snapshot(mirror)), `tick ${t}`).toBe(
        hashState(snapshot(p.m)),
      );
    }
  });
  it("can be selected in an authoritative LAN room and restored on both seats", () => {
    const rooms = new Rooms(() => {}),
      code = rooms.create("a").room.code;
    rooms.join("b", code);
    for (const s of ["a", "b"]) {
      rooms.select(s, "yuta");
      rooms.confirm(s);
      rooms.ready(s, true);
    }
    rooms.startMatch("a");
    const m = rooms.rooms.get(code)!.match!;
    expect(m.fighters.map((f) => f.data.id)).toEqual(["yuta", "yuta"]);
    expect(hashState(snapshot(restore(snapshot(m))))).toBe(
      hashState(snapshot(m)),
    );
  });
  it("manually pursues a launcher and returns both actors from the air", () => {
    const p = setup();
    p.a.attack("crouch_heavy");
    let stage = 0,
      peak = 0;
    for (let t = 0; t < 220; t++) {
      const i: Partial<InputFrame> = {};
      if (!stage && p.a.canCancel("jump")) {
        i.pressed = ["jump"];
        i.direction = 1;
        stage++;
      } else if (stage === 1 && p.a.state === "air") {
        i.pressed = ["light"];
        stage++;
      } else if (stage === 2 && p.a.canCancel("medium")) {
        i.pressed = ["medium"];
        stage++;
      } else if (stage === 3 && p.a.canCancel("heavy")) {
        i.pressed = ["heavy"];
        stage++;
      }
      p.step(i);
      peak = Math.max(peak, p.b.combo);
    }
    expect(p.hits.map((h) => h.move)).toEqual([
      "crouch_heavy",
      "air_light",
      "air_medium",
      "air_heavy",
    ]);
    expect(peak).toBe(4);
    expect(p.a.y).toBe(FLOOR);
    expect(p.b.y).toBe(FLOOR);
    expect(p.a.state).toBe("idle");
    expect(p.b.state).toBe("idle");
  });
  it("finishes rounds, resets each new round and rematches with clean controls", () => {
    const m = new Match(
      characters.yuta,
      { arenaMode: "classico" },
      characters.yuta,
    );
    m.phase = "fight";
    m.fighters[1].health = 1;
    m.fighters[0].x = 600;
    m.fighters[1].x = 665;
    m.fighters[0].attack("stand_light");
    for (let t = 0; t < 120; t++) m.step([neutral(), neutral()]);
    expect(m.wins).toEqual([1, 0]);
    for (let t = 0; t < 240; t++) m.step([neutral(), neutral()]);
    expect(m.phase).toBe("fight");
    expect(m.round).toBe(2);
    expect(
      m.fighters.every(
        (f) => f.health === 1000 && f.state === "idle" && f.moveId === "",
      ),
    ).toBe(true);
    m.fighters[1].health = 0;
    m.step([neutral(), neutral()]);
    for (let t = 0; t < 250; t++) m.step([neutral(), neutral()]);
    expect(m.phase).toBe("finished");
    expect(m.wins).toEqual([2, 0]);
    const rematch = new Match(
      characters.yuta,
      { arenaMode: "classico" },
      characters.yuta,
    );
    expect(rematch.wins).toEqual([0, 0]);
    expect(rematch.round).toBe(1);
    for (let t = 0; t < 300; t++) rematch.step([neutral(), neutral()]);
    expect(rematch.phase).toBe("fight");
    expect(rematch.fighters[0].attack("stand_light")).toBe(true);
  });
});

it("normal throw renders every capture and recovery frame without an unknown animation", () => {
  const m = new Match(characters.yuta, { training: true }, characters.samurai);
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 500;
  b.x = 550;
  a.facing = 1;
  b.facing = -1;
  const p = new FighterPresentation(yutaAnimations);
  a.attack("throw");
  let sawCapture = false;
  for (let t = 0; t < 180; t++) {
    m.step([neutral(), neutral()]);
    sawCapture ||= !!m.capture;
    expect(() => {
      p.tick(a);
      p.animator.sprite();
    }).not.toThrow();
  }
  expect(sawCapture).toBe(true);
  expect(m.capture).toBeUndefined();
  expect(a.state).not.toBe("grabbing");
  expect(b.state).not.toBe("grabbed");
});
