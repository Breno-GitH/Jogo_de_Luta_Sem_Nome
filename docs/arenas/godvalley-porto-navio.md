# God Valley — porto rochoso e navio acessível

Continuação sobre `63efe7a`, preservando o restante das arenas. O pedido mais recente elimina a praia e rejeita os fundos de God Valley quebrado e do porto inferior. Essas imagens foram retiradas dos recursos publicáveis e não são pré-carregadas nem referenciadas pelo jogo. O monte de entulho sobreposto de Uchiha também foi removido, incluindo a colisão e sua recuperação por checkpoints antigos.

## Áreas e acessos

Um único mapa selecionável contém quatro regiões: formações rochosas, porto junto à mesma ilha, convés e compartimento inferior. As duas agulhas altas, estreitas e douradas seguem a imagem enviada pelo usuário. O porto está preso à encosta, com escadaria de pedra, armazéns de madeira, cais sobre estacas e navio atracado na água. Não existe uma segunda God Valley do outro lado do mar.

Perto das passagens, a HUD mostra a ação e o comando **↓ + provocação** — por padrão, **S + T**. O nome da tecla acompanha a configuração de controles. Crouch ou provocação isolados não acionam a passagem. Também há acesso por golpe não bloqueado de ao menos 55 de dano perto da saída, aguardando o fim de hitstop/captura/Super. Um relógio de 90 ticks controla todos os envolvidos, limpa projéteis da área anterior e preserva vida, barras, formas, placar e round. Há caminhos de retorno. A transição mostra os dois ambientes durante o movimento; não usa tela preta.

A antiga queda compartilhada da região rochosa agora desemboca no porto, sem dano pela altura. Terrain, dano de objetos e abertura da escotilha persistem por região. Um novo round ou rematch recria o estado intacto.

## Estruturas e perigos

Golpes e projéteis usam sua geometria existente para atingir rochas, sustentação, carga e escotilha. Cada objeto tem resistência e histórico de contatos, sem contar o mesmo ataque repetidamente. Os lutadores e seus dados não foram modificados.

- Rochas: desprendimento de fonte visível, rachaduras, queda acelerada, sombra, dano moderado e fragmentos na paleta quente da ilha.
- Cais: dano acumulado provoca aviso e desprendimento de madeira. O porto aprovado e as rotas essenciais são preservados; não há troca para o fundo inferior rejeitado nem KO por água.
- Cargas: barril existe antes de perder a amarração, rola por uma rota fixa, causa um contato e termina em madeira quebrada. Carga já destruída não reaparece em eventos periódicos.
- Canhões: fonte visível no navio/cenário, trajetória e setor marcado. Conforme a correção mais recente, o impacto causa dano moderado e um efeito passageiro, sem deixar marcas, destroços, buracos ou dano estrutural no piso. Alvos variam sem seguir o jogador. A madeira e a escotilha continuam atingíveis pelos golpes dos lutadores.
- Escotilha: destruição abre o acesso ao compartimento e transporta o combate de forma controlada. Ao voltar ao convés, entrar novamente na abertura volta ao interior sem dano de altura.
- Abalo extraordinário: exige 600 pontos acumulados de impactos individuais de pelo menos 120 ou uma invocação explícita da variante no inspetor. Acontece uma vez, sinaliza ondas de choque e preserva as artes intactas e as saídas. Não afunda toda a ilha nem carrega o fundo quebrado rejeitado.

Eventos e passagens congelam com DIO, aguardam as cinematográficas e integram o snapshot e a versão do motor. A movimentação dos atores é iterada, com registros por participante; o modo 4P não foi implementado.

## Arte e referências

Ferramenta integrada `image_gen.imagegen`; [prompts literais, etapas substituídas e recursos retirados](advanced-godvalley-prompts.json). Originais preservados em `C:/Users/Usuario/.codex/generated_images/01a18870-eeb2-76a0-abaf-18ed7a9ded04/`.

- `public/arenas/godvalley.png`: `exec-ebf6341d-12bf-4cf7-91d9-3368549b03f8.png`.
- `public/arenas/godvalley-port.png`: `exec-1405d496-4816-4386-89fd-f626d12db409.png`.
- `public/arenas/godvalley-deck.png`: `exec-2857cf59-8d7b-47c1-8927-c22c85657997.png`.
- `public/arenas/godvalley-hold.png`: `exec-bdb6e453-5fc4-4b04-9173-d493fec7c773.png`.
- `public/sprites/arenas/events/godvalley.png`: `exec-9a547a7a-4661-4eb7-bf3e-a48b7e1d1412.png`.
- `public/sprites/arenas/events/godvalley-naval.png`: `exec-bbdd470a-1798-46ba-8aee-8b0bb3932e84.png`.

A composição usa a captura fornecida e o contexto dos capítulos 1095–1096 descrito na [coluna oficial da obra](https://one-piece.com/64200/index.html), o [volume 108](https://one-piece.com/comics/67257/index.html) e o [anúncio oficial do volume 114, com o incidente até o capítulo 1166](https://one-piece.com/news/78008/index.html). O porto jogável, o navio sem nome e as ligações são adaptações de gameplay. As referências consultadas não confirmam uma identidade específica para a embarcação, e o jogo não atribui uma.

## Provas e limites

Validação desta etapa: TypeScript sem erros, 1.689 testes em 76 arquivos aprovados, incluindo transporte Socket.IO com dois clientes; 18 casos específicos de God Valley e 16 de Uchiha. A correção final do ponto de retorno à ilha foi novamente conferida nos 18 casos de God Valley. As 36 combinações de Super foram executadas nas quatro regiões. Após aquecimento, o percentil 95 do desenho medido no navegador ficou entre 1,3 e 1,6 ms por região; essa medida isola o desenho e não representa a latência de uma partida LAN.

[Capturas, vídeos e resultados reais](evidencias/godvalley-porto/) mostram as seis passagens de ida/volta, oito cenários de perigo, 36 combinações de Super, câmera, congelamento, preservação de recursos e desenho somente leitura. A conferência final corrige a origem da rocha do porto e remove a duplicação de canhões pintados. Os testes de transporte com dois clientes comparam hashes por atualização, incluindo madeira atingida, transições e novos eventos; não substituem uma sessão física com dois computadores.

A cobertura de pixels foi verificada. A substituição global das extensões modulares extremas por arte autoral, a melhoria adicional das batalhas de NPCs e as etapas restantes das outras arenas continuam no acompanhamento; esta etapa não os declara concluídos.

## Publicação local

O build `dc92bca983ddfdded3d9a52f8bb2959a98bb8d12`, motor `07de9d9e56ab4ec0157ccddf`, foi conferido nos dois endereços Apache: 220 arquivos servidos com SHA-256 idêntico ao `dist`, backend e handshake Socket.IO compatíveis. No jogo publicado, o teste entrou pelo menu de treinamento e alcançou porto, convés e interior usando apenas movimento e S + T (29,5 s). As capturas `port-jogo-publicado.png`, `deck-jogo-publicado.png` e `hold-jogo-publicado.png` registram o resultado. A consulta de posição do teste foi tornada mais frequente para parar diante da escotilha, sem ultrapassar o seu setor de interação.

Correção posterior solicitada: o canhão não deixa mais nada no piso. A conferência executou disparos nas três regiões navais, confirmou 12 de dano uma única vez e nenhum terreno, marca, buraco ou dano em estruturas. Marcas antigas também são filtradas dos checkpoints e das regiões salvas. TypeScript e 48 testes relevantes passaram; as três sequências reais estão em `*-canhao-sem-residuos.webm` e `*-canhao-piso-limpo.png`.

A seleção compartilhada agora apresenta apenas Clássico e Caótico. O nome legado `interativo` é aceito e normalizado ao carregar estados e salas; não cria um terceiro conjunto de regras. Os ajustes em preparação para Exame Prolongado foram preservados fora da implementação ativa quando o escopo passou a ser exclusivamente Budokai.
