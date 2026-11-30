# Reformulação avançada — acompanhamento

Pedido adicional recebido em 29/11/2026. Continuar sobre a implementação existente e publicar cada etapa funcional no XAMPP e na branch própria. Nenhum merge na main autorizado por este documento.

## Etapa atual

Anteiku exata, carregamento de artes por conteúdo, primeira chamada e retorno do elevador e acidente do Cairo: implementação e validação descritas em [correções de acesso e Cairo](correcao-acessos-e-cairo.md).

Enies Lobby: Buster Call e salva concentrada, suporte físico perdido, buracos persistentes sem pedras decorativas, somente os dois navios que disparam e descida sem dano pela altura. Eventos de pilares retirados conforme pedido mais recente. [Relatório da etapa](enies-bombardeio-fisico.md).

Uchiha: estruturas individualmente atingíveis, três colapsos físicos, ruínas persistentes e Kirin integrado e validado com 18 Supers, vídeos e replay por dois clientes Socket.IO. [Relatório da etapa](uchiha-estruturas.md).

God Valley: região rochosa → porto contíguo à ilha → convés → interior, com retorno; sem praia, variante de pináculos quebrados ou porto inferior diferente. Passagens, estruturas atingíveis e perigos navais publicados no XAMPP, conferidos nos dois endereços Apache e pelos controles do jogo real. O entulho Uchiha sobreposto foi removido. [Relatório da etapa](godvalley-porto-navio.md).

Budokai: arena, público e apresentador novos, perigos temporários de ki sem objetos ou resíduos, viagem dos dois lutadores após a primeira derrota e ressurreição por Shenlong após o empate em 1–1. Não usa os dois atlas de objetos rejeitados. A correção do canhão de God Valley também foi publicada: seus impactos não deixam resíduos. [Regras e validação atuais do Budokai](BUDOKAI-OUTRO-MUNDO.md). As demais expansões abaixo ficam preservadas no planejamento, fora do escopo exclusivo desta etapa.

## Requisitos novos em execução

- **Imagens:** garantir arte aprovada única de Clover em todas as variantes e quedas; revisar barco novo e fontes dos canhões, incluindo nível inferior. Corrigir colisão/arte quando houver divergência, além do cache.
- **Modos:** apresentar apenas Clássico e Caótico; migrar `interativo` legado mantendo snapshots/sessões compatíveis.
- **Enies Lobby:** buracos físicos em 100% dos impactos sobre piso destrutível e descida compartilhada sem dano pela altura; dois bombardeios diretos. Somente os dois navios que disparam, sem eventos de pilares e sem pedras ao redor dos buracos.
- **Clover:** manter arena horizontal central e abismos letais só nas laterais; magia perdida, encostas e cristais com avisos distintos; confrontos de fundo evoluindo por round; Exame Prolongado configurável, sem impor três vitórias no Arcade/LAN.
- **Anteiku:** preservar exterior/interior aprovados, subir pelo acesso coerente ao segundo andar; entrada também por golpe forte; ampliar equipamentos e intervenção de funcionários sem destruir o café inteiro.
- **Ben 10:** manter combate tradicional e acesso confiável nos dois sentidos; separar perigos de mercado e superfície; reavaliar infraestrutura do pedido novo sem ressuscitar os antigos objetos de energia provisórios.
- **Cairo:** ampliar o acidente já criado com eventos independentes de bueiro e infraestrutura, origem física e congelamento com DIO.
- **Uchiha:** pilares, paredes, escadas, teto e ornamentos com resistência própria; dano → colapso → ruínas persistentes; reação a Kirin respeitando a Super.
- **God Valley:** porto rochoso no lugar da praia descartada, navio atracado, convés e interior; passagem por interação/arremesso, persistência por área; canhões, carga e escotilha destrutível. Manter as artes aprovadas da ilha e do porto; não usar God Valley quebrado nem outro porto inferior. Não atribuir nome canônico sem referência.
- **Budokai:** a regra anterior de HP baixo foi substituída pelo placar: primeira derrota leva ambos ao Caminho da Serpente; empate pelo primeiro perdedor chama Shenlong e devolve o round decisivo ao torneio. Os perigos de construção foram substituídos, a pedido do usuário, por energia temporária sem resíduos. Clássico e treino não iniciam a viagem.
- **Dojo:** preservar salas e jardim por lançamento do inimigo; viga de madeira permanece; lanternas e objetos de jardim próprios, destruição por área.
- **Provas:** Supers, câmera, KO, rematch, LAN e desempenho por etapa; capturas e vídeos de antes/aviso/impacto/dano/consequência. Verificar bytes servidos pelo Apache após build e reinício seguro.

## Referências já verificadas

- [Exame dos Cavaleiros Reais, episódio 73 — site oficial](https://bclover.jp/season1/story/detail.php?id=1000531).
- [Enies Lobby e bombardeio da frota — ONE PIECE.com](https://one-piece.com/story/enies_lobby/index.html).

As ligações entre áreas e a viagem/ressurreição especial são adaptações de gameplay. As novas artes devem seguir paleta, perspectiva, escala de pixels e contornos da arena correspondente.
