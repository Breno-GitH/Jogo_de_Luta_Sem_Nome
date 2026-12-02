import{readFileSync,writeFileSync}from'node:fs';
function edit(f,old,next){const s=readFileSync(f,'utf8');if(!s.includes(old))throw Error('missing '+f+' '+old.slice(0,50));writeFileSync(f,s.replace(old,next));}
edit('src/engine/arena-assists.ts','VANILLA ICE / CREAM · VAZIO','CREAM · VAZIO');
edit('src/render/arena-assists.ts','drawAssistBody(c, images, "horus", 0, 1, 1080, 325, 52);','drawAssistBody(c, images, "horus", 0, 1, 1070, 265, 58);');
edit('src/render/arena-assists.ts','drawAssistBody(c, images, "emerald", 0, 1, 890, 283, 68);','drawAssistBody(c, images, "emerald", 0, 1, 1010, 332, 82);');
edit('src/render/arena-assists.ts','        980,\n        293,','        910,\n        338,');
edit('src/render/arena-assists.ts','ALTERNE J / K / L / PULO PARA ESCAPAR','ALTERNE GOLPES E PULO PARA ESCAPAR');
edit('src/render/cairo-fx.ts','TÁXI SEM CONTROLE · AFASTE-SE DO CAFÉ','TÁXI SEM CONTROLE · SAIA DA RUA');
edit('src/engine/arena-events.ts','TÁXI SEM CONTROLE · AFASTE-SE DO CAFÉ','TÁXI SEM CONTROLE · SAIA DA RUA');
edit('tests/cairo-event.test.ts','expect(actor.health).toBe(987); expect(h.affected[0]).toBe(true); expect(h.residueAffected[0]).toBe(true);','expect(actor.health).toBe(990); expect(h.affected[0]).toBe(true); expect(h.residueAffected[0]).not.toBe(true);');
const f='tests/cairo-event.test.ts';let s=readFileSync(f,'utf8');const start=s.indexOf('  it("creates an obstacle only after landing'),end=s.indexOf('  it("freezes the complete sequence',start);if(start<0||end<0)throw Error('cairo tests');s=s.slice(0,start)+`  it("the revised street crashes against a visible lamp and keeps the approved facade free of pasted awnings",()=>{const {m,h}=setup();applyEventConsequence(m.arena,h);applyEventConsequence(m.arena,h);expect(m.arena.terrain.map(t=>t.kind)).toEqual(["cairo-frame","cairo-wreck"]);expect(m.arena.assists!.pending).toBe("street-lamp");expect(m.arena.cairo!.pendingObject).toBe("street-lamp");expect(canScheduleArenaEvent(m.arena)).toBe(false);expect(canScheduleArenaEvent(createArena("cairo","caotico"))).toBe(true);});\n`+s.slice(end);writeFileSync(f,s);
// The rejected Ki hazards remain readable only for old checkpoint data, never live play.
edit('src/engine/budokai.ts','  a.collapsed = [];','  a.collapsed = [];\n  if(a.budokai?.area==="tournament"){if(["ki-flare","ki-crossfire","ring-shockwave"].includes(String(a.hazard?.kind)))a.hazard=undefined;a.budokai.pendingEvent=undefined;}');
// Keep the old energy test only for Snake Way; the new NPC suite covers the ring.
edit('e2e/budokai.pw.mjs','    "ki-flare",\n    "ki-crossfire",\n    "ring-shockwave",\n','');
