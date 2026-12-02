import {readFile,writeFile} from 'node:fs/promises';
for(const path of ['src/engine/budokai.ts','src/engine/budokai-events.ts','tests/budokai.test.ts']){
 let s=await readFile(path,'utf8');s=s.replaceAll('gong-break','rail-break').replaceAll('"gong"','"cap"').replaceAll('gong-left','cap-left').replaceAll('gong-right','cap-right').replace('GONGO ATINGIDO','MURETA ATINGIDA').replace('SUPORTE RACHADO · FRAGMENTOS À FRENTE','PEDRA RACHADA · FRAGMENTOS À FRENTE');
 if(path.endsWith('/budokai.ts'))s=s.replace('380,335,140,85,220','380,294,100,34,220').replace('900,335,140,85,220','900,294,100,34,220').replace('180,535,85,125,150','225,423,68,72,150').replace('1100,535,85,125,150','1055,423,68,72,150');
 if(path.endsWith('/budokai.test.ts'))s=s.replace('kind==="ring-shockwave"?500','kind==="ring-shockwave"?400');
 await writeFile(path,s);
}
