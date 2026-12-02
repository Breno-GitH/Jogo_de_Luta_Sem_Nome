# Reformulação avançada — acompanhamento

Pedido adicional recebido em 29/11/2026. Continuar sobre a implementação existente e publicar cada etapa funcional no XAMPP e na branch própria. Nenhum merge na main autorizado por este documento.

## Etapa atual

Anteiku exata, carregamento de artes por conteúdo, primeira chamada e retorno do elevador e acidente do Cairo: implementação e validação descritas em [correções de acesso e Cairo](correcao-acessos-e-cairo.md).

Enies Lobby: Buster Call e salva concentrada, suporte físico perdido, buracos persistentes sem pedras decorativas, somente os dois navios que disparam e descida sem dano pela altura. Eventos de pilares retirados conforme pedido mais recente. [Relatório da etapa](enies-bombardeio-fisico.md).

Uchiha: estruturas individualmente atingíveis, três colapsos físicos, ruínas persistentes e Kirin integrado e validado com 18 Supers, vídeos e replay por dois clientes Socket.IO. [Relatório da etapa](uchiha-estruturas.md).

God Valley: região rochosa → porto contíguo à ilha → convés → interior, com retorno; sem praia, variante de pináculos quebrados ou porto inferior diferente. Passagens, estruturas atingíveis e perigos navais publicados no XAMPP, conferidos nos dois endereços Apache e pelos controles do jogo real. O entulho Uchiha sobreposto foi removido. [Relatório da etapa](godvalley-porto-navio.md).

Budokai: enquadramento completo da arte aprovada, público nos três níveis das arquibancadas laterais, apresentador e intervenções de Tenshinhan, Chiaotzu, Jackie Chun, Nam, Yamcha e Piccolo Jr.; Giran foi descartado. A viagem após a primeira derrota e Shenlong após o empate em 1–1 permanecem. Cairo recebeu mansão, rua aprovada e viaduto conectados, com Pet Shop/Horus, Cream e Kakyoin/Hierophant Green. As 20 ligações de cinco arenas agora seguem arremessos, sem baixo + T; fragmentos pequenos não bloqueiam as rotas. [Intervenções](INTERVENCOES-BUDOKAI-CAIRO.md) e [auditoria final, capturas e publicação](AUDITORIA-PASSAGENS-NPCS.md). O canhão de God Valley continua sem deixar resíduos.

## Requisitos novos em execução

- **Imagens:** garantir arte aprovada única de Clover em todas as variantes e quedas; revisar barco novo e fontes dos canhões, incluindo nível inferior. Corrigir colisão/arte quando houver divergência, além do cache.
- **Modos:** apresentar apenas Clássico e Caótico; migrar `interativo` legado mantendo snapshots/sessões compatíveis.
- **Enies Lobby:** buracos físicos em 100% dos impactos sobre piso destrutível e descida compartilhada sem dano pela altura; dois bombardeios diretos. Somente os dois navios que disparam, sem eventos de pilares e sem pedras ao redor dos buracos.
- **Clover:** manter arena horizontal central e abismos letais só nas laterais; magia perdida, encostas e cristais com avisos distintos; confrontos de fundo evoluindo por round; Exame Prolongado configurável, sem impor três vitórias no Arcade/LAN.
- **Anteiku:** preservar exterior/interior aprovados, subir pelo acesso coerente ao segundo andar; entrada também por golpe forte; ampliar equipamentos e intervenção de funcionários sem destruir o café inteiro.
- **Ben 10:** manter combate tradicional e acesso confiável nos dois sentidos; separar perigos de mercado e superfície; reavaliar infraestrutura do pedido novo sem ressuscitar os antigos objetos de energia provisórios.
- **Cairo:** ampliar o acidente já criado com eventos independentes de bueiro e infraestrutura, origem física e congelamento com DIO.
- **Uchiha:** pilares, paredes, escadas, teto e ornamentos com resistência própria; dano → colapso → ruínas persistentes; reação a Kirin respeitando a Super.
- **God Valley:** porto rochoso no lugar da praia descartada, navio atracado, convés e interior; passagem por arremesso e persistência por área; canhões, carga e escotilha destrutível. Manter as artes aprovadas da ilha e do porto; não usar God Valley quebrado nem outro porto inferior. Não atribuir nome canônico sem referência.
- **Budokai:** primeira derrota leva ambos ao Caminho da Serpente; empate pelo primeiro perdedor chama Shenlong e devolve o round decisivo ao torneio. Intervenções de participantes substituem os perigos genéricos. Energia e transporte são desenhados por código. Clássico e treino não iniciam a viagem.
- **Dojo:** preservar salas e jardim por lançamento do inimigo; viga de madeira permanece; lanternas e objetos de jardim próprios, destruição por área.
- **Provas:** Supers, câmera, KO, rematch, LAN e desempenho por etapa; capturas e vídeos de antes/aviso/impacto/dano/consequência. Verificar bytes servidos pelo Apache após build e reinício seguro.

## Referências já verificadas

- [Exame dos Cavaleiros Reais, episódio 73 — site oficial](https://bclover.jp/season1/story/detail.php?id=1000531).
- [Enies Lobby e bombardeio da frota — ONE PIECE.com](https://one-piece.com/story/enies_lobby/index.html).

As ligações entre áreas e a viagem/ressurreição especial são adaptações de gameplay. As novas artes devem seguir paleta, perspectiva, escala de pixels e contornos da arena correspondente.
