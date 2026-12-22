# Johnny & Gyro 9.0 — comparação controlada

Foram executadas 288 partidas completas: três coortes de 96, com oito adversários, ambas as posições, três sementes/arenas e modos Clássico/Caótico. O controlador adversário permanece congelado na 8.1 em todas as coortes. Vida, dano, colisão, resultados e relógio seguem a simulação normal. A referência de gameplay é 16d7df2; o código do motor medido consta de cada JSON.

| Métrica | 8.1 + BOT 8.1 | 9.0 + BOT 8.1 | 9.0 + BOT 9.0 |
|---|---:|---:|---:|
| Partidas/vitórias | 73/96 | 48/96 | 79/96 |
| Apto a agir / quadros ativos | 22.29% | 22.31% | 22.14% |
| Hitstun / quadros ativos | 14.20% | 15.55% | 13.96% |
| Blockstun / quadros ativos | 0.46% | 0.32% | 0.42% |
| Recuperação / quadros ativos | 24.46% | 26.87% | 25.70% |
| Sem unhas / quadros ativos | 24.31% | 11.46% | 21.01% |
| Gyro disponível / quadros ativos | 23.99% | 35.04% | 35.24% |
| Cobertura física / quadros ativos | 49.25% | 38.99% | 43.11% |
| Unhas debitadas | 3826 | 3147 | 3519 |
| Dano direto das unhas / débito total | 27.88 | 19.03 | 18.02 |
| Dano de unhas + terreno / débito total | 30.36 | 23.34 | 30.71 |
| Dano de Gyro, separado das unhas | 51364 | 48153 | 55633 |
| Dano comum total, sem Super | 186478 | 157260 | 176813 |
| Dano recebido, total | 128709 | 158356 | 112886 |
| Recuperações geométricas de espaço | 70 | 121 | 171 |
| Contatos antiaéreos confirmados | 308 | 291 | 482 |

## Interpretação

A política antiga não foi ensinada a ativar Mortar retardado, ordenar o novo Gyro ou distinguir as saídas manuais. A coorte intermediária mede justamente essa diferença: 48/96 vitórias, contra 73/96 da referência. O controlador atualizado chega a 79/96. Esses números não são apresentados como melhora uniforme das mecânicas ou comprovação de satisfação humana. A taxa do BOT atualizado continua acima da faixa diagnóstica de paridade 45–55%.

As porcentagens usam quadros ativos do confronto, excluindo hitstop, captura, cinematográfica e congelamento temporal. “Apto a agir” conta idle, caminhada rastejante, agachado, ar, aterrissagem e dash; não contabiliza todas as janelas possíveis de cancelamento. Dano recebido é total e os confrontos têm durações diferentes. Recuperação de espaço significa passar de distância menor que 130 para maior que 300 em até 120 ticks; é geometria observada, sem atribuição causal automática. Atribuição de um contato atrasado ao cast original é diagnóstica; a soma do dano real é exata.

## Adversários, mesma política congelada

| Adversário | 8.1 + BOT 8.1 | 9.0 + BOT 8.1 | 9.0 + BOT 9.0 |
|---|---:|---:|---:|
| goku | 10/12 | 7/12 | 11/12 |
| asta | 3/12 | 1/12 | 4/12 |
| xebec | 9/12 | 4/12 | 10/12 |
| yuta | 4/12 | 1/12 | 9/12 |
| dio | 12/12 | 12/12 | 12/12 |
| ben | 12/12 | 9/12 | 12/12 |
| sasuke | 12/12 | 3/12 | 9/12 |
| luffy | 11/12 | 11/12 | 12/12 |

## Pressão fixa de Goku, com as mesmas entradas

144 cenários por versão, 300 ticks cada: oito políticas × nove comandos × duas orientações. O oponente ataca quando está livre; Johnny usa o buffer normal. Solicitações durante stun, recuperação, falta de munição ou cooldown continuam podendo ser rejeitadas. As políticas são congeladas: não adaptam a direção de preparação ou as continuações aos comandos novos. Por exemplo, voltar a defender para trás durante a preparação pode escolher a região próxima do Mortar. Esse limite é preservado na comparação.

| Política | Aceitos 8.1 | Aceitos 9.0 | Hitstun 8.1 → 9.0 | Blockstun | Dano causado | Dano recebido |
|---|---:|---:|---:|---:|---:|---:|
| ki-pressure | 48/72 | 38/72 | 0 → 0 | 0 → 0 | 2312 → 1364 | 0 → 0 |
| beam-light | 36/72 | 32/72 | 720 → 680 | 464 → 432 | 1028 → 624 | 1112 → 1060 |
| beam-medium | 40/72 | 30/72 | 1544 → 1072 | 1016 → 1392 | 1458 → 704 | 2510 → 1852 |
| beam-heavy | 24/72 | 26/72 | 2194 → 1880 | 1152 → 1290 | 308 → 484 | 3780 → 3146 |
| beam-corner | 32/72 | 20/72 | 2138 → 1628 | 924 → 1492 | 794 → 404 | 3554 → 2760 |
| teleport-melee | 14/72 | 16/72 | 1265 → 1799 | 444 → 540 | 1360 → 642 | 2468 → 3644 |
| air-pressure | 48/72 | 38/72 | 0 → 0 | 0 → 0 | 1918 → 1272 | 0 → 0 |
| empty-ammo | 4/72 | 2/72 | 212 → 212 | 720 → 756 | 392 → 474 | 498 → 498 |

O diagnóstico de ki/aéreo nesta distância tem limitações e pode registrar zero dano recebido; não comprova imunidade. O caso de teletransporte e o canto continuam exigindo leitura e defesa. Não foi introduzido combo breaker. A aceitação de Shell na primeira janela legal após blockstun, a disputa física finita de Kamehameha e a punição da mão remota também têm testes de contato específicos.

[Referência](evidence/rework-v9/baseline.json) · [Mecânicas com BOT congelado](evidence/rework-v9/mechanics-only.json) · [Novo controlador](evidence/rework-v9/updated-controller.json) · [Pressão atual, entradas e estados](evidence/rework-v9/pressure-current.json) · [Resumo legível por máquina](evidence/rework-v9/comparison-summary.json).
