# Go! Go! Zeppeli! — ordens físicas de Gyro

Continuação do prompt 10.0 na branch `codex/johnny-gyro-dupla-v1`, sem mesclar na main. Não encerra a revisão de cavalaria, guard cancel após bloqueio real, sinergias finais ou comparação 9.0/10.0.

## Comportamento integrado

- **↓↓L / Go! Go! Zeppeli!**: uma entrada física, uma instância de Gyro e até três ordens espaçadas na visita. Na preparação, J/K/L escolhem Spin, Raaaaugh e Scan. Depois, **T segurado + J/K/L** envia a ordem sem substituir o golpe, rebobinar sua animação ou interromper a movimentação de Johnny. Ataques agachados continuam disponíveis sem T. Movimentos especiais completos conservam sua prioridade nas janelas válidas.
- **Spin, Spin!**: lançamento direto, baixo, ascendente ou Spin Punch próximo. T+J segurados atrasam uma emissão até 24 ticks de ação. T+Shift antes da emissão produz finta com recuperação; a bola reservada retorna sem disparar. Trás+L com o modificador solicita retorno de uma bola ativa. Cada contato ofensivo consome o orçamento limitado do mesmo objeto.
- **Raaaaugh!**: a bola percorre o piso. Nova ordem K libera o lançamento ascendente na posição real dessa bola, com hitbox própria. Não existe coluna de energia nem deslocamento instantâneo até o alvo.
- **Scan: Double Steel Ball**: primeira bola lançada até uma região finita; nova ordem L reserva e lança a segunda. A alteração de trajetória só ocorre quando elas colidem fisicamente. A primeira retorna; a segunda continua seu percurso. Uma unha já paga também pode ser curvada por contato com a bola preparada. Não se cria munição nem terceira bola.
- **Golden Skin**: uma Steel Ball toca o corpo de Gyro e depois Johnny. Só após esse segundo contato surge o efeito de 60 ticks, custando 8 de Spin e reduzindo um único contato elegível. Não remove stun, não protege de agarrões ou Supers e não permite escapar de hitstun. A apresentação usa ondulações dentro da silhueta, sem bolha de energia.
- **Chá**: cobertura rolante por padrão; ações físicas e Skin continuam opcionais. Interromper voluntariamente a ingestão não apaga uma bola já lançada. Beams persistentes atravessam a cobertura rolante; o antigo Shelter só permanece como leitura de estado legado.

Ordens, slots, casts, trajetórias, relógios, orçamento de contato e resultados residem na simulação serializada. O servidor conserva o modificador de retenção apenas para Johnny. A entrada bruta recebida pelo Match não é alterada ao consumir um comando do parceiro.

## Arte e controles

`gyro-spin-v10.png` adiciona 18 poses originais: preparação baixa, lançamento rolante, preparação de Scan, segundo lançamento, recepção, soco e contato no peito. As mãos não contêm bolas incorporadas. O motor usa essas poses e as origens de mão correspondentes; não são PNGs sem integração. A escala de registro é 135px, correspondente ao modelo aprovado. Todos os 57 arquivos protegidos de arte, Super e áudio permanecem iguais à base.

O teclado usa a provocação configurada, T por padrão; no controle padrão USB é a ação equivalente LT/L2/ZL com os botões de ataque existentes. As duas fontes podem coexistir. Retenção não produz novos toques; perda de foco exige soltar o modificador do controle antes de retomá-lo. A provocação dos demais personagens permanece normal. Não foi usado um controle USB físico para declarar aprovação.

## Validação em andamento

A revisão inicial passou 570 testes de Johnny/controles. Depois de corrigida a prioridade de T+J sobre o segundo tiro de unha, 65 casos específicos passaram novamente. TypeScript e build de revisão foram executados; a build mantém o aviso conhecido de tamanho de chunk.

O navegador real executou nove situações nos dois lados, com 108 capturas, 18 poses registradas e zero erro de página. O atlas preparado apresentou alpha binário e nenhum matte colorido detectado. Duas primeiras tentativas foram interrompidas após demora de navegação/carregamento; elas não contam como aprovação. A rodada completa usou a build de revisão servida pelo Apache.

Dois clientes Socket.IO reais contra um backend temporário local reproduziram **1.107 estados correspondentes sem divergência**, incluindo o modificador enviado ao servidor, Scan, liberação de Raaaaugh, Skin por contato e ordem de Gyro durante o ataque de Johnny. Esse teste usa o mesmo computador e ainda não substitui a conferência do servidor publicado.

A suíte geral passou **2.646 testes, em 121 arquivos**. Essa execução começou antes da última guarda que conserva a interpretação de W+ataque quando T é segurado fora da visita. Após essa guarda, **53 casos específicos de controles/Johnny/protocolo** e a regressão final de **572 testes de Johnny/controles em 28 arquivos** passaram. Não somar essas rodadas como testes distintos.

A camada corporal foi verificada em uma segunda execução real: três situações com oposição ativa, gravadas diretamente do canvas. Raaaaugh é liberado enquanto Goku se aproxima; Scan colide as duas bolas enquanto Goku ataca; Skin recebe e reduz um contato enquanto os pulsos seguintes de Kamehameha continuam a causar dano. Nenhum desses testes impõe dano nem encerra à força o adversário. As três situações passaram, sem erro de página.

## Publicação verificada

Apache serve a fonte `534edaa1c86c879c717c73e1410b59f09c219324`, motor `d6e4b2c88438bcfbc7735903`. O publicador repetiu **252 testes de compatibilidade**, compilou cliente e servidor e verificou **296 arquivos**. Os **56 PNGs** de Johnny coincidem entre fonte, dist e HTTP. O aviso conhecido de chunks maiores que 500kB permanece.

Na publicação foram repetidas as **18 situações visuais**, com **108 capturas**, a galeria de poses e **zero erro de página**. Também foram repetidos os três cenários gravados com oposição ativa. A forma corporal de Skin e sua indicação de duração estão nesta build; não se usa bolha ou barreira.

Os dois clientes Socket.IO reais repetiram **1.107 estados correspondentes, zero divergências**, agora através do proxy Apache publicado. Foram observados Scan com colisão, Raaaaugh ascendente, Skin com contato corporal e ordem independente durante Nail Bullet. A visita teve no máximo duas ordens neste roteiro; o teto de três é exercitado nos testes unitários. Nenhum teste usou dois computadores físicos ou um controle USB físico.

## Evidências reais

![18 poses registradas de Gyro](evidence/rework-v10/gyro/native-poses.png)

![Arremesso ascendente no jogo](evidence/rework-v10/gyro/gyroUp-1-f15.png)

![Scan espelhado com as duas bolas físicas](evidence/rework-v10/gyro/gyroScan--1-f50.png)

[Raaaaugh contra aproximação](evidence/rework-v10/gyro/opposition-rolling.webm) · [Scan sob ataque](evidence/rework-v10/gyro/opposition-scan.webm) · [Skin recebe Kamehameha](evidence/rework-v10/gyro/opposition-skin.webm).

Relatórios, logs, relatórios de testes comprimidos e manifesto SHA-256 estão em `evidence/rework-v10/gyro/`. Os 23 arquivos listados no manifesto são evidências de execução/validação; a arte conceitual ou os candidatos de cavalaria não participam desta comprovação. A gravação longa de toda a revisão permanece local em `test-results`; os três vídeos curtos acompanham o repositório.

Checkpoint publicado sem push forçado e sem integrar à main. A revisão de cavalaria, guard cancel por bloqueio real, sinergias finais e comparação 9.0/10.0 continuam pendentes; este documento não declara concluído todo o prompt 10.0.
