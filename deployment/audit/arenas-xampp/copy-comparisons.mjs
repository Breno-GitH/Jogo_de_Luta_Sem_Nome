import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
for (const id of ['dojo','budokai','cairo','enies','uchiha','anteiku','undertown','godvalley','clover']) {
  const dir = `docs/arenas/evidencias/fidelidade/${id}`;
  await mkdir(dir, {recursive:true});
  const path = `docs/arenas/evidencias/renderizado/${id}-inicio.png`;
  await writeFile(`${dir}/antes.png`, execFileSync('git', ['show', `3222dc64c8d3a587b9166e884aa8456fd4238ed7:${path}`], {maxBuffer:16*1024*1024, windowsHide:true}));
  await copyFile(path, `${dir}/depois.png`);
}
