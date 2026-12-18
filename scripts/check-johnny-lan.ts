import { io, type Socket } from "socket.io-client";
import { writeFileSync } from "node:fs";
import { restore, snapshot, hashState } from "../src/engine/state";
import { neutral } from "../src/engine/types";
import { ENGINE_VERSION } from "../src/net/version";
import {
  INPUT_DELAY,
  type StepPacket,
  type StartPacket,
} from "../src/net/protocol";
const clients: Socket[] = [],
  copies: ReturnType<typeof restore>[] = [],
  counts = [0, 0],
  fight = [0, 0],
  hashes: [Map<number, string>, Map<number, string>] = [new Map(), new Map()],
  seen = new Set<string>();
const networkTrace: object[] = [];
let secondMazeOrdered = false;
let fieldSeen = false,
  remoteSeen = false,
  holdSeen = false;
let mazeSeen = false,
  maxTransports = 0;
let assisted = false,
  maxSpent = 0,
  resolveDone!: () => void,
  rejectDone!: (e: unknown) => void;
const done = new Promise<void>((resolve, reject) => {
  resolveDone = resolve;
  rejectDone = reject;
});
const timeout = setTimeout(
  () =>
    rejectDone(
      new Error(
        "Published LAN smoke timed out: " +
          JSON.stringify({
            counts,
            fight,
            seen: [...seen],
            phases: copies.map((m) => m?.phase),
          }),
      ),
    ),
  30000,
);
try {
  const health = await (await fetch("http://127.0.0.1:3001/health")).json();
  if (health.version !== ENGINE_VERSION)
    throw Error("Backend/source version mismatch");
  for (let i = 0; i < 2; i++) {
    const s = io("http://127.0.0.1:3001", {
      transports: ["websocket"],
      forceNew: true,
    });
    clients.push(s);
    s.on("match:start", (p: StartPacket) => {
      if (p.version !== ENGINE_VERSION)
        rejectDone(Error("Start version mismatch"));
      copies[i] = restore(p.state);
    });
    s.on("match:step", (p: StepPacket) => {
      try {
        if (!copies[i]) return;
        const m = copies[i];
        m.step(p.inputs);
        const h = hashState(snapshot(m));
        if (h !== p.hash)
          throw Error(`Published divergence for client ${i} at ${p.tick}`);
        hashes[i].set(p.tick, h);
        counts[i]++;
        const input = neutral();
        if (m.phase === "fight") {
          const t = ++fight[i],
            a = m.fighters[0],
            side = a.facing as 1 | -1;
          if (a.moveId) seen.add(a.moveId);
          fieldSeen ||= a.johnny.powers.holes.length > 0;
          remoteSeen ||= !!a.johnny.field.remote;
          holdSeen ||= a.johnny.field.plan?.delay > 0;
          mazeSeen ||= !!a.johnny.field.network.maze?.stored;
          maxTransports = Math.max(
            maxTransports,
            a.johnny.field.network.transports,
          );
          assisted ||= a.johnny.assist.phase === "action";
          maxSpent = Math.max(maxSpent, a.johnny.ammo.spent);
          if (i === 0 && t >= 480 && t % 10 === 0)
            networkTrace.push({
              t,
              state: a.state,
              move: a.moveId,
              stateFrame: a.stateFrame,
              meter: a.meter,
              nails: a.johnny.nails,
              maze: a.johnny.field.network.maze
                ? { ...a.johnny.field.network.maze }
                : null,
              transports: a.johnny.field.network.transports,
            });
          if (i === 0) {
            if (t === 10 || t === 11 || t === 12) {
              input.down = t < 12;
              input.direction = t > 10 ? side : 0;
              if (t === 12) input.pressed = ["light"];
            }
            if (t === 90 || t === 93) {
              input.down = true;
              if (t === 93) input.pressed = ["light"];
            }
            if (t >= 12 && t <= 28) input.nailHeld = true;
            for (const start of [220, 300, 390, 500]) {
              if (t >= start && t <= start + 2) {
                input.down = t < start + 2;
                input.direction = t > start ? (-side as 1 | -1) : 0;
                if (t === start + 2)
                  input.pressed = [
                    start === 390
                      ? "medium"
                      : start === 500
                        ? "heavy"
                        : "light",
                  ];
              }
            }
            if (t >= 304 && t <= 313) input.up = true;
            if (t === 516) input.pressed = ["heavy"];
            const maze = a.johnny.field.network.maze;
            if (
              t >= 540 &&
              maze?.releaseCount === 1 &&
              maze.age - maze.lastRelease >= 24 &&
              !secondMazeOrdered
            ) {
              input.up = true;
              input.pressed = ["medium"];
              secondMazeOrdered = true;
            }
          }
        }
        s.emit("match:input", {
          matchId: p.matchId,
          tick: p.tick + INPUT_DELAY,
          input,
        });
        if (fight.every((n) => n >= 620)) resolveDone();
      } catch (e) {
        rejectDone(e);
      }
    });
    await new Promise<void>((resolve, reject) => {
      s.once("connect", resolve);
      s.once("connect_error", reject);
    });
  }
  const ack = async (s: Socket, event: string, payload: object) => {
    const r = await s.timeout(2500).emitWithAck(event, payload);
    if (!r.ok) throw Error(`${event}: ${JSON.stringify(r)}`);
    return r;
  };
  const made = await ack(clients[0], "room:create", {
    version: ENGINE_VERSION,
  });
  await ack(clients[1], "room:join", {
    code: made.data.room.code,
    version: ENGINE_VERSION,
  });
  await ack(clients[0], "room:arena", { id: "dojo", mode: "classico" });
  for (let i = 0; i < 2; i++) {
    await ack(clients[i], "room:select", {
      character: i ? "samurai" : "johnny",
    });
    await ack(clients[i], "room:confirm", {});
    await ack(clients[i], "room:ready", { ready: true });
  }
  await ack(clients[0], "room:start", {});
  await done;
  const common = [...hashes[0]].filter(([tick]) => hashes[1].has(tick));
  if (!common.every(([tick, h]) => hashes[1].get(tick) === h))
    throw Error("Client hashes differ");
  for (const id of [
    "johnnyNailBullet",
    "johnnyTea",
    "johnnyCrossfire",
    "johnnyTrackingHole",
    "johnnyWormhole",
  ])
    if (!seen.has(id)) throw Error(`Missing live command ${id}`);
  if (
    !assisted ||
    !fieldSeen ||
    !remoteSeen ||
    !holdSeen ||
    !mazeSeen ||
    maxTransports < 2 ||
    maxSpent < 3
  )
    throw Error(
      "Live Gyro/ammo not exercised: " +
        JSON.stringify({
          assisted,
          fieldSeen,
          remoteSeen,
          holdSeen,
          mazeSeen,
          maxTransports,
          maxSpent,
          networkTrace,
        }),
    );
  const result = {
    url: "http://127.0.0.1:3001",
    version: ENGINE_VERSION,
    counts,
    fightFrames: fight,
    matchingStepHashes: common.length,
    commands: [...seen],
    assisted,
    maxSpent,
    fieldSeen,
    remoteSeen,
    holdSeen,
    mazeSeen,
    maxTransports,
    divergences: 0,
  };
  writeFileSync(
    process.argv[2] ??
      "docs/characters/johnny/evidence/rework-v7/published-lan.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result));
} finally {
  clearTimeout(timeout);
  clients.forEach((s) => s.disconnect());
}
