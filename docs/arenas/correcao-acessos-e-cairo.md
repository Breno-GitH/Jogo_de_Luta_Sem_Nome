# Anteiku atualizada, acesso de Ben 10 e acidente do Cairo

Etapa de 29/11/2026, sobre `3208006`, na branch `arenas-pr19`. Faz parte da reformulação em andamento; não encerra os requisitos adicionais de God Valley, Uchiha e Caminho da Serpente.

## Anteiku e imagens guardadas no navegador

`public/arenas/anteiku.png` agora é a cópia exata do anexo `codex-clipboard-d568ddcb-0378-4130-a9b1-59baf3447ea8.png`, SHA-256 `6d7b2a2494f8b252c10295ebac2f11fb6b9f2325cff47c958fa190d601946044`. A fachada mantém café no andar superior, escadaria, marquise vermelha, placa e rua molhada. A imagem anterior no disco tinha os mesmos pixels RGB, mas outra codificação; não houve uma nova recriação visual da fachada nesta etapa.

O carregador e as prévias passam a usar `?v=<hash do conteúdo>` para todas as artes de arena e seus sprites. O manifesto é gerado no desenvolvimento, testes e build. Assim uma substituição de imagem não depende de o jogador apagar manualmente o cache. O teste comparou os bytes servidos com o arquivo aprovado e repetiu o carregamento com cache já aquecido. Os sprites dos lutadores não foram alterados.

## Acesso à superfície de Bellwood

O canto em x1240 estava cinco pixels fora de dois limites: dano estrutural e interação de retorno. Além disso, a chamada manual só era aceita depois da primeira viagem. Os limites foram corrigidos e a chamada manual funciona desde o início.

Para subir: aproxime os dois lutadores do elevador à direita e segure **↓** junto à porta por 36 ticks (0,6 segundo; tecla padrão S). A indicação mostra o destino, a necessidade de aproximar o outro lutador e o progresso. Na superfície, o mesmo acesso permite descer. Há três segundos de recuperação entre viagens. No Clássico a viagem é voluntária, sem destruição forçada; no modo vivo, impactos fortes perto da entrada continuam podendo abrir e ativar o acesso.

Vida, barras, transformações e round permanecem. A coreografia recolhe todos os lutadores e remove projéteis da área anterior. A comparação por tick nos dois clientes inclui primeira chamada nos dois modos e ida/volta.

## Cairo: táxi, toldo e evacuação

O novo acidente é uma adaptação de gameplay, sem apresentá-lo como acontecimento canônico. O táxi vem da rua distante por uma rota fixa, aumenta de tamanho pela perspectiva, freia e bate junto ao café. O primeiro impacto libera fragmentos. O toldo existente fica pendurado por 48 ticks, com outro aviso no chão, e cai por uma trajetória com gravidade durante 42 ticks. O tecido e a armação aterrissados formam um obstáculo quebrável. O carro danificado e os suportes rasgados persistem até o próximo round. A fachada destruída não se regenera para repetir o mesmo acidente.

O primeiro impacto causa 10 de dano e a queda do toldo 3, uma vez por lutador e por contato; ambos são não letais. A colisão secundária acompanha o toldo no ar e não é uma poça elétrica invisível. Os pedestres se afastam por uma caminhada de quatro fases e o motorista procura abrigo. Não há o antigo poste provisório nem faíscas atravessando o asfalto. O Clássico mantém a rua intacta, sem acidente perigoso.

O relógio ambiental dirige carro, tecido, destroços e NPCs; a parada de tempo do DIO congela o conjunto. Os efeitos não escrevem no estado da partida. A medição local, após aquecimento, encontrou p95 de 1,4 ms para desenho da cena; isso não equivale a uma medição em todos os aparelhos.

### Recursos criados

Ferramenta integrada `image_gen.imagegen`; originais preservados em `C:/Users/Usuario/.codex/generated_images/01a18870-eeb2-76a0-abaf-18ed7a9ded04/`.

- `cairo-traffic.png`: táxi, freada, colisão, carro avariado, motorista e fragmentos; original `exec-b7261e41-d335-4270-8eb5-c76818a2b8d6.png`.
- `cairo-cafe.png`: toldo intacto, suportes danificados, desprendimento, queda e tecido amassado; original `exec-b51ba721-c31e-45dc-8ef9-e04a8395ab2b.png`.
- `cairo-scene.png`: fachada preparada para o toldo separado, preservando a composição da rua; original `exec-43ec04e9-fde9-4490-9010-3c0065ae4684.png`.

[Prompts literais](cairo-street-event-prompts.json). [Capturas, vídeos e resultados reais](evidencias/ruas-e-acessos/).

## Verificação desta etapa

- TypeScript aprovado.
- 1.649 testes em 73 arquivos aprovados, incluindo dois clientes Socket.IO, avisos, colisões, destruição, persistência, replay e parada de tempo.
- Playwright: cache da Anteiku; chamada manual e retorno nos dois modos; acidente completo, civis e persistência; 27 combinações de Super/Cairo ou áreas do Ben. Prova adicional pelo menu de treinamento registrada na mesma pasta.
- As limitações históricas das duas suítes de arte de Goku e o teste em dois computadores físicos continuam descritos no relatório anterior. Nenhum sprite de lutador foi modificado.

A nova missão avançada está acompanhada em [reformulação avançada](reformulacao-avancada-status.md). Esta entrega não declara essas expansões concluídas.

## Publicação confirmada

Commit compilado `71b3a550cb2b52aea251f903041c998a89e40952`, motor `6e5756df21f5498e7cf7c827`, build `2026-11-29T19:46:11.977Z`. Ambos os aliases do Apache tiveram 212 arquivos comparados por SHA-256, backend e handshake Socket.IO confirmados. O treino Ben × Ben foi aberto pelo menu normal da build publicada; caminhada até a porta e comando de teclado levaram ao Mr. Smoothy. Seis provas Playwright aprovadas ao todo (cinco no inspetor e esta na produção).

A verificação de publicação limita a 12 transferências simultâneas, evitando falsos timeouts causados por centenas de atlas disputando os mesmos processos do Apache. Isso não altera o jogo.
