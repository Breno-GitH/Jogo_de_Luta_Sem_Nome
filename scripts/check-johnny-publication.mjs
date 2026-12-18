import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=new URL(process.argv[2]??'http://localhost/2025/Jogo_de_Luta_Sem_Nome/');
const names=(await readdir(new URL('../public/sprites/johnny/',import.meta.url))).filter(name=>name.endsWith('.png')).sort();
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const build=await(await fetch(new URL('build-info.json',base),{cache:'no-store'})).json();
const proof=[];
for(const name of names){
  const relative=`sprites/johnny/${name}`;
  const response=await fetch(new URL(relative,base),{cache:'no-store'});
  if(!response.ok)throw new Error(`Missing published sprite: ${name}`);
  const served=sha(Buffer.from(await response.arrayBuffer()));
  const local=sha(await readFile(new URL(`../public/${relative}`,import.meta.url)));
  const packaged=sha(await readFile(new URL(`../dist/${relative}`,import.meta.url)));
  if(served!==local||served!==packaged)throw new Error(`Sprite differs between source, build and Apache: ${name}`);
  proof.push({file:relative,sha256:served});
}
console.log(JSON.stringify({url:base.href,commit:build.commit,engine:build.version,verifiedAt:new Date().toISOString(),sprites:proof},null,2));
