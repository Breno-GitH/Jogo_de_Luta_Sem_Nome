import {writeFile} from 'node:fs/promises';
await writeFile('tests/arena-rules.test.ts',`import { expect, it } from "vitest";
import { Match } from "../src/engine/combat";
import { characters } from "../src/engine/characters";
import { neutral } from "../src/engine/types";
import { snapshot, restore, hashState } from "../src/engine/state";
it("migrates legacy interativo snapshots without mutating the saved state or changing gameplay",()=>{
  const m=new Match(characters.goku,{arenaId:"budokai",arenaMode:"caotico"},characters.samurai);m.phase="fight";
  const saved=snapshot(m);saved.arena.mode="interativo";saved.rules.arenaMode="interativo";const before=JSON.stringify(saved),copy=restore(saved);
  expect(JSON.stringify(saved)).toBe(before);expect(copy.arena.mode).toBe("caotico");expect(copy.rules.arenaMode).toBe("caotico");
  for(let n=0;n<120;n++){m.step([neutral(),neutral()]);copy.step([neutral(),neutral()]);expect(hashState(snapshot(copy))).toBe(hashState(snapshot(m)));}
});
`);
