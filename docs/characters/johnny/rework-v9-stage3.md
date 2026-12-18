# Etapa 3 — terreno e corpo dimensional

Implementados Phantom Minefield, Dimensional Shell e Omnidirectional Execution na simulação existente. Não há QTE, captura cinematográfica ou ataque autônomo de Gyro. Safe Haven, Master's Gambit e revisão completa montada continuam pendentes.

## Controles e limites

- **↓←J — Phantom Minefield:** uma unha física prepara o terreno. W escolhe vertical; S escolhe emboscada; novo J/K/L na preparação escolhe perseguição/emboscada/relay. Direção ajusta a região próxima ou distante. Até três minas, 420 ticks incluindo viagem, aviso de 12 ticks, um contato por mina e no máximo duas ativações sem renovar sua vida. W+J ativa uma preparada; frente escolhe cadeia, trás começa pela mais recente. Repetir o especial sem segurar J usa o terreno existente, inclusive sem munição. Relay muda uma unha que realmente cruza sua região, conservando ID e vida. Uma bola física pode infundir a mina uma vez.
- **↓←K — Dimensional Shell:** Self-Shot fantástico custa uma unha, sem ferimento ou dano próprio. Um ponto preparado dispensa novo Self-Shot. Entre ticks 8–26, o portal remove da imagem e das hurtboxes exatamente o mesmo retângulo superior de 96×57; pernas, agarrões e carne remota permanecem vulneráveis. Cooldown 85. J/K/L pedem mão próxima/elevada/traseira; cada disparo ofensivo compra outra unha após preparação visível de 12 ticks. Sem emissão automática e sem segunda colisão de agarrão.
- **↓←L — Omnidirectional Execution:** até quatro saídas fixas válidas, sem atravessar obstáculos e com vida de 240 ticks. A primeira mão prepara um disparo pago. J/K/L escolhem frente/céu/trás; depois da recuperação, W+J/K/L enviam ordens sem interromper o ataque normal de Johnny. Até três ordens, espaçadas por 16 ticks. S com a ordem ativa Mortar/mina anteriormente preparados perto da saída, quando existem. Shift antes do tick 8 recolhe a mão em finta, sem emitir unha. W+Shift reposiciona uma entrada para uma unha existente: só o contato físico a captura. Até duas recursões, três passagens e quatro interações globais, sem renovar munição, vida ou resistência do Cannon.

## Verificação executada

36 testes nos dois módulos 9.0 passaram. Incluem ambas as orientações, cantos, minas sem munição, defesa normal, pernas expostas, punição da mão antes da emissão, cadeia, infusão real, preservação do ID, snapshot/restore tick a tick, KO e um especial digitado no final do blockstun que começa no primeiro tick legal. O buffer existente passou nesse caso; não foi necessário dar a Johnny um combo breaker escondido.

TypeScript e build de cliente passaram. Uma execução de navegador com três cenários passou em 44,1 segundos: mina preparada contra aproximação física; Shell com resposta atrás do Kamehameha; rede remota enquanto Goku tenta recuperar a iniciativa. No cenário Shell, a unha acertou Goku no tick 34, causando 52 por contato real, com Johnny a 980 de vida. No cenário de mina, Johnny recebeu um normal no tick 113; a ameaça já preparada acertou por contato no tick 125, causando 58. O teste não impôs esses danos.

Vídeos, estados por tick e capturas estão em `evidence/rework-v9/stage3/`. Os números descrevem esses cenários reproduzíveis, não uma prova de balanceamento completo. O Apache estável continua na versão anterior até a validação integral.
