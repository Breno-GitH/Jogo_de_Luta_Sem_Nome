# Unhas físicas e aberturas de Spin — revisão visual

O pedido mais recente apontou que as unhas e os portais estavam ruins. Esta revisão substitui os efeitos usados em combate por dois atlases originais, fundamentados nos painéis de ACT2/ACT3 descritos na [pesquisa](rework-v10-research.md). Os sprites de Johnny, Gyro e dos Stands foram preservados.

![Células registradas pelo jogo](evidence/rework-v10/fx/registered-sprites.png)

O painel acima é uma captura da importação real: unhas a 4× e aberturas a 2× sobre fundo neutro. Não representa uma ilustração conceitual. Há seis perfis da unha ACT1, seis da unha curvada ACT2, seis fases de abertura do piso e seis de ACT3. O recorte negro mantém espaços transparentes entre as voltas.

## Alterações efetivas

- Os tiros comuns usam unha física pequena, com rastro de rotação separado. Golden Rectangle deixa de usar o atlas de míssil de energia; sua colisão também diminui para raio 8/10, em vez de conservar uma esfera invisível.
- O antigo ataque de coluna passa a emitir uma unha que pode acertar em voo ou formar um buraco no piso. O buraco acelera, pode aguardar/retomar, receber aceleração ou inverter manualmente até duas vezes. Tem duração e percurso limitados. A unha e o buraco compartilham um contato; não somam danos após um único gasto.
- As aberturas de corpo, saídas remotas e cortes de superfície utilizam o atlas novo. O preparo importa as células exatas, sem selecionar pedaços da célula vizinha.
- A Super mantém seu disparo e sua apresentação protegidos. Não se adiciona QTE, mudança de escala corporal, corrida normal ou superpulo.

## Evidências e verificações

- **498 testes de Johnny, em 24 arquivos**, aprovados. Incluem controles, montaria, Super, Time Stop, cleanup, orçamento de contato e replay.
- **TypeScript** e **build de revisão** aprovados.
- **Um teste de navegador com 12 situações**: seis ações executadas para cada orientação. Usa o Match e o Renderer reais, posições/recursos iniciais explicitamente controlados e contatos calculados pela simulação. Nenhum acerto ou dano foi imposto.
- Importação real: os dois atlases preparados têm **alpha parcial 0**, **resíduo vermelho 0**, dimensão 1536×512. [Relatório do navegador](evidence/rework-v10/fx/report.json).
- **57 arquivos protegidos idênticos**, incluindo os 52 PNGs anteriores e cinco fontes da Super/áudio. [Auditoria de fontes](evidence/rework-v10/fx-source-audit.json).

Capturas reais: [Golden Rectangle](evidence/rework-v10/fx/golden-rectangle.png), [buraco no piso](evidence/rework-v10/fx/surface-hole.png), [ocultação e corpo remoto](evidence/rework-v10/fx/act3-body.png), [orientação invertida](evidence/rework-v10/fx/act3-reverse.png).

As artes foram produzidas pela geração integrada. Os PNGs finais e os prompts completos estão registrados em [procedência](../../../art/johnny10/fx-provenance.json). Painéis de referência e sprites de M.U.G.E.N. não foram importados como assets.

## Limites desta etapa

Esta é a revisão de unhas/portais e do contato associado; não declara concluída a reconstrução inteira dos nove especiais do prompt 10.0. As tarefas restantes estão no [plano](rework-v10-workplan.md). A fidelidade foi comparada visualmente às referências, sem alegar equivalência artística de 100% ou aprovação subjetiva do jogador.

O diagnóstico 9.0 usa entradas válidas de ↓↓ e permanece como base: [resumo](evidence/rework-v10/pressure-baseline.json), [dados completos comprimidos](evidence/rework-v10/pressure-baseline.json.gz). Não se apresenta comparação de equilíbrio 9.0/10.0 antes de completar o restante do rework. A checagem geral e a publicação final são registradas no complemento desta revisão quando efetivamente concluídas.
