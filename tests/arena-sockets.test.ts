import { expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { ENGINE_VERSION } from "../src/net/version";
import { INPUT_DELAY, type StepPacket } from "../src/net/protocol";
import { restore, snapshot, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";
import { arenaIds, createArena } from "../src/engine/arenas";
import { forceArenaEvent, impactAt, isArenaEvent, eventStage, type ArenaEventKind } from "../src/engine/arena-events";
import { benEventOrder, type BenArenaEventKind } from "../src/engine/ben-arena";
import { createBudokaiSeries } from "../src/engine/budokai";

it("replays all nine authored events, terrain, a descent and a fatal ledge fall over two actual Socket.IO connections", async () => {
  const app = createGameServer({ autoTick: false });
  const clients: Socket[] = [];
  try {
    await new Promise<void>(resolve => app.http.listen(0, "127.0.0.1", resolve));
    for (let n = 0; n < 2; n++) {
      const socket = io(`http://127.0.0.1:${(app.http.address() as { port: number }).port}`, { transports: ["websocket"], forceNew: true });
      clients.push(socket);
      await new Promise<void>((resolve, reject) => { socket.once("connect", resolve); socket.once("connect_error", reject); });
    }
    const [host, guest] = clients;
    const made = await host.timeout(1000).emitWithAck("room:create", { version: ENGINE_VERSION });
    await guest.timeout(1000).emitWithAck("room:join", { code: made.data.room.code, version: ENGINE_VERSION });
    for (const [socket, character] of [[host, "asta"], [guest, "goku"]] as const) {
      await socket.timeout(1000).emitWithAck("room:select", { character });
      await socket.timeout(1000).emitWithAck("room:confirm", {});
      await socket.timeout(1000).emitWithAck("room:ready", { ready: true });
    }
    await host.timeout(1000).emitWithAck("room:start", {});
    const room = app.rooms.rooms.get(made.data.room.code)!, match = room.match!;
    match.phase = "fight";
    // Test starts from an authoritative checkpoint, before the environmental event.
    const extraBen = [...benEventOrder.market, ...benEventOrder.smoothy];
    const extraEnies = ["concentrated-salvo"] as const;
    const extraCafe = ["ccg-raid", "cafe-rattle", "cafe-intervention"] as const;
    const extraUchiha = ["roof-collapse", "masonry-fall"] as const;
    const extraGod = ["cliff-rockfall", "pier-collapse", "naval-cannon", "cargo-roll", "deck-collapse", "valley-collapse"] as const;
    for (const stage of [...arenaIds, "enies-descent", "clover-fall", "ben-lift", "ben-return", "ben-first-call", "ben-first-call-classic", "dojo-rooms", "cargo-cross", "anteiku-entry", "anteiku-return", "uchiha-attack", "god-port", "god-board", "god-hatch", "god-return", "god-timber", ...extraGod, ...extraUchiha, ...extraBen, ...extraCafe, ...extraEnies] as const) {
      const id = stage.startsWith("god-") || (extraGod as readonly string[]).includes(stage) ? "godvalley" : stage === "uchiha-attack" || (extraUchiha as readonly string[]).includes(stage) ? "uchiha" : stage.startsWith("anteiku-") || (extraCafe as readonly string[]).includes(stage) ? "anteiku" : stage === "enies-descent" || (extraEnies as readonly string[]).includes(stage) ? "enies" : stage === "clover-fall" ? "clover" : stage === "dojo-rooms" ? "dojo" : stage.startsWith("ben-") || stage === "cargo-cross" || extraBen.includes(stage as BenArenaEventKind) ? "undertown" : stage as typeof arenaIds[number];
      match.phase = "fight";
      // Each scenario starts a fresh round checkpoint; the shared 99-second clock
      // must not expire cumulatively while replaying many independent arenas.
      match.timer = 99 * 60; match.wins = [0, 0]; match.phaseFrames = 0;
      match.arena = createArena(id, stage === "ben-first-call-classic" ? "classico" : "interativo");
      match.rules.arenaMode = match.arena.mode;
      match.budokaiSeries = id === "budokai" ? createBudokaiSeries() : undefined;
      for (const f of match.fighters) { f.health = 1000; f.y = 580; f.vx = f.vy = 0; f.stun = 0; f.setState("idle"); }
      match.fighters[0].x = stage === "clover-fall" ? 90 : 400;
      match.fighters[1].x = 880;
      let duration = 135;
      if (stage.startsWith("god-")) {
        match.arena.god!.area = stage === "god-port" ? "island" : stage === "god-board" || stage === "god-timber" ? "port" : stage === "god-hatch" ? "deck" : "hold";
        match.arena.level = stage === "god-port" ? 0 : 1;
        match.fighters[0].x = stage === "god-timber" ? 320 : stage === "god-hatch" ? 1040 : stage === "god-return" ? 1110 : 1160;
        if (stage !== "god-timber") { match.fighters[1].x = match.fighters[0].x; match.fighters[0].x -= 85; }
        else match.fighters[1].x = 800;
        match.arena.nextEventAt = 1e6; duration = stage === "god-timber" ? 190 : 150;
      } else if (stage === "uchiha-attack") {
        match.fighters[0].x = 1090; match.fighters[1].x = 1240; match.arena.nextEventAt = 1e6; duration = 160;
      } else if (stage === "anteiku-entry" || stage === "anteiku-return") {
        match.arena.anteiku!.area = stage === "anteiku-entry" ? "street" : "cafe";
        match.fighters[1].x = stage === "anteiku-entry" ? 425 : 1225;
        match.fighters[0].x = match.fighters[1].x - 85; duration = 145;
      } else if (stage.startsWith("ben-first-call")) {
        match.fighters[0].x = 1150; match.fighters[1].x = 1240; duration = 240;
      } else if (stage === "ben-lift") {
        match.arena.ben!.supports = 3; match.arena.ben!.exposed = true;
        Object.assign(match.arena.ben!, { areaAge: 4000, accessCharges: 1, chargeUntil: 4900, lastChargeAt: 3500 });
        match.fighters[0].x = 1060; match.fighters[1].x = 1130; duration = 240;
      } else if (stage === "ben-return") {
        match.arena.ben!.area = "smoothy"; match.arena.ben!.used = true;
        match.arena.ben!.areaAge = 480;
        match.fighters[0].x = 1070; match.fighters[1].x = 1160; duration = 230;
      } else if (stage === "dojo-rooms") {
        match.fighters[0].x = 1060; match.fighters[1].x = 1140; duration = 130;
      } else if (stage === "cargo-cross") {
        forceArenaEvent(match.arena, "primary", "cargo-cart");
        if (!isArenaEvent(match.arena.hazard)) throw Error("vehicle"); match.arena.hazard.vehicleCross = true; duration = 370;
      } else if (stage !== "clover-fall") {
        if ((extraGod as readonly string[]).includes(stage)) { match.arena.god!.area = stage === "valley-collapse" ? "island" : stage === "naval-cannon" || stage === "deck-collapse" ? "deck" : "port"; match.arena.level = match.arena.god!.area === "island" ? 0 : 1; }
        if (extraBen.includes(stage as BenArenaEventKind)) match.arena.ben!.area = benEventOrder.smoothy.includes(stage as BenArenaEventKind) ? "smoothy" : "market";
        if ((extraCafe as readonly string[]).includes(stage)) match.arena.anteiku!.area = stage === "ccg-raid" ? "street" : "cafe";
        forceArenaEvent(match.arena, stage === "enies-descent" ? "transformation" : "primary", extraBen.includes(stage as BenArenaEventKind) || (extraCafe as readonly string[]).includes(stage) || (extraEnies as readonly string[]).includes(stage) || (extraUchiha as readonly string[]).includes(stage) || (extraGod as readonly string[]).includes(stage) ? stage as ArenaEventKind : undefined);
        const event = match.arena.hazard;
        if (!isArenaEvent(event)) throw Error("Missing event");
        match.fighters[0].x = event.x;
        duration = impactAt(match.arena, event) + (stage === "enies-descent" ? 160 : 270);
        if ((extraGod as readonly string[]).includes(stage)) duration = impactAt(match.arena, event) + 110;
        if (extraBen.includes(stage as BenArenaEventKind)) {
          event.vehicleCross = false;
          event.age = impactAt(match.arena, event) - 8; event.stage = eventStage(match.arena, event).stage; event.ticks = 8; duration = 64;
          if (["cargo-cart", "delivery-cart"].includes(stage)) duration = 190;
        }
      }
      const mirrors = clients.map(() => restore(snapshot(match)));
      for (let n = 0; n < duration; n++) {
        // Respect the production input flood limit while retaining actual transport delivery.
        await new Promise(resolve => setTimeout(resolve, 10));
        const packets = clients.map(socket => new Promise<StepPacket>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`Missing ${stage} step ${n}`)), 3000);
          socket.once("match:step", packet => { clearTimeout(timer); resolve(packet); });
        }));
        const tick = room.tick + INPUT_DELAY + 1;
        const recoilRoute = ["ben-lift", "ben-return", "dojo-rooms", "anteiku-entry", "anteiku-return"].includes(stage) || stage.startsWith("ben-first-call") || stage.startsWith("god-") && stage !== "god-timber";
        clients.forEach((socket, seat) => socket.emit("match:input", { matchId: room.matchId, tick, input: seat === 0 && (recoilRoute && n === 0 || ["uchiha-attack","god-timber"].includes(stage) && n % 50 === 0) ? { ...neutral(), pressed: ["heavy"] } : neutral() }));
        await Promise.all(clients.map(socket => new Promise<void>(resolve => socket.emit("net:ping", resolve))));
        room.nextAt = performance.now() - 1; app.rooms.pump();
        const steps = await Promise.all(packets);
        for (let seat = 0; seat < 2; seat++) {
          mirrors[seat].step(steps[seat].inputs);
          expect(hashState(snapshot(mirrors[seat])), `${stage} tick ${n}`).toBe(steps[seat].hash);
        }
        if (stage === "clover-fall" && match.arena.ringOutSeat !== undefined) break;
      }
      if (stage === "enies-descent" || (extraEnies as readonly string[]).includes(stage)) expect(match.arena.level).toBe(1);
      else if (stage.startsWith("ben-first-call")) expect(match.arena.ben!.area).toBe("market");
      else if (stage === "ben-lift") expect(match.arena.ben!.area).toBe("smoothy");
      else if (stage === "ben-return") expect(match.arena.ben!.area).toBe("market");
      else if (stage === "dojo-rooms") expect(match.arena.dojo!.room).toBe("veranda");
      else if (stage === "anteiku-entry") expect(match.arena.anteiku!.area).toBe("cafe");
      else if (stage === "anteiku-return") expect(match.arena.anteiku!.area).toBe("street");
      else if (stage === "uchiha-attack") expect(match.arena.uchiha!.objects.some(o => o.health < o.maximum)).toBe(true);
      else if (stage === "roof-collapse") expect(match.arena.uchiha!.roofBroken).toBe(true);
      else if (stage === "god-port" || stage === "pier-collapse") expect(match.arena.god!.area).toBe("port");
      else if (stage === "god-board" || stage === "god-return") expect(match.arena.god!.area).toBe("deck");
      else if (stage === "god-hatch" || stage === "deck-collapse") expect(match.arena.god!.area).toBe("hold");
      else if (stage === "god-timber") expect(match.arena.god!.objects.port.some(o => o.kind === "pier" && o.health < o.maximum)).toBe(true);
      else if (stage === "valley-collapse") expect(match.arena.god!.catastrophe).toBe(true);
      else if (stage === "clover-fall") {
        expect(match.fighters[0].health).toBe(0); expect(match.phase).toBe("roundEnd");
        expect(match.arena.ringOutSeat).toBe(0); expect(match.fighters[0].y).toBeGreaterThan(920);
        expect(mirrors.every(m => m.fighters[0].health === 0 && m.phase === "roundEnd")).toBe(true);
      }
    }
  } finally {
    clients.forEach(socket => socket.disconnect()); await app.close();
  }
}, 270000);
