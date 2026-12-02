import{readFileSync,writeFileSync}from'node:fs';
function edit(f,old,next){const s=readFileSync(f,'utf8');if(!s.includes(old))throw Error('missing '+f+' '+old.slice(0,50));writeFileSync(f,s.replace(old,next));}
edit('src/render/arena-assists.ts','  "crusaders",','  "crusaders",\n  "urban",');
edit('src/render/arena-assists.ts','kakyoin: ["emerald", 0, 140]','kakyoin: ["emerald", 0, 112]');
