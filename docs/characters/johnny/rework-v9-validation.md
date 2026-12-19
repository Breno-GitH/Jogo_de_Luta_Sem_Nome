# Johnny & Gyro 9.0 — validação do Spin Arsenal

Os nove especiais, as nove versões montadas e as ordens independentes de Gyro foram implementados na branch `codex/johnny-gyro-dupla-v1`, PR #25. Rastejamento, salto curto, dez unhas, chá gradual, duas Steel Balls físicas, pânico de Slow Dancer e ausência de QTE permanecem. A Super 8.0 conserva seu conteúdo, escala, áudio, dez impactos e orçamento de 431.

## Funcionalidades verificadas

- Dead Eye: emissão em seis ticks, mira fixa, variante próxima e segundo tiro manual pago.
- Mortar: semente física, região escolhida, formação, aviso, Ground/Sky/Delayed/Cross e no máximo duas concentrações. Sky exige saída válida; o básico continua utilizável sem ela.
- Cannon: normal/carregado, resistência finita por pulso de beam, colisão ligada ao efeito e ausência de eliminação universal de Supers.
- Minefield: semente paga, perseguição finita, ambush/vertical/relay, limite conjunto de três ameaças e cadeia manual. Pausa temporal conserva o intervalo entre ativações.
- Shell: Self-Shot quando necessário, proteção geométrica parcial, pernas vulneráveis, resposta manual com nova unha e carne remota punível.
- Omnidirectional Execution: quatro saídas válidas, preparação visível, até três ordens, finta e roteamento do mesmo projétil pago, com vida decrescente e limite de transportes.
- Safe Haven: bola física de cobertura, interceptações limitadas e proteção conquistada durante a recarga, mantendo interrupção e cura limitada.
- Mobile Artillery: todos os nove especiais montados, Spin por deslocamento medido, desmontagem vulnerável e ataques físicos sem munição.
- Master's Gambit: Reversal, Puppeteer, Deception, ordens enquanto Johnny ataca, manipulação de bolas existentes, retorno, infusão por contato e saída física de Gyro.

Os tempos declarados de animação e os relógios de entidades são distintos. Por exemplo, Shell emite o Self-Shot no tick 6 e oculta parcialmente a partir do tick 8; sua animação global conserva a sequência aprovada. Cannon carregado emite no tick 34 e custa Spin adicional. Nenhuma dessas emissões depende de evento de renderização.

## Testes executados

| Verificação | Resultado |
|---|---|
| Suíte geral Vitest | 2.548 testes / 114 arquivos passaram. |
| Regressão de Johnny repetida após correções | 488 testes / 22 arquivos passaram; sobrepõe a suíte geral. |
| Compatibilidade de versão e rede, após incluir os módulos novos no identificador | 27 testes / três arquivos passaram; inclui quatro novos testes de fingerprint e dez cenários por dois sockets reais. |
| Cadeia de arte | 140 testes / 22 processos passaram, após atualizar o registro exato das três integrações compartilhadas autorizadas. |
| Novos atlas | Três sheets / 54 cels: alpha binário, margens seguras e ausência de matte saturado visível. |
| Proteção da biblioteca aprovada | 49 PNGs e cinco fontes da Super/áudio mantiveram os hashes originais. |
| Navegador, pacote de gameplay final | Dez testes passaram: nove comandos por teclado e controle simulado, nove especiais montados, quatro partidas completas, ferramentas de espaço/Gyro e três Supers com áudio. |
| Gravações adicionais | Dois recortes de zero munição/canto passaram em teste próprio; os três vídeos do chão foram salvos novamente com nomes separados dos montados. |
| TypeScript | Passou após as alterações. |
| Builds | Cliente e servidor de verificação gerados; publicação Apache verificada separadamente abaixo. |

Os resultados se sobrepõem; não devem ser somados como testes únicos. [Logs e registros finais](evidence/rework-v9/final/manifest.json).

### Falhas reproduzidas e corrigidas

O tiro montado podia passar sobre um humano em pé; passou a usar uma inclinação rasa fixa. Os novos contatos de Gyro não abriam o cancelamento legítimo; agora entram no mesmo limite de continuação. A cadeia de minas usava o relógio global durante Time Stop; conserva ticks ativos restantes. Os novos módulos espaciais não estavam incluídos na versão LAN; agora uma mudança neles altera o identificador anunciado.

A primeira execução da cadeia de arte parou no registro antigo de `bot.ts`, não numa alteração de imagem. O congelamento original permaneceu intacto; foi acrescentado um ledger com hashes exatos e razões para `bot.ts`, `combat.ts` e `state.ts`. A retomada executou o teste que falhou e todos os restantes. [Registro](../../../deployment/audit/johnny9-shared-engine-revisions.json).

Uma primeira tentativa do roteiro de controles recarregava a página inteira entre golpes e excedeu o tempo de carregamento dos atlas. Foi repetida usando o botão Reiniciar do Training; todos os 18 comandos passaram. Recarregamento integral repetido sob carga não é declarado validado por esse resultado. Um teste de canto também exigia indevidamente que Goku acertasse; passou a verificar sua execução real de ataques, permitindo que a defesa funcione.

Nenhum teste foi excluído ou ignorado para obter aprovação. [Mapa das definições migradas](evidence/rework-v9/test-contract-migration.json).

## Comparação e limites

[288 partidas controladas e cenários de pressão](rework-v9-comparison.md): 73/96 vitórias na 8.1; 48/96 com mecânica 9.0 e política antiga; 79/96 com o controlador adaptado. A melhora do controlador é separada da mudança do personagem. Há métricas que caem na comparação, registradas no relatório. BOTs não comprovam satisfação ou equilíbrio competitivo humano; o controlador atualizado continua acima da faixa diagnóstica de paridade.

As quatro partidas gravadas tiveram desenho p95 de aproximadamente 3,8–4,7 ms neste computador. É medição do desenho em uma simulação apresentada a 12×, sem garantia de FPS em outros equipamentos. Permanece o aviso de bundles acima de 500 kB. O gamepad foi validado com o mapeador real e entradas simuladas; os dois clientes de rede rodam no mesmo computador.

## Evidências e publicação

[Galeria: 28 vídeos, capturas e dados](evidence/rework-v9/gallery.md) · [Pesquisa consultada](rework-v9-research.md) · [Procedência dos novos assets](evidence/rework-v9/asset-production.json).

A publicação final no XAMPP foi concluída a partir de `40543169f291a47832ca188ac07077483d7cd5b5`, motor `5bd54885a30f287f27a5136f`. Foram conferidos 296 arquivos gerais por endereço e os 52 PNGs de Johnny, idênticos entre fonte, pacote e HTTP, tanto na URL do projeto quanto no alias M.S.F.D. Os três endereços publicados responderam com a mesma fonte e versão do backend.

Dois clientes reais conectados pelo proxy Apache reproduziram **937 estados iguais**, sem divergências, incluindo chá, Mortar, mina, Shell, arsenal de quatro saídas e ordens de Gyro. No Training publicado, os nove especiais passaram novamente nos dois esquemas: teclado e controle padrão simulado. A atualização também repetiu 252 testes de compatibilidade em treze arquivos, todos aprovados.

A primeira publicação parou porque o Apache estava desligado; sua configuração existente passou na verificação de sintaxe e o serviço foi iniciado, sem alterações de configuração. A primeira tentativa do roteiro LAN liberava ↓ por um tick, enquanto Johnny exige dois entre os toques; corrigiu-se o roteiro, preservando a regra do motor. Os registros de ambas as tentativas estão incluídos.

[Resumo da publicação](evidence/rework-v9/publication-summary.json) · [Manifesto dos arquivos de prova](evidence/rework-v9/published/manifest.json) · [Estados LAN](evidence/rework-v9/published/lan.json). Os commits seguintes contêm evidências e ajustes do roteiro de teste; o código jogável servido corresponde à fonte identificada acima. Nenhuma integração à main foi realizada.
