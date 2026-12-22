# Johnny & Gyro 7.0 — Masters of Spin

Branch `codex/johnny-gyro-dupla-v1`, [PR #25](https://github.com/Breno-GitH/Jogo_de_Luta_Sem_Nome/pull/25). Base preservada: `63fe298`. Fonte do build: `42efd3ea1ac5336a23b297d9e20898338debd0b3`; motor `483c58eaa55aeeee6c6cf590`. Revisão: 14/12/2026. A [pesquisa](rework-v7-research.md) distingue o material efetivamente consultado, as referências canônicas e as adaptações para o jogo.

## Combate e comandos

Johnny continua rastejando, sem corrida humana ou superpulo. Não há QTE nem captura de Combo Relay. O oponente só perde o controle na Super depois de uma unha física atingir legitimamente seu corpo. Gyro entra por um comando de Johnny, executa no máximo duas ordens por visita e sai; nunca inicia ofensiva por IA própria.

| Comando | Comportamento 7.0 |
|---|---|
| ↓→ J | **Nail Precision: Spin Shot**: direção e retenção de J alteram a preparação/traçado. Um lançamento real consome uma unha; sem consumo por frame de retenção. |
| ↓→ K | **Gyro’s Crossing Fire**: Johnny pode escolher orçamento de uma, duas ou três unhas. Gyro fornece trajetória complementar. Trocar a ordem antes do lançamento não cobra outra visita; uma intervenção posterior exige recurso/disponibilidade. |
| ↓→ L | **Golden Rectangle: Afterspin**: a unha pesada deixa um buraco residual utilizável após contato/superfície/expiração válida. Spin Transfer neutro fornece estabilização, prolongando esse resíduo; não adiciona dano gratuito. Direções preservam ângulo, perfuração e confirmação. |
| ↓← J | **ACT2: The Hunting Hole**: avanço, aceleração, recuo, estacionamento e preparação de saída ACT3. Reativar não consome outra unha, não renova vida nem apaga contatos. |
| ↓← K | **ACT3: Self-Shot — Dimensional Body**: nova preparação do tiro no próprio uniforme, seguida de mão remota, parte superior, transferência corporal ou finta. Sem ataque uppercut. Preparação fria custa uma unha; o disparo remoto custa outra. Buraco/marca já preparado evita apenas o custo da abertura. |
| ↓← L | **ACT3: Infinite Maze**: até três saídas. A unha precisa viajar até a entrada; conserva ID e custo quando transportada. J/K/L escolhem saída frontal, elevada ou distante/reversa. A saída efetiva recebe aviso final de 12 ticks. Uma segunda rota exige nova entrada, outra unha e 8 de Spin, separada por pelo menos 20 ticks. |
| ↓↓ J | **Tea Time: Tactical Recovery**: uma unha a cada intervalo completo de 14 ticks após a preparação; até quatro. Movimento cancela com recuperação. Cura só após ingestão completa: 4%, cooldown de 18 s e teto de 12% por round. J/K/L na preparação podem pedir cobertura paga, respeitando bolas e visita. |
| ↓↓ K | **Slow Dancer: Steel Ball Run**: mantém os nove especiais adaptados, corpo montado, ataques físicos sem unhas, desmontagem e pânico no segundo golpe do combo. ACT3 montado não teletransporta o cavalo. |
| ↓↓ L | **Gyro Zeppeli: Master of Spin**: J Spin Ricochet, K Whirling Territory, L duas bolas. Direções ajustam cobertura. Após a recuperação de Johnny, S+J/K/L solicita a segunda ordem sem capturar seus ataques normais. |

Spin Ricochet pode desviar uma unha existente por contato físico entre trajetórias, conservando a identidade do projétil. Return Shot exige ordem manual, aviso e um único contato. As duas Steel Balls continuam tendo fases físicas de lançamento, voo, retorno e recuperação. Não há reposição instantânea de bolas por uma troca de ordem.

Self-Shot mantém o corpo principal vulnerável e acrescenta áreas puníveis na mão/torso remoto, espelhadas de acordo com a direção. Transferência valida piso, sólidos e posição final antes de mover Johnny. Uma tentativa inválida não atravessa o obstáculo nem prende um lutador. Fintas têm recuperação e não devolvem Spin gasto.

## Super e visual preservado

R mantém preparação vulnerável de 48 ticks, 100 de Spin e uma unha física de Rotação Infinita. Defesa, erro ou interrupção antes do lançamento não iniciam o beatdown. O disparo tem uma assinatura sonora sintetizada exclusiva, ligada ao lançamento na simulação.

ACT4 abre a ruptura com as mãos, revela o corpo e aplica o primeiro dano somente no impacto de revelação, no tick 58 da cena. Seguem rajada ORA, três golpes pesados distintos, perseguição, segunda rajada, pancada contra o chão no tick 281, breve agradecimento e Rotação Infinita final. O alvo permanece no chão durante o agradecimento. O orçamento continua sendo **dez impactos e 335 de dano**, sem contar duas vezes a unha inicial. A cena completa registrada tem 385 ticks com pausas; a gravação com preparação e viagem tem aproximadamente 8 s. Sem QTE.

Os **41 PNGs aprovados permanecem byte a byte idênticos** à base, com [inventário e hashes](evidence/rework-v7/approved-art-baseline.json). Portais, unhas, cavalos, Gyro e os quatro ACTs conservam o desenho existente. Foram acrescentadas somente duas sheets separadas, seis poses cada: `self-shot-v7.png` e `act4-rupture-v7.png`. Elas usam os modelos aprovados como referência de identidade e estão carregadas no motor real. [Procedência](evidence/rework-v7/additional-art-provenance.json).

A [comparação registrada pelo carregador](evidence/rework-v7/registered-style-comparison.png) mostra Johnny rastejante de 73–74 px e ACT4 da nova abertura com cerca de 140–144 px, diante do Samurai de 130 px. Não há ampliação colossal. A nova parte superior remota usa recorte da pose correspondente; não foi criada uma segunda versão anatômica de Johnny. A filtragem de alpha e os pivôs seguem o pipeline existente, sem alterar os arquivos antigos.

## Comparação de identidade e contrajogo

| Referência no elenco | Diferença preservada em Johnny |
|---|---|
| Goku e seus disparos/feixes | Johnny administra dez unidades discretas e recarga vulnerável. Não ganha um feixe contínuo nem mobilidade de Goku. |
| Dio e The World | Gyro é uma visita finita, com duas bolas retornáveis, sem Stand ofensivo permanente nem proteção automática de combo. |
| Asta e Samurai | A rede não aumenta alcance de uma espada: prepara regiões e permite uma decisão posterior sobre projéteis já presentes. A fraqueza de locomoção permanece. |
| Yuta e Rika | Não há revezamento cinematográfico por QTE, parceiro manifestado permanente nem golpe garantido após um comando comum. |
| Xebec | Pressão territorial tem munição, limite de duração e trajetórias defensáveis; a Super não transforma ACT4 em entidade colossal. |

Não foram usados multiplicadores globais de dano para simular evolução. Nas três partidas completas de demonstração, ambos os lados usaram movimento e diversos golpes; Johnny perdeu por 0–2 para os três BOTs escolhidos. Essas amostras mostram execução e respostas reais, **não estabelecem taxa de vitória nem balanceamento competitivo definitivo**.

## Validação e limites

**TypeScript e build de cliente/servidor passaram. A regressão geral terminou com 2.350/2.350 testes Vitest aprovados, em 233 conjuntos.** Inclui os demais personagens, arenas, regras de combate, mapeador de gamepad, interrupções, snapshots e rede. [Relatório completo](evidence/rework-v7/full-unit-final.json). Os testes novos foram acrescentados em arquivos próprios, preservando o teste de dois clientes já existente. As expectativas antigas foram atualizadas para a segunda rota manual, duas ordens por visita, preparo do Self-Shot e novo frame do primeiro impacto; não foram apagados testes de defesa ou liberação.

Os resultados visuais estão na [galeria](evidence/rework-v7/gallery.md): especiais no chão/montado, Self-Shot, ACT4 e três partidas completas. As partidas usam seis passos de simulação por quadro desenhado e estão identificadas como aceleradas; os especiais e a Super usam um passo por quadro. As gravações são do motor real, sem áudio. Na prévia, cinco casos de navegador passaram. No Apache, 12 de 13 passaram inicialmente; a auditoria ainda listava somente os atlas anteriores. A lista e as dimensões foram atualizadas, mantendo as verificações de alpha, pixels de borda e geometria. Após o acabamento descendente de ACT4, sete casos foram repetidos e todos passaram: auditoria, modelos, nove especiais nas duas posturas, Super, três partidas e desempenho. São **13 casos distintos aprovados entre as rodadas**, sem somar repetições. [Resumo verificável](evidence/rework-v7/validation-summary.json). A regressão Vitest completa também foi repetida depois desse acabamento: novamente 2.350/2.350.

Dois clientes independentes abriram uma sala no backend publicado: **877 hashes de passo iguais, zero divergências**, 620 frames de combate por cliente. Executaram retenção de J, chá, buraco preparado, mão remota, assistências e Infinite Maze com duas rotas: a unha entrou fisicamente, foi armazenada e saiu pela rede duas vezes, sob decisões manuais. Cinco unhas efetivamente emitidas no roteiro completo. [Resultado LAN](evidence/rework-v7/published-lan.json). A primeira tentativa de cobertura enviava a segunda escolha cedo demais; o roteiro passou a aguardar a janela real da simulação, mantendo as regras do jogo.

Os dois endereços do XAMPP servem **296 arquivos idênticos a `dist`**, com backend/Socket.IO verificados e 43 PNGs de Johnny iguais entre fonte, pacote e Apache. Os 41 antigos também conferem contra a base aprovada. [Publicação principal](evidence/rework-v7/publication-primary.log), [alias](evidence/rework-v7/publication-alias.log), [sprites principais](evidence/rework-v7/published-sprites-primary.json), [sprites do alias](evidence/rework-v7/published-sprites-alias.json). O teste final de 180 quadros no Apache mediu cerca de 60 FPS, simulação + desenho p95 de 2,4 ms e intervalo p95 de 16,8 ms (máximo 216,7 ms de agendamento). [Desempenho](evidence/rework-v7/performance.json). É uma amostra local, não garantia para outros equipamentos. O aviso anterior de chunks acima de 500 kB continua, sem erro de build. Não houve push forçado nem integração à `main`.

Gamepad usa o mapeador USB real com entradas padronizadas simuladas; não houve controle físico conectado. LAN por sockets locais e replay de snapshots não equivale a teste em duas máquinas físicas. Os testes de arte Python de toda a cadeia `npm test` são distintos da regressão Vitest; não declarar sua execução por inferência.

Scan e Ball Breaker foram avaliados, mas não acrescentados: não é necessário inventar outra entidade, envelhecimento permanente ou leitura de inputs para atender a rede de Spin. Rear shot montado sem pose coerente também não foi introduzido. A prioridade desta entrega é a interação entre ferramentas existentes, a legibilidade e a fidelidade do conjunto aprovado.

O histórico de falhas, correções e reexecuções está em [test-history.json](evidence/rework-v7/test-history.json). O acabamento do impacto no chão usa os quadros descendentes da sheet aprovada, com contato a 18 px do piso. A inspeção visual da gravação final conferiu esse impacto, a finalização e o retorno à câmera normal em 8,02–8,09 s. Os commits posteriores ao build contêm somente evidências/documentação, sem alteração de gameplay.
