# Johnny & Gyro 6.0 — Spin Field e validação

Branch `codex/johnny-gyro-dupla-v1`, [PR #25](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/25). Base preservada: `d917ccb`. Fonte do build: `96cc3f927769fc9632c054ec7d494fdf87f61199`; motor `7cd50a4b49e6c8ca17c73283`. Revisão em 13/12/2026. Sem integração à main.

## Alterações de combate

O Spin Field existe na simulação e nos snapshots. Conecta as unhas emitidas, até dois buracos ACT2, até duas saídas ACT3, marcas, cobertura e as duas Steel Balls. As interações têm identidade, duração finita e registro de contatos. Nenhum dano depende da renderização.

| Comando | Comportamento no chão |
|---|---|
| ↓→ J | Nail Precision: horizontal, diagonal superior ou inferior. Segurar J atrasa a emissão por até 12 ticks adicionais; só a emissão consome uma unha. |
| ↓→ K | Rotating Nail Barrage: concentrada em 17/24/34, dispersa em 17/26/35 ou escalonada em 17/32/50. Mantém cancelamentos válidos e paga apenas disparos emitidos. |
| ↓→ L | Golden Rectangle: projétil pesado rápido. O contato/superfície pode deixar um buraco residual dormente, que exige ação posterior e não causa dano automático. |
| ↓← J | Moving Wormhole: cria um buraco por disparo ou reaproveita identidade elegível; reativar buraco existente não gasta unha. Direções permitem avançar, recuar, estacionar ou preparar ACT3. |
| ↓← K | Spatial Manipulation: neutro usa a mão por uma saída anunciada; cima prepara saída elevada. Frente/trás reposicionam sem uppercut, launcher ou captura automática. O tiro remoto custa uma unha; deslocamento custa zero. |
| ↓← L | Wormhole Crossfire: portal imediato, retardado, tiro direto seguido de portal ou duas saídas. Contatos de lados opostos respeitam orientação real e cadência separada. |
| ↓↓ J | Tea Time preserva recarga parcial, cancelamento, cura e teto por round. Pode ser usado sob cobertura sem conceder invulnerabilidade. |
| ↓↓ K | Slow Dancer preserva montaria, nove especiais montados, ataques físicos sem unhas, desmontagem e fuga por pânico. |
| ↓↓ L | Gyro’s Golden Territory substitui o launcher inicial por pressão territorial. J solo, K órbita, L duas bolas; direções ajustam distância. Há marca, Muscle Control, guarda, recuo, finta, retorno manual e ricochete físico entre bolas. |

Gyro só entra por ação solicitada, tem no máximo três ordens por visita, recupera e sai. Ordens adicionais custam Spin; finta não devolve Spin nem esferas já lançadas. O retorno ofensivo exige ordem manual, aviso de 18 ticks e só pode conectar uma vez. Não interrompe gratuitamente combo confirmado. A defesa usa as regras reais do motor: o trabalho prioriza direção, trajetória, intervalo e distância, sem prometer uma nova defesa alta/baixa.

Buracos duram 200 ticks, percorrem no máximo 260 px e fazem no máximo uma correção limitada de trajetória. Não atravessam sólidos, desníveis inválidos ou trechos sem piso. Reativação não renova vida nem apaga contatos. Saídas ACT3 duram 100 ticks. O uppercut comum de ACT3 saiu da lógica, catálogo, BOT, apresentação e testes correspondentes; o uppercut cinematográfico de ACT4 permanece.

## Super e continuidade visual

R inicia Lesson Five com 48 ticks de preparação vulnerável e 100 de Spin. Slow Dancer e Gyro fornecem a preparação; montado, usa o cavalo existente. A unha exclusiva, física e de longo alcance, custa uma unidade no lançamento. Apenas contato não bloqueado inicia a cinematográfica. Defesa, erro e interrupção recuperam sem capturar.

Após confirmar, ACT4 emerge progressivamente pela ruptura, executa o beatdown e libera o alvo. O orçamento continua em dez impactos/335 de dano, sem cobrança dupla do disparo. A cena registrada dura 380 ticks incluindo pausas de impacto (~6,3 s), além da preparação e viagem da unha. A filmagem completa no chão tem 7,644 s. Câmera volta ao campo normal, sem QTE.

**Nenhum sprite novo foi integrado.** As 41 PNGs de Johnny são idênticas à base; [prova por hashes](evidence/rework-v6/visual-consistency.json). Os sprites novos rejeitados não são usados. Foram reutilizados os corpos, poses, portais, Spin, unhas e Stands aprovados, retimando poses de disparo e aplicando recorte da mão já existente para ACT3. A ruptura usa o portal aprovado e revelação progressiva do ACT4 existente; não há alegação de nova anatomia ou novos quadros de mãos abrindo a dimensão. ACT4 conserva a escala de 140,4 px contra Samurai de 130 px, sem escala colossal.

As fontes e os limites da pesquisa estão na [matriz de referências](reference-matrix.md). O catálogo oficial VIZ não foi tratado como leitura integral de capítulos restritos. Custos, cadências e campo 2D são adaptações para o M.S.F.D.

## Testes e evidências

O [resumo verificável](evidence/rework-v6/validation-summary.json) registra tentativas, falhas e repetições. As contagens de conjuntos se sobrepõem e não devem ser somadas como casos únicos. A [galeria](evidence/rework-v6/index.html) contém execução real do motor e vídeos, sem áudio; testes no laboratório usam pausa e avanço controlado. O vídeo de teclado usa o menu e comandos reais da partida.

O teste de LAN publicado abriu uma sala temporária com dois clientes independentes: **877 hashes de passo iguais**, 620 frames de luta por cliente, zero divergências. Executou retenção de J, Tea, Moving Wormhole, Spatial Manipulation e Crossfire; validou mão remota, assistência e quatro unhas efetivamente emitidas. [Resultado](evidence/rework-v6/published-lan.json). O teste não representa latência entre dois computadores físicos.

Gamepad é validado no mapeador USB real por entradas padronizadas simuladas, incluindo retenção e desconexão; não houve sessão com controle físico. A suíte cobre snapshots, modos clássico/interativo, interrupções, Time Stop, KO, arenas, BOT e os demais personagens. Nenhuma lógica de Yuta/Rika foi substituída.

## Publicação

O build de produção passou por TypeScript, Vite e build do servidor. O aviso já existente de bundles acima de 500 kB permanece; não é erro de compilação. O backend local foi reiniciado com a mesma versão do cliente.

Os dois endereços foram conferidos contra `dist`: **295 arquivos com SHA-256 idêntico**, backend e Socket.IO, além das 41 PNGs comparadas entre fonte, pacote e Apache:

- [Endereço principal](http://localhost/2025/Jogo_de_Luta_Sem_Nome/) — [conferência](evidence/rework-v6/publication-primary.log), [sprites](evidence/rework-v6/published-sprites-primary.json).
- [Alias M.S.F.D.](http://localhost/2025/M.S.F.D/) — [conferência](evidence/rework-v6/publication-alias.log), [sprites](evidence/rework-v6/published-sprites-alias.json).

Para reproduzir: `node scripts/check-msfd-publication.mjs URL COMMIT`, `node scripts/check-johnny-publication.mjs URL` e, com o backend ligado, `npx tsx scripts/check-johnny-lan.ts`. Recarregar páginas abertas para receber o JavaScript atualizado.

## Resultado final das rodadas

- TypeScript e build cliente/servidor aprovados.
- Primeira rodada geral: 2.314/2.320, com seis expectativas antigas de duração, expiração, portal ou alcance. Foram adaptadas ao comportamento novo, mantendo defesa, evasão e limpeza. Reexecução dos sete arquivos afetados: 183/183.
- **Rodada geral final: 2.320/2.320, zero falhas**, com dois workers e timeouts explícitos de 20 s. [Relatório completo](evidence/rework-v6/full-unit-final.json).
- Na prévia de desenvolvimento, três de seis casos de navegador passaram; os outros tiveram timeout de navegação, contexto destruído por navegação e uma expectativa obsoleta de atlas de uppercut. A referência obsoleta foi removida; nenhuma asserção de alpha, pivôs, defesa ou movimento foi descartada.
- **Rodada final no Apache: seis de seis aprovados** em 6,7 minutos. Menu/teclado, auditoria de alpha/espelhamento, Spin Field, desempenho, nove especiais no chão/montado e expiração/limpeza. As filmagens com sufixo `regression` vêm dos testes existentes 5.0 reexecutados no build 6.0, não de uma build antiga.
- Regressões extras de Stands/portais e funções estratégicas: **2/2 aprovadas** em 2,4 minutos. As tentativas iniciais ainda esperavam recusa de Territory à distância e Gyro automático após o antigo uppercut. A mão remota agora é verificada pelo disparo real, sem assistência automática; a punição defende a cobertura e ataca durante a recuperação. Johnny perdeu 65 de vida nos dois lados, sem capturas. [Espacial](evidence/rework-v6/spatial-browser.json), [poderes](evidence/rework-v6/powers-browser.json). São oito casos distintos aprovados entre as duas rodadas finais.
- Desempenho no XAMPP: 180 frames reais, média de **60,0 FPS**, simulação + desenho p95 **4,7 ms**. Intervalo p95 16,8 ms e máximo 300 ms; inclui oscilação de agendamento do navegador. Não é garantia para outros equipamentos.

Os relatórios intermediários permanecem no [histórico](evidence/rework-v6/test-history.json). Os testes de arte Python da cadeia completa `npm test` não foram reexecutados; a regressão geral mencionada é Vitest. A arte de Johnny foi auditada no carregador real e por hashes, sem modificar PNGs.

A inspeção visual usou quadros da Super completa (incluindo 7,5–7,6 s, já de volta à câmera normal), mão remota, recarga, ricochete e amostras das duas gravações de nove especiais. Não houve análise de áudio nem alegação de revisão quadro a quadro de todos os vídeos. O commit posterior de entrega contém evidências, documentação e ajustes de testes, sem alteração no código do build servido.
