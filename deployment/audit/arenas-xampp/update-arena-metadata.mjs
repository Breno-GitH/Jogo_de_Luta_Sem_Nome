import { readFileSync, writeFileSync } from 'node:fs';
const path = 'docs/arenas/fidelity-art.json';
const data = JSON.parse(readFileSync(path, 'utf8'));
const lower = data.assets.find(a => a.target === 'public/arenas/enies-lower.png');
Object.assign(lower, { source: 'exec-9771b308-28b4-4654-bd21-654c7cc24f64.png', directionSummary: 'Passarela inferior sem navios pintados no horizonte; somente os dois navios animados que disparam continuam no mar.', prompts: 'enies-limpeza-prompt.json' });
const breakage = data.assets.find(a => a.target.endsWith('/enies-breakage.png'));
breakage.directionSummary = 'Somente fragmentação e impacto temporários em uso. Bordas de pedra dos buracos e quadros de suporte retirados do renderer conforme pedido do usuário.';
for (const [target, source, directionSummary] of [
  ['public/arenas/uchiha-structure.png', 'exec-a5b298e4-e1b5-4eb5-98ac-623671894297.png', 'Salão preservado sem pilares pintados, para estruturas interativas individuais.'],
  ['public/arenas/uchiha-structure-ruin.png', 'exec-5f2cb89d-e45d-4262-a043-2fa9bbab530e.png', 'Mesmo trono, painel e piso, teto aberto e paredes em ruínas.'],
  ['public/sprites/arenas/events/uchiha-structure.png', 'exec-cd3cc8a2-587f-4770-8967-3592a78b2398.png', 'Quatro estados de pilar estreito, lajes, alvenaria e entulho na paleta do salão.']
]) {
  const entry = { target, source, directionSummary, prompts: 'advanced-uchiha-prompts.json' };
  const previous = data.assets.find(a => a.target === target);
  if (previous) Object.assign(previous, entry); else data.assets.push(entry);
}
writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
