import {readFileSync,writeFileSync} from 'node:fs';
const file='docs/arenas/fidelity-art.json',data=JSON.parse(readFileSync(file,'utf8'));
const entries=[
['public/arenas/godvalley.png','exec-ebf6341d-12bf-4cf7-91d9-3368549b03f8.png','Dois pináculos estreitos, dourados e irregulares; piso e arena central preservados.'],
['public/arenas/godvalley-port.png','exec-1405d496-4816-4386-89fd-f626d12db409.png','Porto rochoso aprovado, ligado diretamente à ilha, sem praia nem ilha repetida além do mar.'],
['public/arenas/godvalley-deck.png','exec-2857cf59-8d7b-47c1-8927-c22c85657997.png','Convés com cais rochoso adjacente; canhão pintado retirado para animação independente.'],
['public/arenas/godvalley-hold.png','exec-bdb6e453-5fc4-4b04-9173-d493fec7c773.png','Compartimento conectado ao convés por escada; canhões separados do fundo.'],
['public/sprites/arenas/events/godvalley.png','exec-9a547a7a-4661-4eb7-bf3e-a48b7e1d1412.png','Rochas de arenito dourado/alaranjado e vegetação escassa na paleta corrigida da ilha.'],
['public/sprites/arenas/events/godvalley-naval.png','exec-bbdd470a-1798-46ba-8aee-8b0bb3932e84.png','Canhões, bala metálica, barril, carga, madeira danificada e fragmentos.']
];
for(const [target,source,directionSummary] of entries){const old=data.assets.find(a=>a.target===target),item={target,source,directionSummary,prompts:'advanced-godvalley-prompts.json'};if(old)Object.assign(old,item);else data.assets.push(item);}
for(const [target,source,reason] of [
['public/arenas/godvalley-coast.png','exec-54f735ca-8d84-4344-9e6a-8eafaa5681e4.png','Praia descartada pelo usuário em favor do porto rochoso.'],
['public/arenas/godvalley-underpier.png','exec-db6bfba1-8856-4cb8-b1a8-cbf1ad2eabbc.png','Usuário rejeitou o porto inferior diferente; não carregar/publicar.'],
['public/arenas/godvalley-collapse.png','exec-70112282-943e-4e6c-b849-a6e7c7baadcb.png','Usuário rejeitou God Valley quebrado; manter pináculos intactos.']]){
if(!data.withdrawn.some(a=>a.target===target))data.withdrawn.push({target,source,reason});}
writeFileSync(file,JSON.stringify(data,null,2)+'\n');
