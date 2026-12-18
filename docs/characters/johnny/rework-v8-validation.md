# Johnny & Gyro 8.0 — The Final Lesson

Pacote publicado: `569401b9732544e50d61d761024dcba35534de61`. Motor compartilhado: `71a6377182c18ca19b26c7c8`. Branch `codex/johnny-gyro-dupla-v1`, PR #25. Sem integração à main.

## Combate

Johnny conserva rastejamento, salto curto, dez unhas, recarga manual e montaria temporária. A rede permite três buracos ACT2, quatro saídas ACT3, duas Steel Balls físicas e ações de Gyro enquanto Johnny já recuperou o controle.

| Técnica | Alteração verificável |
|---|---|
| Nail Execution | Startup de 9 frames, mira direcional, retenção finita e segundo toque manual entre os frames 14–21; outra unha e recuperação própria. |
| Deadly Crossfire | Uma a três unhas, dispersão, atraso, finta e ricochete físico nas duas bolas. A mesma unha pode atravessar os dois bancos sem duplicar ID ou cobrança. |
| Eternal Pursuit | Preparação de 21 frames, prioridade limitada por contato e Golden Return manual. Unhas já gastas ou com orçamento de interações esgotado não são recriadas. |
| Hunting Ground | Até três buracos finitos; retenção pede outro disparo pago, comandos percorrem os buracos existentes sem renovar sua vida. |
| Fragmented Existence | Mão/torso expostos continuam puníveis. A região oculta usa a mesma máscara no desenho e na hurtbox. Segunda manifestação exige novo comando, aviso, Spin e unha. |
| Dimensional Nightmare | Quatro saídas sinalizadas; controlador persiste após a recuperação. Segunda unha e encaminhamento recursivo são manuais e finitos. |
| Last Refuge | Primeira unha no frame 23, intervalos completos de 11 frames, até quatro; cancelamento parcial, cura e teto de cura preservados. |
| Cavalry Assault | Nove versões montadas, ataques físicos sem unhas, cooperação com Valkyrie, fuga e duração limitada. |
| Absolute Territory | Custo de 20 Spin e recuperação curta. Repulse físico em 8 frames, Fortress com três pulsos espaçados, launcher manual e duas ordens por visita. Cada bola tem orçamento de interceptação. |

Não há QTE de Johnny. Os QTEs de Yuta permanecem preservados. Gyro não usa IA ofensiva independente. Os comandos e regras de cada variação estão no catálogo do jogo.

## Super e fidelidade visual

A unha de abertura precisa acertar legitimamente e sem defesa. A Super custa 100 de Spin; a unha emergencial só existe para essa Super quando as dez unhas comuns acabaram. A lembrança de Steel Ball Run não aplica dano ao adversário real.

A sequência inclui última batalha, Ball Breaker, queda de Gyro, silêncio, quinta lição, impulso de Slow Dancer, ruptura de ACT4, retorno à arena real, duas rajadas ORA, três golpes pesados, pancada no chão, agradecimento e Rotação Infinita. São dez impactos autorizados, orçamento total de 431 antes de regras contextuais, 1.189 frames de captura incluindo pausas e liberação (19,82 s a 60 Hz).

Os 43 PNGs aprovados permanecem byte a byte iguais. Seis arquivos separados acrescentam atores e cenário narrativo. D4C foi redesenhado com cabeça estreita, projeções alongadas, costuras, paleta ciano/rosa e marcas escuras no tronco; a cruz e as placas de armadura do modelo rejeitado foram retiradas. A escala total de D4C inclui suas projeções. Os closes do rosto de Johnny não são carregados nem apresentados. As seis poses corporais compartilham escala anatômica.

A medição no renderer registrou ACT4 em **142,8 px**, comparado ao humano **em pé de 130 px**: proporção 1,098. A reação curvada do alvo não é usada como referência de altura. A câmera mantém corpos e chão dentro do enquadramento.

Procedência e produção: [asset-provenance.json](asset-provenance.json), [prompts do D4C](rework-v8-d4c-prompts.json), [pesquisa e limites de acesso](rework-v8-research.md).

## Comparação reproduzível

40 partidas completas de BOT difícil por versão, dez oponentes, os dois lados e os modos clássico/interativo; sementes 731/732, rounds normais, sem alterar vida ou impor vencedor.

| Medida | Antes | Depois |
|---|---:|---:|
| Partidas vencidas por Johnny | 8/40 | 13/40 |
| Rounds vencidos por Johnny | 24 | 35 |
| Rounds vencidos pelos oponentes | 64 | 57 |
| Cobertura útil de Gyro por quadros ativos | 17,40% | 40,84% |
| Dano total da equipe | 61.856 | 71.007 |
| Unhas consumidas | 1.102 | 1.555 |
| Dano da equipe por unha consumida | 56,13 | 45,66 |

A pressão maior consumiu mais munição. A última razão inclui dano físico e de Gyro; não mede apenas a eficiência de cada unha. O BOT de Johnny também foi ajustado para usar as novas decisões. Esta é uma amostra de BOT, sem pretensão de taxa competitiva de vitórias. Dados: [antes](evidence/rework-v8/before.json), [etapa intermediária](evidence/rework-v8/combat-step.json), [depois](evidence/rework-v8/after.json), [comparação](evidence/rework-v8/comparison.json).

## Verificações executadas

- TypeScript e build de cliente/servidor aprovados.
- Suíte geral: **2.413 testes aprovados em 108 arquivos**. Após o acabamento visual, mais uma rodada de **69 testes** de Johnny/Super/rede e **29 testes** de recursos, incluindo a nova verificação do limite da Fortress. Os totais das rodadas se sobrepõem.
- **12 casos distintos de navegador aprovados entre rodadas**: seis da entrega 8.0, prioridade física, dois de seleção/arte e três de cenários/recarga/escala. O último teste de escala foi repetido separadamente após corrigir sua referência para o humano em pé.
- 18 especiais iniciados com sucesso em gravação: nove no chão e nove montados. 17 exemplos de decisões da rede e um vídeo adicional de prioridade física.
- Três Supers completas, sem cortes, contra Goku, Yuta e Asta, com áudio sintetizado original, sem sons extraídos de outras obras. Os demais vídeos não possuem faixa de áudio.
- 32 partidas completas gravadas contra Goku, Asta, Yuta, Xebec, Dio, Ben, Luffy e Sasuke: dois lados e dois modos. Aceleração de simulação de 12× identificada na gravação; vida e vencedor seguem o motor. Revisão visual por amostragem cronológica de quadros e inspeção das cenas da Super.
- Servidor LAN publicado: **877 estados iguais em dois clientes**, zero divergências, cinco comandos reais, recursos, partes remotas e duas saídas da rede. Os testes de sockets também exercitam a Super inteira e interrupções.
- Dois endereços Apache: **296 arquivos de pacote conferidos por SHA-256** e **49 PNGs iguais entre fonte, dist e HTTP**.
- Amostra no Apache: 278 quadros, mediana **3,7 ms**, p95 **5,8 ms** para um passo de simulação + animação + desenho. Essa medida não é uma afirmação de FPS em outros computadores.

O gamepad foi verificado pelo mapeador USB com entradas simuladas, sem alegar teste de um controle físico conectado. LAN foi verificado com dois clientes no mesmo computador. A cadeia Python de arte de `npm test` não foi reexecutada; a regressão geral acima é Vitest. O aviso de chunks acima de 500 kB da build permanece.

## Falhas encontradas e corrigidas durante a revisão

O primeiro teste de navegador em Vite excedeu o tempo de carregamento; a revisão passou no pacote compilado. Um cenário montado tentava ordenar Gyro antes do fim de sua recuperação; o teste agora respeita a disponibilidade real. A câmera de silêncio cortava os corpos; o enquadramento foi corrigido. A revisão de ACT4 detectou uma pose de 146,88 px; a escala comum foi ajustada para 142,8 px. O comparativo de proporção usava uma reação curvada do humano; agora mede seu idle em pé. Os testes antigos foram atualizados para ordens manuais e para os cinco novos atlases corporais. Nenhum desses testes foi excluído.

O Apache estava desligado na primeira verificação desta sessão; sua configuração foi conferida, ele foi iniciado e os dois endereços passaram na repetição. Os diagnósticos permanecem guardados localmente; a [galeria](evidence/rework-v8/gallery.md) apresenta a execução final.
