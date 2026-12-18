# Johnny & Gyro 8.1 — validação do rework dos nove especiais

A versão foi construída a partir da 8.0 `85f62db` na branch do PR #25. O pacote XAMPP usa o código `650badace81ecf75808abe1b7337d6d6b540d7e2`, motor `811636d231a19805eca9aa80`. A Super 8.0, seus 431 pontos de orçamento, seus dez impactos, D4C, áudio, escalas e ausência de retratos faciais foram preservados. Nenhum dos 49 PNGs aprovados foi alterado. Não houve merge na main.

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
| ACT1: Perfect Execution | Tiro com espera de retenção, sem segundo tiro reativo próprio. | 9/1/16 → 7/1/18 | 39 → 43 | Uma por emissão; segundo disparo opcional também pago. |
| Zeppeli's Ambush | Rajada básica de três emissões; assistência com condições e taxa adicional. | 13/17/10 → 9/13/17 | 29 → 34 | Básico duas; False Barrage uma; Double Bank uma e duas bolas físicas. |
| Golden Rectangle: Second Chance | Unha forte e rede existente; sem crédito residual restrito a erro terminal. | 21/1/25 → 17/1/26 | 84 → 96 | Uma; resíduo não duplica a unha ou dano do contato inicial. |
| ACT2: Predator's Domain | Buracos móveis existentes; sem agenda Chain Hunt nem ataque vertical de Landing Trap. | 16/1/19 → 16/1/19 | 25 → 25 | Uma por semente; preparações usam pontos existentes, máximo três. |
| ACT3: Dimensional Body Assault | Fragmentação e fuga; cooldown espacial 78, sem sequência remota rápida de uma unha. | 12/20/23 → 12/12/12 | 0 → 52 | Uma paga cobre self-shot e primeira emissão; tiros adicionais pagos; saída preparada permite ação defensiva sem unha. |
| ACT3: Impossible Labyrinth | Rede existente; sem duas reentradas manuais persistentes da mesma unha. | 25/16/16 → 12/1/13 | 37 → 58 | Uma por tiro; reentradas preservam ID/vida, até duas a 4 de Spin cada. |
| Emergency Tea | Primeira unha no quadro 23; máximo quatro por postura. | 12/57/10 → 12/57/10 | 0 → 0 | Zero gasto; +1 no quadro 14, até +6 no 54; cura longa de 4%, teto 12%/round. |
| Slow Dancer: Cavalry Breaker | Preparação declarada 108; entrada sem a nova ameaça física. | 108/1/12 → 42/1/12 | 0 → 0 | Zero unhas físicas; entrada custa 20 de barra; 300 quadros ativos. |
| Gyro: Absolute Checkmate | Apoio com 20 de barra; sem reserva comum de Ball Breaker. | 6/1/11 → 6/1/11 | 32 → 32 | Básico zero barra/unhas; ações avançadas mantêm custos; Resonance 25 barra, Spin de viagem e uma bola. |

| Especial | Animação, nova composição e cooperação |
|---|---|
| ACT1: Perfect Execution | Poses de mira aprovadas, três inclinações manuais da trajetória e recuo por emissão. |
| Zeppeli's Ambush | Entrada/arremesso/retorno de Gyro em relógio independente; uma ou duas bolas conforme ordem. |
| Golden Rectangle: Second Chance | Curva de 12 quadros após contato de Spin; resíduo territorial visível após erro. |
| ACT2: Predator's Domain | Aviso e coluna curta de rotação; buracos continuam desenhados durante outras ações. |
| ACT3: Dimensional Body Assault | Recortes de mão/torso aprovados emergem e recuam em saídas sucessivas; escala/pivô preservados. |
| ACT3: Impossible Labyrinth | Quatro saídas, mão falsa e aviso verdadeiro; projétil contínuo entre passagens. |
| Emergency Tea | Ciclos de ingestão sincronizados ao contador; cobertura de Gyro independente. |
| Slow Dancer: Cavalry Breaker | Aproximação e embarque acelerados sem acelerar rastejamento; contato do cavalo acompanha seu corpo. |
| Gyro: Absolute Checkmate | Biblioteca aprovada de ações/bolas; Ball Breaker usa 12 cels existentes, com entrada e saída finitas. |

As novas ações são construídas com a biblioteca aprovada e recortes corporais próprios do renderizador; não se afirma que foram desenhados frames corporais inéditos. [Dados individuais extraídos](evidence/rework-v81/special-comparison.json) e [36 vídeos comparativos](evidence/rework-v81/gallery.md).

## Comparação controlada: 288 partidas

Três coortes de 96 partidas: oito oponentes, dois lados, dois modos e três pares de semente/arena (dojo, Budokai e Cairo). BOT adversário congelado na 8.0, dificuldade hard, rounds normais, sem vida modificada ou vencedor imposto. As sementes listadas pertencem aos BOTs; o estado inicial determinístico da arena é idêntico em cada par. O script guarda hashes do código do motor e do BOT adversário e extrai a base do Git quando necessário.

| Coorte | Vitórias | Unhas gastas | Dano direto/unha | Dano Gyro | Dano cavalos | Dano Resonance | Cobertura útil |
|---|---:|---:|---:|---:|---:|---:|---:|
| 8.0 + BOT 8.0 | 42/96 (43.75%) | 4141 | 22.68 | 42013 | 0 | 0 | 39.05% |
| 8.1 + BOT 8.0 | 67/96 (69.79%) | 3508 | 27.83 | 54342 | 0 | 0 | 47.37% |
| 8.1 + BOT atualizado | 73/96 (76.04%) | 3826 | 27.88 | 51364 | 499 | 471 | 49.25% |

A melhoria mecânica de eficiência direta é de **22.71%**. O numerador inclui somente dano de unhas, não soma dano de Gyro, cavalo ou Super. O denominador é todo débito real de unha, incluindo sementes e a unha da Super quando paga, portanto é uma medida conservadora. Armadilhas e Super têm colunas separadas nos JSONs.

**A faixa diagnóstica de 45–55% não foi atingida: Johnny permanece acima da paridade nesta política de BOT.** Isso não comprova equilíbrio competitivo humano. Os ajustes de recuperação e de barra corrigiram excessos observados, sem enfraquecer globalmente outros personagens. O ganho do controlador atualizado deve ser avaliado separadamente do ganho das mecânicas.

| Adversário | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
| goku | 6/12 | 10/12 | 10/12 |
| asta | 0/12 | 4/12 | 3/12 |
| xebec | 6/12 | 10/12 | 9/12 |
| yuta | 1/12 | 2/12 | 4/12 |
| dio | 12/12 | 12/12 | 12/12 |
| ben | 9/12 | 10/12 | 12/12 |
| sasuke | 4/12 | 10/12 | 12/12 |
| luffy | 4/12 | 9/12 | 11/12 |

| Métrica agregada | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
| Quadros ativos | 449635 | 356488 | 351908 |
| Quadros recarregando | 51862 | 33696 | 28272 |
| Quadros de preparação | 97560 | 80596 | 76765 |
| Quadros de recuperação | 94954 | 82970 | 86086 |
| Contatos antiaéreos brutos | 345 | 276 | 308 |
| Contatos aéreos/1.000 quadros de ameaça aérea | 4.67 | 4.68 | 5.37 |
| Contatos contra aproximação | 1128 | 1287 | 1349 |
| Episódios de aproximação | 6952 | 5249 | 5205 |
| Contatos/episódio de aproximação (pode exceder 1) | 0.16 | 0.25 | 0.26 |
| Recuperações de espaço observadas | 209 | 55 | 70 |

Os contatos antiaéreos brutos e as recuperações de espaço caíram com o controlador antigo. Não se afirma melhoria uniforme: as lutas também terminaram mais cedo, e o controlador antigo não pressiona Shift para a nova fuga preparada. Recuperação de espaço mede apenas sair de menos de 130 para mais de 300 em até 120 quadros; não prova causalidade de um golpe.

## Uso dos nove especiais

Cada célula mostra **casts/ações com contato danoso confirmado (percentual); dano atribuído por cast**. Chá, montaria e preparações territoriais têm utilidade além do dano; os vídeos e os estados de recarga/entrada complementam essa coluna. Atribuição de contatos atrasados a um cast pode ser ambígua, inclusive em ações de preparação; totais de dano/débito são autoritativos.

| Especial | 8.0 | 8.1, BOT antigo | 8.1, BOT atualizado |
|---|---:|---:|---:|
| ACT1: Perfect Execution | 343/274 (79.88%); 43.52 dano/cast | 324/273 (84.26%); 49.71 dano/cast | 360/295 (81.94%); 51.09 dano/cast |
| Zeppeli's Ambush | 922/647 (70.17%); 48.59 dano/cast | 1250/960 (76.80%); 42.16 dano/cast | 1371/1038 (75.71%); 38.09 dano/cast |
| Golden Rectangle: Second Chance | 425/259 (60.94%); 51.06 dano/cast | 425/292 (68.71%); 64.48 dano/cast | 507/341 (67.26%); 63.59 dano/cast |
| ACT2: Predator's Domain | 336/251 (74.70%); 22.59 dano/cast | 369/239 (64.77%); 25.61 dano/cast | 388/256 (65.98%); 27.52 dano/cast |
| ACT3: Dimensional Body Assault | 471/43 (9.13%); 3.57 dano/cast | 300/44 (14.67%); 8.08 dano/cast | 325/40 (12.31%); 8.32 dano/cast |
| ACT3: Impossible Labyrinth | 390/305 (78.21%); 50.58 dano/cast | 104/82 (78.85%); 52.14 dano/cast | 189/141 (74.60%); 46.62 dano/cast |
| Emergency Tea | 1257/13 (1.03%); 0.43 dano/cast | 1621/354 (21.84%); 5.19 dano/cast | 825/159 (19.27%); 4.65 dano/cast |
| Slow Dancer: Cavalry Breaker | 1/0 (0.00%); 0.00 dano/cast | 12/0 (0.00%); 0.00 dano/cast | 69/6 (8.70%); 2.26 dano/cast |
| Gyro: Absolute Checkmate | 1192/722 (60.57%); 21.11 dano/cast | 1120/688 (61.43%); 29.57 dano/cast | 1144/718 (62.76%); 30.61 dano/cast |

## Evidência individual em oposição ativa

Há nove vídeos no chão e nove montados de cada versão, com as mesmas políticas de movimentação, salto e ataque do adversário. As tentativas podem ser bloqueadas, interrompidas ou errar: não são convertidas em acerto garantido. Os JSONs registram cada solicitação aceita/negada, impactos, amostra de recursos e custo de simulação/desenho. O cenário de treino controla posições iniciais; não impõe dano ou desfecho.

| Cenário | Dano antes → depois | Débito antes → depois | Unhas finais antes → depois |
|---|---:|---:|---:|
| ACT1: Perfect Execution | 0 → 0 | 2 → 2 | 8 → 8 |
| ACT1: Perfect Execution (montado) | 39 → 43 | 2 → 2 | 8 → 8 |
| Zeppeli's Ambush | 51 → 56 | 1 → 1 | 9 → 9 |
| Zeppeli's Ambush (montado) | 29 → 34 | 1 → 1 | 9 → 9 |
| Golden Rectangle: Second Chance | 0 → 96 | 1 → 1 | 9 → 9 |
| Golden Rectangle: Second Chance (montado) | 0 → 96 | 1 → 1 | 9 → 9 |
| ACT2: Predator's Domain | 81 → 39 | 3 → 3 | 7 → 7 |
| ACT2: Predator's Domain (montado) | 77 → 50 | 3 → 3 | 7 → 7 |
| ACT3: Dimensional Body Assault | 0 → 52 | 2 → 3 | 8 → 7 |
| ACT3: Dimensional Body Assault (montado) | 0 → 0 | 0 → 0 | 10 → 10 |
| ACT3: Impossible Labyrinth | 37 → 0 | 1 → 1 | 9 → 9 |
| ACT3: Impossible Labyrinth (montado) | 37 → 49 | 1 → 1 | 9 → 9 |
| Emergency Tea | 0 → 0 | 0 → 0 | 4 → 3 |
| Emergency Tea (montado) | 0 → 0 | 0 → 0 | 4 → 1 |
| Slow Dancer: Cavalry Breaker | 62 → 62 | 0 → 0 | 10 → 10 |
| Slow Dancer: Cavalry Breaker (montado) | 62 → 62 | 0 → 0 | 10 → 10 |
| Gyro: Absolute Checkmate | 67 → 137 | 3 → 2 | 7 → 8 |
| Gyro: Absolute Checkmate (montado) | 67 → 14 | 3 → 0 | 7 → 10 |

[Galeria com todos os vídeos, quadros e caminhos de reprodução](evidence/rework-v81/gallery.md).

## Verificações

- TypeScript e build de cliente/servidor aprovados. Permanece o aviso de bundles acima de 500 kB.
- Suíte geral: **2.440 testes em 109 arquivos**. Após os ajustes finais de recarga montada, custo e trajetória: **368 testes de Johnny em 16 arquivos**, sobrepostos à suíte geral; não somar os totais.
- Cadeia de arte: **140 testes em 22 processos**, todos aprovados. O congelamento original do Goku foi mantido; o ledger acrescentado registra hashes exatos e portáveis da base recebida, preserva oito módulos compartilhados e documenta somente as alterações de Johnny no BOT.
- **54 hashes protegidos**: 49 PNGs e cinco fontes da Super/áudio. Nenhum combate ou asset de outro personagem foi redesenhado.
- LAN publicada: **877 estados iguais** em dois clientes, **0 divergências**. A suíte de sockets também testa a Super completa, a nova reserva de Ball Breaker e sua limpeza.
- Time Stop e snapshot/replay preservam relógios, bola reservada e Resonance. A reserva comum usa um estado próprio para não ser liberada pela migração de capturas antigas.
- Apache: **296 arquivos por endereço**, hashes iguais ao pacote; **49 PNGs** iguais entre fonte, dist e HTTP, nos dois aliases.
- Testes de navegador e seus logs estão nesta pasta de evidências. O mapeador USB foi exercitado com entradas simuladas; não foi operado um controle físico. Os dois clientes LAN rodam no mesmo computador.
- Pacote final 650bada: 18 execuções comparativas (chão/montaria), três Supers completas, Golden Resonance e decisões territoriais passaram no XAMPP. A galeria inclui os estados e vídeos, além dos testes reais de seleção, teclado, salto curto e combate montado feitos na revisão anterior a17adfb; os controles não mudaram no ajuste posterior de Resonance.
- Revisão visual final: contato do Ball Breaker no quadro 153 e Landing Trap no 99, com os sprites aprovados. Esses testes usam comandos e movimentação reais após posicionamento inicial no laboratório; não injetam acertos ou recursos de preparação.

## Reprodução

- `node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=baseline --johnny-bot=baseline --label=8.0-reference --out=deployment/msfd-work/repeated-baseline.json`
- `node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=current --johnny-bot=baseline --label=8.1-mechanics --out=deployment/msfd-work/repeated-mechanics.json`
- `node node_modules/tsx/dist/cli.mjs scripts/benchmark-johnny81.ts --engine=current --johnny-bot=current --label=8.1-controller --out=deployment/msfd-work/repeated-controller.json`
- `node node_modules/vitest/vitest.mjs run --maxWorkers=4`
- `MSFD_TEST_URL` aponta ao XAMPP para os testes `e2e/johnny81-scenarios.pw.mjs` e `e2e/johnny81-resonance.pw.mjs`.

Dados: [base 8.0](evidence/rework-v81/baseline.json), [mecânica isolada](evidence/rework-v81/mechanics-only.json), [controlador atualizado](evidence/rework-v81/updated-controller.json), [resumo e limites](evidence/rework-v81/validation-summary.json).
