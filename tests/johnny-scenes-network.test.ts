import { johnnyScene, johnnyExpected } from "../src/engine/johnny-scenes";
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
  it.each(["relay", "super"] as const)(
    "replicates %s choreography, QTE grades, impacts and cleanup over two sockets",
    async (mode) => {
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
            (await s.timeout(1500).emitWithAck("room:select", { character }))
              .ok,
          ).toBe(true);
          await s.timeout(1500).emitWithAck("room:confirm", {});
          await s.timeout(1500).emitWithAck("room:ready", { ready: true });
        }
        const starts = players.map(
          (s) =>
            new Promise<StartPacket>((resolve) =>
              s.once("match:start", resolve),
            ),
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
        m.fighters[1].x = 510;
        a.health = 700;
        a.meter = 100;
        a.johnny!.nails = 4;
        const syncs = players.map(
          (s) =>
            new Promise<StartPacket>((resolve) =>
              s.once("match:start", resolve),
            ),
        );
        await host
          .timeout(1500)
          .emitWithAck("match:sync", { matchId: room.matchId });
        const copies = (await Promise.all(syncs)).map((p) => restore(p.state));
        let began = false;
        const impacts = new Set<string>();
        for (let tick = 1; tick <= 700; tick++) {
          if (tick % 10 === 0)
            await new Promise((resolve) => setTimeout(resolve, 100));
          const frame: InputFrame = neutral(),
            opponentFrame: InputFrame = neutral(),
            scene = johnnyScene(m);
          if (tick === 1)
            frame.pressed = [mode === "super" ? "ultimate" : "medium"];
          if (a.johnny!.relay.offer && !began)
            frame.pressed = ["light", "medium"];
          if (scene) {
            began = true;
            if (scene.phase === "prompt" && scene.age === 14) {
              const q = johnnyExpected(scene)!;
              frame.pressed = [q.button];
              if (q.direction === "up") frame.up = true;
              if (q.direction === "down") frame.down = true;
              if (q.direction === "forward")
                frame.direction = scene.facing as 1 | -1;
              if (q.direction === "back")
                frame.direction = -scene.facing as 1 | -1;
            }
          }
          const packets = players.map(
            (s) =>
              new Promise<StepPacket>((resolve) =>
                s.once("match:step", resolve),
              ),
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
          for (const h of m.hits)
            if (h.move.startsWith("johnnyScene:")) {
              expect(impacts.has(h.move)).toBe(false);
              impacts.add(h.move);
            }
          if (began && !johnnyScene(m)) break;
        }
        expect(began).toBe(true);
        expect(a.johnny!.relay.last?.reason).toBe("finished");
        expect(impacts.size).toBe(mode === "super" ? 10 : 3);
        expect(m.fighters[1].state).not.toBe("grabbed");
        if (mode === "relay")
          expect(
            a.johnny!.relay.last?.results.every((x) => x === "PERFECT"),
          ).toBe(true);
        copies.forEach((c) => expect(c.fighters[0].johnny).toEqual(a.johnny));
      } finally {
        players.forEach((s) => s.disconnect());
        await app.close();
      }
    },
    45000,
  );
});
