import {readFile,writeFile,readdir} from 'node:fs/promises';
for(const file of await readdir('e2e')){
 if(!file.endsWith('.pw.mjs'))continue;
 const path=`e2e/${file}`,old=await readFile(path,'utf8');
 let next=old.replaceAll('"interativo"','"caotico"');
 if(file==='clover-central.pw.mjs')next=next.replace('expect(falling.rounds).toBe(3)','expect(falling.rounds).toBe(2)');
 if(file==='arena-fidelity.pw.mjs')next=next.replace('expect(proof.roundsToWin).toBe(3)','expect(proof.roundsToWin).toBe(2)');
 if(file==='arena-structures.pw.mjs')next=next.replace('traditional Undertown and open Clover require three round wins','traditional Undertown and the configured extended Clover exam require three round wins').replace('lab.match.rules.training = false; lab.advance(20);','lab.match.rules.training = false; lab.match.rules.extendedExam = id === "clover"; lab.advance(20);');
 if(next!==old)await writeFile(path,next);
}
