import { it, expect } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { ENGINE_VERSION } from "../src/net/version";
import { INPUT_DELAY, type StepPacket } from "../src/net/protocol";
import { snapshot, restore, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";

it("two real Socket.IO clients replay first defeat, spirit departure, equalizer, Shenlong and return identically", async () => {
  const app = createGameServer({ autoTick: false }),
    clients: Socket[] = [];
  try {
    await new Promise<void>((resolve) =>
      app.http.listen(0, "127.0.0.1", resolve),
    );
    for (let n = 0; n < 2; n++) {
      const socket = io(
        `http://127.0.0.1:${(app.http.address() as { port: number }).port}`,
        { transports: ["websocket"], forceNew: true },
      );
      clients.push(socket);
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", resolve);
        socket.once("connect_error", reject);
      });
    }
    const [host, guest] = clients,
      made = await host
        .timeout(2000)
        .emitWithAck("room:create", { version: ENGINE_VERSION });
    const joined = await guest
      .timeout(2000)
      .emitWithAck("room:join", {
        code: made.data.room.code,
        version: ENGINE_VERSION,
      });
    await host
      .timeout(2000)
      .emitWithAck("room:arena", { id: "budokai", mode: "caotico" });
    for (const [socket, character] of [
      [host, "goku"],
      [guest, "samurai"],
    ] as const) {
      await socket.timeout(2000).emitWithAck("room:select", { character });
      await socket.timeout(2000).emitWithAck("room:confirm", {});
      await socket.timeout(2000).emitWithAck("room:ready", { ready: true });
    }
    await host.timeout(2000).emitWithAck("room:start", {});
    const room = app.rooms.rooms.get(made.data.room.code)!,
      m = room.match!;
    m.phase = "fight";
    const seen = new Set<string>();
    for (const [loser, duration] of [
      [1, 560],
      [0, 920],
    ]) {
      // An authoritative pre-KO checkpoint isolates progression from character balance.
      m.fighters[loser].health = 0;
      const mirrors = clients.map(() => restore(snapshot(m)));
      for (let n = 0; n < duration; n++) {
        if (loser === 1 && n === 220) {
          const frozen = hashState(snapshot(m)),
            oldEpoch = room.matchId;
          clients[1].disconnect();
          for (
            let tries = 0;
            tries < 50 && room.status !== "reconnecting";
            tries++
          )
            await new Promise((resolve) => setTimeout(resolve, 5));
          expect(room.status).toBe("reconnecting");
          app.rooms.pump();
          expect(hashState(snapshot(m))).toBe(frozen);
          const replacement = io(
            `http://127.0.0.1:${(app.http.address() as { port: number }).port}`,
            { transports: ["websocket"], forceNew: true },
          );
          clients[1] = replacement;
          await new Promise<void>((resolve, reject) => {
            replacement.once("connect", resolve);
            replacement.once("connect_error", reject);
          });
          const resumed = await replacement
            .timeout(2000)
            .emitWithAck("room:resume", {
              code: made.data.room.code,
              token: joined.data.token,
              version: ENGINE_VERSION,
            });
          expect(resumed.ok).toBe(true);
          expect(room.status).toBe("playing");
          expect(room.matchId).not.toBe(oldEpoch);
          expect(hashState(snapshot(m))).toBe(frozen);
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
        const packets = clients.map(
          (socket) =>
            new Promise<StepPacket>((resolve, reject) => {
              const timer = setTimeout(
                () => reject(Error(`Missing round ${m.round} tick ${n}`)),
                3000,
              );
              socket.once("match:step", (packet) => {
                clearTimeout(timer);
                resolve(packet);
              });
            }),
        );
        const tick = room.tick + INPUT_DELAY + 1;
        clients.forEach((socket) =>
          socket.emit("match:input", {
            matchId: room.matchId,
            tick,
            input: neutral(),
          }),
        );
        await Promise.all(
          clients.map(
            (socket) =>
              new Promise<void>((resolve) => socket.emit("net:ping", resolve)),
          ),
        );
        room.nextAt = performance.now() - 1;
        app.rooms.pump();
        const delivered = await Promise.all(packets);
        for (let seat = 0; seat < 2; seat++) {
          mirrors[seat].step(delivered[seat].inputs);
          expect(
            hashState(snapshot(mirrors[seat])),
            `round ${m.round}, ${n}`,
          ).toBe(delivered[seat].hash);
        }
        seen.add(m.arena.budokai!.sequence?.kind ?? m.arena.budokai!.area);
      }
      expect(m.arena.budokai?.area).toBe(loser === 1 ? "snake" : "tournament");
      expect(m.wins).toEqual(loser === 1 ? [1, 0] : [1, 1]);
    }
    expect([...seen]).toEqual(
      expect.arrayContaining([
        "departure",
        "snake",
        "wish",
        "return",
        "tournament",
      ]),
    );
    expect(m.phase).toBe("fight");
    expect(m.round).toBe(3);
    expect(m.budokaiSeries).toMatchObject({ used: true, returned: true });
    m.phase = "finished";
    m.wins = [2, 1];
    room.nextAt = performance.now() - 1;
    app.rooms.pump();
    expect(room.status).toBe("finished");
    await clients[0].timeout(2000).emitWithAck("room:rematch", {});
    await clients[1].timeout(2000).emitWithAck("room:rematch", {});
    expect(room.match!.wins).toEqual([0, 0]);
    expect(room.match!.round).toBe(1);
    expect(room.match!.arena.budokai?.area).toBe("tournament");
    expect(room.match!.budokaiSeries).toEqual({
      used: false,
      otherworld: false,
      returned: false,
    });
  } finally {
    clients.forEach((s) => s.disconnect());
    await app.close();
  }
}, 90000);
