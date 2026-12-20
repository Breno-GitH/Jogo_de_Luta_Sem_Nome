import { afterEach, describe, expect, it, vi } from "vitest";
import { GamepadInput } from "../src/engine/gamepad";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";

afterEach(() => vi.unstubAllGlobals());
function controller() {
  let held: number[] = [],
    connected = true;
  vi.stubGlobal("navigator", {
    getGamepads: () =>
      connected
        ? [
            {
              index: 0,
              id: "Standard USB",
              connected: true,
              mapping: "standard",
              axes: [0, 0],
              buttons: Array.from({ length: 17 }, (_, i) => ({
                pressed: held.includes(i),
                value: held.includes(i) ? 1 : 0,
              })),
            },
          ]
        : [],
  });
  const pad = new GamepadInput();
  pad.sample(true);
  const m = new Match(
    characters.johnny,
    { training: true, arenaId: "dojo", arenaMode: "classico" },
    characters.samurai,
  );
  m.phase = "fight";
  const [a, b] = m.fighters;
  a.x = 400;
  b.x = 800;
  a.meter = 100;
  const step = (keys: number[] = []) => {
    held = keys;
    const input = pad.sample(false, false, false, true);
    m.step([input, neutral()]);
    return input;
  };
  return {
    m,
    a,
    b,
    pad,
    step,
    disconnect: () => {
      connected = false;
      return pad.sample();
    },
  };
}
describe("Johnny with the real standard USB gamepad mapper", () => {
  it.each([
    [0, 0, "johnnyNailBullet"],
    [0, 2, "johnnyNailBarrage"],
    [0, 3, "johnnyGoldenDrill"],
    [1, 0, "johnnyTrackingHole"],
    [1, 2, "johnnyWormhole"],
    [1, 3, "johnnyCrossfire"],
    [2, 0, "johnnyTea"],
    [2, 2, "johnnySlowDancer"],
    [2, 3, "johnnyGoldenTandem"],
  ])("motion family %s and button %s select %s", (family, button, id) => {
    const q = controller();
    q.b.x = 600;
    q.step([13]);
    if (family === 2) {
      q.step();
      q.step();
      q.step([13, button as number]);
    } else {
      const direction = family === 0 ? 15 : 14;
      q.step([13, direction]);
      q.step([direction, button as number]);
    }
    expect(q.a.moveId).toBe(id);
  });
  it("holding gamepad light selects the physical cut without consuming a nail or repeating inputs", () => {
    const q = controller();
    q.step([13]);
    q.step([13, 15]);
    q.step([15, 0]);
    for (let t = 0; t < 14; t++) {
      const i = q.step([0]);
      expect(i.pressed).not.toContain("light");
      expect(i.nailHeld).toBe(true);
    }
    expect(q.a.johnny!.arsenal.plan?.claw).toBe(true);
    expect(q.a.johnny!.ammo.spent).toBe(0);
    for (let t = 0; t < 3; t++) q.step();
    expect(q.a.johnny!.ammo.spent).toBe(0);
    expect(q.disconnect().nailHeld).not.toBe(true);
  });
  it("down + dash executes grounded Glide and holding the button never repeats it", () => {
    const q = controller(),
      x = q.a.x;
    q.step([13, 14, 1]);
    expect(q.a.moveId).toBe("johnnyNailGlide");
    for (let t = 0; t < 45; t++) q.step([13, 14, 1]);
    expect(q.a.x).toBeLessThan(x);
    expect(q.a.meter).toBe(94);
    expect(q.a.johnny!.tactics.glide.active).toBe(false);
  });
  it("a new medium edge manually calls Ricochet; a held attack cannot call it", () => {
    const q = controller();
    q.step([13]);
    q.step([13, 15]);
    q.step([15, 0]);
    for (let t = 0; t < 5; t++) q.step([0]);
    expect(q.a.johnny!.assist.phase).toBe("absent");
    q.step();
    q.step([2]);
    expect(q.a.johnny!.assist.kind).toBe("ricochet");
  });
  it("up + light aims a nail without a superjump, and unplugging clears held actions", () => {
    const q = controller();
    q.step([13]);
    q.step([13, 15]);
    q.step([15, 0]);
    q.step([12]);
    for (let t = 0; t < 13; t++) q.step([12]);
    expect(q.a.johnny!.shots[0]?.vy).toBeLessThan(0);
    expect(q.a.y).toBe(580);
    expect(q.disconnect()).toEqual(neutral());
  });
});
