# Budokai, Caminho da Serpente e Shenlong

Implementação de 30/11/2026 na branch `arenas-pr19`. Escopo: Budokai e suas duas cenas conectadas; integração no motor, renderização, áudio e snapshots existentes. Os golpes, atributos e artes dos nove lutadores não foram modificados.

## Regras atuais aprovadas

- Modo Clássico: torneio tradicional, sem perigos ou viagem.
- Modo Caótico, partida normal: o primeiro round com vencedor agenda a viagem dos dois lutadores ao Outro Mundo. A cutscene começa antes do segundo round: explosão, queda dos corpos, subida espiritual e chegada ao Caminho da Serpente.
- O perdedor desse primeiro round fica registrado. Se vencer o round seguinte e empatar em 1–1, a cena muda para a Terra. Bulma, Mestre Kame e Oolong reúnem as sete Esferas; Shenlong aparece, recebe o pedido e concede a ressurreição. O round decisivo ocorre novamente no Budokai.
- Uma vitória por 2–0 encerra a partida no Caminho da Serpente. Round empatado não inventa um perdedor. Treinamento não dispara a viagem.
- Uma única viagem completa por partida. Revanche cria uma partida nova. Não há comando secreto, condição de HP baixo ou dependência de colisão de Supers.
- O placar e as barras atravessam as cenas. A vida segue a renovação normal entre rounds; a animação de ressurreição não concede cura ou medidor adicional. O relógio para nas cutscenes e corre normalmente durante os rounds das duas áreas.
- Inputs ficam bloqueados durante as cenas e voltam no início normal do round. Nenhuma cena depende do relógio local ou de uma resposta assíncrona externa.

## Última correção de direção visual

Foram retirados **os dois conjuntos de objetos rejeitados**: atlas ornamentado com gongo e atlas posterior com telhas, remates de pedra e lajotas. Nenhum deles é carregado pelo jogo. Não há objetos sobrepostos ao prédio, à plateia ou ao apresentador.

Conforme a orientação mais recente, os perigos agora são **temporários e feitos de energia**: aparecem após um aviso e desaparecem completamente. Não geram buracos, obstáculos, marcas no piso ou escombros. Essa orientação substitui os pedidos anteriores de destruir o telhado e as laterais do Budokai.

- Ressonância de ki: energia se concentra numa posição fixa, explode e se dissipa; 12 de dano.
- Rajada residual: uma esfera cruza horizontalmente o ringue, com trajetória e colisão; 9 de dano.
- Onda de ki: dois pulsos baixos se afastam do ponto do impacto; 8 de dano, podem ser saltados.
- Pulso do Outro Mundo: explosão espiritual localizada no Caminho da Serpente; 6 de dano.
- Corrente do Outro Mundo: rajada anunciada atravessa o caminho e empurra, sem retirar HP.

Todos têm ao menos 112 ticks de preparação/aviso, contato limitado a uma vez por lutador e proteção contra KO ambiental por dano. Ring-out continua sendo a regra separada do torneio, com limites de 68 e 1212, reação do público e anúncio. O Caminho da Serpente usa piso contínuo e não aplica o ring-out do Budokai.

As manifestações de ki e a corrente espiritual são adaptações de gameplay; a viagem condicionada ao placar também é uma adaptação original do M.S.F.D., não uma sequência apresentada como canônica.

## Referências oficiais consultadas

- [Travelogue do Tenkaichi Budokai](https://en.dragon-ball-official.com/news/01_833.html): arquitetura, ringue, público e função do apresentador. Os painéis oficiais foram inspecionados visualmente.
- [Guia do Outro Mundo](https://en.dragon-ball-official.com/news/01_3336.html): Caminho da Serpente; painel colorido consultado para o caminho cinza azulado sobre nuvens douradas.
- [Princesa Serpente](https://en.dragon-ball-official.com/news/01_3310.html): atmosfera e conexão com a adaptação animada.
- [Retrospectiva das Esferas e desejos](https://en.dragon-ball-official.com/news/01_4584.html): sete esferas, invocação e ressurreições; painel de Shenlong inspecionado.
- [Shenlong](https://en.dragon-ball-official.com/news/01_626.html) e [apresentador](https://en.dragon-ball-official.com/news/01_2426.html): identidade visual dos personagens.

As imagens oficiais serviram de referência; não foram copiadas para os assets do jogo. Não foi alegada a exibição integral de episódios.

## Arte original e animação

Os fundos têm área autoral de 1920×1080 no mundo do jogo, incluindo as margens de câmera. Não há repetição do templo nos espaços laterais. As duas áreas usam o mesmo enquadramento de luta 2D. As cutscenes combinam personagens, sprites, iluminação, câmera e transição entre fundos.

O público usa quatro grupos com oito poses próprias e atrasos diferentes; o apresentador tem dezesseis poses. Há reações a combos, Supers de qualquer personagem, transformações, bordas, ring-out, viagem e retorno. Shenlong tem oito desenhos de aparição, fala, concessão e dispersão, além dos participantes da Terra, sete esferas individuais e auras espirituais. O atlas de energia contém oito cels exclusivos; os efeitos são removidos ao fim de seu tempo.

Os originais nativos permanecem em `.codex/generated_images/01a18870-eeb2-76a0-abaf-18ed7a9ded04` no computador. As cópias usadas pelo jogo estão em `public`. A relação de origem e os briefs estão em `budokai-artes.json`.

## Validação e evidências

Os testes cobrem ambos os possíveis primeiros perdedores, 1–1, 2–0, empate, Clássico, treinamento, hitstop após KO real, preservação de recursos, restauração de snapshot, DIO, dano único e ausência de resíduos. O teste de transporte usa dois clientes Socket.IO reais, compara os hashes a cada tick e exercita desconexão/retomada durante a cutscene e revanche.

O navegador executa KO por ataque real, viagem, movimento no Caminho da Serpente, golpe de empate, Shenlong e retomada do round decisivo; também verifica os cinco perigos, as dezoito combinações de Super/área, ring-out e cobertura da câmera. Capturas e vídeos reais ficam em `evidencias/budokai-outro-mundo`.

Uma sessão com dois computadores físicos não é substituída pelo teste com dois clientes locais. Resultados finais de build, publicação e verificações ficam no registro de entrega junto às evidências.

## Entrega validada no XAMPP

- Código publicado: `b9dc7894e7891bd060814e173135be9571b9c4da`; motor `9ee56138cab83e2b0c106de7`.
- 1.706 testes Vitest em 79 arquivos passaram. TypeScript e build de produção passaram. A conferência de fluxo Arcade após o ajuste de tipagem do teste também passou (15 testes).
- Quatro testes Playwright passaram diretamente no Apache: menu e controles, sequência completa de rounds/cutscenes, dezoito Supers e ring-out, cinco perigos sem resíduos com câmera e parada de tempo.
- Dois clientes Socket.IO passaram por 1.480 ticks da viagem e do retorno, incluindo desconexão/retomada durante a cena e revanche nova. A suíte geral de transporte também percorreu as nove arenas.
- Ambos os aliases `http://localhost/2025/M.S.F.D/` e `http://localhost/2025/Jogo_de_Luta_Sem_Nome/` serviram 230 arquivos com SHA-256 idêntico à build, com backend e Socket.IO verificados. O Apache estava desligado e foi iniciado após conferir sua configuração.
- Capturas e vídeos nesta pasta foram produzidos pela build publicada. A medição sintética de renderização dos cinco eventos fica em `perigos.json`; não equivale a um perfil de 60 FPS em todos os computadores.

Os registros ficam em [evidências de entrega](evidencias/budokai-outro-mundo/entrega.json). O commit posterior de provas acrescenta documentação e registros; não muda o código compilado. A PR permanece sem merge na main; o GitHub indica conflitos com a base a resolver antes de um eventual merge.
