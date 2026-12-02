# Yuta 3.1 — capturas e Combo Relay cinematográfico

O contato inicial continua físico e defendível conforme a técnica. Depois de confirmado e aceito com J + K, a simulação assume os três participantes. A posição de Rika deixa de decidir o resultado dos QTEs: somente o comando e o tempo determinam GOOD, PERFECT ou MISS. Dano é autorizado uma vez por impacto, no quadro previsto da coreografia.

## Entradas

- J + K aceita uma oportunidade já confirmada. Pode ser ignorada para continuar lutando normalmente.
- Após captura de Rika: neutro abre Captura Devastadora; cima abre Rika Lança Yuta; trás abre Don't Move se a técnica estiver disponível.
- Após katana: neutro abre Dança das Lâminas; frente com alvo lançado abre Interceptação Aérea; trás com 100 de Colaboração abre Revezamento Total.
- Thin Ice e Fala Amaldiçoada confirmados abrem suas famílias próprias.
- QTEs usam apenas J/K/L e direções WASD, mapeados para o gamepad ativo. A última escolha oferece finalizações diferentes: soco aéreo de Rika, corte descendente ou captura com katana. Opções incompatíveis com os limites restantes não são oferecidas.
- A Captura Devastadora tem quatro etapas; Rika Lança Yuta tem seis, incluindo impulso sem dano, cortes aéreos e finalização descendente. Revezamento Total tem cinco etapas e exige 100 de Colaboração.

## Segurança e limites

`yuta-capture.ts` registra propriedade da captura e fornece liberação idempotente e watchdog independente do relógio de animação. O arremesso de Rika usa o contato confirmado; não testa outra colisão para soltar a vítima. A captura normal também tem watchdog.

`yuta-relay-cinematic.ts` controla entrada, prompts, trajetórias, impactos e liberação. Resultado do jogador e estado da apresentação são campos separados. Uma interrupção do motor não inventa um MISS. O histórico conserva os resultados e o dano já executado.

O ledger de impactos, os limites de hits/juggle, a redução de dano, custos, limite de revezamentos e uma continuação por combo impedem repetição infinita. Custos e orçamento são verificados antes de mostrar o próximo prompt. Há saída por erro, timeout, estado inesperado, KO, round e mudança de área. Nenhuma liberação depende do renderizador. Snapshots incluem o controlador completo.

## Arte e Super

Os sprites corporais são originais. Rika mantém escala por atlas e animações próprias de captura, giro, arremesso, uppercut, restrição e impulso. O quadro de ombro rejeitado usa um giro inteiro do corpo, sem torcer apenas o braço. Os 72 quadros de Rika são registrados e inspecionados no renderizador; as pranchas são evidência dos sprites usados pelo jogo.

A Super usa a abertura do domínio em alcance finito, defendível e interrompível. Somente o acerto inicia oito atos: barreira, katana, Rika, combate conjunto, cópias, restrição, Escada de Jacó e retorno. Não consome novamente a Manifestação nem reinicia vida, round ou timer.

## Validação

Os resultados atuais de navegador, LAN, build e publicação ficam em `evidence/yuta31` e no registro de implementação. Evidências históricas de 2.0 não comprovam esta versão. A fidelidade é uma adaptação original em pixel art; não se promete identidade pixel a pixel com sprites de terceiros.
