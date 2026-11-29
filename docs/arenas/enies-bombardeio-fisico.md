# Enies Lobby — bombardeio e suporte físico

**Direção atual após o pedido de limpeza:** somente os dois navios que disparam permanecem. O evento `bridge-support` foi retirado do agendador, da colisão, do desenho e do áudio. Não há queda de pilares em Enies. Buster Call e salva concentrada continuam rompendo o piso. Os buracos mantêm sua máscara e suporte físico perdido, mas não desenham pedras/bordas do atlas ao redor. Os navios distantes pintados no nível inferior também foram removidos. Arte atual: `exec-9771b308-28b4-4654-bd21-654c7cc24f64.png`; [prompt exato](enies-limpeza-prompt.json). A captura e os vídeos de Buster Call/salva concentrada nesta pasta foram atualizados na validação. O relato abaixo registra a etapa anterior e suas provas históricas; a direção desta nota o substitui onde houver diferença.

Etapa de 29/11/2026 sobre `db1741e`, na branch `arenas-pr19`. A missão avançada das nove arenas continua; esta etapa cobre Enies Lobby e a remoção do dano de altura nas descidas de continuação.

## Mudanças jogáveis

O agendador alterna três acontecimentos com rotas fixas, sem perseguir lutadores:

- **Buster Call:** três balas metálicas, impactos separados por 13 ticks, cada uma rompendo seu próprio trecho do piso superior.
- **Suporte sob fogo:** dois disparos no mesmo ponto; o primeiro enfraquece a sustentação, o segundo desprende a alvenaria. O volume de dano acompanha o bloco caindo e o piso só cede quando a massa chega a ele.
- **Salva concentrada:** cinco setores previamente marcados, com disparos e impactos escalonados. As faixas entre os setores preservam rotas de combate.

Cada bala direta sobre piso destrutível abre um estado `bridge-breach` uma única vez. O trecho deixa de fornecer suporte na mesma atualização. Os buracos persistem, inclusive depois do fim do evento. Um lutador que entra posteriormente no trecho também inicia a descida; a largura inteira do buraco é considerada, incluindo a brecha maior dos suportes.

A descida compartilhada pode começar no primeiro trecho atingido. As balas já disparadas continuam seu relógio acima dos lutadores e completam a destruição durante a câmera em movimento. A partida mantém o timer e os recursos até a aterrissagem. **A altura da descida não causa dano**, tanto em Enies Lobby quanto em God Valley. Explosões e blocos continuam causando seu dano moderado, não letal e com proteção contra contatos repetidos.

Na área inferior, os impactos deixam fragmentos sobre piso contínuo; não criam uma queda para um terceiro nível. O Clássico mostra a frota, mas não agenda os perigos.

## Composição e recursos

O renderizador usa os novos navios da Marinha do atlas `enies.png` (origem `exec-289fedd6-8add-4ea9-aab2-c00cc39086cb.png`). O andar superior apresenta duas embarcações de bombardeio, quatro escoltas e quatro silhuetas distantes em diferentes planos de água. Os navios conservam o registro entre preparação, disparo e fumaça. A mureta em primeiro plano encobre os cascos, em vez de os barcos ficarem desenhados sobre a alvenaria.

O erro que levava a origem dos navios inferiores a y170 foi removido: os canhões ficam em y345, no plano do mar. Os dois barcos grandes antigos pintados na área inferior foram retirados da arte; a frota distante preservada e os navios animados não se duplicam.

Os buracos usam uma máscara irregular na perspectiva do chão, água autoral visível abaixo e bordas de pedra/ferragem da própria ponte. Não se utilizam os antigos sprites de cratera nem o retângulo azul que ocupava o primeiro plano.

Ferramenta integrada `image_gen.imagegen`, originais preservados em `C:/Users/Usuario/.codex/generated_images/01a18870-eeb2-76a0-abaf-18ed7a9ded04/`:

- `public/arenas/enies-lower.png`: `exec-076ed79d-c8de-4143-8d19-7a8a3467332e.png`.
- `public/sprites/arenas/events/enies-breakage.png`: `exec-47eb95e4-bf28-4538-85aa-61ccb9d1d08a.png`.

[Prompts exatos](advanced-enies-prompts.json). [Capturas, vídeos, resultados e Supers](evidencias/enies-avancado/). A referência primária do Buster Call e do contexto da ponte foi conferida no [resumo oficial de Enies Lobby](https://one-piece.com/story/enies_lobby/index.html); os padrões de bombardeio, a passarela inferior e suas regras são adaptações de gameplay.

## Verificações

- TypeScript aprovado.
- **1.655 testes em 74 arquivos**, incluindo dois clientes Socket.IO comparados por tick e os dois novos padrões de bombardeio.
- **Duas provas Playwright:** os três eventos, fases, colisão, persistência, parada de tempo, entrada na brecha, descida, área inferior e cobertura de câmera; mais **18 combinações de Super** nos dois níveis.
- O desenho é somente leitura. Vida e barras foram comparadas antes/depois da descida; o dano por altura é zero.
- A composição foi inspecionada nas capturas reais. A extensão extrema das demais arenas permanece no trabalho global da missão avançada; não é declarada resolvida por esta etapa.

## Publicação conferida

Build do commit `ea1cc4509fb85dec6b838fd76dad6421b74dba05`, motor `e1ec7ea0b0c47310c912b990`, criada em `2026-11-29T20:35:40.870Z`. Os dois aliases Apache foram conferidos com 213 arquivos SHA-256, backend e Socket.IO. Um terceiro teste Playwright abriu o treino Luffy × Goku pelo menu da produção, sem forçar eventos pelo inspetor: o bombardeio agendado rompeu o piso e levou ao nível inferior. Captura `enies-jogo-publicado.png`.
