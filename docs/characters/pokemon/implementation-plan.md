# Pokémon 1.0 — progresso da simulação

Branch `pokemon-1-team`, baseada na `main` 42c7875. Esta etapa **não entrega Ash como personagem completo**: a arte original dos seis Pokémon, Ash e Arceus e sua integração visual continuam pendentes. O protótipo só pode ser criado explicitamente por `characterById('pokemon')`; não aparece na seleção normal, nas rotas Arcade nem na lista de personagens autorizados do LAN.

## Controle L

A instrução mais recente substitui a troca em T: **L fica reservado à equipe**, inclusive com movimentos direcionais. J/K atacam em pé, agachado e no ar. T continua sendo provocação/incentivo.

O toque curto navega ao soltar; segurar por 15 ticks (o mesmo limiar do Ben) confirma o Pokémon destacado. A troca leva 30 ticks, muda o corpo no tick 13 e tem cooldown de 240 ticks. Não altera vida ou energia. Confirmar a espécie já ativa não consome cooldown. Não há normal ou especial forte em L.

São reutilizados os adaptadores existentes de teclado/controle e o campo de retenção `omnitrix.held`, sem dar ao Pokémon um estado Omnitrix nem mudar a máquina de estados do Ben. A ação heavy do controle (Y/△ no mapeamento padrão) tem o mesmo significado. Ausência do campo cancela o gesto incompleto, inclusive ao perder foco ou desconectar o controle; uma nova retenção exige uma nova borda de botão.

Há bloqueios durante dano, captura, KO, cinematográfica, viagem entre áreas e recuperação não cancelável. O recolhimento confirmado permanece vulnerável e pode ser interrompido. O novo corpo precisa caber na arena e não pode sobrepor o adversário ou uma barreira física.

## Estado e combate em desenvolvimento

Pikachu, Charizard, Greninja, Lucario, Gengar e Snorlax têm perfis próprios de movimento, seis normais J/K, agarrão e três famílias de especiais com duas intensidades. Vida e Super são compartilhados. A lógica inicial de projéteis/feixes e da abertura confirmada da Super de Arceus está integrada, mas sua apresentação e balanceamento final **não estão aprovados**.

Seleção, espécie ativa, semente, retenção, fases da troca, cooldown, ataques e Super são campos da simulação serializados em snapshots. O inicial deriva de uma semente compartilhada; existe uma opção de desenvolvimento para forçá-lo. A lógica de dano não depende de eventos visuais. O BOT tem decisões próprias em J/K e usa o mesmo gesto L quando tenta trocar.

## Verificações executadas

- 289 testes passaram em 14 arquivos: troca Pokémon, Omnitrix, jogo/Arcade, antispam leve, especiais em arenas e nove conjuntos de testes do Yuta.
- Os 45 casos específicos de Pokémon incluem as seis trocas, normais em pé/agachado/no ar, ausência de fortes, cooldown, interrupção, bordas, recursos compartilhados, estados proibidos, repetição de teclas, perda de foco/controle e restauração determinística durante retenção/troca/recuperação.
- Chrome: três testes passaram. Dois exercitam os adaptadores reais de teclado e gamepad simulado contra a simulação Pokémon. O terceiro verifica a transformação e movimentação reais do Ben na tela de Treinamento.
- O teste antigo do Ben foi ajustado para esperar `fight`: pressionar L durante a apresentação inicial deve continuar sem transformar.
- TypeScript e build de produção passaram na validação final registrada com esta etapa.

Os testes Pokémon no navegador **não são uma demonstração de sprites ou gameplay visual final**. Não foram usados desenhos substitutos para simular uma entrega completa. Não foi testado hardware USB físico nem uma partida Pokémon entre dois clientes Socket.IO. A publicação local, quando verificada, será registrada separadamente; ela não habilita o protótipo na seleção.

## Falhas existentes na referência

`tests/entrances.test.ts` tem duas falhas: exige pelo menos oito quadros, enquanto a entrada atual do Yuta usa seis. Ambas foram reproduzidas numa cópia isolada de `42c7875` e também na branch atual (26 passam, duas falham nesse arquivo). Os sprites e testes de entrada do Yuta não foram alterados para esconder esse resultado. A execução da suíte inteira foi interrompida; não é declarada aprovada.

## Arte pendente

A ferramenta de imagem integrada recusou a geração de um modelo neutro dos seis Pokémon (`moderation_blocked`, na saída, categoria `other`; pedido 4976dabc-533d-4a47-a678-74053faaaa2c). Nenhuma imagem foi produzida ou integrada. O prompt está em `imagegen-attempt.txt`. Não houve fallback para uma API paga nem cópia de sprites de terceiros.

Ainda faltam: modelos e atlas próprios aprovados dos seis Pokémon; Ash e suas Pokébolas; animações de entrada/troca; HUD com ícones e retrato ativo; renderização dos golpes e Super de Arceus; integração final de seleção/Arcade/LAN; testes de contato, agarrões, balanceamento e rede; validação visual e publicação XAMPP. Nenhum placeholder será registrado como personagem concluído.

## Referências

[Pokémon Trainer — site oficial de Smash](https://www.smashbros.com/wii/en_us/characters/pokemon_trainer.html) e [Pokédex oficial](https://in.portal-pokemon.com/pokedex/) (0025, 0006, 0658, 0448, 0094, 0143, 0493). As silhuetas e poderes orientam arte própria. A participação de Arceus será uma adaptação original do jogo, sem alegar que ele pertence canonicamente ao Ash.
