import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.MSFD_YUTA_DUO_EVIDENCE_DIR ?? "docs/characters/yuta/evidence/yuta33";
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
async function lab(page) {
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("canvas").first()).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 120000 },
  );
  await page.evaluate(() => window.arenaLab.pause());
}
async function record(page, name, ticks, driver) {
  await page.evaluate(() => {
    const c = document.querySelector("canvas"),
      chunks = [],
      rec = new MediaRecorder(c.captureStream(30), {
        mimeType: "video/webm;codecs=vp8",
      });
    window.duoRecord = { chunks, rec };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await page.evaluate(
    async ({ ticks, driver }) => {
      for (let t = 0; t < ticks; t++) {
        if (driver) window[driver](t);
        else window.arenaLab.advance();
        await new Promise(requestAnimationFrame);
      }
    },
    { ticks, driver },
  );
  const data = await page.evaluate(async () => {
    const { rec, chunks } = window.duoRecord;
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    const bytes = new Uint8Array(
      await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
    );
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  });
  writeFileSync(`${out}/${name}.webm`, Buffer.from(data, "base64"));
}
test("continuous duo: nine normals, nine specials, paired capture and a new finite domain", async ({
  page,
}) => {
  test.setTimeout(420000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await lab(page);
  await page.evaluate(() => {
    const l = window.arenaLab;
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
      let offered = false;
      for (let t = 0; t < 110; t++) {
        l.advance();
        hits.push(...l.match.hits);
        offered ||= !!a.yuta.relay.offer || !!l.match.yutaRelayScene;
      }
      return {
        hits: hits.map((h) => ({ move: h.move, damage: h.damage })),
        offered,
      };
    }, id);
    expect(
      normals[id].hits.some((h) => h.move.startsWith("yutaDuo:")),
      id,
    ).toBe(true);
    expect(normals[id].offered, id).toBe(false);
    if (["stand_medium", "crouch_heavy", "air_medium"].includes(id)) {
      await page.evaluate((id) => {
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
        l.advance(12);
      }, id);
      await shot(page, `duo-${id}`);
    }
  }
  const specials = {};
  for (const id of [
    "yutaCursedRush",
    "yutaRisingCut",
    "yutaExecution",
    "yutaCursedSpeech",
    "yutaPureLoveBeam",
    "yutaDhruv",
    "yutaRikaPunch",
    "yutaRikaGrab",
    "yutaManifest",
  ]) {
    specials[id] = await page.evaluate((id) => {
      window.fullInit();
      const l = window.arenaLab,
        a = l.match.fighters[0],
        accepted = a.attack(id),
        hits = [];
      let offered = false;
      for (let t = 0; t < 210; t++) {
        l.advance();
        hits.push(...l.match.hits);
        offered ||= !!a.yuta.relay.offer || !!l.match.yutaRelayScene;
      }
      return {
        accepted,
        hits: hits.map((h) => h.move),
        state: l.match.fighters.map((f) => f.state),
        offered,
        remaining: a.yuta.manifest.remaining,
      };
    }, id);
    expect(specials[id].accepted, id).toBe(true);
    expect(specials[id].hits.length, id).toBeGreaterThan(0);
    expect(specials[id].state, id).not.toContain("grabbed");
    expect(specials[id].offered, id).toBe(false);
  }
  expect(
    specials.yutaRikaGrab.hits.filter((id) =>
      id.startsWith("yutaFullCaptureCut:"),
    ),
  ).toHaveLength(2);
  expect(
    specials.yutaRikaGrab.hits.filter((id) => id === "yutaRikaThrow"),
  ).toHaveLength(1);
  const pressure = await page.evaluate(() => {
    window.fullInit(90);
    const l = window.arenaLab,
      a = l.match.fighters[0],
      hits = [];
    a.attack("stand_light");
    let next = false;
    for (let t = 0; t < 100; t++) {
      if (!next && !l.match.hitstop && a.hitConfirmed && a.canCancel("medium"))
        next = a.attack("stand_medium");
      l.advance();
      hits.push(...l.match.hits);
    }
    return {
      next,
      serial: a.yuta.manifest.serial,
      duoHits: hits
        .filter((h) => h.move.startsWith("yutaDuo:"))
        .map((h) => h.move),
      offer: a.yuta.relay.offer,
    };
  });
  expect(pressure.next).toBe(true);
  expect(pressure.serial).toBeGreaterThanOrEqual(2);
  expect(pressure.duoHits.length).toBeGreaterThanOrEqual(2);
  expect(pressure.offer).toBeNull();
  await page.evaluate(() => {
    window.fullInit(90);
    const l = window.arenaLab,
      a = l.match.fighters[0];
    window.duoDriver = () => {
      if (
        !l.match.hitstop &&
        a.state === "attack" &&
        a.moveId === "stand_light" &&
        a.hitConfirmed &&
        a.canCancel("medium")
      )
        a.attack("stand_medium");
      if (a.state === "idle") {
        if (l.match.fighters[1].x - a.x > 115)
          l.advance(1, { direction: 1, down: false, pressed: [] });
        else {
          a.attack("stand_light");
          l.advance();
        }
      } else l.advance();
    };
  });
  await record(page, "continuous-duo", 330, "duoDriver");
  const domains = {};
  for (const full of [false, true]) {
    await page.evaluate((full) => {
      const l = window.arenaLab;
      if (full) window.fullInit();
      else {
        l.reset("dojo", "yuta", "samurai");
        l.match.arena.mode = "classico";
        const [a, b] = l.match.fighters;
        a.x = 550;
        b.x = 660;
        a.meter = 100;
      }
      const a = l.match.fighters[0];
      window.domainStart = {
        health: l.match.fighters[1].health,
        remaining: a.yuta.manifest.remaining,
      };
      a.attack("yutaDomain");
      for (let t = 0; t < 100 && !l.match.yutaScene; t++) l.advance();
      if (!l.match.yutaScene) throw Error("Domain starter did not connect");
      window.domainStart.remaining = a.yuta.manifest.remaining;
    }, full);
    for (const tick of [84, 164, 268, 354, 414, 493, 530]) {
      await page.evaluate((tick) => {
        const l = window.arenaLab;
        for (let t = 0; t < 800 && l.match.yutaScene?.tick < tick; t++)
          l.advance();
        if (l.match.yutaScene?.tick !== tick)
          throw Error("Missing choreography beat");
      }, tick);
      if (full) await shot(page, `domain-${tick}`);
    }
    domains[full ? "full" : "base"] = await page.evaluate(() => {
      const l = window.arenaLab;
      for (let t = 0; t < 300 && l.match.yutaScene; t++) l.advance();
      return {
        damage: window.domainStart.health - l.match.fighters[1].health,
        remaining: l.match.fighters[0].yuta.manifest.remaining,
        previousRemaining: window.domainStart.remaining,
        scene: !!l.match.yutaScene,
        states: l.match.fighters.map((f) => f.state),
      };
    });
    expect(domains[full ? "full" : "base"].scene).toBe(false);
    expect(domains[full ? "full" : "base"].states).not.toContain("grabbed");
  }
  expect(domains.full.damage).toBe(domains.base.damage);
  expect(domains.full.damage).toBe(386);
  expect(domains.full.remaining).toBe(domains.full.previousRemaining);
  await page.evaluate(() => {
    window.fullInit();
    window.arenaLab.match.fighters[0].attack("yutaDomain");
  });
  await record(page, "new-domain", 760);
  const whiff = await page.evaluate(() => {
    window.fullInit(650);
    const l = window.arenaLab,
      b = l.match.fighters[1],
      health = b.health;
    l.match.fighters[0].attack("yutaDomain");
    l.advance(140);
    return { damage: health - b.health, scene: !!l.match.yutaScene };
  });
  expect(whiff).toEqual({ damage: 0, scene: false });
  const expiry = await page.evaluate(() => {
    window.fullInit();
    const l = window.arenaLab,
      a = l.match.fighters[0];
    l.advance(721, undefined, 60);
    return {
      remaining: a.yuta.manifest.remaining,
      phase: a.yuta.rika.phase,
      exhaustion: a.yuta.manifest.exhaustion,
      states: l.match.fighters.map((f) => f.state),
    };
  });
  expect(expiry.remaining).toBe(0);
  expect(expiry.exhaustion).toBeGreaterThan(0);
  expect(expiry.states).not.toContain("grabbed");
  expect(errors).toEqual([]);
  writeFileSync(
    `${out}/browser-validation.json`,
    JSON.stringify(
      { normals, specials, pressure, domains, whiff, expiry, errors },
      null,
      2,
    ),
  );
});
test("Undertown stays the main area and uses two spaced physical impacts for rare surface visits", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await lab(page);
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("undertown", "samurai", "samurai");
    l.match.arena.mode = "caotico";
    l.match.arena.nextEventAt = 1e9;
    window.gateStrike = () => {
      const [a, b] = l.match.fighters;
      a.x = 1080;
      b.x = 1180;
      a.y = b.y = 580;
      a.vx = a.vy = b.vx = b.vy = 0;
      a.setState("idle");
      b.setState("idle");
      b.stun = 0;
      b.combo = 0;
      b.health = 1000;
      a.facing = 1;
      b.facing = -1;
      if (!a.attack("stand_heavy")) throw Error("Gate attack rejected");
      l.advance(90, undefined, 10);
    };
  });
  await shot(page, "undertown-residency");
  const early = await page.evaluate(() => {
    window.gateStrike();
    const s = window.arenaLab.match.arena.ben;
    return { area: s.area, charges: s.accessCharges, lift: !!s.lift };
  });
  expect(early).toEqual({ area: "market", charges: 0, lift: false });
  await page.evaluate(() => window.arenaLab.advance(2750, undefined, 120));
  const first = await page.evaluate(() => {
    window.gateStrike();
    const s = window.arenaLab.match.arena.ben;
    return {
      area: s.area,
      charges: s.accessCharges,
      lift: !!s.lift,
      age: s.areaAge,
    };
  });
  expect(first.area).toBe("market");
  expect(first.charges).toBe(1);
  expect(first.lift).toBe(false);
  await shot(page, "undertown-one-lock");
  await page.evaluate(() => window.arenaLab.advance(250, undefined, 60));
  const ascent = await page.evaluate(() => {
    window.gateStrike();
    const s = window.arenaLab.match.arena.ben;
    return { area: s.area, lift: s.lift?.to };
  });
  expect(ascent.lift).toBe("smoothy");
  await shot(page, "undertown-ascent");
  await page.evaluate(() => window.arenaLab.advance(170, undefined, 20));
  await shot(page, "smoothy-rare-visit");
  const tooSoon = await page.evaluate(() => {
    window.gateStrike();
    return !!window.arenaLab.match.arena.ben.lift;
  });
  expect(tooSoon).toBe(false);
  await page.evaluate(() => window.arenaLab.advance(500, undefined, 60));
  const returnTo = await page.evaluate(() => {
    window.gateStrike();
    return window.arenaLab.match.arena.ben.lift?.to;
  });
  expect(returnTo).toBe("market");
  await page.evaluate(() => window.arenaLab.advance(170, undefined, 20));
  await shot(page, "undertown-return");
  const residency = await page.evaluate(() => {
    const s = window.arenaLab.match.arena.ben;
    return { area: s.area, cooldown: s.cooldown, age: s.areaAge };
  });
  expect(residency.area).toBe("market");
  expect(residency.cooldown).toBeGreaterThan(3400);
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.benEvent("cargo-cart");
    l.advance(165, undefined, 10);
  });
  await shot(page, "undertown-smaller-cargo");
  expect(errors).toEqual([]);
  writeFileSync(
    `${out}/undertown-browser.json`,
    JSON.stringify(
      { early, first, ascent, tooSoon, returnTo, residency, errors },
      null,
      2,
    ),
  );
});

