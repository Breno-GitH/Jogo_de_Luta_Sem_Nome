import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA40_EVIDENCE_DIR ??
  "docs/characters/yuta/evidence/yuta40";
mkdirSync(out, { recursive: true });
const evidenceFrames = new Set([
  "beam-normal-right-23", "beam-normal-right-46", "beam-normal-right-73", "beam-normal-left-34",
  "beam-full-right-14", "beam-full-right-40", "beam-full-right-68", "beam-full-left-25",
  "catapult-catapultLaunch-24", "catapult-cycloneSword-24", "catapult-clawFrenzy-31", "catapult-clawFrenzy-54", "catapult-fallingExecution-54",
  "dance-doublePredator-54", "tool-toolBreaker-31", "loveBurst-prompt-3", "loveBurst-loveBurst-43", "loveBurst-loveBurst-54", "love-burst-miss-release",
  "domain-full-270", "domain-full-505", "keyboard-pure-love-beam", "keyboard-extreme-relay", "gamepad-extreme-prompt-1", "gamepad-extreme-finisher",
]);
async function shot(page, name) {
  if (!evidenceFrames.has(name)) return;
  const png = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(`${out}/${name}.png`, Buffer.from(png.split(",")[1], "base64"));
}
async function openLab(page) {
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  await page.evaluate(() => window.arenaLab.pause());
}
async function record(page, name, ticks, auto = false) {
  await page.evaluate(() => {
    const chunks = [],
      rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      );
    window.film40 = { chunks, rec, times: [] };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await page.evaluate(
    async ({ ticks, auto }) => {
      for (let i = 0; i < ticks; i++) {
        const t = performance.now();
        if (auto) window.auto40();
        else window.arenaLab.advance();
        window.film40.times.push(performance.now() - t);
        await new Promise(requestAnimationFrame);
      }
    },
    { ticks, auto },
  );
  const result = await page.evaluate(async () => {
    const { rec, chunks, times } = window.film40;
    await new Promise((r) => {
      rec.onstop = r;
      rec.stop();
    });
    const bytes = new Uint8Array(
      await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
    );
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    times.sort((a, b) => a - b);
    return {
      video: btoa(s),
      ms: {
        median: times[Math.floor(times.length * 0.5)],
        p95: times[Math.floor(times.length * 0.95)],
        max: times.at(-1),
      },
    };
  });
  writeFileSync(`${out}/${name}.webm`, Buffer.from(result.video, "base64"));
  return result.ms;
}
test("Yuta 4.0 real renderer: beam variants, extreme routes, safe failure and preserved Jacob", async ({
  page,
}) => {
  test.setTimeout(420000);
  const errors = [],
    missing = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("/sprites/yuta/"))
      missing.push(r.url());
  });
  await openLab(page);
  await page.evaluate(() => {
    window.base40 = (full = false, side = 1, gap = 200, arena = "dojo") => {
      const l = window.arenaLab;
      l.reset(arena, "yuta", "samurai");
      l.match.arena.mode = "classico";
      const [a, b] = l.match.fighters;
      a.x = 640 - (side * gap) / 2;
      b.x = 640 + (side * gap) / 2;
      a.facing = side;
      b.facing = -side;
      a.meter = 100;
      a.yuta.relay.resource = 100;
      if (full) {
        if (!a.attack("yutaManifest")) throw Error("Manifest rejected");
        l.advance(60);
        if (a.yuta.manifest.remaining !== 720)
          throw Error("Manifest incomplete");
      }
      window.hits40 = [];
    };
    window.tick40 = (input) => {
      const l = window.arenaLab;
      l.advance(1, input);
      window.hits40.push(...l.match.hits);
    };
    window.route40 = (route, side = 1, arena = "dojo") => {
      window.base40(false, side, 115, arena);
      const l = window.arenaLab,
        [a, b] = l.match.fighters,
        grab = ["capture", "catapult", "rikaSpeech"].includes(route);
      a.attack(
        grab
          ? "yutaRikaGrab"
          : route === "tool"
            ? "yutaCursedRush"
            : route === "speech"
              ? "yutaCursedSpeech"
              : "yutaRisingCut",
      );
      for (let t = 0; t < 100 && (!a.yuta.relay.offer || l.match.hitstop); t++)
        window.tick40();
      if (!a.yuta.relay.offer) throw Error("Starter missed " + route);
      if (route === "aerial") {
        a.yuta.rika.x = -2000;
        a.yuta.rika.y = -1500;
      }
      window.tick40({
        pressed: ["light", "medium"],
        direction:
          route === "total" || route === "rikaSpeech"
            ? -side
            : ["aerial", "tool"].includes(route)
              ? side
              : 0,
        up: route === "catapult",
        down: route === "loveBurst",
      });
      const s = l.match.yutaRelayScene;
      if (!s) throw Error("Route did not confirm " + route);
      if (s.route !== (route === "rikaSpeech" ? "speech" : route))
        throw Error("Wrong route " + route + " " + s.route);
    };
    window.auto40 = () => {
      const l = window.arenaLab,
        a = l.match.fighters[0],
        q = a.yuta.relay.qte,
        input = { direction: 0, down: false, up: false, pressed: [] };
      if (
        l.match.yutaRelayScene?.phase === "prompt" &&
        q.age >= Math.floor(q.steps[q.index].duration / 2)
      ) {
        const s = q.steps[q.index],
          chosen = s.options
            ? (s.options.find((o) => o.button === "heavy") ?? s.options[0])
            : s;
        input.pressed = [chosen.button];
        input.up = chosen.direction === "up";
        input.down = chosen.direction === "down";
        input.direction =
          chosen.direction === "forward"
            ? a.facing
            : chosen.direction === "back"
              ? -a.facing
              : 0;
      }
      window.tick40(input);
    };
  });
  const beams = {};
  for (const full of [false, true])
    for (const side of [1, -1]) {
      const key = `beam-${full ? "full" : "normal"}-${side > 0 ? "right" : "left"}`;
      await page.evaluate(
        ({ full, side }) => {
          window.base40(full, side);
          const a = window.arenaLab.match.fighters[0];
          window.rika40 = a.yuta.rika;
          window.castRemaining40 = a.yuta.manifest.remaining;
          if (!a.attack("yutaPureLoveBeam")) throw Error("Beam rejected");
        },
        { full, side },
      );
      for (const at of full ? [14, 25, 40, 68] : [23, 34, 46, 73]) {
        await page.evaluate((at) => {
          const l = window.arenaLab,
            a = l.match.fighters[0];
          for (
            let t = 0;
            t < 150 && a.yuta.beam.active && a.yuta.beam.active.age < at;
            t++
          )
            window.tick40();
        }, at);
        await shot(page, `${key}-${at}`);
      }
      beams[key] = await page.evaluate(() => {
        for (let t = 0; t < 150; t++) window.tick40();
        const l = window.arenaLab,
          a = l.match.fighters[0];
        return {
          hits: window.hits40.filter((h) =>
            h.move.startsWith("yutaPureLoveBeam:"),
          ),
          health: l.match.fighters[1].health,
          cast: a.yuta.beam.active,
          phase: a.yuta.rika.phase,
          sameRika: window.rika40 === a.yuta.rika,
          remaining: a.yuta.manifest.remaining,
          before: window.castRemaining40,
        };
      });
      expect(beams[key].hits).toHaveLength(full ? 4 : 3);
      expect(beams[key].sameRika).toBe(true);
      expect(beams[key].cast).toBeNull();
      expect(beams[key].phase).toBe(full ? "following" : "hidden");
      expect(beams[key].remaining).toBeLessThanOrEqual(beams[key].before);
    }
  const routes = {};
  for (const route of [
    "dance",
    "capture",
    "catapult",
    "speech",
    "tool",
    "loveBurst",
    "total",
    "aerial",
    "rikaSpeech",
  ]) {
    await page.evaluate((route) => window.route40(route), route);
    const seen = new Set();
    for (let t = 0; t < 750; t++) {
      const state = await page.evaluate(() => {
        const l = window.arenaLab,
          s = l.match.yutaRelayScene,
          q = l.match.fighters[0].yuta.relay.qte;
        if (!s) return null;
        const a =
          q?.phase === "executing"
            ? q.resolved?.action
            : q?.steps[q.index]?.action;
        return { phase: s.phase, age: s.age, action: a, index: q?.index };
      });
      if (!state) break;
      const id =
        state.phase === "prompt"
          ? `${route}-prompt-${state.index}`
          : state.phase === "action" && [18, 24, 31, 43, 54].includes(state.age)
            ? `${route}-${state.action}-${state.age}`
            : null;
      if (id && !seen.has(id)) {
        await shot(page, id);
        seen.add(id);
      }
      await page.evaluate(() => window.auto40());
    }
    routes[route] = await page.evaluate(() => {
      const l = window.arenaLab,
        a = l.match.fighters[0];
      return {
        report: a.yuta.relay.lastCinematic,
        states: l.match.fighters.map((f) => f.state),
        hits: window.hits40.filter((h) => h.move.startsWith("yutaRelay:")),
      };
    });
    expect(routes[route].report.reason, route).toBe("finished");
    expect(
      routes[route].report.results.every((r) => r.grade === "PERFECT"),
      route,
    ).toBe(true);
    expect(routes[route].states).not.toContain("grabbed");
    expect(new Set(routes[route].hits.map((h) => h.serial)).size).toBe(
      routes[route].hits.length,
    );
  }
  const failed = await page.evaluate(() => {
    window.route40("loveBurst");
    const l = window.arenaLab;
    for (
      let t = 0;
      t < 650 &&
      !(
        l.match.yutaRelayScene?.phase === "prompt" &&
        l.match.fighters[0].yuta.relay.qte?.index === 3
      );
      t++
    )
      window.auto40();
    const before = l.match.fighters[1].health;
    window.tick40({ pressed: ["light"], down: false, direction: 0 });
    l.advance(35);
    return {
      before,
      after: l.match.fighters[1].health,
      report: l.match.fighters[0].yuta.relay.lastCinematic,
      states: l.match.fighters.map((f) => f.state),
    };
  });
  expect(failed.after).toBe(failed.before);
  expect(failed.report.reason).toBe("miss");
  expect(failed.states).not.toContain("grabbed");
  await shot(page, "love-burst-miss-release");
  const performance = {};
  if (process.env.MSFD_YUTA40_VIDEO !== "0") {
    for (const full of [false, true]) {
      await page.evaluate((full) => {
        window.base40(full, 1, 200);
        window.arenaLab.match.fighters[0].attack("yutaPureLoveBeam");
      }, full);
      performance[full ? "beamFull" : "beamNormal"] = await record(
        page,
        full ? "pure-love-beam-manifested" : "pure-love-beam-normal",
        150,
      );
    }
    for (const route of ["catapult", "loveBurst", "tool"]) {
      await page.evaluate((route) => window.route40(route), route);
      performance[route] = await record(page, `qte-${route}`, 600, true);
    }
  }
  const domain = {};
  for (const full of [false, true]) {
    await page.evaluate((full) => {
      window.base40(full, 1, 110);
      const l = window.arenaLab,
        a = l.match.fighters[0];
      a.meter = 100;
      window.domainBefore40 = {
        health: l.match.fighters[1].health,
        remaining: a.yuta.manifest.remaining,
      };
      l.advance(1, { pressed: ["ultimate"], direction: 0, down: false });
      for (let t = 0; t < 120 && l.match.yutaScene?.kind !== "domain"; t++)
        l.advance();
      if (l.match.yutaScene?.kind !== "domain")
        throw Error("Super starter did not connect");
      window.domainBefore40.remaining = a.yuta.manifest.remaining;
    }, full);
    for (const at of [120, 270, 380, 505, 535]) {
      await page.evaluate((at) => {
        const l = window.arenaLab;
        for (
          let t = 0;
          t < 650 && l.match.yutaScene && l.match.yutaScene.tick < at;
          t++
        )
          l.advance();
      }, at);
      await shot(page, `domain-${full ? "full" : "base"}-${at}`);
    }
    domain[full ? "full" : "base"] = await page.evaluate(() => {
      const l = window.arenaLab;
      for (let t = 0; t < 250 && l.match.yutaScene; t++) l.advance();
      return {
        damage: window.domainBefore40.health - l.match.fighters[1].health,
        remaining: l.match.fighters[0].yuta.manifest.remaining,
        before: window.domainBefore40.remaining,
        scene: !!l.match.yutaScene,
        states: l.match.fighters.map((f) => f.state),
      };
    });
    expect(domain[full ? "full" : "base"].scene).toBe(false);
    expect(domain[full ? "full" : "base"].states).not.toContain("grabbed");
  }
  expect(domain.full.damage).toBe(domain.base.damage);
  expect(domain.full.damage).toBe(386);
  expect(domain.full.remaining).toBe(domain.full.before);
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
  writeFileSync(
    `${out}/validation.json`,
    JSON.stringify(
      { beams, routes, failed, domain, performance, errors, missing },
      null,
      2,
    ),
  );
});

test("actual keyboard: down-back K and both QTE input schemes remain playable", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("./");
  await page.locator("#training").click();
  await page
    .getByRole("radio", { name: "Selecionar Yuta Okkotsu", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page
    .getByRole("radio", { name: "Selecionar Samurai", exact: true })
    .check();
  await page.locator("#confirm-character").click();
  await page.locator("#fight").click();
  const c = page.locator("canvas").first();
  await expect(c).toHaveAttribute("data-match-phase", "fight", {
    timeout: 90000,
  });
  const press = async (key) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(35);
    await page.keyboard.up(key);
  };
  await c.focus();
  await press("s");
  await page.keyboard.down("a");
  await press("k");
  await page.keyboard.up("a");
  await expect(c).toHaveAttribute("data-move", "yutaPureLoveBeam");
  await page.waitForTimeout(500);
  await shot(page, "keyboard-pure-love-beam");
  await page.waitForTimeout(1800);
  const approach = async () => {
    await page.locator("#reset-positions").click();
    await c.focus();
    await page.keyboard.down("d");
    await page.waitForFunction(() => {
      const d = document.querySelector("canvas").dataset;
      return Math.abs(Number(d.rootX) - Number(d.rivalX)) < 135;
    });
    await page.keyboard.up("d");
    await page.locator("#fill-collaboration").click();
    await c.focus();
    await press("s");
    await page.keyboard.down("d");
    await press("k");
    await page.keyboard.up("d");
    await expect(c).toHaveAttribute("data-relay-partner", "rika");
  };
  const waitPrompt = () =>
    page.waitForFunction(
      () => {
        const d = document.querySelector("canvas").dataset;
        return (
          d.relayScene === "prompt" &&
          Number(d.qteAge) >= 3 &&
          Number(d.qteAge) < 17
        );
      },
      {},
      { timeout: 10000 },
    );
  await approach();
  await page.keyboard.down("j");
  await page.keyboard.down("k");
  await page.waitForTimeout(35);
  await page.keyboard.up("j");
  await page.keyboard.up("k");
  for (let i = 0; i < 3; i++) {
    await waitPrompt();
    const d = await c.evaluate((c) => ({ ...c.dataset })),
      face = Number(d.rivalX) > Number(d.rootX) ? "d" : "a",
      back = face === "d" ? "a" : "d",
      dir = { up: "w", down: "s", forward: face, back }[d.qteDirection];
    if (dir) await page.keyboard.down(dir);
    await press({ light: "j", medium: "k", heavy: "l" }[d.qteButton]);
    if (dir) await page.keyboard.up(dir);
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(
    () => document.querySelector("canvas").dataset.relayScene === "release",
    {},
    { timeout: 8000 },
  );
  await shot(page, "keyboard-extreme-relay");
  await page.waitForTimeout(700);
  await approach();
  await page.evaluate(() => {
    window.pad40 = {
      id: "USB Standard Gamepad",
      index: 0,
      connected: true,
      mapping: "standard",
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, () => ({
        pressed: false,
        touched: false,
        value: 0,
      })),
      timestamp: 1,
    };
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => [window.pad40],
    });
  });
  const pad = async (indices) => {
    await page.evaluate((ids) => {
      for (const i of ids)
        window.pad40.buttons[i] = { pressed: true, touched: true, value: 1 };
    }, indices);
    await page.waitForTimeout(40);
    await page.evaluate((ids) => {
      for (const i of ids)
        window.pad40.buttons[i] = { pressed: false, touched: false, value: 0 };
    }, indices);
  };
  await page.waitForTimeout(50);
  await pad([0, 2]);
  for (let i = 0; i < 3; i++) {
    await waitPrompt();
    await shot(page, `gamepad-extreme-prompt-${i}`);
    const d = await c.evaluate((c) => ({ ...c.dataset })),
      face = Number(d.rivalX) > Number(d.rootX) ? 15 : 14,
      indices = [{ light: 0, medium: 2, heavy: 3 }[d.qteButton]];
    const dir = {
      up: 12,
      down: 13,
      forward: face,
      back: face === 15 ? 14 : 15,
    }[d.qteDirection];
    if (dir !== undefined) indices.push(dir);
    await pad(indices);
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(
    () => document.querySelector("canvas").dataset.relayScene === "release",
    {},
    { timeout: 8000 },
  );
  await shot(page, "gamepad-extreme-finisher");
});
