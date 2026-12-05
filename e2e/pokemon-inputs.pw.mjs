import { test, expect } from "@playwright/test";

// Input/simulation proof only. Pokémon remains an unpublished visual prototype;
// this test deliberately does not render substitute character art.
async function setup(page) {
  await page.goto("./");
  await page.evaluate(async () => {
    const [{ Match }, { characterById }, { KeyboardInput }, { neutral }] =
      await Promise.all([
        import("/src/engine/combat.ts"),
        import("/src/engine/characters.ts"),
        import("/src/engine/input.ts"),
        import("/src/engine/types.ts"),
      ]);
    const match = new Match(
      characterById('pokemon'),
      {
        training: true,
        arenaId: "budokai",
        arenaMode: "classico",
        seed: 42,
        pokemonStarter: "pikachu",
      },
      characterById('samurai'),
    );
    match.phase = "fight";
    const keys = new KeyboardInput({
      omnitrix: () => ["ben", "pokemon"].includes(match.fighters[0].data.id),
      gamepad: true,
    });
    window.pokemonInputProof = {
      match,
      keys,
      step(n = 1) {
        let last;
        for (let i = 0; i < n; i++) {
          last = keys.sample();
          match.step([last, neutral()]);
        }
        return {
          team: structuredClone(match.fighters[0].pokemon),
          state: match.fighters[0].state,
          move: match.fighters[0].moveId,
          last,
          health: match.fighters[0].health,
          meter: match.fighters[0].meter,
        };
      },
    };
    keys.sample();
  });
}
const sample = (page, n = 1) =>
  page.evaluate((n) => window.pokemonInputProof.step(n), n);

test("browser keyboard: L swaps six bodies, J/K attack and T encourages", async ({
  page,
}) => {
  test.setTimeout(90000);
  await setup(page);
  for (const species of [
    "charizard",
    "greninja",
    "lucario",
    "gengar",
    "snorlax",
    "pikachu",
  ]) {
    await page.keyboard.press("l");
    let state = await sample(page);
    expect(state.team.selected).toBe(species);
    expect(state.move).toBe("");
    await page.keyboard.down("l");
    state = await sample(page, 14);
    expect(state.team.transition).toBeUndefined();
    state = await sample(page);
    expect(state.team.transition.to).toBe(species);
    state = await sample(page, 30);
    expect(state.team.active).toBe(species);
    expect(state.team.transition).toBeUndefined();
    expect(state.move).toBe("");
    await page.keyboard.up("l");
    await sample(page, 245);
  }
  await page.keyboard.press("j");
  expect((await sample(page)).move).toBe("stand_light");
  await sample(page, 70);
  await page.keyboard.press("k");
  expect((await sample(page)).move).toBe("stand_medium");
  await sample(page, 70);
  await page.keyboard.press("t");
  const state = await sample(page);
  expect(state.state).toBe("taunt");
  expect(state.team.selected).toBe("pikachu");
  expect(state.team.transition).toBeUndefined();
});

test("browser gamepad: heavy/Y holds coexist with keyboard and cancel on focus/controller loss", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    window.pokemonPad = {
      connected: true,
      index: 0,
      mapping: "standard",
      id: "Xbox compatible USB",
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => (window.pokemonPad.connected ? [window.pokemonPad] : []),
    });
  });
  await setup(page);
  await page.evaluate(() => {
    window.pokemonPad.buttons[3].pressed = true;
  });
  await sample(page, 4);
  await page.evaluate(() => {
    window.pokemonPad.buttons[3].pressed = false;
  });
  expect((await sample(page)).team.selected).toBe("charizard");
  await page.evaluate(() => {
    window.pokemonPad.buttons[3].pressed = true;
  });
  await sample(page, 4);
  await page.evaluate(() => {
    window.pokemonPad.connected = false;
  });
  let state = await sample(page);
  expect(state.team.held).toBe(false);
  expect(state.team.transition).toBeUndefined();
  await page.evaluate(() => {
    window.pokemonPad.connected = true;
    window.pokemonPad.buttons[3].pressed = false;
  });
  await sample(page);
  await page.keyboard.down("l");
  await sample(page, 8);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  state = await sample(page);
  expect(state.team.held).toBe(false);
  await page.keyboard.up("l");
  await sample(page);
  await page.evaluate(() => {
    window.pokemonPad.buttons[3].pressed = true;
  });
  await page.keyboard.down("a");
  state = await sample(page, 45);
  await page.keyboard.up("a");
  expect(state.team.active).toBe("charizard");
  expect(state.team.transition).toBeUndefined();
  expect(state.move).toBe("");
});
