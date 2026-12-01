import { describe, it, expect } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { neutral } from "../src/engine/types";
import { restore, snapshot, hashState } from "../src/engine/state";
import { ENGINE_VERSION } from "../src/net/version";
import {
  INPUT_DELAY,
  type StartPacket,
  type StepPacket,
} from "../src/net/protocol";
import { yutaFollowUp } from "../src/engine/yuta-specials";

describe("Yuta through two actual Socket.IO clients", () => {
  it("replicates copied memory, Rika, shikigami paths and manually continued katana strikes", async () => {
    const app = createGameServer({ autoTick: false }),
      players: Socket[] = [];
    try {
      await new Promise<void>((resolve) =>
        app.http.listen(0, "127.0.0.1", resolve),
      );
      const port = (app.http.address() as { port: number }).port;
      for (let i = 0; i < 2; i++) {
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
          await guest
            .timeout(1500)
            .emitWithAck("room:join", {
              code: made.data.room.code,
              version: ENGINE_VERSION,
            })
        ).ok,
      ).toBe(true);
      for (const [s, character] of [
        [host, "yuta"],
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
        [a, b] = m.fighters;
      m.phase = "fight";
      m.arena.mode = "classico";
      m.rules = { ...m.rules, arenaMode: "classico" };
      a.setState("idle");
      b.setState("idle");
      a.x = 500;
      b.x = 640;
      a.meter = 100;
      const checkpoints = players.map(
        (s) =>
          new Promise<StartPacket>((resolve) => s.once("match:start", resolve)),
      );
      await host
        .timeout(1500)
        .emitWithAck("match:sync", { matchId: room.matchId });
      const copies = (await Promise.all(checkpoints)).map((p) =>
          restore(p.state),
        ),
        moves = new Set<string>(),
        followed = new Set<string>();
      let routes = false,
        memory = false,
        cooperation = false;
      for (let tick = 1; tick <= 420; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 14));
        const packets = players.map(
            (s) =>
              new Promise<StepPacket>((resolve) =>
                s.once("match:step", resolve),
              ),
          ),
          frame = neutral();
        if ([1, 35, 38, 170, 300].includes(tick)) frame.down = true;
        if (tick === 3) {
          frame.direction = -1;
          frame.pressed = ["medium"];
        }
        if (tick === 38) frame.pressed = ["light"];
        if (tick === 172) {
          frame.direction = -1;
          frame.pressed = ["heavy"];
        }
        if (tick === 302) {
          frame.direction = 1;
          frame.pressed = ["light"];
        }
        const follow = !m.hitstop && yutaFollowUp(a);
        if (follow && !followed.has(follow.id)) {
          frame.pressed = [follow.button];
          followed.add(follow.id);
        }
        const inputTick = room.tick + INPUT_DELAY + 1;
        host.emit("match:input", {
          matchId: room.matchId,
          tick: inputTick,
          input: frame,
        });
        guest.emit("match:input", {
          matchId: room.matchId,
          tick: inputTick,
          input: neutral(),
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
        const steps = await Promise.all(packets);
        steps.forEach((p, seat) => {
          copies[seat].step(p.inputs);
          expect(hashState(snapshot(copies[seat]))).toBe(p.hash);
          expect(p.hash).toBe(steps[0].hash);
        });
        if (a.state === "attack") moves.add(a.moveId);
        routes ||= a.yuta!.copy.routes.length === 2;
        memory ||= a.yuta!.copy.last === "sky" && a.yuta!.copy.ready > 0;
        cooperation ||= a.yuta!.rika.context === "sky";
      }
      expect({ routes, memory, cooperation }).toEqual({
        routes: true,
        memory: true,
        cooperation: true,
      });
      for (const id of [
        "yutaThinIce",
        "yutaRikaPunch",
        "yutaDhruv",
        "yutaCursedRush",
        "yutaRushReturn",
        "yutaRushFinish",
      ])
        expect(moves.has(id), id).toBe(true);
      expect(a.yuta!.copy.routes).toHaveLength(0);
      expect(a.yuta!.rika.phase).toBe("hidden");
    } finally {
      players.forEach((s) => s.disconnect());
      await app.close();
    }
  }, 45000);
});
