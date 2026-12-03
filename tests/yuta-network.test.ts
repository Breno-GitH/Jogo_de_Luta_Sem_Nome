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
import { yutaRelayValid } from "../src/engine/yuta-relay";
import { cleanupYutaSequences } from "../src/engine/yuta-cleanup";
import { currentQte } from "../src/engine/combo-relay-qte";

describe("Yuta through two actual Socket.IO clients", () => {
  it.each([
    "copies",
    "domain",
    "capture",
    "disconnect",
    "manifest",
    "manifestCapture",
    "beamFull",
    "loveBurst",
  ])(
    "replicates %s through server and two connected clients",
    async (scenario) => {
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
            await guest.timeout(1500).emitWithAck("room:join", {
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
          [a, b] = m.fighters;
        m.phase = "fight";
        m.arena.mode = "classico";
        m.rules = { ...m.rules, arenaMode: "classico" };
        a.setState("idle");
        b.setState("idle");
        a.x = 500;
        b.x = 640;
        a.meter = 100;
        a.yuta!.relay.resource = 100;
        if (scenario.startsWith("manifest") || scenario === "beamFull") {
          a.yuta!.manifest.remaining = 720;
          Object.assign(a.yuta!.rika, {
            phase: "following",
            full: true,
            x: a.x - 76,
            y: a.y - 55,
          });
        }
        const checkpoints = players.map(
          (s) =>
            new Promise<StartPacket>((resolve) =>
              s.once("match:start", resolve),
            ),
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
        let domain = false,
          jacob = false,
          relayed = false;
        let fullCaptureCuts = 0,
          fullCaptureThrow = false;
        let duoHits = 0,
          exclusive = false;
        const qteInputs = new Set<string>();
        let qtePerfect = false;
        const beamContacts: string[] = [];
        for (
          let tick = 1;
          tick <=
          (scenario === "domain"
            ? 1350
            : scenario === "capture" ||
                scenario === "manifestCapture" ||
                scenario === "loveBurst"
              ? 750
              : 420);
          tick++
        ) {
          await new Promise((resolve) => setTimeout(resolve, 14));
          const packets = players.map(
              (s) =>
                new Promise<StepPacket>((resolve) =>
                  s.once("match:step", resolve),
                ),
            ),
            frame = neutral();
          if ([1, 35, 38, 170, 258, 260, 300].includes(tick)) frame.down = true;
          if (tick === 3) {
            frame.direction = -1;
            frame.pressed = ["medium"];
          }
          if (tick === 38) frame.pressed = ["light"];
          if (tick === 260) frame.pressed = ["light"];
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
          if (scenario === "domain") {
            frame.pressed = [];
            frame.down = false;
            frame.direction = 0;
            if (tick === 1) frame.down = true;
            if (tick === 3) {
              frame.direction = 1;
              frame.pressed = ["medium"];
            }
            if (!relayed && !m.hitstop && yutaRelayValid(a)) {
              frame.pressed = ["light", "medium"];
              relayed = true;
            }
            const q = a.yuta!.relay.qte;
            if (
              q?.phase === "prompt" &&
              q.age >=
                Math.floor(currentQte(q).duration / 2) - INPUT_DELAY - 1 &&
              !qteInputs.has(`${q.serial}:${q.index}`)
            ) {
              const step = currentQte(q);
              frame.pressed = [step.button];
              qteInputs.add(`${q.serial}:${q.index}`);
              if (step.direction === "up") frame.up = true;
              if (step.direction === "down") frame.down = true;
              if (step.direction === "forward")
                frame.direction = a.facing as 1 | -1;
              if (step.direction === "back")
                frame.direction = -a.facing as 1 | -1;
            }
            qtePerfect ||= q?.result === "PERFECT";
            if (
              tick > 150 &&
              (!q || q.phase === "finished") &&
              !domain &&
              !m.yutaScene
            ) {
              const gap = b.x - a.x;
              if (Math.abs(gap) > 120) frame.direction = gap > 0 ? 1 : -1;
              else if (a.canStartSuper()) frame.pressed = ["ultimate"];
            }
          }
          if (
            scenario === "capture" ||
            scenario === "disconnect" ||
            scenario === "loveBurst" ||
            scenario === "manifestCapture"
          ) {
            frame.pressed = [];
            frame.direction = 0;
            frame.down = tick === 1 || tick === 3;
            if (tick === 3) frame.pressed = ["medium"];
            if (!relayed && !m.hitstop && yutaRelayValid(a)) {
              frame.up = scenario !== "loveBurst";
              frame.down = scenario === "loveBurst";
              frame.pressed = ["light", "medium"];
              relayed = true;
            }
            const q = a.yuta!.relay.qte;
            if (
              m.yutaRelayScene?.phase === "prompt" &&
              q &&
              q.age >=
                Math.floor(currentQte(q).duration / 2) - INPUT_DELAY - 1 &&
              !qteInputs.has(`${q.serial}:${q.index}`)
            ) {
              const step = currentQte(q);
              frame.pressed = [step.button];
              qteInputs.add(`${q.serial}:${q.index}`);
              frame.up = step.direction === "up";
              frame.down = step.direction === "down";
              if (step.direction === "forward")
                frame.direction = a.facing as 1 | -1;
            }
          }
          if (scenario === "manifest") {
            frame.pressed = [];
            frame.direction = 0;
            frame.down = tick === 100 || tick === 102;
            if (tick === 1) frame.pressed = ["light"];
            if (tick === 102) frame.pressed = ["heavy"];
          }
          if (scenario === "manifestCapture") {
            frame.pressed = [];
            frame.direction = 0;
            frame.down = tick === 1 || tick === 3;
            if (tick === 3) frame.pressed = ["medium"];
          }
          if (scenario === "beamFull") {
            frame.pressed = tick === 3 ? ["medium"] : [];
            frame.down = tick === 1;
            frame.direction = tick === 3 ? -1 : 0;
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
          duoHits += m.hits.filter((h) => h.move.startsWith("yutaDuo:")).length;
          beamContacts.push(
            ...m.hits
              .filter((h) => h.move.startsWith("yutaPureLoveBeam:"))
              .map((h) => h.move),
          );
          fullCaptureCuts += m.hits.filter((h) =>
            h.move.startsWith("yutaFullCaptureCut:"),
          ).length;
          fullCaptureThrow ||= m.hits.some((h) => h.move === "yutaRikaThrow");
          exclusive ||= a.moveId === "yutaManifestStrike";
          steps.forEach((p, seat) => {
            copies[seat].step(p.inputs);
            expect(hashState(snapshot(copies[seat]))).toBe(p.hash);
            expect(p.hash).toBe(steps[0].hash);
          });
          if (
            scenario === "disconnect" &&
            m.yutaRelayScene?.phase === "action"
          ) {
            const ended = new Promise<any>((resolve) =>
              guest.once("match:end", resolve),
            );
            host.emit("room:leave", {});
            const result = await ended;
            expect(result.reason).toBe("left");
            expect(m.yutaRelayScene).toBeUndefined();
            expect(b.state).not.toBe("grabbed");
            for (const copy of copies) {
              cleanupYutaSequences(copy, "left");
              expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
            }
            return;
          }
          if (a.state === "attack") moves.add(a.moveId);
          routes ||= a.yuta!.copy.routes.length === 2;
          memory ||= a.yuta!.copy.last === "dhruv" && a.yuta!.copy.ready > 0;
          cooperation ||= a.yuta!.rika.context === "dhruv";
          domain ||= m.yutaScene?.kind === "domain";
          jacob ||= m.yutaScene?.kind === "domain" && m.yutaScene.tick >= 493;
        }
        if (scenario === "beamFull") {
          expect(beamContacts).toHaveLength(4);
          expect(new Set(beamContacts).size).toBe(4);
          expect(a.yuta!.beam.active).toBeNull();
          expect(a.yuta!.rika.phase).toBe("following");
          expect(a.yuta!.manifest.remaining).toBeGreaterThan(0);
          expect(m.yutaRelayScene).toBeUndefined();
          return;
        }
        if (scenario === "manifest") {
          expect(duoHits).toBeGreaterThan(0);
          expect(exclusive).toBe(true);
          expect(a.yuta!.manifest.remaining).toBeGreaterThan(0);
          expect(a.yuta!.rika.phase).toBe("following");
          return;
        }
        if (scenario === "manifestCapture") {
          expect(fullCaptureCuts).toBe(2);
          expect(fullCaptureThrow).toBe(true);
          expect(relayed).toBe(false);
          expect(m.yutaRelayScene).toBeUndefined();
          expect(b.state).not.toBe("grabbed");
          return;
        }
        if (
          scenario === "capture" ||
          scenario === "disconnect" ||
          scenario === "loveBurst" ||
          scenario === "manifestCapture"
        ) {
          const report = a.yuta!.relay.lastCinematic!;
          expect(relayed).toBe(true);
          expect(report.route).toBe(
            scenario === "loveBurst"
              ? "loveBurst"
              : scenario === "manifestCapture"
                ? "manifestLaunch"
                : "catapult",
          );
          expect(report.reason).toBe("finished");
          expect(report.results).toHaveLength(
            scenario === "manifestCapture" ? 5 : 4,
          );
          expect(report.results.every((r) => r.grade === "PERFECT")).toBe(true);
          expect(m.yutaRelayScene).toBeUndefined();
          expect(b.state).not.toBe("grabbed");
          expect(b.health).toBeLessThan(1000);
          return;
        }
        if (scenario === "domain") {
          expect({
            qtePerfect,
            last: a.yuta!.relay.lastCinematic,
            relayed,
            domain,
            jacob,
            inputs: [...qteInputs],
          }).toMatchObject({ qtePerfect: true });
          expect(qteInputs.size).toBeGreaterThanOrEqual(2);
          expect({ domain, jacob, relayed }).toEqual({
            domain: true,
            jacob: true,
            relayed: true,
          });
          expect(m.yutaScene).toBeUndefined();
          expect(a.meter).toBe(0);
          expect(b.health).toBeLessThan(650);
          return;
        }
        expect({ routes, memory, cooperation }).toEqual({
          routes: true,
          memory: true,
          cooperation: true,
        });
        expect(beamContacts).toHaveLength(3);
        for (const id of [
          "yutaPureLoveBeam",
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
    },
    90000,
  );
});
