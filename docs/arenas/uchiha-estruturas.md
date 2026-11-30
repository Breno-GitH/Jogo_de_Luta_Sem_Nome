# Esconderijo Uchiha — estruturas atingíveis

Implementação retomada sobre `25df8a2`, preservando a limpeza solicitada de Enies Lobby e os demais sistemas existentes. As regras de destruição deste salão pertencem a Uchiha; Enies não possui mais o evento de pilares.

O cenário tem onze objetos com resistência independente: quatro pilares, duas paredes laterais, duas escadas laterais, dois ornamentos do trono e teto. As formas reais de golpes, lâminas, projéteis, feixes e objetos de Ben causam dano somente ao intersectar a estrutura. Uma mesma aplicação não é contada novamente em vários quadros. Os dados e sprites dos lutadores permanecem preservados.

Cada objeto passa por intacto, danificado, aviso, queda e destruição persistente. O pilar gira a partir da base; a colisão acompanha pontos ao longo da pedra, não um retângulo cobrindo a tela toda. Lajes caem em três setores fixos. Paredes, escadas e ornamentos desprendem alvenaria na própria região. O dano é moderado, não letal e limitado a um contato por lutador e evento. **O monte de entulho sobreposto e sua colisão foram retirados a pedido do usuário.** Checkpoints antigos também são limpos na atualização, preservando as ruínas e o piso.

Dois pilares destruídos comprometem o teto. O impacto real do Kirin também solicita o colapso final, que começa após a sequência cinematográfica devolver o controle. O terceiro evento periódico, isoladamente, não abre o teto. Após o colapso, a arena usa uma arte de ruínas com céu e não ressuscita as estruturas até o próximo round. Modo Clássico preserva o salão. DIO congela eventos e arquitetura. Snapshots incluem saúde, contatos, dano pendente e destruição; snapshots antigos com teto aberto são migrados sem reconstruir pilares.

## Recursos integrados

Ferramenta integrada `image_gen.imagegen`; originais preservados em `C:/Users/Usuario/.codex/generated_images/01a18870-eeb2-76a0-abaf-18ed7a9ded04/`. [Prompts completos](advanced-uchiha-prompts.json).

- `public/arenas/uchiha-structure.png`: `exec-a5b298e4-e1b5-4eb5-98ac-623671894297.png`, arquitetura sem pilares pintados, para receber os objetos interativos.
- `public/arenas/uchiha-structure-ruin.png`: `exec-5f2cb89d-e45d-4262-a043-2fa9bbab530e.png`, mesma composição em ruínas.
- `public/sprites/arenas/events/uchiha-structure.png`: `exec-cd3cc8a2-587f-4770-8967-3592a78b2398.png`, pilares estreitos e seus estados, lajes, parede e entulho. As duas tentativas anteriores com enquadramento/proporção inadequados não foram integradas.

O trono, as quatro espirais e o painel 狐 foram mantidos. A referência do esconderijo e do duelo foi conferida na [retrospectiva oficial de Sasuke](https://naruto-official.com/en/news/01_1316). Os objetos atingíveis e suas regras são adaptações de gameplay.

## Verificação

15 testes próprios cobrem dano por geometria e por golpe real, ki e Kamehameha reais, objetos separados, contato de queda, teto, Kirin, Clássico, parada de tempo, restauração e reinício. A suíte geral passou com 1.669 testes em 75 arquivos antes da adição do caso de migração de snapshot antigo; esse caso foi verificado junto aos 14 testes da estrutura.

Dois testes Playwright produziram [capturas, três vídeos e resultados](evidencias/uchiha-estrutura/), incluindo as nove Supers com salão intacto e destruído, câmera extrema, desenho sem modificar estado e congelamento ambiental. O teste com duas conexões Socket.IO compara hashes a cada atualização, incluindo golpe real na estrutura, queda de alvenaria e teto. Não representa um teste físico com dois computadores.

Esta etapa não declara concluídos os novos requisitos de God Valley, Caminho da Serpente, migração dos modos, eventos extras das demais arenas ou extensão autoral global.
