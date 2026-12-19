import { johnnyScene } from "../src/engine/johnny-scenes";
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
  it.each([
    "assist",
    "super",
    "wormhole",
    "spatial",
    "glide",
    "whirl",
    "resonance",
    "mortar",
    "cannon",
    "arsenal",
  ] as const)(
    "replicates %s physical assistance or ACT4 beatdown, impacts and cleanup over two sockets",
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
          [guest, mode==='cannon'?"goku":"samurai"],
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
        m.fighters[1].x = mode==='cannon'?900:
          mode === "assist"
            ? 800
            : mode === "wormhole"
              ? 1100
              : mode === "whirl"
                ? 600
                : 510;
        a.health = 700;
        a.meter = 100;
        a.johnny!.nails = 4;
        if(mode==="resonance"){a.johnny!.horse.spin=120;}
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
        const initialX = a.x;
        let tactical = false;
        const impacts = new Set<string>();
        for (let tick = 1; tick <= (mode === "super" ? 1400 : 700); tick++) {
          if (tick % 10 === 0)
            await new Promise((resolve) => setTimeout(resolve, 100));
          const frame: InputFrame = neutral(),
            opponentFrame: InputFrame = neutral(),
            scene = johnnyScene(m);
          if(mode==="resonance"&&tick===1){frame.up=true;frame.pressed=["heavy"];}
          if (mode === "super" && tick === 1) frame.pressed = ["ultimate"];
          if (mode === "assist" && tick === 1) frame.down = true;
          if (mode === "assist" && tick === 2) frame.down = false;
          if (mode === "assist" && tick === 3) {
            frame.down=true;
            frame.pressed = ["heavy"];
          }
          if (mode === "assist" && tick === 8) frame.pressed = ["medium"];
          if(mode==='mortar'||mode==='cannon'||mode==='arsenal'){
            if(tick===1)frame.down=true;
            if(tick===2){frame.down=true;frame.direction=mode==='arsenal'?-1:1;}
            if(tick===3){frame.direction=mode==='arsenal'?-1:1;frame.pressed=[mode==='mortar'?'medium':'heavy'];}
            if(mode==='mortar'&&tick===8)frame.pressed=['medium'];
            if(mode==='mortar'&&tick===70){frame.up=true;frame.pressed=['medium'];}
            if(mode==='arsenal'&&tick===38){frame.up=true;frame.pressed=['medium'];}
            if(mode==='cannon'){
              if(tick===1)opponentFrame.down=true;
              if(tick===2){opponentFrame.down=true;opponentFrame.direction=1;}
              if(tick===3){opponentFrame.direction=1;opponentFrame.pressed=['heavy'];}
            }
          }
          if (mode === "glide" && tick === 1) {
            frame.down = true;
            frame.direction = -1;
            frame.pressed = ["dash"];
          }
          if (mode === "whirl") {
            if (tick === 1) frame.down = true;
            if (tick === 4){frame.down=true;frame.pressed=['heavy'];}
            if (tick === 9) frame.pressed=['medium'];
          }
          if (mode === "spatial" || mode === "wormhole") {
            const start = mode === "wormhole" ? 30 : 1,
              local = tick - start;
            if (mode === "wormhole" && tick <= 3) {
              frame.down = tick < 3;
              frame.direction = tick > 1 ? 1 : 0;
              if (tick === 3) frame.pressed = ["light"];
            }
            if (mode === "wormhole" && tick >= 4 && tick <= 10) frame.up = true;
            if (local === 0) frame.down = true;
            if (local === 1) {
              frame.down = true;
              frame.direction = -1;
            }
            if (local === 2) {
              frame.direction = -1;
              frame.pressed = [mode === "spatial" ? "medium" : "light"];
            }
          }
          if(mode==='spatial'&&tick===20)frame.pressed=['heavy'];
          tactical ||=
            mode==='mortar'?a.johnny!.arsenal.mortars.length>0:
            mode==='cannon'?a.johnny!.arsenal.contests>0:
            mode==='arsenal'?!!a.johnny!.arsenal.spatial.omni?.exits.length:
            mode === "resonance" ? !!a.johnny!.powers.resonance : mode === "glide"
              ? a.johnny!.tactics.glide.active
              : mode === "wormhole"
                ? a.johnny!.arsenal.spatial.mines.length > 0
                : mode === "spatial"
                  ? a.johnny!.arsenal.spatial.remotes.length>0
                  : mode === "whirl"
                    ? a.johnny!.powers.balls.some((b) => !!b.arsenal)
                    : false;
          if (scene) began = true;
          if (mode === "assist" && a.johnny!.assist.phase === "action")
            began = true;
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
            if (h.move.startsWith("johnnySuper:")) {
              expect(impacts.has(h.move)).toBe(false);
              impacts.add(h.move);
            }
          if (mode === "super" && began && !johnnyScene(m)) break;
          if (!["super", "assist"].includes(mode) && tick >= 220) break;
          if (mode === "assist" && began && a.johnny!.assist.phase === "absent")
            break;
        }
        if (mode === "super" || mode === "assist") expect(began).toBe(true);
        else expect(tactical).toBe(true);
        if (mode === "super") {
          expect(a.johnny!.lastSuper?.reason).toBe("finished");
          expect(impacts.size).toBe(10);
        } else expect(a.johnny!.assist.phase).toBe("absent");
        if (mode === "glide") expect(a.x).toBeLessThan(initialX);
        if (mode === "wormhole") expect(a.johnny!.nails).toBe(2);
        expect(m.fighters[1].state).not.toBe("grabbed");
        copies.forEach((c) => expect(c.fighters[0].johnny).toEqual(a.johnny));
      } finally {
        players.forEach((s) => s.disconnect());
        await app.close();
      }
    },
    45000,
  );
});
