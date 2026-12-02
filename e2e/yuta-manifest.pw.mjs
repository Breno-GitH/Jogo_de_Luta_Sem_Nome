import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out = "docs/characters/yuta/evidence/yuta32";
mkdirSync(out, { recursive: true });
async function shot(page, name) {
  const data = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(
    `${out}/${name}.png`,
    Buffer.from(data.split(",")[1], "base64"),
  );
}
test("normal game: U throw completes, manifestation has paired strikes and movement still responds", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./", { waitUntil: "domcontentloaded" });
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
  await page.locator("#infinite-health").uncheck();
  const press = async (key) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(40);
    await page.keyboard.up(key);
  };
  await c.focus();
  await page.keyboard.down("d");
  await page.waitForFunction(() => {
    const d = document.querySelector("canvas").dataset;
    return Math.abs(+d.rootX - +d.rivalX) < 60;
  });
  await page.keyboard.up("d");
  await press("u");
  await expect
    .poll(async () => +(await c.getAttribute("data-target-health")), {
      timeout: 5000,
    })
    .toBeLessThan(1000);
  await shot(page, "normal-U-grab");
  await expect(c).toHaveAttribute("data-physics-state", "idle", {
    timeout: 5000,
  });
  const x = +(await c.getAttribute("data-root-x"));
  await page.keyboard.down("a");
  await page.waitForTimeout(250);
  await page.keyboard.up("a");
  expect(+(await c.getAttribute("data-root-x"))).toBeLessThan(x);
  await page.locator("#fill-collaboration").click();
  await c.focus();
  await press("s");
  await page.waitForTimeout(40); // A released direction must reach one simulation tick before the second tap.
  await page.keyboard.down("s");
  await press("l");
  await page.keyboard.up("s");
  await expect
    .poll(async () => +(await c.getAttribute("data-manifest-remaining")), {
      timeout: 5000,
    })
    .toBeGreaterThan(600);
  await shot(page, "normal-manifestation-active");
  expect(errors).toEqual([]);
  writeFileSync(`${out}/normal-game-errors.json`, JSON.stringify(errors));
});
test("real renderer: simultaneous attacks, nine specials, three exclusive cinematics and full domain", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.pause();
    window.fullInit = (gap = 110) => {
      l.reset("dojo", "yuta", "samurai");
      l.match.arena.mode = "classico";
      const [a, b] = l.match.fighters;
      a.x = 550;
      b.x = 550 + gap;
      a.yuta.relay.resource = 100;
      a.meter = 100;
      if (!a.attack("yutaManifest")) throw Error("Manifestation did not start");
      l.advance(60);
      if (a.yuta.manifest.remaining !== 720)
        throw Error("Manifestation did not complete");
      a.yuta.relay.resource = 100;
    };
    window.fullAuto = () => {
      const a = l.match.fighters[0],
        q = a.yuta.relay.qte,
        input = { direction: 0, down: false, pressed: [] };
      if (
        l.match.yutaRelayScene?.phase === "prompt" &&
        q.age >= Math.floor(q.steps[q.index].duration / 2)
      ) {
        const s = q.steps[q.index];
        input.pressed = [s.button];
        input.up = s.direction === "up";
        input.down = s.direction === "down";
        input.direction =
          s.direction === "forward"
            ? a.facing
            : s.direction === "back"
              ? -a.facing
              : 0;
      }
      l.advance(1, input);
    };
    window.fullStart = (route) => {
      window.fullInit();
      const a = l.match.fighters[0];
      a.attack(route === "manifestCross" ? "yutaRisingCut" : "yutaRikaGrab");
      for (let t = 0; t < 100 && (!a.yuta.relay.offer || l.match.hitstop); t++)
        l.advance();
      if (!a.yuta.relay.offer) throw Error("No confirmed starter");
      a.yuta.rika.x = -1800;
      l.advance(1, {
        direction: 0,
        down: false,
        up: route === "manifestLaunch",
        pressed: ["light", "medium"],
      });
      if (l.match.yutaRelayScene?.route !== route)
        throw Error("Wrong full route");
    };
  });
  const normals = {};
  for (const id of [
    "stand_light",
    "stand_medium",
    "stand_heavy",
    "crouch_light",
    "crouch_medium",
    "crouch_heavy",
    "air_light",
    "air_medium",
    "air_heavy",
  ]) {
    normals[id] = await page.evaluate((id) => {
      window.fullInit(100);
      const l = window.arenaLab,
        [a, b] = l.match.fighters;
      if (id.startsWith("air")) {
        a.y = b.y = 515;
        a.vy = b.vy = -1;
        a.setState("air");
        b.setState("air");
      }
      a.attack(id);
      const hits = [];
      for (let t = 0; t < 110; t++) {
        l.advance();
        hits.push(...l.match.hits);
      }
      return hits.map((h) => ({ move: h.move, damage: h.damage }));
    }, id);
    expect(
      normals[id].some((h) => h.move.startsWith("yutaDuo:")),
      id,
    ).toBe(true);
    await page.evaluate((id) => {
      window.fullInit(100);
      const l = window.arenaLab,
        a = l.match.fighters[0];
      if(id.startsWith('air')){
        const b=l.match.fighters[1];a.y=b.y=515;a.vy=b.vy=-1;a.setState('air');b.setState('air');
      }
      a.attack(id);
      l.advance(12);
    }, id);
    await shot(page, `duo-${id}`);
  }
  const specials = {};
  for (const id of [
    "yutaCursedRush",
    "yutaRisingCut",
    "yutaExecution",
    "yutaCursedSpeech",
    "yutaThinIce",
    "yutaDhruv",
    "yutaRikaPunch",
    "yutaRikaGrab",
    "yutaManifest",
  ]) {
    specials[id] = await page.evaluate((id) => {
      window.fullInit();
      const l = window.arenaLab,
        a = l.match.fighters[0];
      const accepted = a.attack(id),
        hits = [];
      for (let t = 0; t < 210; t++) {
        l.advance();
        hits.push(...l.match.hits);
      }
      return {
        accepted,
        hits: hits.map((h) => h.move),
        state: l.match.fighters.map((f) => f.state),
        remaining: a.yuta.manifest.remaining,
      };
    }, id);
    expect(specials[id].accepted).toBe(true);
    expect(specials[id].hits.length).toBeGreaterThan(0);
    expect(specials[id].state).not.toContain("grabbed");
  }
  const routes = {};
  for (const route of ["manifestLaunch", "manifestCross", "manifestCapture"]) {
    await page.evaluate((route) => window.fullStart(route), route);
    for (const [index, age] of [
      [0, 28],
      [1, 22],
      [2, 30],
      [3, 28],
    ]) {
      await page.evaluate(
        ({ index, age }) => {
          const l = window.arenaLab;
          for (let t = 0; t < 650 && l.match.yutaRelayScene; t++) {
            const s = l.match.yutaRelayScene,
              q = l.match.fighters[0].yuta.relay.qte;
            if (q.index === index && s.phase === "action" && s.age >= age)
              break;
            window.fullAuto();
          }
        },
        { index, age },
      );
      await shot(page, `${route}-${index}`);
    }
    routes[route] = await page.evaluate(() => {
      const l = window.arenaLab;
      for (let t = 0; t < 750 && l.match.yutaRelayScene; t++) window.fullAuto();
      return l.match.fighters[0].yuta.relay.lastCinematic;
    });
    expect(routes[route].reason).toBe("finished");
    expect(routes[route].results.every((r) => r.grade === "PERFECT")).toBe(
      true,
    );
  }
  await page.evaluate(() => {
    window.fullStart("manifestCapture");
    const l = window.arenaLab;
    while (l.match.yutaRelayScene.phase !== "prompt") l.advance();
    l.advance(5);
    l.advance(1, { direction: 0, down: false, pressed: ["heavy"] });
    l.advance(30);
  });
  await shot(page, "manifest-miss-release");
  const record = async (name, init, ticks, autoplay) => {
    await page.evaluate(init);
    await page.evaluate(() => {
      const c = document.querySelector("canvas"),
        chunks = [],
        rec = new MediaRecorder(c.captureStream(30), {
          mimeType: "video/webm;codecs=vp8",
        });
      window.fullRecord = { chunks, rec };
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.start();
    });
    await page.evaluate(
      async ({ ticks, autoplay }) => {
        for (let t = 0; t < ticks; t++) {
          if (autoplay) window.fullAuto();
          else window.arenaLab.advance();
          await new Promise(requestAnimationFrame);
        }
      },
      { ticks, autoplay },
    );
    const video = await page.evaluate(async () => {
      const { rec, chunks } = window.fullRecord;
      await new Promise((resolve) => {
        rec.onstop = resolve;
        rec.stop();
      });
      const data = new Uint8Array(
        await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
      );
      let s = "";
      for (const b of data) s += String.fromCharCode(b);
      return btoa(s);
    });
    writeFileSync(`${out}/${name}.webm`, Buffer.from(video, "base64"));
  };
  await record(
    "manifest-rika-launch",
    () => window.fullStart("manifestLaunch"),
    590,
    true,
  );
  await page.evaluate(() => {
    window.fullInit();
    const l = window.arenaLab;
    l.match.fighters[0].attack("yutaDomain");
    for(let t=0;t<300&&(!l.match.yutaScene||l.match.yutaScene.tick<121);t++)l.advance();
    if(l.match.yutaScene?.tick!==121)throw Error('Missing domain acrobatic frame');
  });
  await shot(page, "manifest-domain-acrobatics");
  await record(
    "manifest-domain",
    () => {
      window.fullInit();
      window.arenaLab.match.fighters[0].attack("yutaDomain");
    },
    800,
    false,
  );
  expect(errors).toEqual([]);
  writeFileSync(
    `${out}/browser-validation.json`,
    JSON.stringify({ normals, specials, routes, errors }, null, 2),
  );
});
