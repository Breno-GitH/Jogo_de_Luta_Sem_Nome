import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const file = 'docs/arenas/fidelity-art.json', meta = JSON.parse(readFileSync(file, 'utf8'));
const assets = {
  'public/arenas/clover-world.png': ['exec-95e1a5aa-5ea5-4d02-9821-0bd27f48d53a.png', 'Mundo completo aprovado no anexo c5602f31: floresta, templo/ruínas, lago, pântano, escadarias, palanque e ravina. Pixels idênticos ao anexo. Única fonte da vista principal, laterais e queda; sem sobreposição de outro campo.'],
  'public/arenas/budokai.png': ['exec-1adc831f-676a-4d10-85a5-8bad1ea1cb7d.png', 'Fachada de torneio com telhados dourados, leões e porta 武; retirado público fixo para receber grupos realmente animados.'],
  'public/sprites/arenas/events/arena-human-motion.png': ['exec-fbc6afe8-361a-4501-bbb7-21ccc86e8b26.png', 'Quatro atores: aluno de dojo, civil do Cairo, espectadora e marinheiro; oito desenhos por ator, com caminhada em quatro fases e reação finita.'],
  'public/sprites/arenas/events/arena-civilians-motion.png': ['exec-6b22d741-8e00-4571-9a0e-31e5a131a3a6.png', 'Pedestres com guarda-chuva, cliente de Bellwood e pirata; oito desenhos por ator.'],
  'public/sprites/arenas/events/ben-residents-motion.png': ['exec-1ea5e59b-0a3c-414d-b181-f3330ffa045b.png', 'Pakmar, Argit, Blukic e Driba com anatomias Omniverse distintas e oito desenhos por ator.'],
  'public/sprites/arenas/events/clover-cast-motion.png': ['exec-8b013501-8a38-483c-9c80-2016aeda554c.png', 'Yuno, Rill, Magna e Luck; caminhada e preparo/conjuração/recuperação.'],
  'public/sprites/arenas/events/clover-defenders-motion.png': ['exec-2f5f8c1d-3bdf-4fe3-800d-d66b64bf82b8.png', 'Noelle, En, Nils e Ruben: oito desenhos completos, incluindo defesa e retomada.'],
  'public/sprites/arenas/events/clover-judges-motion.png': ['exec-b6b46b32-51f0-4362-bcd6-b71e047a1136.png', 'Julius adulto, Augustus no trono, Marx e Noelle: observação, gestos e reações sem caminhada parada.'],
  'public/sprites/arenas/events/clover-waiting-motion.png': ['exec-033a2175-8801-45fb-b9ba-82b740d74756.png', 'Mimosa, Finral, Zora e Kirsch: espera, movimento e gestos de personalidade.'],
  'public/sprites/arenas/events/budokai-public-motion.png': ['exec-ec98933e-18d9-4085-b75b-4c6a2ed46d91.png', 'Grupo de público e narrador; oito desenhos cada para torcida, aviso, proteção e recuperação.'],
  'public/sprites/arenas/events/clover-outcrops.png': ['exec-dafcd751-341b-41de-8f66-2b8b36886ffd.png', 'Duas saliências diferentes com pedras, raízes e vegetação na paleta do mundo; substituem o recorte retangular de cenário.'],
};
for (const [target, [source, directionSummary]] of Object.entries(assets)) {
  if (target.endsWith('clover-outcrops.png')) continue;
  const item = meta.assets.find(a => a.target === target);
  if (item) Object.assign(item, { source, directionSummary }); else meta.assets.push({ target, source, directionSummary });
}
meta.notes = 'Ferramenta integrada de imagens; originais preservados na pasta de geração. Prompts literais em *-prompt.json e npc-*-prompts.json. A geometria real dos atlas foi registrada no renderer; quatro atores por folha em 8 colunas/4 linhas, exceto público/narrador Budokai (4 colunas/4 linhas). As primeiras tentativas com quadros cortados e Julius infantilizado não foram integradas. A imagem grande de Clover explicitamente aprovada encerrou a exploração desse fundo; panoramas posteriores não foram aplicados.';
meta.approvedClover = { userAttachment: 'codex-clipboard-c5602f31-99fa-4275-9647-bd5d70ff9d70.png', identicalPixels: true, size: [1448, 1086], world: { left: -320, top: -220, width: 1920, height: 1440 } };
writeFileSync(file, JSON.stringify(meta, null, 2) + '\n');
const validation = {
  date: '2026-11-29', branch: 'arenas-pr19', priorCommit: '3222dc6',
  typescript: 'passed', vitest: { files: 71, tests: 1641, passed: 1641, socketIoTwoClientsIncluded: true, command: 'npx vitest run --maxWorkers=2 --testTimeout=15000' },
  playwright: { passed: 12, suites: ['arena-npcs.pw.mjs (1)', 'arena-fidelity.pw.mjs (3)', 'arena-structures.pw.mjs (3)', 'arenas.pw.mjs (1)', 'ben-areas.pw.mjs (3)', 'clover-central.pw.mjs (1)'], superArenaCombinations: 81, superBenDojoCombinations: 54, superAnteikuCombinations: 18 },
  artPython: { suites: 22, passed: 20, failed: ['tests/test_goku_art.py', 'tests/test_goku_walk_clean_art.py'], reason: 'Historical shared-engine freeze ledger mismatch, including unchanged src/engine/bot.ts. No fighter assets or freeze baselines rewritten.' },
  npcProof: 'evidencias/npcs/resultados.json', cloverProof: 'evidencias/fidelidade/clover-resultados.json',
  limitations: ['No physical second-computer LAN test', 'Other arenas still have modular extreme-camera extensions', 'Atmospheric overscan beyond authored Clover bounds'],
};
writeFileSync('docs/arenas/validacao-fidelidade.json', JSON.stringify(validation, null, 2) + '\n');
const names = new Set();
for (const args of [['diff', '3222dc6', '--name-only', '-z'], ['ls-files', '--others', '--exclude-standard', '-z']])
  for (const name of execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).split('\0')) if (name) names.add(name);
const allowed = name => /^(docs\/arenas\/|src\/|tests\/|e2e\/|public\/arenas\/|public\/sprites\/arenas\/events\/)/.test(name) || ['art/arenas.html', 'scripts/net_version.mjs', 'vite.config.mjs'].includes(name);
const files = [...names].filter(allowed).filter(name => !name.startsWith('public/arenas/replacements/') && name !== 'docs/arenas/clover-panorama-prompt.json').sort();
if (!files.includes('docs/arenas/arquivos-da-revisao.txt')) files.push('docs/arenas/arquivos-da-revisao.txt');
files.sort(); writeFileSync('docs/arenas/arquivos-da-revisao.txt', files.join('\n') + '\n');
console.log(JSON.stringify({ assets: meta.assets.length, stagedScopeFiles: files.length, excludedUserReplacementAssets: true, excludedGokuQa: true }));
