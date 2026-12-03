# Yuta 3.2 — manifestação como combate em dupla

O agarrão normal deixou de interromper a renderização: `grabHold` agora usa a sequência corporal de captura existente. O teste de regressão executa a simulação e a apresentação em todos os quadros, incluindo recuperação. No navegador, U causou 90 de dano e ambos os lutadores retornaram ao estado normal.

## Combate simultâneo

Rika permanece visível por 720 ticks ativos, acompanha movimento/dash e retorna suavemente após cada ação. Cada normal comanda uma ação finita, com recarga: J tem impactos separados; K chama Rika pelo ângulo oposto; L prepara o golpe forte de Rika antes do corte. Agachados combinam espaço superior com cortes baixos; a varredura recebe o golpe de Rika antes da derrubada. Aéreos usam poses próprias e contato independente. O segundo golpe pode errar ou ser defendido mesmo se o primeiro acertar.

Os especiais de katana, Thin Ice Breaker e Dhruv comandam ações de Rika. O lançamento só autoriza a interceptação após contato válido. Fala Amaldiçoada mantém a continuação manual e seus limites. ↓↓J executa até três socos, cada qual com colisão; ↓↓K mantém a captura física inicial e suas opções. Na forma completa, ↓↓L vira Execução em Dupla: custa 35 de Colaboração e 18 de Super, tem recarga de 180 ticks e não renova a manifestação.

## Continuações e Super

Três rotas exclusivas são selecionadas por starters reais e J+K: captura neutra → Captura e Execução; captura com cima → Rika Impulsiona Yuta; katana → Ataque Cruzado. Há quatro ou cinco prompts, passagem sobre o alvo, giros de Rika, perseguição aérea e finalizações conjuntas. Fala Amaldiçoada e Thin Ice preservam suas famílias. O controlador 3.1 continua responsável por resultados, trajetórias, impactos únicos, limites de 13 hits/8 aéreos, orçamento e liberação segura. GOOD/PERFECT não dependem de alcance após confirmação; MISS não causa dano da etapa.

A Super usa novos quadros de salto, mortal, corte cruzado e finalização. Yuta muda de altura e de lado conforme o adversário. Na variante manifestada, Rika já participa da abertura e dos cortes; o ledger e o dano são os mesmos. Jacob's Ladder e o retorno ao cenário permanecem.

## Arte e referências

Foram criados 24 quadros originais de Yuta e 24 de Rika. Os atlas mantêm escala única, braços ligados aos ombros e giros do corpo inteiro. O registro preserva a ponta da katana nos movimentos largos. A auditoria de recorte passou em 264 quadros corporais de Yuta e 96 de Rika, incluindo os anteriores. A inspeção visual complementa esse teste; contagem de pixels sozinha não certifica anatomia.

As observações de SoulFire e Dr Animation e os limites dessa pesquisa estão em [yuta32-references.md](yuta32-references.md). Nenhum sprite pronto desses autores foi integrado.

## Validação desta revisão

- 170 testes de Yuta, incluindo seis cenários com servidor e dois clientes Socket.IO reais. Os dois cenários novos da manifestação passaram novamente após os ajustes finais.
- 179 regressões de combate compartilhado, Kaneki e rede.
- Testes de navegador: agarrão U e ativação ↓↓L por teclado; nove normais combinados; nove especiais; três rotas exclusivas completas; erro de QTE; Super manifestada e retorno; compatibilidade de teclado e gamepad standard emulado.
- Gravações reais em `evidence/yuta32/manifest-rika-launch.webm` e `manifest-domain.webm`; capturas e resultados em `browser-validation.json`. A LAN foi exercitada localmente, não em dois computadores físicos. Não houve controle USB físico conectado.

Os resultados de publicação no XAMPP e GitHub são registrados separadamente em `implementation-status.json` e na evidência de publicação; compilar não equivale a publicar.
