# Etapa 5 — nove versões montadas e resposta física

Os nove especiais usam o arsenal 9.0 durante a montaria. Não foi substituída a biblioteca de sprites aprovada nem reconstruída a Super.

| Versão | Comportamento validado |
|---|---|
| Galloping Dead Eye | Tiro de origem elevada enquanto Slow Dancer se move; segundo tiro continua manual e pago. |
| Cavalry Mortar | Semente, preparação e aviso independentes do deslocamento montado. |
| Golden Gallop Cannon | Galope medido acumula Spin; uma emissão válida pode gastar 60 desse recurso para +10 de potência e +2 de resistência, sem Rotação Infinita. Falha por falta de unha não gasta esse Spin. |
| Phantom Trail | Até duas sementes pagas por uso, deixadas no trajeto válido. Compartilha o limite de três minas com resíduos do Cannon. |
| Dimensional Dismount | Descida vulnerável e só então Shell terrestre. Não esconde o cavalo nem concede invulnerabilidade durante a queda. |
| Cavalry Dimensional Arsenal | Saídas fixas, mãos remotas e ordens independentes enquanto Johnny continua montado. |
| Protected Dismount & Tea | Aguarda a descida física para iniciar o relógio de ingestão; cobertura disponível de Gyro pode começar antes. |
| Controlled Dismount | Retorno voluntário à postura rastejante, sem unha ou hitbox de coice residual. |
| Zeppeli's Cavalry Gambit | A mesma instância de Gyro utiliza Valkyrie; Johnny mantém seus ataques próprios, enquanto fintas e ordens continuam limitadas. |

Os normais terrestres usam preparação 5/8/14 e recuperação 12/16/24, com dano preservado. Os pesados afastam mais; o pesado agachado alcança a região antiaérea. Poses de Johnny e Tusk foram sincronizadas com os novos tempos de contato. Rastejamento 2,35, salto −8,1, coices sem munição e pânico após combo continuam ativos.

A lista de golpes foi atualizada para os nomes e controles atuais. Um caminho antigo do Nail Glide que acessava `network.self!` foi corrigido para iniciar Shell sem tocar no estado aposentado. Pontos residuais podem ser armados sem munição; a vida e os contatos não são renovados. Toque curto de J com terreno preparado comanda uma ameaça; manter J até a emissão compra outra semente. Uma mão remota que perde a última unha para outro disparo resolve sua preparação sem inventar projétil ou tentar emitir automaticamente depois.

## Evidências desta etapa

- **79 testes específicos** passaram, incluindo nove ciclos montados de snapshot/restore, custo de Spin, todos os especiais, pânico, saída para Shell, recarga após descida, Glide e limite conjunto de terreno.
- TypeScript e build de cliente passaram; permanece o aviso de chunks acima de 500 kB.
- **Uma execução de navegador com nove gravações**, todas iniciando pela montaria real, passou em aproximadamente 1,4 minuto. Os registros por tick estão em `evidence/rework-v9/stage5/`. Imagens da descida e do Shell foram inspecionadas no renderizador real; nenhum retrato facial foi introduzido.
- **Dez cenários por dois clientes Socket.IO reais** passaram em 46,1 segundos, comparando hash a cada atualização: assistência, Super, mina, Shell, Glide, Puppeteer, Ball Breaker, Mortar, Cannon contra Kamehameha e arsenal de quatro saídas. A Super ainda exige dez impactos e encerramento correto. Não houve divergência nas comparações executadas.
- A primeira regressão geral em andamento do rework produziu 2.390 aprovações e 105 falhas em quatorze suítes de Johnny. Os outros arquivos passaram. A maioria dessas expectativas descreve sistemas substituídos (rajada antiga, primeira mão automática, labirinto e controles antigos). A revisão e a migração representativa continuam pendentes; o resultado geral não é declarado aprovado.

O BOT, a comparação final com 8.1, a revisão completa de testes/arte, as partidas gravadas e a publicação final XAMPP ainda não estão concluídos. O Apache estável não foi substituído por um build parcial.
