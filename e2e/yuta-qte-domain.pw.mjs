import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const out =
  process.env.MSFD_YUTA_QTE_EVIDENCE_DIR ??
  "docs/characters/yuta/evidence/yuta31";
mkdirSync(out, { recursive: true });
const shot = async (page, name) => {
  const d = await page
    .locator("canvas")
    .first()
    .evaluate((c) => c.toDataURL());
  writeFileSync(`${out}/${name}.png`, Buffer.from(d.split(",")[1], "base64"));
};
test("real renderer: confirmed grabs, all relay families, misses, manifestation and domain", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./art/arenas.html", { waitUntil: "domcontentloaded" });
  const canvas = page.locator("canvas").first();
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 120000,
  });
  await page.evaluate(() => window.arenaLab.pause());
  await page.evaluate(() => {
    window.relayInit = (route) => {
      const l = window.arenaLab;
      l.reset("dojo", "yuta", "samurai");
      l.match.arena.mode = "classico";
      const [a, b] = l.match.fighters;
      a.x = 550;
      b.x = 665;
      a.meter = 100;
      a.yuta.relay.resource = 100;
      const grab = ["capture", "catapult", "rikaSpeech"].includes(route);
      a.attack(
        grab
          ? "yutaRikaGrab"
          : route === "spatial"
            ? "yutaThinIce"
            : route === "speech"
              ? "yutaCursedSpeech"
              : "yutaRisingCut",
      );
      for (let i = 0; i < 90 && (!a.yuta.relay.offer || l.match.hitstop); i++)
        l.advance();
      if (!a.yuta.relay.offer) throw Error("Starter did not confirm: " + route);
      if (route === "aerial") a.yuta.rika.x = -1300;
      l.advance(1, {
        direction:
          route === "total" || route === "rikaSpeech"
            ? -1
            : route === "aerial"
              ? 1
              : 0,
        up: route === "catapult",
        down: false,
        pressed: ["light", "medium"],
      });
      if (!l.match.yutaRelayScene) throw Error("No cinematic " + route);
    };
    window.relayAuto = (branch = "heavy") => {
      const l = window.arenaLab,
        a = l.match.fighters[0],
        q = a.yuta.relay.qte,
        input = { direction: 0, down: false, pressed: [] };
      if (
        l.match.yutaRelayScene?.phase === "prompt" &&
        q.age >= Math.floor(q.steps[q.index].duration / 2)
      ) {
        const s = q.steps[q.index];
        input.pressed = [s.options ? (s.options.some(o=>o.button===branch)?branch:s.options[0].button) : s.button];
        input.up = s.direction === "up";
        input.down = s.direction === "down";
        if (s.direction === "forward") input.direction = a.facing;
        if (s.direction === "back") input.direction = -a.facing;
      }
      l.advance(1, input);
    };
  });
  const results = {}; console.log("renderer ready");
  for (const route of [
    "capture",
    "dance",
    "catapult",
    "speech",
    "spatial",
    "total",
    "aerial",
    "rikaSpeech",
  ]) {
    console.log("route",route); await page.evaluate((route) => window.relayInit(route), route);
    await page.evaluate(() => {
      for(let entry=0;entry<40 && window.arenaLab.match.yutaRelayScene?.phase === "entry";entry++)
        window.arenaLab.advance();
      window.arenaLab.advance(6);
    });
    await shot(page, `${route}-prompt`);
    for (const [index, at] of route === "catapult"
      ? [
          [0, 27],
          [0, 42],
          [1, 18],
          [3, 24],
          [5, 34],
        ]
      : [
          [0, 25],
          [1, 26],
          [2, 30],
        ]) {
      await page.evaluate(
        ({ index, at }) => {
          const l = window.arenaLab;
          for (let i = 0; i < 600 && l.match.yutaRelayScene; i++) {
            const s = l.match.yutaRelayScene,
              q = l.match.fighters[0].yuta.relay.qte;
            if (q.index === index && s.phase === "action" && s.age >= at) break;
            window.relayAuto();
          }
        },
        { index, at },
      );
      await shot(page, `${route}-stage${index}-${at}`);
    }
    results[route] = await page.evaluate(() => {
      const l = window.arenaLab;
      for (let i = 0; i < 750 && l.match.yutaRelayScene; i++)
        window.relayAuto();
      return {
        report: l.match.fighters[0].yuta.relay.lastCinematic,
        state: l.match.fighters.map((f) => f.state),
        health: l.match.fighters.map((f) => f.health),
        round: l.match.round,
      };
    });
    expect(results[route].report.reason).toBe("finished");
    expect(
      results[route].report.results.every((r) => r.grade === "PERFECT"),
    ).toBe(true);
    expect(results[route].state).not.toContain("grabbed");
  }
  await page.evaluate(() => {
    window.relayInit("capture");
    const l = window.arenaLab;
    while (l.match.yutaRelayScene.phase !== "prompt") l.advance();
    l.advance(5);
    l.advance(1, { direction: 0, down: false, pressed: ["light"] });
  });
  await shot(page, "miss-no-failed-stage-damage");
  const miss = await page.evaluate(() => {
    const l = window.arenaLab;
    for (let i = 0; i < 25; i++) l.advance();
    return l.match.fighters[0].yuta.relay.lastCinematic;
  });
  expect(miss.reason).toBe("miss");
  expect(miss.damage).toBe(0);
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.reset("dojo", "yuta", "samurai");
    l.match.arena.mode = "classico";
    const [a, b] = l.match.fighters;
    a.x = 550;
    b.x = 665;
    a.yuta.relay.resource = 100;
    a.attack("yutaManifest");
    l.advance(35);
  });
  await shot(page, "manifestation-ring");
  await page.evaluate(() => {
    const l = window.arenaLab;
    l.advance(70);
    l.match.fighters[0].meter = 100;
    l.advance(1, { direction: 0, down: false, pressed: ["ultimate"] });
    l.advance(24);
  });
  await shot(page, "domain-startup-range");
  await page.evaluate(() => {
    const l = window.arenaLab;
    for (let i = 0; i < 60 && !l.match.yutaScene; i++) l.advance();
  });
  for (const [name, tick] of [
    ["domain-barrier", 35],
    ["domain-katana", 119],
    ["domain-rika", 191],
    ["domain-melee", 250],
    ["domain-aerial", 283],
    ["domain-joint", 337],
    ["domain-thin-ice", 362],
    ["domain-speech", 390],
    ["domain-dhruv", 414],
    ["domain-restraint", 450],
    ["jacobs-ladder", 505],
    ["domain-return", 575],
  ]) {
    await page.evaluate((t) => {
      const l = window.arenaLab;
      while (l.match.yutaScene && l.match.yutaScene.tick < t) l.advance();
    }, tick);
    await shot(page, name);
  }
  await page.evaluate(() => window.arenaLab.advance(100));
  await page.evaluate(() => {
    window.relayInit("catapult");
    const rec = new MediaRecorder(
        document.querySelector("canvas").captureStream(30),
        { mimeType: "video/webm;codecs=vp8" },
      ),
      chunks = [];
    window.record31 = { rec, chunks, times: [] };
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();
  });
  await page.evaluate(async () => {
    for (let i = 0; i < 620; i++) {
      const t = performance.now();
      window.relayAuto();
      window.record31.times.push(performance.now() - t);
      await new Promise(requestAnimationFrame);
    }
  });
  const recording = await page.evaluate(async () => {
    const { rec, chunks, times } = window.record31;
    await new Promise((resolve) => {
      rec.onstop = resolve;
      rec.stop();
    });
    const bytes = new Uint8Array(
      await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
    );
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return { video: btoa(s), times: times.sort((a, b) => a - b) };
  });
  writeFileSync(
    `${out}/rika-launches-yuta.webm`,
    Buffer.from(recording.video, "base64"),
  );
  writeFileSync(
    `${out}/validation.json`,
    JSON.stringify(
      {
        results,
        miss,
        errors,
        renderMs: {
          median: recording.times[310],
          p95: recording.times[589],
          max: recording.times.at(-1),
        },
      },
      null,
      2,
    ),
  );
  await page.evaluate(()=>{const l=window.arenaLab;l.reset('dojo','yuta','samurai');l.match.arena.mode='classico';const[a,b]=l.match.fighters;a.x=550;b.x=665;a.meter=100;const rec=new MediaRecorder(document.querySelector('canvas').captureStream(30),{mimeType:'video/webm;codecs=vp8'}),chunks=[];window.domainRecording31={rec,chunks};rec.ondataavailable=e=>chunks.push(e.data);rec.start();l.advance(1,{direction:0,down:false,pressed:['ultimate']});});
  await page.evaluate(async()=>{for(let i=0;i<800;i++){window.arenaLab.advance();await new Promise(requestAnimationFrame);}});
  const domainVideo=await page.evaluate(async()=>{const{rec,chunks}=window.domainRecording31;await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);});writeFileSync(`${out}/domain-eight-acts.webm`,Buffer.from(domainVideo,'base64'));
  expect(errors).toEqual([]);
});
test("actual keyboard and USB-equivalent gamepad enter and complete QTEs", async ({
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
  };
  const starter = async () => {
    await press("s");
    await page.keyboard.down("d");
    await press("k");
    await page.keyboard.up("d");
    await expect(c).toHaveAttribute("data-relay-partner", "rika");
  };
  await approach();
  await starter();
  await page.keyboard.down("j");
  await page.keyboard.down("k");
  await page.waitForTimeout(35);
  await page.keyboard.up("j");
  await page.keyboard.up("k");
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(
      () => {
        const d = document.querySelector("canvas").dataset;
        return (
          d.relayScene === "prompt" &&
          Number(d.qteAge) >= 3 &&
          Number(d.qteAge) < 17
        );
      },
      {},
      { timeout: 8000 },
    );
    const d = await c.evaluate((c) => ({ ...c.dataset }));
    const direction =
      d.qteDirection === "up"
        ? "w"
        : d.qteDirection === "down"
          ? "s"
          : d.qteDirection === "forward"
            ? "d"
            : d.qteDirection === "back"
              ? "a"
              : null;
    if (direction) await page.keyboard.down(direction);
    await press({ light: "j", medium: "k", heavy: "l" }[d.qteButton]);
    if (direction) await page.keyboard.up(direction);
    await page.waitForTimeout(80);
  }
  await expect(c).toHaveAttribute("data-relay-scene", "release");
  await shot(page, "keyboard-relay-finisher");
  await page.waitForTimeout(700);
  await approach();
  await starter();
  await page.evaluate(() => {
    window.pad31 = {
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
      value: () => [window.pad31],
    });
  });
  await page.waitForTimeout(50);
  const pad = async (indices) => {
    await page.evaluate((indices) => {
      for (const i of indices)
        window.pad31.buttons[i] = { pressed: true, touched: true, value: 1 };
    }, indices);
    await page.waitForTimeout(40);
    await page.evaluate((indices) => {
      for (const i of indices)
        window.pad31.buttons[i] = { pressed: false, touched: false, value: 0 };
    }, indices);
  };
  await pad([0, 2]);
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(
      () => {
        const d = document.querySelector("canvas").dataset;
        return (
          d.relayScene === "prompt" &&
          Number(d.qteAge) >= 3 &&
          Number(d.qteAge) < 17
        );
      },
      {},
      { timeout: 8000 },
    );
    await shot(page, `gamepad-prompt-${i}`);
    const d = await c.evaluate((c) => ({ ...c.dataset }));
    const indices = [{ light: 0, medium: 2, heavy: 3 }[d.qteButton]];
    if (d.qteDirection === "up") indices.push(12);
    if (d.qteDirection === "down") indices.push(13);
    if (d.qteDirection === "forward") indices.push(15);
    await pad(indices);
    await page.waitForTimeout(80);
  }
  await expect(c).toHaveAttribute("data-relay-scene", "release");
  await shot(page, "gamepad-relay-finisher");
});
