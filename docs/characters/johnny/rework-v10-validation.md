# Johnny & Gyro 10.0 — entrega e validação final

A revisão substituiu os efeitos rejeitados por unhas físicas e aberturas negras próprias, mantendo os modelos aprovados. ACT3, Gyro e a cavalaria agora usam ações manuais, trajetórias físicas e recursos limitados. Esta entrega está na branch `codex/johnny-gyro-dupla-v1`, PR #25, sem integração à main.

Fonte do jogo publicada no XAMPP: **e354503694723e4761755dbd79e83723671e86be**. Motor: **7812bfd6576da11828db6ebf**. Os commits seguintes registram documentação e evidências; não alteram essa simulação.

## O que mudou

- **ACT1/ACT2:** unhas legíveis, rastro separado, Spinning Claw sem consumo de munição e buracos de superfície que aceleram, aguardam ou invertem por ordens limitadas. Uma unha e seu resíduo dividem um contato. Golden Rectangle usa núcleo e resistência compactos, sem esfera invisível.
- **ACT3:** absorção desenhada, carne exposta vulnerável, resposta manual e três origens móveis apoiadas no terreno. A direção é escolhida ao preparar a manifestação. Uma unha transportada conserva saída avisada, direção, ID, vida e orçamento; trocar a seleção depois não a redireciona silenciosamente. A mão residual da renderização antiga foi retirada.
- **Gyro:** Spin, Spin!, Raaaaugh rolante/ascendente, Scan com colisão entre duas bolas, Spin Punch, finta, atraso, retorno e Golden Skin por contato. Modificador de parceiro + J/K/L mantém os ataques e a movimentação de Johnny. Não há parceiro atacando por IA independente nem QTE.
- **Cavalaria:** 42 poses complementares no modelo aprovado, tiros frontais/traseiros/diagonais, ACT2 balístico, braço remoto montado, descida dimensional e perseguição por aberturas móveis. Cross Riders, Winds from Mexico e Mounted Double Spin são ações físicas distintas de Valkyrie. O disparo próprio de Johnny é escolhido e pago separadamente. Entrada, duração temporária, pânico e ataques físicos gratuitos foram preservados.
- **Defesa paga:** depois de bloquear um contato real, trás+J+K compra Guard Push por 15 de Spin, conservando o blockstun e sem causar dano ou conceder invulnerabilidade. Trás+K+L compra Guard Cancel de ACT3 por 25 de Spin e uma unha, dispensada se houver abertura preparada. Tem entrada interrompível, retorno vulnerável e cooldown. Os acordes aceitam os botões equivalentes configurados e uma pequena tolerância entre as duas entradas; não são QTEs nem fuga de hitstun.
- **Normais:** o K aéreo passou a ser corte físico das unhas, utilizável sem munição e sem emitir um tiro. Os nove normais físicos de Johnny fora da sela não consomem unhas. Mirar, disparar e recarregar continuam sendo decisões separadas.

As **52 PNGs recebidas e cinco fontes protegidas da Super/áudio** mantêm os hashes do baseline. Arigato Gyro / The Final Lesson, seu áudio, a movimentação rastejante e a ausência de superpulo foram preservados. As duas novas sheets de cavalaria seguem escala anatômica compartilhada, pivôs estáveis e alpha preparado binário. Procedência e prompts completos estão em `art/johnny10/`. A [pesquisa](rework-v10-research.md) distingue consulta visual, leitura textual e referências indisponíveis; nenhum pacote de terceiros foi importado.

## Capturas reais da publicação

![Unhas e aberturas importadas pelo jogo](evidence/rework-v10/final/nails-and-openings.png)

![Corpo parcialmente absorvido e braço vulnerável](evidence/rework-v10/final/act3-vulnerable.png)

![Tiro traseiro na mão correta](evidence/rework-v10/final/mounted-rear-shot.png)

![Investida física de Valkyrie](evidence/rework-v10/final/winds-from-mexico.png)

![Guard Cancel de ACT3](evidence/rework-v10/final/guard-cancel.png)

Essas imagens vêm do Match e do Renderer efetivos. Os painéis de poses também são capturas da importação usada pelo jogo, não imagens conceituais apresentadas como gameplay.

## Testes executados

| Verificação | Resultado |
|---|---|
| TypeScript e builds de cliente/servidor | Aprovados; permanece o aviso conhecido de blocos JavaScript acima de 500kB |
| Regressão geral | **2723/2723**, 125 arquivos, antes de acrescentar o último caso específico de Time Stop; sem alteração posterior na lógica do motor |
| Johnny/controles na fonte final | **650/650**, 32 arquivos, incluindo o caso adicional de Time Stop e limpeza por KO |
| Publicador XAMPP | **252** verificações de compatibilidade, **296** arquivos conferidos e backend/Socket.IO alinhados |
| Sprites no HTTP | **58 PNGs** iguais entre fonte, dist e publicação por SHA-256 |
| Navegador na publicação | **7 testes aprovados**, **72 situações controladas** nos dois lados e **4 partidas completas** contra BOTs |
| LAN — defesa | **1689 estados correspondentes, zero divergências** |
| LAN — montaria | **2047 estados correspondentes, zero divergências** |

As rodadas são sobrepostas e não são somadas como testes distintos. Os roteiros LAN usam dois clientes Socket.IO reais neste computador, através do Apache, com atraso de entrada do protocolo. Johnny conquista energia, recarrega e responde a bloqueios reais. Não há edição administrativa de vida, energia, stun ou posições durante essas partidas. Isso não equivale a teste com dois computadores físicos ou controle USB físico: o gamepad foi verificado pelo mapeador lógico, incluindo direção e acorde de dois botões.

Os testes cobrem contato/erro/defesa, parede, orientação invertida, interrupção entre lançamentos, reserva de duas bolas, campos com duração e interação finitas, snapshots, KO/round e congelamento pelo Time Stop. A captura de recursos e o dano pertencem à simulação, não a eventos de desenho. Não foi adicionado recurso de Shibuya ou modificação de arena.

Nos oito cenários individuais de defesa/corte, o p95 por cenário do custo combinado de simulação e desenho ficou entre **3.0 e 3.9ms**, com 120 amostras por cenário, Chrome headless sem GPU e canvas 1280×720. O número exclui espera de RAF e gravação/serialização de PNG; não é garantia universal de FPS.

## Gravações

[Cross Riders](evidence/rework-v10/final/crossRide.webm) · [Winds from Mexico](evidence/rework-v10/final/winds.webm) · [Mounted Double Spin](evidence/rework-v10/final/doubleSpin.webm).

[Guard Push](evidence/rework-v10/final/push.webm) · [Guard Cancel](evidence/rework-v10/final/cancel.webm) · [Tentativa durante hitstun, sem fuga](evidence/rework-v10/final/hitstun.webm) · [Corte aéreo sem munição](evidence/rework-v10/final/airCut.webm).

[Partida contra Goku](evidence/rework-v10/final/match-goku-p1-classico.webm) · [Asta](evidence/rework-v10/final/match-asta-p2-interativo.webm) · [Yuta](evidence/rework-v10/final/match-yuta-p1-classico.webm) · [Luffy](evidence/rework-v10/final/match-luffy-p2-interativo.webm).

As quatro partidas mostram a simulação a 12×, indicada na própria gravação. Não há vencedor imposto. Goku utilizou Kamehameha, teletransporte, ataques aéreos, projéteis e pressão próxima; a gravação e o JSON preservam as ações do adversário. Um confronto sem dano recebido por Johnny não foi convertido artificialmente em derrota: o teste comprova oposição pelas ações efetivas e movimentação, e registra os resultados como ocorreram.

## Comparação e limites

Foram concluídas **120 partidas comparativas** em três grupos, separando motor e política do BOT, e **144 ensaios de pressão por versão** com entradas idênticas. O controlador adversário é congelado; **22 arquivos de Goku** permanecem iguais. Ver [tabelas e interpretação](rework-v10-evaluation.md).

Os resultados são mistos: a estratégia antiga não aproveita todas as novas ordens, e o roteiro fixo ainda sofre mais no canto e contra teletransporte. A política atual recupera mais espaço e melhora o dano ordinário por oportunidade, mas passa mais tempo sem munição. Nada disso comprova sozinho conforto humano ou equilíbrio competitivo. Os resultados negativos e a distinção entre mecânica e estratégia foram mantidos no relatório, sem enfraquecer Goku ou escolher apenas partidas vencidas.

Relatórios integrais comprimidos, capturas selecionadas, gravações, verificação da publicação e manifesto de hashes estão em `evidence/rework-v10/final/`. Os históricos de [unhas/portais](rework-v10-fx-validation.md), [ACT3](rework-v10-act3-validation.md), [Gyro](rework-v10-gyro-validation.md) e [montaria](rework-v10-mounted-validation.md) preservam a evolução de cada checkpoint.
