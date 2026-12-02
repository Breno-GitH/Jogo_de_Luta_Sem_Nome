import { it, expect } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { ENGINE_VERSION } from "../src/net/version";
import { INPUT_DELAY, type StepPacket } from "../src/net/protocol";
import { snapshot, restore, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";
import { createArena } from "../src/engine/arenas";
import { createBudokaiSeries } from "../src/engine/budokai";
import {
  assistSpecs,
  assistAttackAt,
  forceArenaAssist,
  type AssistId,
} from "../src/engine/arena-assists";
import { beginCairoTravel, type CairoArea } from "../src/engine/cairo-areas";
import { forceArenaEvent, impactAt, isArenaEvent } from "../src/engine/arena-events";

it("two actual Socket.IO clients keep every NPC, physical attack, Time Stop and connected Cairo route identical", async () => {
  const app = createGameServer({ autoTick: false }),
    clients: Socket[] = [];
  try {
    await new Promise<void>((r) => app.http.listen(0, "127.0.0.1", r));
    for (let i = 0; i < 2; i++) {
      const s = io(
        `http://127.0.0.1:${(app.http.address() as { port: number }).port}`,
        { transports: ["websocket"], forceNew: true },
      );
      clients.push(s);
      await new Promise<void>((r, j) => {
        s.once("connect", r);
        s.once("connect_error", j);
      });
    }
    const [host, guest] = clients,
      made = await host
        .timeout(2000)
        .emitWithAck("room:create", { version: ENGINE_VERSION });
    await guest.timeout(2000).emitWithAck("room:join", {
      code: made.data.room.code,
      version: ENGINE_VERSION,
    });
    for (const [s, character] of [
      [host, "goku"],
      [guest, "samurai"],
    ] as const) {
      await s.timeout(2000).emitWithAck("room:select", { character });
      await s.timeout(2000).emitWithAck("room:confirm", {});
      await s.timeout(2000).emitWithAck("room:ready", { ready: true });
    }
    await host.timeout(2000).emitWithAck("room:start", {});
    const room = app.rooms.rooms.get(made.data.room.code)!,
      m = room.match!;
    async function replay(ticks: number, label: string, strike = false) {
      const mirrors = clients.map(() => restore(snapshot(m)));
      for (let n = 0; n < ticks; n++) {
        await new Promise((r) => setTimeout(r, 10));
        const packets = clients.map(
          (s) =>
            new Promise<StepPacket>((r, j) => {
              const timer = setTimeout(
                () => j(Error(`${label} packet ${n}`)),
                3000,
              );
              s.once("match:step", (p) => {
                clearTimeout(timer);
                r(p);
              });
            }),
        );
        const tick = room.tick + INPUT_DELAY + 1;
        clients.forEach((s, seat) =>
          s.emit("match:input", {
            matchId: room.matchId,
            tick,
            input: strike && seat === 0 && n === 0 ? { ...neutral(), pressed: ["heavy"] } : neutral(),
          }),
        );
        await Promise.all(
          clients.map((s) => new Promise<void>((r) => s.emit("net:ping", r))),
        );
        room.nextAt = performance.now() - 1;
        app.rooms.pump();
        const delivered = await Promise.all(packets);
        for (let seat = 0; seat < 2; seat++) {
          mirrors[seat].step(delivered[seat].inputs);
          expect(hashState(snapshot(mirrors[seat])), `${label} ${n}`).toBe(
            delivered[seat].hash,
          );
        }
      }
    }
    for (const id of Object.keys(assistSpecs) as AssistId[]) {
      const spec = assistSpecs[id];
      m.arena = createArena(spec.arena, "caotico");
      m.rules.arenaMode = "caotico";
      m.budokaiSeries =
        spec.arena === "budokai" ? createBudokaiSeries() : undefined;
      m.phase = "fight";
      m.timer = 5940;
      m.wins = [0, 0];
      m.hitstop = 0;
      m.events = [];
      for (const f of m.fighters) {
        f.health = 1000;
        f.x = f.id ? 880 : 400;
        f.y = 580;
        f.vx = f.vy = f.stun = f.combo = 0;
        f.setState("idle");
      }
      if (m.arena.cairo) m.arena.cairo.area = spec.regions[0] as CairoArea;
      m.arena.nextEventAt = 1e6;
      expect(forceArenaAssist(m, id)).toBe(true);
      m.arena.assists!.active!.age = assistAttackAt(id) - 20;
      await replay(30, id + " preparation");
      m.temporal.s.ledger[0].cooldown = 0;
      expect(m.temporal.activate(0)).toBe(true);
      const frozen = structuredClone(m.arena);
      await replay(15, id + " time stop");
      expect(m.arena).toEqual(frozen);
      m.temporal.finish();
      await replay(
        spec.phases[3] + spec.phases[4] + spec.phases[5] + 10,
        id + " attack/exit",
      );
      expect(m.arena.assists!.active).toBeUndefined();
    }
    // The taxi's registered road curve, pole strike and falling lamp share the LAN clock.
    m.arena = createArena("cairo", "caotico");m.budokaiSeries=undefined;m.phase="fight";
    m.arena.nextEventAt=1e6;m.arena.assists!.nextAt=1e6;
    for(const f of m.fighters){f.health=1000;f.x=f.id?850:400;f.y=580;f.vx=f.vy=f.stun=0;f.setState("idle");}
    forceArenaEvent(m.arena);
    const taxiEvent=m.arena.hazard;
    if(!isArenaEvent(taxiEvent))throw Error('Taxi event missing');
    await replay(impactAt(m.arena,taxiEvent)+80,"taxi curve and pole collision");
    expect(m.arena.cairo!.objects.find(o=>o.id==='street-lamp')!.broken).toBe(true);
    expect(m.arena.terrain.find(t=>t.kind==='cairo-wreck')).toMatchObject({x:1000,y:550,w:260});
    m.arena = createArena("cairo", "caotico");
    m.rules.arenaMode = "caotico";
    m.budokaiSeries = undefined;
    m.phase = "fight";
    for (const f of m.fighters) {
      f.health = 721;
      f.y = 580;
      f.vx = f.vy = f.stun = 0;
      f.setState("idle");
    }
    for (const to of ["mansion", "street", "viaduct", "street"] as CairoArea[]) {
      m.arena.cairo!.cooldown = 0;
      const direction = to === "mansion" || m.arena.cairo!.area === "viaduct" ? -1 : 1;
      m.fighters[1].x = direction < 0 ? 95 : 1185;
      m.fighters[0].x = m.fighters[1].x - direction * 85;
      for (const f of m.fighters) { f.setState("idle"); f.vx = f.vy = f.stun = 0; f.buffer.clear(); }
      await replay(145, "recoil route " + to, true);
      expect(m.arena.cairo!.area).toBe(to);
      expect(m.fighters[0].health).toBe(721);
      expect(m.fighters[1].health).toBeLessThan(721);
    }
  } finally {
    clients.forEach((s) => s.disconnect());
    await app.close();
  }
}, 150000);
