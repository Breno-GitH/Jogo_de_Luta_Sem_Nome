import { describe, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import { createGameServer } from "../server/server";
import { Rooms } from "../server/rooms";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
import { GameSession } from "../src/game/session";
import { ENGINE_VERSION } from "../src/net/version";

describe("canonical arena modes and configurable Royal Knights exam", () => {
  it("migrates an old snapshot without mutating it and then replays identically", () => {
    const m=new Match(characters.asta,{arenaId:"clover",arenaMode:"caotico"},characters.goku);m.phase="fight";
    const saved=snapshot(m); saved.arena.mode="interativo";saved.rules.arenaMode="interativo";
    const before=JSON.stringify(saved),copy=restore(saved);
    expect(JSON.stringify(saved)).toBe(before);expect(copy.arena.mode).toBe("caotico");expect(copy.rules.arenaMode).toBe("caotico");
    expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));
    for(let n=0;n<120;n++){m.step([neutral(),neutral()]);copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));}
  });
  for(const mode of ["classico","caotico"] as const)for(const extended of [false,true])it(`${mode}: the ${extended?"extended":"normal"} exam finishes after the configured score`,()=>{
    const m=new Match(characters.asta,{arenaId:"clover",arenaMode:mode,extendedExam:extended},characters.goku),required=extended?3:2;
    expect(m.roundsToWin).toBe(required);
    for(let win=1;win<=required;win++){
      m.phase="fight";m.fighters[1].health=0;m.step([neutral(),neutral()]);expect(m.wins).toEqual([win,0]);
      for(let n=0;n<151;n++)m.step([neutral(),neutral()]);expect(m.phase).toBe(win===required?"finished":"intro");
      expect(restore(snapshot(m)).roundsToWin).toBe(required);
    }
  });
  it("keeps the choice through restarts and applies it only to the Clover floor of Arcade",()=>{
    const session=new GameSession("arcade","normal","samurai","goku",undefined,undefined,"caotico",true);
    for(const [index,id] of session.route.entries()){session.stage=index;session.restart(false);expect(session.match.roundsToWin).toBe(id==="asta"||id==="ben"?3:2);}
    const normal=new GameSession("versus","normal","asta","goku",undefined,"clover");expect(normal.match.roundsToWin).toBe(2);normal.restart(false);expect(normal.match.roundsToWin).toBe(2);
  });
  it("limits changes to the host, clears readiness and retains the choice on rematch",()=>{
    const rooms=new Rooms(()=>{}),made=rooms.create("host");rooms.join("guest",made.room.code);const room=rooms.rooms.get(made.room.code)!;
    expect(made.room.arenaMode).toBe("caotico");expect(made.room.extendedExam).toBe(false);
    expect(()=>rooms.selectArena("guest","clover","caotico",true)).toThrow();expect(()=>rooms.selectArena("host","clover","caotico","true")).toThrow();
    for(const socket of ["host","guest"]){rooms.select(socket,"asta");rooms.confirm(socket);rooms.ready(socket,true);}
    rooms.selectArena("host","clover","interativo",true);expect(room.players.every(p=>!p?.ready)).toBe(true);expect(rooms.view(room).extendedExam).toBe(true);
    for(const socket of ["host","guest"])rooms.ready(socket,true);rooms.startMatch("host");expect(room.match!.roundsToWin).toBe(3);
    room.status="finished";rooms.rematch("host");rooms.rematch("guest");expect(room.match!.roundsToWin).toBe(3);
    room.status="lobby";rooms.selectArena("host","dojo","caotico",true);expect(room.extendedExam).toBe(false);
  });
  it("supports legacy arena messages and broadcasts the new choice through actual LAN sockets",async()=>{
    const app=createGameServer({autoTick:false}),clients:Socket[]=[];
    try{
      await new Promise<void>(resolve=>app.http.listen(0,"127.0.0.1",resolve));
      for(let n=0;n<2;n++){const socket=io(`http://127.0.0.1:${(app.http.address() as {port:number}).port}`,{transports:["websocket"],forceNew:true});clients.push(socket);await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});}
      const [host,guest]=clients,ask=(s:Socket,data:object)=>s.timeout(2000).emitWithAck("room:arena",data);
      const made=await host.timeout(2000).emitWithAck("room:create",{version:ENGINE_VERSION});await guest.timeout(2000).emitWithAck("room:join",{code:made.data.room.code,version:ENGINE_VERSION});
      expect((await ask(host,{id:"clover",mode:"interativo"})).ok).toBe(true);
      expect((await ask(host,{id:"clover",mode:"caotico",extendedExam:"yes"})).code).toBe("invalidArena");
      expect((await ask(host,{id:"clover",mode:"caotico",extendedExam:true,health:999})).code).toBe("invalidRequest");
      expect((await ask(guest,{id:"clover",mode:"caotico",extendedExam:true})).code).toBe("hostOnly");
      const update=new Promise<any>(resolve=>guest.once("room:state",resolve));expect((await ask(host,{id:"clover",mode:"caotico",extendedExam:true})).ok).toBe(true);expect(await update).toMatchObject({arenaMode:"caotico",extendedExam:true});
      for(const socket of clients){await socket.timeout(2000).emitWithAck("room:select",{character:"asta"});await socket.timeout(2000).emitWithAck("room:confirm",{});await socket.timeout(2000).emitWithAck("room:ready",{ready:true});}
      const start=new Promise<any>(resolve=>guest.once("match:start",resolve));await host.timeout(2000).emitWithAck("room:start",{});const packet=await start;
      expect(restore(packet.state).roundsToWin).toBe(3);expect(hashState(snapshot(restore(packet.state)))).toBe(packet.hash);
    }finally{for(const socket of clients)socket.disconnect();await app.close();}
  });
});
