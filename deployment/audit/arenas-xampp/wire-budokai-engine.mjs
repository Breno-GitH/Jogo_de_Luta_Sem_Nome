import {readFile,writeFile} from 'node:fs/promises';
const path='src/engine/arenas.ts';let s=await readFile(path,'utf8');
const token='...(id === "dojo" ? { dojo: createDojoRooms() }';if(s.split(token).length!==2)throw Error('Arena creation anchor');s=s.replace(token,'...(id === "budokai" ? { budokai: createBudokai() } : id === "dojo" ? { dojo: createDojoRooms() }');
s=s.replace('  a.tick++;\n  if (match.phase !== "fight")','  a.tick++;\n  if (stepBudokai(match, previousHits)) return;\n  if (match.phase !== "fight")');
s=s.replace('a.id === "budokai" && a.mode !== "classico"','a.id === "budokai" && a.budokai?.area !== "snake" && a.mode !== "classico"');
await writeFile(path,s);
