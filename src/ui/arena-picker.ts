import { arenaAssetUrl } from "../asset-base";
import { arenas, arenaModes, normalizeArenaMode, type ArenaId, type ArenaMode } from "../engine/arenas";
import { arenaLayouts } from "../engine/arena-layouts";

const modeNames: Record<ArenaMode, string> = { classico: "Clássico · sem eventos perigosos", interativo: "Arena viva · interações, perigos e níveis", caotico: "Caótico · interações, perigos e transições" };
const structureNames = { traditional: "Tradicional", descent: "Queda para área inferior", platform: "Arena central · laterais abertas · queda = derrota · vença 3 rounds", hybrid: "Estruturas destrutíveis" };
const preview = (id: ArenaId, mode: ArenaMode) => arenaAssetUrl(`arenas/${id === "cairo" ? "cairo-stardust-street" : id}${mode !== "classico" && arenaLayouts[id].structure === "platform" ? "-open" : ""}.png`);
export function arenaPicker(id: ArenaId, mode: ArenaMode, editable: boolean) {
  const selected = arenas.find(a => a.id === id)!;
  mode = normalizeArenaMode(mode);
  return `<section class="arena-picker" aria-label="Arena e regras ambientais"><img id="arena-preview" src="${preview(id, mode)}" alt="Prévia de ${selected.name}"><div><strong id="arena-name">${selected.name}</strong><small id="arena-description">${selected.description} · ${structureNames[arenaLayouts[id].structure]} · ${selected.hazard}</small>${editable ? `<label>Arena <select id="arena-select">${arenas.map(a => `<option value="${a.id}" ${a.id === id ? "selected" : ""}>${a.name} · ${a.origin}</option>`).join("")}</select></label><label>Regras <select id="arena-mode">${arenaModes.map(m => `<option value="${m}" ${m === mode ? "selected" : ""}>${modeNames[m]}</option>`).join("")}</select></label>` : `<span>${modeNames[mode]}</span>`}</div></section>`;
}
export function updateArenaPreview(root: ParentNode, id: ArenaId, mode: ArenaMode = "caotico") {
  const arena = arenas.find(a => a.id === id)!;
  const image = root.querySelector<HTMLImageElement>("#arena-preview");
  if (image) { image.src = preview(id, mode); image.alt = `Prévia de ${arena.name}`; }
  const name = root.querySelector("#arena-name"), description = root.querySelector("#arena-description");
  if (name) name.textContent = arena.name;
  if (description) description.textContent = `${arena.description} · ${structureNames[arenaLayouts[id].structure]} · ${arena.hazard}`;
}
