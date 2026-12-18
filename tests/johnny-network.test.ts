import { describe, it, expect } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { ENGINE_VERSION } from "../src/net/version";
import {
  INPUT_DELAY,
  type StartPacket,
  type StepPacket,
} from "../src/net/protocol";
import { neutral, type InputFrame } from "../src/engine/types";
import { restore, snapshot, hashState } from "../src/engine/state";
describe("Johnny through two actual LAN clients", () => {
  it("replicates crawl, short hop, nails, tea and partner state through Socket.IO", async () => {
    const app = createGameServer({ autoTick: false }),
      players: Socket[] = [];
    try {
      await new Promise<void>((resolve) =>
        app.http.listen(0, "127.0.0.1", resolve),
      );
      const port = (app.http.address() as { port: number }).port;
      for (let n = 0; n < 2; n++) {
        const s = io(`http://127.0.0.1:${port}`, {
          transports: ["websocket"],
          forceNew: true,
        });
        players.push(s);
        await new Promise<void>((resolve, reject) => {
          s.once("connect", resolve);
          s.once("connect_error", reject);
        });
      }
      const [host, guest] = players,
        made = await host
          .timeout(1500)
          .emitWithAck("room:create", { version: ENGINE_VERSION });
      expect(
        (
          await guest.timeout(1500).emitWithAck("room:join", {
            code: made.data.room.code,
            version: ENGINE_VERSION,
          })
        ).ok,
      ).toBe(true);
      for (const [s, character] of [
        [host, "johnny"],
        [guest, "samurai"],
      ] as const) {
        expect(
          (await s.timeout(1500).emitWithAck("room:select", { character })).ok,
        ).toBe(true);
        await s.timeout(1500).emitWithAck("room:confirm", {});
        await s.timeout(1500).emitWithAck("room:ready", { ready: true });
      }
      const starts = players.map(
        (s) =>
          new Promise<StartPacket>((resolve) => s.once("match:start", resolve)),
      );
      await host.timeout(1500).emitWithAck("room:start", {});
      await Promise.all(starts);
      const room = app.rooms.rooms.get(made.data.room.code)!,
        m = room.match!,
        a = m.fighters[0];
      m.phase = "fight";
      m.arena.mode = "classico";
      m.rules = { ...m.rules, arenaMode: "classico" };
      m.fighters.forEach((f) => f.setState("idle"));
      a.x = 400;
      m.fighters[1].x = 850;
      a.health = 700;
      a.meter = 100;
      a.johnny!.nails = 4;
      const syncs = players.map(
        (s) =>
          new Promise<StartPacket>((resolve) => s.once("match:start", resolve)),
      );
      await host
        .timeout(1500)
        .emitWithAck("match:sync", { matchId: room.matchId });
      const copies = (await Promise.all(syncs)).map((p) => restore(p.state));
      const seen = new Set<string>();
      const horsePhases = new Set<string>();
      let firstHorseHit = false,
        secondHorseHit = false;
      let lowest = 580;
      for (let tick = 1; tick <= 1100; tick++) {
        // Exercise the real server's input rate limit at a normal client cadence.
        if (tick % 10 === 0)
          await new Promise((resolve) => setTimeout(resolve, 100));
        const frame: InputFrame = neutral();
        const opponentFrame: InputFrame = neutral();
        if (tick === 1 || tick === 4) frame.down = true;
        if (tick === 4) frame.pressed = ["light"];
        if(tick>=5&&tick<65)frame.nailHeld=true;
        if (tick > 90 && tick < 115) frame.direction = 1;
        if (tick === 125) frame.pressed = ["jump"];
        if (tick === 167) frame.pressed = ["light"];
        if ([211, 281, 351].includes(tick)) frame.down = true;
        if ([212, 282, 352].includes(tick)) {
          frame.down = true;
          frame.direction = tick === 212 ? 1 : -1;
        }
        if ([213, 283, 353].includes(tick)) {
          frame.direction = tick === 213 ? 1 : -1;
          frame.pressed = [tick === 353 ? "heavy" : "medium"];
        }
        // Infinite Maze now lasts 109 frames: mount only after its real recovery.
        if (tick === 491 || tick === 494) frame.down = true;
        if (tick === 494) frame.pressed = ["medium"];
        if (tick === 635) frame.pressed = ["light"];
        if (tick >= 650 && tick < 1000 && a.johnny!.horse.phase === "mounted") {
          const enemy = m.fighters[1];
          if (Math.abs(enemy.x - a.x) > 110) opponentFrame.direction = -1;
          else if (!firstHorseHit && ["idle", "walk"].includes(enemy.state)) {
            opponentFrame.pressed = ["light"];
            firstHorseHit = true;
          } else if (
            firstHorseHit &&
            !secondHorseHit &&
            a.johnny!.horse.comboHits === 1 &&
            enemy.canCancel("medium")
          ) {
            opponentFrame.pressed = ["medium"];
            secondHorseHit = true;
          }
        }
        const packets = players.map(
          (s) =>
            new Promise<StepPacket>((resolve) => s.once("match:step", resolve)),
        );
        const inputTick = room.tick + INPUT_DELAY + 1;
        host.emit("match:input", {
          matchId: room.matchId,
          tick: inputTick,
          input: frame,
        });
        guest.emit("match:input", {
          matchId: room.matchId,
          tick: inputTick,
          input: opponentFrame,
        });
        await Promise.all(
          players.map(
            (s) =>
              new Promise<void>((resolve) =>
                s.emit("net:ping", () => resolve()),
              ),
          ),
        );
        expect(room.players.map((p) => p?.accepted)).toEqual([
          inputTick,
          inputTick,
        ]);
        room.nextAt = performance.now() - 1;
        app.rooms.pump();
        const updates = await Promise.all(packets);
        updates.forEach((p, i) => {
          copies[i].step(p.inputs);
          expect(hashState(snapshot(copies[i]))).toBe(p.hash);
          expect(p.hash).toBe(updates[0].hash);
        });
        if (a.state === "attack") seen.add(a.moveId);
        horsePhases.add(a.johnny!.horse.phase);
        lowest = Math.min(lowest, a.y);
      }
      expect(seen.has("johnnyTea")).toBe(true);
      expect(seen.has("stand_light")).toBe(true);
      expect(seen.has("johnnyNailBarrage")).toBe(true);
      expect(seen.has("johnnyWormhole")).toBe(true);
      expect(seen.has("johnnyCrossfire")).toBe(true);
      expect(seen.has("johnnySlowDancer")).toBe(true);
      expect(horsePhases.has("mounted")).toBe(true);
      expect(horsePhases.has("panic")).toBe(true);
      expect(a.johnny!.nails).toBe(6);
      expect(a.johnny!.ammo.spent).toBe(4);
      expect(a.health).toBeLessThan(739);
      expect(a.health).toBeGreaterThan(0);
      expect(580 - lowest).toBeGreaterThan(20);
      expect(580 - lowest).toBeLessThan(55);
      expect(a.johnny!.teaCooldown).toBeGreaterThan(0);
      copies.forEach((c) => expect(c.fighters[0].johnny).toEqual(a.johnny));
    } finally {
      players.forEach((s) => s.disconnect());
      await app.close();
    }
  }, 45000);
});
