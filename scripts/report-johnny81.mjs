import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const root='docs/characters/johnny/evidence/rework-v81',read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const cohorts=['baseline','mechanics-only','updated-controller'].map(n=>read(`${root}/${n}.json`));
const aggregate=d=>{const r=d.results,sum=k=>r.reduce((n,x)=>n+(x[k]??0),0),damage=k=>r.reduce((n,x)=>n+(x.damage[k]??0),0),wins=r.filter(x=>x.johnnyRounds>x.opponentRounds).length;return{label:d.label,commit:d.code,matches:r.length,wins,winRate:wins/r.length,directNailDamage:damage('directNails'),nails:sum('nailsSpent'),directPerNail:damage('directNails')/sum('nailsSpent'),trapDamage:damage('traps'),gyroDamage:damage('gyro'),horseDamage:damage('horses'),resonanceDamage:damage('resonance'),superDamage:damage('super'),ordinaryDamage:r.reduce((n,x)=>n+x.ordinaryDamage,0),coverage:sum('gyroCoverageFrames')/sum('activeFrames'),active:sum('activeFrames'),reload:sum('reloadFrames'),prep:sum('preparationFrames'),recovery:sum('recoveryFrames'),airContacts:sum('antiAirContacts'),airThreat:sum('airThreatFrames'),antiAirPer1000:1000*sum('antiAirContacts')/sum('airThreatFrames'),approaches:sum('approachEpisodes'),approachContacts:sum('contactsAgainstApproach'),spaceRecovery:sum('spaceRecoveredEpisodes'),usage:Object.fromEntries(Object.keys(r[0].usage).map(id=>[id,r.reduce((a,x)=>(Object.entries(x.usage[id]).forEach(([k,v])=>a[k]=(a[k]??0)+v),a),{})]))}};
const stats=cohorts.map(aggregate),names=['8.0 + BOT 8.0','8.1 + BOT 8.0','8.1 + BOT atualizado'],pct=n=>(100*n).toFixed(2)+'%',num=n=>Number(n).toFixed(2);
const ids=['johnnyNailBullet','johnnyNailBarrage','johnnyGoldenDrill','johnnyTrackingHole','johnnyWormhole','johnnyCrossfire','johnnyTea','johnnySlowDancer','johnnyGoldenTandem'];
const labels=['ACT1: Perfect Execution','Zeppeli\'s Ambush','Golden Rectangle: Second Chance','ACT2: Predator\'s Domain','ACT3: Dimensional Body Assault','ACT3: Impossible Labyrinth','Emergency Tea','Slow Dancer: Cavalry Breaker','Gyro: Absolute Checkmate'];
const oldBehaviour=['Tiro com espera de retenção, sem segundo tiro reativo próprio.','Rajada básica de três emissões; assistência com condições e taxa adicional.','Unha forte e rede existente; sem crédito residual restrito a erro terminal.','Buracos móveis existentes; sem agenda Chain Hunt nem ataque vertical de Landing Trap.','Fragmentação e fuga; cooldown espacial 78, sem sequência remota rápida de uma unha.','Rede existente; sem duas reentradas manuais persistentes da mesma unha.','Primeira unha no quadro 23; máximo quatro por postura.','Preparação declarada 108; entrada sem a nova ameaça física.','Apoio com 20 de barra; sem reserva comum de Ball Breaker.'];
const resources=['Uma por emissão; segundo disparo opcional também pago.','Básico duas; False Barrage uma; Double Bank uma e duas bolas físicas.','Uma; resíduo não duplica a unha ou dano do contato inicial.','Uma por semente; preparações usam pontos existentes, máximo três.','Uma paga cobre self-shot e primeira emissão; tiros adicionais pagos; saída preparada permite ação defensiva sem unha.','Uma por tiro; reentradas preservam ID/vida, até duas a 4 de Spin cada.','Zero gasto; +1 no quadro 14, até +6 no 54; cura longa de 4%, teto 12%/round.','Zero unhas físicas; entrada custa 20 de barra; 300 quadros ativos.','Básico zero barra/unhas; ações avançadas mantêm custos; Resonance 25 barra, Spin de viagem e uma bola.'];
const presentation=['Poses de mira aprovadas, três inclinações manuais da trajetória e recuo por emissão.','Entrada/arremesso/retorno de Gyro em relógio independente; uma ou duas bolas conforme ordem.','Curva de 12 quadros após contato de Spin; resíduo territorial visível após erro.','Aviso e coluna curta de rotação; buracos continuam desenhados durante outras ações.','Recortes de mão/torso aprovados emergem e recuam em saídas sucessivas; escala/pivô preservados.','Quatro saídas, mão falsa e aviso verdadeiro; projétil contínuo entre passagens.','Ciclos de ingestão sincronizados ao contador; cobertura de Gyro independente.','Aproximação e embarque acelerados sem acelerar rastejamento; contato do cavalo acompanha seu corpo.','Biblioteca aprovada de ações/bolas; Ball Breaker usa 12 cels existentes, com entrada e saída finitas.'];
function declared(root){const source=fs.readFileSync(`${root}/src/engine/johnny-specials.ts`,'utf8');return Object.fromEntries(ids.map(id=>{const block=source.match(new RegExp(`${id}: \\{([\\s\\S]*?)\\n  \\}`))[1];return[id,Object.fromEntries(['startup','active','recovery','damage'].map(k=>[k,Number(block.match(new RegExp(`${k}: (\\d+)`))[1])]))]}));}
const definitions=[declared('deployment/msfd-work/j81-baseline'),declared('.')];
const individual=ids.map((id,i)=>({id,label:labels[i],before:definitions[0][id],after:definitions[1][id],beforeBehaviour:oldBehaviour[i],resources:resources[i],presentation:presentation[i]}));
fs.writeFileSync(`${root}/special-comparison.json`,JSON.stringify(individual,null,2)+'\n');
const snapshot=d=>({damage:d.damageDealt,taken:d.damageTaken,spent:d.spent,nails:d.finalNails,p95:d.p95,contacts:d.hits.length,accepted:d.calls});
const scenarios=ids.flatMap((id,i)=>[false,true].map(mounted=>{const stem=`${mounted?'mounted':'ground'}-${id}`,before=read(`${root}/browser/before/before-${stem}.json`),after=read(`${root}/browser/after/after-${stem}.json`);return{id,label:labels[i],mounted,before:snapshot(before),after:snapshot(after)}}));
const build=read('dist/build-info.json'),lan=read(`${root}/published-lan.json`),art=read(`${root}/published-art-main.json`);
const summary={codeCommit:build.commit,engine:build.version,baseline:cohorts[0].code,cohorts:stats,conditions:cohorts[0].setup,scenarios,protection:read(`${root}/protected-v8.json`),checks:{general:{files:109,tests:2440,log:'general-tests.log'},finalJohnnyRegression:{files:16,tests:368,log:'johnny-final-tests.log'},art:{suites:22,tests:140,failures:0},lan,apacheFilesPerAlias:296,publishedPngs:art.sprites.length},limitations:['BOT win rate remains above the 45–55% diagnostic target; human competitive balance is not established.','Gamepad is the real standard USB mapper with simulated inputs; no physical controller was operated.','The two Socket.IO clients run on the same computer.','The controlled videos position fighters and choose deterministic input policies; they do not impose damage, a winner, or guaranteed ordinary contacts.','Spacing recovery and raw anti-air counts fall in the old-controller cohort; these are not uniformly improved metrics.'],verifiedAt:new Date().toISOString()};
fs.writeFileSync(`${root}/validation-summary.json`,JSON.stringify(summary,null,2)+'\n');
const rows=stats.map((s,i)=>`| ${names[i]} | ${s.wins}/${s.matches} (${pct(s.winRate)}) | ${s.nails} | ${num(s.directPerNail)} | ${s.gyroDamage} | ${s.horseDamage} | ${s.resonanceDamage} | ${pct(s.coverage)} |`).join('\n');
const useCell=u=>`${u.opportunities}/${u.successful} (${u.opportunities?pct(u.successful/u.opportunities):'—'}); ${u.opportunities?num(u.damage/u.opportunities):'—'} dano/cast`;
const usage=ids.map((id,i)=>`| ${labels[i]} | ${stats.map(s=>useCell(s.usage[id])).join(' | ')} |`).join('\n');
const definitionRows=individual.map(s=>`| ${s.label} | ${s.beforeBehaviour} | ${[s.before,s.after].map(d=>`${d.startup}/${d.active}/${d.recovery}`).join(' → ')} | ${s.before.damage} → ${s.after.damage} | ${s.resources} |`).join('\n');
const presentationRows=individual.map(s=>`| ${s.label} | ${s.presentation} |`).join('\n');
const matchups=cohorts[0].setup.opponents.map(id=>'| '+id+' | '+cohorts.map(d=>{const r=d.results.filter(x=>x.opponent===id);return`${r.filter(x=>x.johnnyRounds>x.opponentRounds).length}/${r.length}`}).join(' | ')+' |').join('\n');
const comparison=scenarios.map(s=>`| ${s.label}${s.mounted?' (montado)':''} | ${s.before.damage} → ${s.after.damage} | ${s.before.spent} → ${s.after.spent} | ${s.before.nails} → ${s.after.nails} |`).join('\n');
const doc=`# Johnny & Gyro 8.1 — validação do rework dos nove especiais

A versão foi construída a partir da 8.0 \`85f62db\` na branch do PR #25. O pacote XAMPP usa o código \`${build.commit}\`, motor \`${build.version}\`. A Super 8.0, seus 431 pontos de orçamento, seus dez impactos, D4C, áudio, escalas e ausência de retratos faciais foram preservados. Nenhum dos 49 PNGs aprovados foi alterado. Não houve merge na main.

## Mudanças jogáveis

| Comando | Resultado |
|---|---|
| ↓→J | Primeiro tiro em 7 quadros, segundo apenas com novo toque entre 10–18; mira horizontal/baixa e três inclinações superiores escolhidas pelo jogador. Prioridade finita contra projéteis leves. |
| ↓→K | Duas unhas básicas; False Barrage usa uma, Double Bank usa uma com duas bolas físicas. Gyro conclui sua ordem enquanto Johnny recupera controle. Recuperação e geração de barra foram limitadas após os primeiros excessos. |
| ↓→L | Disparo pesado em 17 quadros; a curva começa por contato real de Spin. Apenas erro terminal em superfície válida deixa Second Chance. Não se recria unha acertada ou expirada. |
| ↓←J | Até três buracos finitos, sem previsão de salto. Chain Hunt agenda ativações espaçadas; Landing Trap ameaça verticalmente o ponto preparado, com aviso e janela curta. |
| ↓←K | Self-Shot e primeiro tiro remoto compartilham uma unha paga. Mão/torso expostos são puníveis. Até três tiros manuais; avisos próprios. Shift+direção usa saída preparada; o ← do comando não teleporta sozinho. |
| ↓←L | Quatro saídas persistem enquanto Johnny age. Aviso verdadeiro de 8 quadros, fintas sem dano e até três passagens da mesma unha, por reentradas manuais, sem renovar identidade/vida. |
| ↓↓J | Primeira unha em 14 quadros; segurar J permite até seis, uma por intervalo de 8. Cura somente longa, limitada por round e cooldown. Desmontar preserva o orçamento completo de ingestão e recuperação. |
| ↓↓K | Entrada e embarque físico em cerca de 42 quadros. Contato inicial defensável; coices, pisoteio e investida usam colisão e zero unhas. Montaria dura 300 quadros ativos e mantém o pânico após dois impactos. |
| ↓↓L | Apoio básico sem barra, com disponibilidade física e cooldown. Até três ordens explícitas por visita, sem cancelar automaticamente Johnny. Golden Skin é limitado; Golden Resonance exige Spin preparado por deslocamento, 25 de barra e uma bola reservada. |

Golden Resonance reutiliza os cels adequados de Ball Breaker já aprovados. Não foram criadas novas PNGs ou substituídas anatomias. A apresentação comum usa os sprites existentes, reposicionados e temporizados conforme a simulação; não há QTE.

## Comparação individual e frame data

Preparação/atividade/recuperação são os três números **declarados** em johnny-specials.ts, extraídos das duas versões pelo gerador. Não equivalem à duração de projéteis, bolas ou redes persistentes. O chá usa seu relógio próprio (6 de preparo, uma unha a cada 8, primeira no 14, ingestão até 54 e recuperação de 8); o cavalo usa aproximação de 26 e embarque de 16. No ACT3 remoto, self-shot ocorre no 6, portal no 8 e primeira emissão no 16. A assistência Repulse tem contato físico no seu quadro 8. O dano declarado é por golpe/emissão antes de redução de combo, não dano inevitável total. Danos reais dos cenários constam mais abaixo.

| Especial | Comportamento anterior | Preparo/ativo/recuperação: antes → depois | Dano declarado: antes → depois | Recursos e possibilidades |
|---|---|---|---|---|
${definitionRows}

| Especial | Animação, nova composição e cooperação |
|---|---|
${presentationRows}

As novas ações são construídas com a biblioteca aprovada e recortes corporais próprios do renderizador; não se afirma que foram desenhados frames corporais inéditos. [Dados individuais extraídos](evidence/rework-v81/special-comparison.json) e [36 vídeos comparativos](evidence/rework-v81/gallery.md).

## Comparação controlada: 288 partidas

Três coortes de 96 partidas: oito oponentes, dois lados, dois modos e três pares de semente/arena (dojo, Budokai e Cairo). BOT adversário congelado na 8.0, dificuldade hard, rounds normais, sem vida modificada ou vencedor imposto. As sementes listadas pertencem aos BOTs; o estado inicial determinístico da arena é idêntico em cada par. O script guarda hashes do código do motor e do BOT adversário e extrai a base do Git quando necessário.

| Coorte | Vitórias | Unhas gastas | Dano direto/unha | Dano Gyro | Dano cavalos | Dano Resonance | Cobertura útil |
|---|---:|---:|---:|---:|---:|---:|---:|
${rows}

A melhoria mecânica de eficiência direta é de **${pct(stats[1].directPerNail/stats[0].directPerNail-1)}**. O numerador inclui somente dano de unhas, não soma dano de Gyro, cavalo ou Super. O denominador é todo débito real de unha, incluindo sementes e a unha da Super quando paga, portanto é uma medida conservadora. Armadilhas e Super têm colunas separadas nos JSONs.

**A faixa diagnóstica de 45–55% não foi atingida: Johnny permanece acima da paridade nesta política de BOT.** Isso não comprova equilíbrio competitivo humano. Os ajustes de recuperação e de barra corrigiram excessos observados, sem enfraquecer globalmente outros personagens. O ganho do controlador atualizado deve ser avaliado separadamente do ganho das mecânicas.

| Adversário | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
${matchups}

| Métrica agregada | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
| Quadros ativos | ${stats.map(s=>s.active).join(' | ')} |
| Quadros recarregando | ${stats.map(s=>s.reload).join(' | ')} |
| Quadros de preparação | ${stats.map(s=>s.prep).join(' | ')} |
| Quadros de recuperação | ${stats.map(s=>s.recovery).join(' | ')} |
| Contatos antiaéreos brutos | ${stats.map(s=>s.airContacts).join(' | ')} |
| Contatos aéreos/1.000 quadros de ameaça aérea | ${stats.map(s=>num(s.antiAirPer1000)).join(' | ')} |
| Contatos contra aproximação | ${stats.map(s=>s.approachContacts).join(' | ')} |
| Episódios de aproximação | ${stats.map(s=>s.approaches).join(' | ')} |
| Contatos/episódio de aproximação (pode exceder 1) | ${stats.map(s=>num(s.approachContacts/s.approaches)).join(' | ')} |
| Recuperações de espaço observadas | ${stats.map(s=>s.spaceRecovery).join(' | ')} |

Os contatos antiaéreos brutos e as recuperações de espaço caíram com o controlador antigo. Não se afirma melhoria uniforme: as lutas também terminaram mais cedo, e o controlador antigo não pressiona Shift para a nova fuga preparada. Recuperação de espaço mede apenas sair de menos de 130 para mais de 300 em até 120 quadros; não prova causalidade de um golpe.

## Uso dos nove especiais

Cada célula mostra **casts/ações com contato danoso confirmado (percentual); dano atribuído por cast**. Chá, montaria e preparações territoriais têm utilidade além do dano; os vídeos e os estados de recarga/entrada complementam essa coluna. Atribuição de contatos atrasados a um cast pode ser ambígua, inclusive em ações de preparação; totais de dano/débito são autoritativos.

| Especial | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
${usage}

## Evidência individual em oposição ativa

Há nove vídeos no chão e nove montados de cada versão, com as mesmas políticas de movimentação, salto e ataque do adversário. As tentativas podem ser bloqueadas, interrompidas ou errar: não são convertidas em acerto garantido. Os JSONs registram cada solicitação aceita/negada, impactos, amostra de recursos e custo de simulação/desenho. O cenário de treino controla posições iniciais; não impõe dano ou desfecho.

| Cenário | Dano antes → depois | Débito antes → depois | Unhas finais antes → depois |
|---|---:|---:|---:|
${comparison}

[Galeria com todos os vídeos, quadros e caminhos de reprodução](evidence/rework-v81/gallery.md).

## Verificações

- TypeScript e build de cliente/servidor aprovados. Permanece o aviso de bundles acima de 500 kB.
- Suíte geral: **2.440 testes em 109 arquivos**. Após os ajustes finais de recarga montada, custo e trajetória: **368 testes de Johnny em 16 arquivos**, sobrepostos à suíte geral; não somar os totais.
- Cadeia de arte: **140 testes em 22 processos**, todos aprovados. O congelamento original do Goku foi mantido; o ledger acrescentado registra hashes exatos e portáveis da base recebida, preserva oito módulos compartilhados e documenta somente as alterações de Johnny no BOT.
- **54 hashes protegidos**: 49 PNGs e cinco fontes da Super/áudio. Nenhum combate ou asset de outro personagem foi redesenhado.
- LAN publicada: **${lan.matchingStepHashes} estados iguais** em dois clientes, **${lan.divergences} divergências**. A suíte de sockets também testa a Super completa, a nova reserva de Ball Breaker e sua limpeza.
- Time Stop e snapshot/replay preservam relógios, bola reservada e Resonance. A reserva comum usa um estado próprio para não ser liberada pela migração de capturas antigas.
- Apache: **296 arquivos por endereço**, hashes iguais ao pacote; **49 PNGs** iguais entre fonte, dist e HTTP, nos dois aliases.
- Testes de navegador e seus logs estão nesta pasta de evidências. O mapeador USB foi exercitado com entradas simuladas; não foi operado um controle físico. Os dois clientes LAN rodam no mesmo computador.
- Pacote final 650bada: 18 execuções comparativas (chão/montaria), três Supers completas, Golden Resonance e decisões territoriais passaram no XAMPP. A galeria inclui os estados e vídeos, além dos testes reais de seleção, teclado, salto curto e combate montado feitos na revisão anterior a17adfb; os controles não mudaram no ajuste posterior de Resonance.
- Revisão visual final: contato do Ball Breaker no quadro 153 e Landing Trap no 99, com os sprites aprovados. Esses testes usam comandos e movimentação reais após posicionamento inicial no laboratório; não injetam acertos ou recursos de preparação.

## Reprodução

- \`node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=baseline --johnny-bot=baseline --label=8.0-reference --out=deployment/msfd-work/repeated-baseline.json\`
- \`node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=current --johnny-bot=baseline --label=8.1-mechanics --out=deployment/msfd-work/repeated-mechanics.json\`
- \`node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=current --johnny-bot=current --label=8.1-controller --out=deployment/msfd-work/repeated-controller.json\`
- \`node node_modules/vitest/vitest.mjs run --maxWorkers=4\`
- \`MSFD_TEST_URL\` aponta ao XAMPP para os testes \`e2e/johnny81-scenarios.pw.mjs\` e \`e2e/johnny81-resonance.pw.mjs\`.

Dados: [base 8.0](evidence/rework-v81/baseline.json), [mecânica isolada](evidence/rework-v81/mechanics-only.json), [controlador atualizado](evidence/rework-v81/updated-controller.json), [resumo e limites](evidence/rework-v81/validation-summary.json).
`;
fs.writeFileSync('docs/characters/johnny/rework-v81-validation.md',doc.replaceAll('\`','`'));
const clips=ids.map((id,i)=>`| ${labels[i]} | [antes](browser/before/before-ground-${id}.webm) | [depois](browser/after/after-ground-${id}.webm) | [antes montado](browser/before/before-mounted-${id}.webm) | [depois montado](browser/after/after-mounted-${id}.webm) |`).join('\n');
fs.writeFileSync(`${root}/gallery.md`,`# Johnny & Gyro 8.1 — capturas reais\n\nTodas as imagens e vídeos vêm do motor e do renderizador reais. A comparação usa as mesmas entradas e oposição ativa nas duas versões, no dojo em modo clássico. O pacote final é ${build.commit}, motor ${build.version}.\n\n| Especial | Chão, 8.0 | Chão, 8.1 | Montado, 8.0 | Montado, 8.1 |\n|---|---|---|---|---|\n${clips}\n\n## Exemplos de quadros\n\n![Ambush com apoio físico de Gyro](browser/after/after-ground-johnnyNailBarrage-f25.png)\n\n![Corpo remoto na escala aprovada](browser/after/after-ground-johnnyWormhole-f16.png)\n\n![Ball Breaker comum com Spin preparado](browser/resonance/golden-resonance-f153.png)\n\n![Landing Trap contra salto real](browser/resonance/territorial-f99.png)\n\n[Landing Trap e Chain Hunt — decisões manuais](browser/resonance/territorial-decisions.webm) · [comandos e contatos](browser/resonance/territorial-decisions.json)\n\n[Golden Resonance — preparação por deslocamento real](browser/resonance/golden-resonance.webm) · [estados e único contato](browser/resonance/golden-resonance.json)\n\n## Super preservada\n\n[Completa contra Goku](browser/super/full-super-goku.webm) · [contra Yuta, orientação invertida](browser/super/full-super-yuta.webm) · [contra Asta](browser/super/full-super-asta.webm) · [validação dos dez impactos e 431 de dano](browser/super/three-full-supers.json). Incluem áudio sintetizado original.\n\n## Fontes de validação\n\n[Relatório](../../rework-v81-validation.md) · [LAN publicada](published-lan.json) · [hashes no endereço principal](published-art-main.json) · [hashes no alias M.S.F.D.](published-art-alias.json).\n`);
console.log('Generated 8.1 validation report and gallery');
const files=fs.readdirSync(`${root}/browser`,{recursive:true}).map(f=>String(f).replaceAll('\\','/')).filter(f=>/\.(png|webm)$/.test(f)).sort();
const media=files.map(file=>{const b=fs.readFileSync(`${root}/browser/${file}`),video=file.endsWith('.webm');if(video?b.readUInt32BE(0)!==0x1a45dfa3:b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error(`Invalid media header: ${file}`);if(b.length>=100*1024*1024)throw Error(`Media exceeds per-file publication limit: ${file}`);return{file:`browser/${file}`,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};});
for(const docPath of ['docs/characters/johnny/rework-v81-validation.md',`${root}/gallery.md`]){const md=fs.readFileSync(docPath,'utf8');for(const m of md.matchAll(/\]\(([^)]+)\)/g)){if(!/^https?:/.test(m[1])&&!fs.existsSync(path.resolve(path.dirname(docPath),m[1])))throw Error(`Missing evidence link: ${m[1]}`);}if(/NaN|undefined/.test(md))throw Error(`Invalid derived metric in ${docPath}`);}
fs.writeFileSync(`${root}/media-manifest.json`,JSON.stringify({codeCommit:build.commit,engine:build.version,before:{referenceCommit:cohorts[0].code,compiledCommit:'569401b',note:'git diff 569401b..85f62db -- src public server is empty; only earlier evidence changed.'},after:{sourceCommit:build.commit,url:art.url},controls:{sourceCommit:'a17adfb',note:'Selection/keyboard/crawl/hop/mounted controls passed before the later isolated Resonance trajectory and cost adjustment.'},counts:{videos:media.filter(f=>f.file.endsWith('.webm')).length,frames:media.filter(f=>f.file.endsWith('.png')).length},media},null,2)+'\n');
console.log(`Verified ${media.length} media headers/hashes and every local report/gallery link`);
