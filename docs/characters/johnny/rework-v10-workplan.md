# Johnny & Gyro 10.0 — The Art of Spin

## Entrega atual — fonte final publicada e verificada

Fonte do jogo: `e354503694723e4761755dbd79e83723671e86be`, motor `7812bfd6576da11828db6ebf`, na branch `codex/johnny-gyro-dupla-v1`, PR #25. Unhas/portais, ACT3, ordens físicas de Gyro, cavalaria, defesa paga e sinergias passaram pela revisão final. Os 57 arquivos protegidos permanecem iguais. A publicação XAMPP foi recompilada e o backend restabelecido; as verificações finais foram repetidas através do Apache.

Passaram 2.723 testes gerais e, depois do último caso específico de teste, 650 de Johnny/controles. São rodadas sobrepostas. A publicação passou por sete testes de navegador, 72 situações controladas, quatro partidas completas e 1.689/2.047 estados LAN correspondentes, sem divergências. Os 58 PNGs publicados foram comparados com a fonte. As etapas históricas abaixo registram resultados e pendências existentes em cada checkpoint, já atendidas na fonte final.

A comparação de 120 partidas e 144 ensaios de pressão por versão não mostra melhora uniforme: canto e teletransporte ainda são dificuldades, e a política atual passa mais tempo sem munição. Controle USB físico, duas máquinas físicas e equilíbrio competitivo humano não foram validados. Ver [entrega e evidências](rework-v10-validation.md) e [comparação completa](rework-v10-evaluation.md). A main não foi integrada.

## Checkpoint anterior — cavalaria publicada

A cavalaria foi publicada em `ddf645a`, motor `b265af8989595d9588c02d43`: 42 poses complementares, disparos direcionais ligados à mão, ACT2 balístico, ACT3 montado e três ordens físicas de Valkyrie. Foram aprovados 2.699 testes gerais, 625 testes específicos, 252 verificações do publicador, 20 situações visuais, seis situações com oposição ativa e 2.047 estados LAN correspondentes. Os 58 PNGs servidos foram conferidos. [Relatório da montaria](rework-v10-mounted-validation.md). A próxima etapa é a revisão das sinergias, defesa paga e comparação 9.0/10.0.

## Checkpoint anterior — Gyro / ordens físicas

Spin, Spin!, Raaaaugh!, Scan com colisão entre duas bolas, Spin Punch, atraso, finta, retorno e Golden Skin por contato foram implementados. As ordens usam a provocação segurada junto de J/K/L para preservar os normais agachados e permitir a movimentação independente de Johnny. Dezoito poses adicionais mantêm o modelo aprovado e separam as bolas da arte corporal. [Relatório da etapa](rework-v10-gyro-validation.md).

A suíte geral de 2.646 testes passou, seguida de 572 testes de Johnny/controles na fonte final. A publicação repetiu 252 verificações de compatibilidade, 18 situações visuais, três cenários com oposição ativa e 1.107 estados LAN iguais. Fonte publicada: `534edaa`, motor `d6e4b2c88438bcfbc7735903`; 56 PNGs e 296 arquivos conferidos. As pendências listadas na sequência de produção permanecem explícitas. A próxima etapa é a cavalaria, preservando os modelos aprovados.

Base limpa e sincronizada: `37cb62a793fe322c72c14350e01d32a2dd1e4923`, branch `codex/johnny-gyro-dupla-v1`, PR #25. Fonte 9.0 extraída para `deployment/msfd-work/j10-baseline/src`, sem trocar a pasta ativa. Apache recebido: fonte `4054316`, motor `5bd54885a30f287f27a5136f`.

## Sequência de produção

1. Pesquisa de mangá, M.U.G.E.N./IKEMEN, ASBR/EOH/YBA e comparação do motor recebido. Registrar consulta visual, leitura textual e bloqueios separadamente.
2. Direção visual e atlas próprios de unhas físicas, buracos escuros, Steel Balls metálicas, manifestações corporais e poses. Preservar todos os PNGs recebidos e os cinco arquivos protegidos da Super/áudio.
3. ACT1: toque de disparo, segunda mira manual e corte sem emissão. ACT2: unha paga, formação em superfície, perseguição acelerada e ordens. Golden Rectangle: núcleo pequeno, disputa finita e resíduo de rotação.
4. ACT3: Where's My Upper Half com mão/torso vulneráveis; Send Me Down the Hole com fases físicas e saída limitada; Moving Holes com manifestações móveis e finta manual. Sem uppercut, dano visual ou imunidade permanente.
5. Gyro: Spin Spin, Raaaaugh e Scan com duas bolas identificáveis, retorno, finta, atraso, Spin Punch e Golden Skin por contato. Sem IA autônoma ou terceira bola.
6. Chá interrompível e cavalaria: poses próprias, nove variantes, ataques físicos gratuitos, cooperação de Valkyrie e pânico preservado.
7. Sinergias: contatos reais, orçamento compartilhado, vida finita, ausência de duplicação; suporte de snapshots, replay e Time Stop.
8. Comparar 9.0/10.0 com as mesmas condições e adversário congelado. Separar política do BOT das mecânicas. Priorizar oito cenários de pressão de Goku.
9. Revisar em resolução real; gravar os nove especiais, montaria, interações e partidas contra oposição ativa. Nenhum conceito será apresentado como prova de execução.
10. TypeScript, builds, regressão, arte, navegador, controles e LAN. Commit/push sem força no PR #25; publicação XAMPP com fonte servida verificada. Sem merge na main.

## Checkpoint — unhas físicas e aberturas

Atendida a prioridade mais recente do usuário: descartar os primeiros rascunhos de efeitos e reconstruir unhas/portais a partir dos painéis de ACT2 e ACT3, preservando os sprites aprovados dos personagens.

- Dois novos atlases originais 6×2 estão efetivamente registrados e usados no jogo. Unhas físicas, rastro separado, aberturas negras com espaço transparente entre as voltas, perspectiva de piso separada da corporal.
- O antigo ataque de coluna foi convertido em unha física e buraco de superfície acelerado, com espera, retomada, aceleração e até duas inversões manuais. Uma unha e seu buraco dividem um contato; a trajetória pode errar e o alvo aéreo não recebe dano por estar acima do corte.
- Golden Rectangle utiliza núcleo compacto e área de contato de raio 8/10, com competição de beam ainda limitada. Snapshots antigos não conservam o raio da esfera de energia.
- 498 testes de Johnny passaram, além de TypeScript e uma build de revisão. O teste visual reproduziu seis ações nos dois lados com o motor real. Os 57 arquivos protegidos continuam idênticos. Ver relatório específico para os resultados finais de publicação.
- Publicação concluída neste checkpoint: 2.572 testes gerais, cliente/servidor compilados, 54 PNGs conferidos no HTTP, 12 situações visuais na build publicada e 937 estados LAN correspondentes. [Relatório](rework-v10-fx-validation.md).

Esta etapa não declara concluído todo o prompt 10.0. Ainda restam a reconstrução integral dos três comandos ACT3, as novas ordens canônicas de Gyro/Golden Skin por contato, poses e cooperação de cavalaria e a comparação de desempenho 9.0/10.0.

## Checkpoint — ACT1 / Spinning Claw

Segurar J antes da emissão de My Nails Are Spinning seleciona um corte físico curto. O golpe funciona com zero unhas, não emite projétil, pode ser defendido e pode errar por distância. A janela física coincide com o relógio de contato e o corte pode interceptar apenas um projétil leve elegível; não anula beams ou Supers. O tiro de toque e a variante montada paga continuam disponíveis.

Nesse checkpoint, a primeira linha de `spatial-body-v10.png` foi integrada: seis poses próprias de antecipação, corte e recuperação, registradas na escala anatômica de 74px, sem substituir PNGs recebidos. As outras três linhas ficaram reservadas à etapa ACT3 descrita abaixo. O atlas é original e sua procedência/prompt constam em `art/johnny10/body-provenance.json`.

Validação desta fonte: 514 testes de Johnny aprovados; TypeScript aprovado; build de revisão aprovada; navegador real com corte e tentativa fora de alcance nos dois lados, 20 capturas e nenhuma exceção. A folha preparada tem alpha binário, sem matte colorido detectado. Evidências em [act1-validation.md](rework-v10-act1-validation.md). Isso não substitui a validação LAN final das etapas ainda pendentes.

Os IDs existentes continuam como identificadores de protocolo. Isso não autoriza apenas renomear as mecânicas restantes. A mudança deverá ocorrer nas ações, trajetórias, corpos expostos, sprites e interações reais.

## Checkpoint — ACT3

Where's My Upper Half, Send Me Down the Hole e You Cannot Escape the Spin agora usam absorção desenhada, partes corporais vulneráveis e ordens manuais. O Minefield não é mais o quarto especial público. Três aberturas móveis apoiadas no terreno substituem os quatro círculos fixos; não existe primeiro tiro automático. Uma ordem de recursão permite apenas uma passagem de uma unha já paga.

Braços e torsos usam as linhas próprias do novo atlas. A evasão completa tem janela finita e retorno vulnerável; não é uma imunidade a beams. Foram aprovadas as verificações específicas e as capturas com o motor real, incluindo oposição ativa. [Relatório da etapa](rework-v10-act3-validation.md).

A etapa está publicada: 2.611 testes gerais, seguidos de 542 testes específicos na fonte final, 252 verificações de compatibilidade no publicador, cliente/servidor compilados, 88 capturas e três situações com oposição ativa na publicação, 937 estados LAN iguais e 55 PNGs conferidos por HTTP. O relatório distingue as rodadas sobrepostas e a guarda final de origens/transições. Continuam pendentes o guard cancel pago por bloqueio real, as novas ordens de Gyro e Golden Skin por contato, as variantes de cavalaria, sinergias finais, a comparação com 9.0 e a revisão geral de partidas/controles.
