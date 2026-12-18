# Etapa 4 — Gyro e proteção independente

Safe Haven e Master's Gambit agora usam uma visita controlada por ordens, na mesma instância física de Gyro. O personagem continua ausente no neutro. Entrada curta, ação, recuperação e saída têm relógios próprios, limites de terreno, timeout e cancelamento quando Johnny é interrompido. Uma visita aceita até três ordens, espaçadas por 16 ticks; a troca de decisão antes do lançamento inicial não cria outra visita.

## Ordens

No início de ↓↓L, J/K/L escolhem Reversal/Puppeteer/Deception. Após a recuperação de Johnny, S+J/K/L pedem essas ações enquanto ele pode executar outro golpe. Motions completos de especiais conservam prioridade.

- **Reversal:** palma física de curto alcance, 44 de dano, afastamento, preparação e cinco ticks ativos. Pode errar e ser defendida. Não inicia durante stun.
- **Puppeteer:** usa uma bola ativa ou lança uma disponível. Neutro segura uma região por trajetória circular finita; trás pede retorno com aviso; W prepara contato com uma unha; frente usa a segunda bola disponível para tentar um Double Bank físico. Sem segunda bola, redireciona a ativa. A trajetória pode errar. ID/quantidade continuam sendo os dois slots originais.
- **Deception:** preparação real de arremesso. Sem nova decisão, arremessa; trás retarda; frente faz ricochete; W arma retorno. Novo J vira repulsão próxima, K ricochete, L atraso. Shift antes da decisão final executa a finta sem lançar. Um arremesso interrompido não acontece depois.
- **Interception:** S+Shift durante a visita, custo de oito de Spin. Uma bola física resiste a projéteis elegíveis e até dois pulsos de beam em sua região; não reflete Supers.
- **Infusão:** contato real de uma bola preparada com uma unha adiciona curva; no Cannon também modifica a resistência limitada. Não emite nova unha, não renova sua vida e respeita o orçamento global de interações. Contatos com minas/Mortar continuam físicos.
- **Muscle Disruption:** somente uma bola que cause dano sem bloqueio autoriza a reação corporal breve. Não desliga os controles permanentemente.

## Safe Haven

↓↓J preserva a recarga existente: primeira unha após 14 ticks, depois uma por intervalo completo de oito, até seis por postura, dez de capacidade, cura limitada/cooldown e saída voluntária. A cobertura básica é Whirling Shelter, com uma bola e quatro de Spin; frente escolhe Screen; W escolhe Golden Skin. Se não houver recurso para cobertura, o chá continua disponível.

Durante a postura, J/K/L pedem Screen/Shelter/Skin; trás+L pede retorno defensivo de uma bola já lançada. Cover tem vida própria: encerrar o chá não apaga a bola. Shelter/Interception compram no máximo dois pulsos por contato geométrico com o beam. Golden Skin custa oito, reduz um único contato elegível para 45% do dano, inclusive um pulso, sem retirar stun ou afetar Supers/agarrões. Os pulsos seguintes continuam válidos.

## Sprites e verificação

`public/sprites/johnny/gyro-arsenal-v9.png`: dezoito poses novas em três famílias, nas mesmas proporções de 135 px do Gyro aprovado, atlas 1536×768, pivô 128/224, alpha binário, sem retratos. A biblioteca anterior não foi sobrescrita. A geração integrada recebeu `gyro-cooperation-v5.png` como referência; o resultado foi registrado pelo pipeline real do jogo e empacotado uma vez.

53 testes específicos de 9.0 passaram, incluindo retorno, finta, controle independente, máximo de ordens, cobertura após cancelar chá, cura, colisão de infusão, dano retomado após a proteção, snapshot/replay e KO. TypeScript e build passaram. Uma gravação de navegador com quatro cenários passou em 52,4 segundos. Haven e Interception resistiram a dois pulsos; Puppeteer realizou duas manipulações e uma infusão; a finta não lançou uma bola.

A primeira auditoria visual foi reprovada por um detector de vermelho excessivamente amplo: seis pixels eram sombras castanhas de pele, cercadas por pixels opacos de pele. A inspeção das coordenadas confirmou que não eram resíduos externos. O critério foi corrigido para vermelho saturado de fundo, preservando esses pixels legítimos. A versão empacotada ficou com zero alpha intermediário, zero vermelho contaminante e 131.204 pixels opacos. Não foi apagada parte do personagem para satisfazer a auditoria.

Evidências reais em `evidence/rework-v9/stage4/`. A montaria 9.0, catálogo, BOT e validação integral/LAN ainda estão pendentes; esta etapa não é a conclusão do rework.
