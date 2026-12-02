import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
const old=path=>execFileSync('git',['show',`HEAD:${path}`],{encoding:'utf8'});
for(const path of ['tests/ben-arena.test.ts','e2e/arena-fidelity.pw.mjs','e2e/arena-structures.pw.mjs'])await writeFile(path,old(path).replaceAll('"interativo"','"caotico"'));
let test=old('tests/arenas.test.ts').replace('expect(arenaModes).toEqual(["classico", "interativo"])','expect(arenaModes).toEqual(["classico", "caotico"])').replace('expect(createArena("dojo", "caotico").mode).toBe("interativo")','expect(createArena("dojo", "interativo").mode).toBe("caotico")').replace('expect(rooms.rooms.get(code)!.arenaMode).toBe("interativo")','expect(rooms.rooms.get(code)!.arenaMode).toBe("caotico")');
await writeFile('tests/arenas.test.ts',test);
let picker=old('src/ui/arena-picker.ts').replace('arenas, arenaModes, type','arenas, arenaModes, normalizeArenaMode, type').replace('caotico: "Arena viva · interações, perigos e níveis"','caotico: "Caótico · interações, perigos e transições"').replace('mode = mode === "caotico" ? "interativo" : mode;','mode = normalizeArenaMode(mode);').replace('mode: ArenaMode = "interativo"','mode: ArenaMode = "caotico"');
await writeFile('src/ui/arena-picker.ts',picker);
let central=old('e2e/clover-central.pw.mjs').replaceAll('"interativo"','"caotico"');await writeFile('e2e/clover-central.pw.mjs',central);
